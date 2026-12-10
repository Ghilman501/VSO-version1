import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from database import Base, get_db
from models import User, Video, VideoStatus
from auth import hash_password, verify_password, create_access_token, get_current_user
from main import app
from fastapi.testclient import TestClient


# Test database
SQLALCHEMY_DATABASE_URL = "sqlite:///./test.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db
client = TestClient(app)


@pytest.fixture(scope="function")
def db_session():
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    yield db
    db.close()
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def test_user(db_session):
    user = User(
        email="test@example.com",
        name="Test User",
        password_hash=hash_password("password123"),
        auth_provider="email",
        plan_type="free",
        videos_used=0,
        free_video_limit=5,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture
def auth_headers(test_user):
    token = create_access_token(test_user.id, test_user.email)
    return {"Authorization": f"Bearer {token}"}


class TestAuth:
    def test_hash_password(self):
        password = "testpassword123"
        hashed = hash_password(password)
        assert hashed != password
        assert verify_password(password, hashed)
        assert not verify_password("wrongpassword", hashed)

    def test_create_access_token(self, test_user):
        token = create_access_token(test_user.id, test_user.email)
        assert isinstance(token, str)
        assert len(token) > 0

    def test_register(self):
        response = client.post(
            "/api/v1/auth/register",
            json={"email": "newuser@example.com", "password": "password123", "name": "New User"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "user" in data
        assert "access_token" in data
        assert data["user"]["email"] == "newuser@example.com"

    def test_register_duplicate_email(self, test_user):
        response = client.post(
            "/api/v1/auth/register",
            json={"email": test_user.email, "password": "password123", "name": "Another User"}
        )
        assert response.status_code == 400
        assert "already registered" in response.json()["detail"].lower()

    def test_login(self, test_user):
        response = client.post(
            "/api/v1/auth/login",
            json={"email": test_user.email, "password": "password123"}
        )
        assert response.status_code == 200
        data = response.json()
        assert "user" in data
        assert "access_token" in data

    def test_login_wrong_password(self, test_user):
        response = client.post(
            "/api/v1/auth/login",
            json={"email": test_user.email, "password": "wrongpassword"}
        )
        assert response.status_code == 401

    def test_get_me(self, test_user, auth_headers):
        response = client.get("/api/v1/auth/me", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert data["user"]["email"] == test_user.email

    def test_get_me_unauthorized(self):
        response = client.get("/api/v1/auth/me")
        assert response.status_code == 401


class TestVideos:
    def test_upload_video(self, test_user, auth_headers):
        # Create a dummy video file
        video_content = b"fake video content"
        files = {"file": ("test.mp4", video_content, "video/mp4")}
        response = client.post(
            "/api/v1/videos/upload",
            files=files,
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        assert data["filename"] == "test.mp4"
        assert data["status"] == "uploaded"

    def test_list_videos(self, test_user, auth_headers):
        # First upload a video
        video_content = b"fake video content"
        files = {"file": ("test.mp4", video_content, "video/mp4")}
        client.post("/api/v1/videos/upload", files=files, headers=auth_headers)

        response = client.get("/api/v1/videos", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert isinstance(data, list)
        assert len(data) == 1

    def test_delete_video(self, test_user, auth_headers):
        # Upload a video
        video_content = b"fake video content"
        files = {"file": ("test.mp4", video_content, "video/mp4")}
        upload_response = client.post("/api/v1/videos/upload", files=files, headers=auth_headers)
        video_id = upload_response.json()["video_id"]

        # Delete it
        response = client.delete(f"/api/v1/videos/{video_id}", headers=auth_headers)
        assert response.status_code == 200

        # Verify it's gone
        list_response = client.get("/api/v1/videos", headers=auth_headers)
        assert len(list_response.json()) == 0


class TestPipeline:
    def test_process_pipeline_free_user_quota(self, test_user, auth_headers):
        video_content = b"fake video content"
        files = {"file": ("test.mp4", video_content, "video/mp4")}
        response = client.post(
            "/api/v1/pipeline/process",
            files=files,
            headers=auth_headers
        )
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "processing_started"

    def test_process_pipeline_quota_exceeded(self, test_user, db_session, auth_headers):
        # Set user to quota limit
        test_user.videos_used = 5
        db_session.commit()

        video_content = b"fake video content"
        files = {"file": ("test.mp4", video_content, "video/mp4")}
        response = client.post(
            "/api/v1/pipeline/process",
            files=files,
            headers=auth_headers
        )
        assert response.status_code == 403
        data = response.json()
        assert data["detail"]["code"] == "FREE_LIMIT_REACHED"


class TestUpgrade:
    def test_upgrade_to_pro(self, test_user, auth_headers, db_session):
        response = client.post("/api/v1/billing/upgrade-pro", headers=auth_headers)
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "upgraded"
        assert data["user"]["plan_type"] == "pro"


if __name__ == "__main__":
    pytest.main([__file__, "-v"])