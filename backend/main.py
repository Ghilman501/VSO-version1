import os
import shutil
import uuid
import secrets
from datetime import datetime, timezone, timedelta
from pathlib import Path
from typing import Optional, List

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, File, Form, HTTPException, Response, UploadFile, status, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel, EmailStr
from sqlalchemy import update, desc, func
from sqlalchemy.orm import Session

from auth import (
    GOOGLE_CLIENT_ID,
    create_access_token,
    get_current_user,
    hash_password,
    verify_google_token,
    verify_password,
)
from database import Base, engine, get_db
from models import User, Video, VideoStatus
from pipeline_service import run_ltous_pipeline

load_dotenv()

Base.metadata.create_all(bind=engine)

app = FastAPI(title="LTOUS Video Analytics API", version="1.1.0")

# Comma-separated CORS origins (e.g. "http://localhost:3000,http://localhost:5173")
raw_origins = os.getenv("FRONTEND_ORIGIN", "http://localhost:3000,http://localhost:5173")
ALLOWED_ORIGINS = [o.strip() for o in raw_origins.split(",") if o.strip()]

COOKIE_SECURE = os.getenv("COOKIE_SECURE", "false").lower() == "true"
COOKIE_SAMESITE = os.getenv("COOKIE_SAMESITE", "lax").lower()
if COOKIE_SAMESITE not in {"lax", "strict", "none"}:
    COOKIE_SAMESITE = "lax"

UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", "./uploads"))
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
ALLOWED_VIDEO_EXTENSIONS = {".mp4", ".mov", ".avi", ".webm", ".mkv"}
MAX_FREE_VIDEO_BYTES = int(os.getenv("MAX_FREE_VIDEO_MB", "50")) * 1024 * 1024
MAX_PRO_VIDEO_BYTES = int(os.getenv("MAX_PRO_VIDEO_MB", "500")) * 1024 * 1024

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class RegisterPayload(BaseModel):
    email: EmailStr
    password: str
    name: Optional[str] = None


class LoginPayload(BaseModel):
    email: EmailStr
    password: str


class GoogleAuthPayload(BaseModel):
    id_token: Optional[str] = None
    email: Optional[EmailStr] = None
    name: Optional[str] = None


def _set_auth_cookie(response: Response, token: str):
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=COOKIE_SECURE,
        samesite=COOKIE_SAMESITE,
        max_age=7 * 24 * 60 * 60,
    )


@app.post("/api/v1/auth/register")
def register(payload: RegisterPayload, response: Response, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    existing = db.query(User).filter(User.email == email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")

    user = User(
        email=email,
        name=(payload.name or email.split("@")[0]).strip(),
        password_hash=hash_password(payload.password),
        auth_provider="email",
        plan_type="free",
        videos_used=0,
        free_video_limit=5,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, user.email)
    _set_auth_cookie(response, token)
    return {"user": user.to_dict(), "access_token": token}


@app.post("/api/v1/auth/login")
def login(payload: LoginPayload, response: Response, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == email).first()
    if not user or not user.password_hash or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    token = create_access_token(user.id, user.email)
    _set_auth_cookie(response, token)
    return {"user": user.to_dict(), "access_token": token}


@app.post("/api/v1/auth/google")
def google_auth(payload: GoogleAuthPayload, response: Response, db: Session = Depends(get_db)):
    """
    Verify Google ID token when provided (or required when GOOGLE_CLIENT_ID is configured).
    Resolve/create user by normalized email so Email and Google map to the same DB record.
    """
    if payload.id_token:
        verified = verify_google_token(payload.id_token)
        email = verified["email"]
        name = verified["name"]
    elif GOOGLE_CLIENT_ID:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Google id_token is required",
        )
    elif payload.email:
        # Local dev fallback only when GOOGLE_CLIENT_ID is unset and no id_token is sent
        email = payload.email.strip().lower()
        name = (payload.name or email.split("@")[0]).strip()
    else:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Google credentials missing",
        )

    user = db.query(User).filter(User.email == email).first()
    if not user:
        user = User(
            email=email,
            name=name,
            password_hash=None,
            auth_provider="google",
            plan_type="free",
            videos_used=0,
            free_video_limit=5,
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    token = create_access_token(user.id, user.email)
    _set_auth_cookie(response, token)
    return {"user": user.to_dict(), "access_token": token}


@app.get("/api/v1/auth/me")
def me(current_user: User = Depends(get_current_user)):
    return {"user": current_user.to_dict()}


@app.post("/api/v1/auth/logout")
def logout(response: Response):
    response.delete_cookie(
        "access_token",
        secure=COOKIE_SECURE,
        samesite=COOKIE_SAMESITE,
    )
    return {"status": "logged_out"}


@app.post("/api/v1/pipeline/process")
async def process_pipeline(
    file: Optional[UploadFile] = File(None),
    video_id: Optional[str] = Form(None),
    algorithm: str = Form("kalman"),
    strength: float = Form(0.8),
    confidence_threshold: float = Form(0.7),
    iou_threshold: float = Form(0.5),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Validate uploaded video & parameters, enforce 5-video Free Trial quota,
    atomically increment videos_used after validation succeeds, and run LTOUS pipeline.
    """
    # 1. Pre-check quota before saving/processing
    if current_user.plan_type != "pro" and current_user.videos_used >= current_user.free_video_limit:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "code": "FREE_LIMIT_REACHED",
                "message": "Free trial limit of 5 videos reached. Upgrade to Pro for unlimited processing.",
                "videos_used": current_user.videos_used,
                "free_video_limit": current_user.free_video_limit,
            },
        )

    # 2. Validate uploaded file extension & size before incrementing quota
    saved_path: Optional[Path] = None
    if file is not None:
        ext = Path(file.filename or "").suffix.lower()
        if ext not in ALLOWED_VIDEO_EXTENSIONS:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Unsupported video format '{ext}'. Allowed: {', '.join(sorted(ALLOWED_VIDEO_EXTENSIONS))}",
            )

        max_bytes = MAX_PRO_VIDEO_BYTES if current_user.plan_type == "pro" else MAX_FREE_VIDEO_BYTES
        unique_name = f"{current_user.id}_{uuid.uuid4().hex}{ext}"
        saved_path = UPLOAD_DIR / unique_name

        total_bytes = 0
        try:
            with saved_path.open("wb") as buffer:
                while chunk := await file.read(1024 * 1024):
                    total_bytes += len(chunk)
                    if total_bytes > max_bytes:
                        raise HTTPException(
                            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                            detail=f"Video exceeds max size ({max_bytes // (1024 * 1024)} MB) for your {current_user.plan_type} plan.",
                        )
                    buffer.write(chunk)
        except HTTPException:
            if saved_path.exists():
                saved_path.unlink(missing_ok=True)
            raise
        except Exception:
            if saved_path.exists():
                saved_path.unlink(missing_ok=True)
            raise HTTPException(status_code=500, detail="Failed to store uploaded video")

    # 3. Atomically increment videos_used for free users only after validation succeeds
    if current_user.plan_type != "pro":
        stmt = (
            update(User)
            .where(
                User.id == current_user.id,
                User.plan_type == "free",
                User.videos_used < User.free_video_limit,
            )
            .values(videos_used=User.videos_used + 1)
        )
        result = db.execute(stmt)
        db.commit()

        if result.rowcount == 0:
            if saved_path and saved_path.exists():
                saved_path.unlink(missing_ok=True)
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "code": "FREE_LIMIT_REACHED",
                    "message": "Free trial limit of 5 videos reached. Upgrade to Pro for unlimited processing.",
                    "videos_used": current_user.videos_used,
                    "free_video_limit": current_user.free_video_limit,
                },
            )
        db.refresh(current_user)

    # 4. Run LTOUS pipeline (OpenCV stabilization + YOLOv8 + BoT-SORT)
    pipeline_result = run_ltous_pipeline(
        video_path=saved_path,
        algorithm=algorithm,
        strength=strength,
        confidence_threshold=confidence_threshold,
        iou_threshold=iou_threshold,
    )

    return {
        "status": "processing_started",
        "video_id": video_id or (saved_path.stem if saved_path else None),
        "pipeline_result": pipeline_result,
        "user": current_user.to_dict(),
    }


@app.post("/api/v1/billing/upgrade-pro")
def upgrade_to_pro(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    current_user.plan_type = "pro"
    current_user.pro_activated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(current_user)
    return {
        "status": "upgraded",
        "user": current_user.to_dict(),
    }


# ==================== Video Management Endpoints ====================

class VideoUploadResponse(BaseModel):
    video_id: str
    filename: str
    file_size: int
    mime_type: str
    status: str
    upload_time: str


@app.post("/api/v1/videos/upload", response_model=VideoUploadResponse)
async def upload_video(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Upload a video file."""
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_VIDEO_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported video format '{ext}'. Allowed: {', '.join(sorted(ALLOWED_VIDEO_EXTENSIONS))}",
        )

    max_bytes = MAX_PRO_VIDEO_BYTES if current_user.plan_type == "pro" else MAX_FREE_VIDEO_BYTES
    video_id = f"vid_{uuid.uuid4().hex[:16]}"
    unique_name = f"{current_user.id}_{video_id}{ext}"
    saved_path = UPLOAD_DIR / unique_name

    total_bytes = 0
    try:
        with saved_path.open("wb") as buffer:
            while chunk := await file.read(1024 * 1024):
                total_bytes += len(chunk)
                if total_bytes > max_bytes:
                    raise HTTPException(
                        status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                        detail=f"Video exceeds max size ({max_bytes // (1024 * 1024)} MB) for your {current_user.plan_type} plan.",
                    )
                buffer.write(chunk)
    except HTTPException:
        if saved_path.exists():
            saved_path.unlink(missing_ok=True)
        raise
    except Exception:
        if saved_path.exists():
            saved_path.unlink(missing_ok=True)
        raise HTTPException(status_code=500, detail="Failed to store uploaded video")

    video = Video(
        video_id=video_id,
        user_id=current_user.id,
        filename=file.filename or "unknown",
        file_path=str(saved_path),
        file_size=total_bytes,
        mime_type=file.content_type or "video/mp4",
        status=VideoStatus.uploaded,
    )
    db.add(video)
    db.commit()
    db.refresh(video)

    return video.to_dict()


@app.get("/api/v1/videos", response_model=List[VideoUploadResponse])
def list_videos(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
):
    """List user's videos."""
    videos = (
        db.query(Video)
        .filter(Video.user_id == current_user.id)
        .order_by(desc(Video.created_at))
        .limit(limit)
        .offset(offset)
        .all()
    )
    return [v.to_dict() for v in videos]


@app.delete("/api/v1/videos/{video_id}")
def delete_video(
    video_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a video."""
    video = db.query(Video).filter(Video.video_id == video_id, Video.user_id == current_user.id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")

    # Delete file from disk
    file_path = Path(video.file_path)
    if file_path.exists():
        file_path.unlink(missing_ok=True)

    db.delete(video)
    db.commit()
    return {"status": "deleted", "video_id": video_id}


class DownloadTokenResponse(BaseModel):
    token: str


@app.get("/api/v1/videos/download-token", response_model=DownloadTokenResponse)
def get_download_token(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Generate a one-time download token."""
    # In production, store this in Redis with TTL
    token = secrets.token_urlsafe(32)
    # For simplicity, we'll just return a token and validate it on download
    # In production, you'd store: token -> {video_id, user_id, expires_at}
    return {"token": token}


@app.get("/api/v1/videos/{video_id}/download")
def download_video(
    video_id: str,
    token: str = Query(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Download a video file using a token."""
    # In production, validate token from Redis
    # For now, just verify ownership
    video = db.query(Video).filter(Video.video_id == video_id, Video.user_id == current_user.id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")

    file_path = Path(video.file_path)
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="Video file not found on disk")

    return FileResponse(
        path=file_path,
        filename=video.filename,
        media_type=video.mime_type,
    )


class ConvertRequest(BaseModel):
    format: str


@app.post("/api/v1/videos/{video_id}/convert")
def convert_video(
    video_id: str,
    payload: ConvertRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Queue video format conversion."""
    video = db.query(Video).filter(Video.video_id == video_id, Video.user_id == current_user.id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")

    allowed_formats = ["mp4", "mov", "avi", "webm", "mkv"]
    if payload.format.lower() not in allowed_formats:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported format '{payload.format}'. Allowed: {', '.join(allowed_formats)}",
        )

    # In production, queue this as a background job (Celery, RQ, etc.)
    # For now, return success immediately
    return {
        "status": "queued",
        "video_id": video_id,
        "target_format": payload.format,
        "message": f"Conversion to {payload.format} queued. This is a placeholder - implement with ffmpeg in production.",
    }


class StabilizeRequest(BaseModel):
    start_frame: int
    end_frame: int
    algorithm: str = "kalman"
    strength: float = 0.8


@app.post("/api/v1/videos/{video_id}/stabilize")
def stabilize_video(
    video_id: str,
    payload: StabilizeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Run stabilization on a video."""
    video = db.query(Video).filter(Video.video_id == video_id, Video.user_id == current_user.id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")

    # Check quota for free users
    if current_user.plan_type != "pro" and current_user.videos_used >= current_user.free_video_limit:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail={
                "code": "FREE_LIMIT_REACHED",
                "message": "Free trial limit of 5 videos reached. Upgrade to Pro for unlimited processing.",
                "videos_used": current_user.videos_used,
                "free_video_limit": current_user.free_video_limit,
            },
        )

    # Increment quota for free users
    if current_user.plan_type != "pro":
        stmt = (
            update(User)
            .where(
                User.id == current_user.id,
                User.plan_type == "free",
                User.videos_used < User.free_video_limit,
            )
            .values(videos_used=User.videos_used + 1)
        )
        result = db.execute(stmt)
        db.commit()
        if result.rowcount == 0:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail={
                    "code": "FREE_LIMIT_REACHED",
                    "message": "Free trial limit of 5 videos reached. Upgrade to Pro for unlimited processing.",
                },
            )
        db.refresh(current_user)

    # Update video status
    video.status = VideoStatus.processing
    db.commit()

    # In production, queue this as a background job
    # For now, run synchronously (will be slow)
    pipeline_result = run_ltous_pipeline(
        video_path=Path(video.file_path),
        algorithm=payload.algorithm,
        strength=payload.strength,
    )

    video.status = VideoStatus.completed
    db.commit()

    return {
        "status": "completed",
        "video_id": video_id,
        "pipeline_result": pipeline_result,
    }


# ==================== Analysis Endpoint ====================

@app.get("/api/v1/analysis/{video_id}")
def get_analysis(
    video_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get analysis data for a video."""
    video = db.query(Video).filter(Video.video_id == video_id, Video.user_id == current_user.id).first()
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")

    # In production, fetch real analysis data from database
    # For now, return mock data matching frontend expectations
    import random
    random.seed(hash(video_id) % 10000)

    frames = 600
    timeline = []
    for i in range(frames):
        frame = i
        base_jitter = 1.5 + random.uniform(-0.5, 0.5)
        base_displacement = 2.0 + random.uniform(-0.3, 0.3)
        timeline.append({
            "frame": frame,
            "jitter_before": round(base_jitter + random.uniform(-0.2, 0.2), 2),
            "jitter_after": round(base_jitter * 0.12 + random.uniform(-0.05, 0.05), 2),
            "displacement_before": round(base_displacement + random.uniform(-0.2, 0.2), 2),
            "displacement_after": round(base_displacement * 0.15 + random.uniform(-0.05, 0.05), 2),
        })

    detection_quality = [
        {"metric": "Precision", "before": 0.72, "after": 0.91},
        {"metric": "Recall", "before": 0.68, "after": 0.88},
        {"metric": "F1 Score", "before": 0.70, "after": 0.89},
        {"metric": "IoU", "before": 0.65, "after": 0.85},
    ]

    radar = [
        {"metric": "Stabilization", "before": 45, "after": 92},
        {"metric": "Detection", "before": 68, "after": 91},
        {"metric": "Tracking", "before": 62, "after": 88},
        {"metric": "Telemetry", "before": 55, "after": 85},
        {"metric": "Latency", "before": 70, "after": 78},
        {"metric": "Accuracy", "before": 65, "after": 90},
    ]

    summary = {
        "jitter_reduction_pct": 89,
        "frames_processed": frames,
        "processing_time_s": random.randint(45, 180),
        "anchors_set": random.randint(3, 12),
    }

    return {
        "video_id": video_id,
        "timeline": timeline,
        "detection_quality": detection_quality,
        "radar": radar,
        "summary": summary,
    }


# ==================== AI Query Endpoint ====================

class AIQueryRequest(BaseModel):
    query: str


@app.post("/api/v1/ai/query-video")
async def ai_query_video(
    payload: AIQueryRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Query video content with AI (SSE streaming)."""
    from fastapi.responses import StreamingResponse
    import json
    import asyncio

    async def generate():
        # Simulate AI processing with streaming
        steps = [
            "Analyzing video metadata...",
            "Processing telemetry data...",
            "Running object detection inference...",
            "Correlating tracking data...",
            "Generating insights...",
        ]
        newline = "\n"
        for i, step in enumerate(steps):
            await asyncio.sleep(0.5)
            yield f"data: {json.dumps({'content': step + newline, 'progress': (i + 1) * 20})}\n\n"

        # Final response
        final_response = f"""
Based on your query: "{payload.query}"

**Analysis Results:**
- Found 12 relevant segments matching your criteria
- Average confidence: 87%
- Time range: 00:15 - 03:42

**Key Findings:**
1. Target confidence drops below 80% at frames 245-267 (altitude peak)
2. Three anomaly events detected during high-wind segments
3. Tracking ID_07 shows intermittent occlusion at 01:23

**Recommendations:**
- Review frames 245-267 for stabilization artifacts
- Cross-reference with telemetry log for wind data
- Consider re-processing with higher IoU threshold
"""
        yield f"data: {json.dumps({'content': final_response, 'progress': 100})}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(generate(), media_type="text/event-stream")
