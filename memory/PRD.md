# VSO - Video Stabilization & Object Tracking Platform

## Original Problem Statement
4-screen UI flow for a high-altitude video analytics and stabilization platform tailored for an engineering Final Year Project (FYP). Dark-mode aesthetic (#121212) with neon accent palette (Neon Cyan, Bright Magenta, Lime Green).

## User Choices
- Implementation: Interactive UI prototype with simulated/demo analytics
- AI: OpenAI GPT-5.2 with vision capabilities + mock detection
- Features: Video upload + stabilization + object tracking
- Auth: Simple JWT-based authentication
- Live Stream: Deferred

## Architecture

### Backend (FastAPI + MongoDB)
- JWT auth with bcrypt hashing, httpOnly cookies
- Video upload endpoint with file storage
- Mock telemetry/detection/chart data endpoints (simulated for demo)
- OpenAI GPT-5.2 streaming via emergentintegrations
- Admin auto-seeding on startup

### Frontend (React + Tailwind + Shadcn)
- Dark theme with Chivo / IBM Plex Sans / JetBrains Mono fonts
- Phosphor icons for technical aesthetic
- Recharts for analytics visualizations
- 4 main screens: Landing, Dashboard, Telemetry Modal, AI Query

## Implementation Status (Feb 2026)

### Completed
- [x] Screen 1: Landing page with hero, gradient CTA, video preview with crosshairs/tracking overlay, About Us footer, header auth buttons
- [x] JWT Authentication (register/login/logout/me) with cookie sessions
- [x] Screen 2: Dashboard with sidebar nav (8 icons), video upload, bounding box overlay, stabilization controls (Kalman, Optical Flow toggles, DIS slider), detection controls (confidence/IoU sliders)
- [x] Screen 3: Telemetry modal with Recharts (Line chart for jitter, Bar chart for detections) and 6-metric grid (altitude, velocity, roll, pitch, yaw, frame drop)
- [x] Screen 4: AI Query page with magenta-cyan gradient hero card and streaming OpenAI GPT-5.2 responses
- [x] Protected routes with AuthContext

### Test Credentials
- Admin: admin@videoanalytics.com / admin123

### Mocked Components (for demo)
- Telemetry data (random simulated values)
- YOLOv8 detection bounding boxes (overlay only)
- Stabilization metrics (chart data)

## Prioritized Backlog

### P1 - Polish
- Real video frame analysis with OpenAI vision (extract frames + analyze)
- Persistent telemetry storage per video
- Export Processed Data implementation (CSV/JSON)
- Video playback controls (Play/Pause/scrub)

### P2 - Features
- Live stream integration
- Real YOLOv8 model deployment
- Real Kalman/Optical Flow stabilization (Python OpenCV)
- Multi-user video sharing
- Mission history dashboard
