# LTOUS Video Analytics Platform

A full-stack video analytics platform for CanSat missions and aerial telemetry. Built with FastAPI (Python) backend and React (TypeScript) frontend.

## Features

- **Video Stabilization**: Kalman Filter, Optical Flow, and DIS (Digital Image Stabilization) algorithms
- **Object Detection & Tracking**: YOLOv8 detection with BoT-SORT multi-object tracking
- **Telemetry Analysis**: Frame displacement, jitter reduction, detection quality metrics
- **AI Video Query**: Natural language querying of video content
- **User Authentication**: Email/password and Google OAuth2 with JWT tokens
- **Subscription Tiers**: Free (5 videos) and Pro (unlimited) plans

## Tech Stack

### Backend
- **FastAPI** - Modern Python web framework
- **SQLAlchemy 2.0** - ORM with PostgreSQL/SQLite support
- **Alembic** - Database migrations
- **Pydantic** - Data validation
- **python-jose** - JWT authentication
- **passlib/bcrypt** - Password hashing
- **google-auth** - Google OAuth2 verification

### Frontend
- **React 18** - UI library
- **React Router v7** - Routing
- **TanStack Query** - Server state management
- **Tailwind CSS** - Styling
- **Radix UI** - Accessible component primitives
- **Recharts** - Data visualization
- **Sonner** - Toast notifications
- **Phosphor Icons** - Icon set

## Project Structure

```
app-main/
├── backend/
│   ├── alembic/              # Database migrations
│   ├── auth.py               # Authentication logic
│   ├── database.py           # Database configuration
│   ├── main.py               # FastAPI application & endpoints
│   ├── models.py             # SQLAlchemy models
│   ├── pipeline_service.py   # Video processing pipeline
│   ├── requirements.txt      # Python dependencies
│   ├── .env                  # Environment variables (create from .env.example)
│   └── uploads/              # Video upload directory
├── frontend/
│   ├── public/               # Static assets
│   ├── src/
│   │   ├── components/       # React components
│   │   │   ├── ui/           # Radix UI primitives
│   │   │   ├── ProtectedRoute.js
│   │   │   └── UpgradeProModal.js
│   │   ├── context/
│   │   │   └── AuthContext.js
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── pages/
│   │   │   ├── Landing.js
│   │   │   ├── Dashboard.js
│   │   │   ├── AIQuery.js
│   │   │   ├── StreamManager.js
│   │   │   ├── StabilizeOnly.js
│   │   │   ├── Analysis.js
│   │   │   └── Pricing.js
│   │   ├── App.js
│   │   ├── index.js
│   │   ├── index.css
│   │   └── App.css
│   ├── package.json
│   ├── tailwind.config.js
│   ├── craco.config.js
│   ├── .env                  # Environment variables
│   └── vercel.json
├── vercel.json               # Root Vercel config
└── README.md
```

## Quick Start

### Prerequisites
- Python 3.11+
- Node.js 18+
- Yarn or npm

### Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Copy environment file and configure
cp .env.example .env
# Edit .env with your settings (JWT_SECRET_KEY, GOOGLE_CLIENT_ID, etc.)

# Run database migrations
alembic upgrade head

# Start development server
uvicorn main:app --reload --port 8000
```

Backend runs at `http://localhost:8000`
API docs at `http://localhost:8000/docs`

### Frontend Setup

```bash
cd frontend

# Install dependencies
yarn install  # or npm install

# Copy environment file
cp .env.example .env  # Create .env with REACT_APP_BACKEND_URL=http://localhost:8000

# Start development server
yarn start  # or npm start
```

Frontend runs at `http://localhost:3000`

## Environment Variables

### Backend (.env)

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | Database connection string | `sqlite:///./ltous.db` |
| `JWT_SECRET_KEY` | **Required** Secret for JWT signing | - |
| `GOOGLE_CLIENT_ID` | Google OAuth2 Client ID | (empty) |
| `FRONTEND_ORIGIN` | CORS allowed origins | `http://localhost:3000,http://localhost:5173` |
| `COOKIE_SECURE` | Secure cookies (HTTPS) | `false` |
| `COOKIE_SAMESITE` | Cookie SameSite policy | `lax` |
| `UPLOAD_DIR` | Video upload directory | `./uploads` |
| `MAX_FREE_VIDEO_MB` | Max video size for free tier | `50` |
| `MAX_PRO_VIDEO_MB` | Max video size for pro tier | `500` |

### Frontend (.env)

| Variable | Description | Default |
|----------|-------------|---------|
| `REACT_APP_BACKEND_URL` | Backend API base URL | `http://localhost:8000` |

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login with email/password
- `POST /api/v1/auth/google` - Google OAuth2 login
- `GET /api/v1/auth/me` - Get current user
- `POST /api/v1/auth/logout` - Logout

### Videos
- `POST /api/v1/videos/upload` - Upload video
- `GET /api/v1/videos` - List user's videos
- `DELETE /api/v1/videos/{video_id}` - Delete video
- `GET /api/v1/videos/download-token` - Get download token
- `GET /api/v1/videos/{video_id}/download` - Download video
- `POST /api/v1/videos/{video_id}/convert` - Convert video format
- `POST /api/v1/videos/{video_id}/stabilize` - Run stabilization

### Pipeline
- `POST /api/v1/pipeline/process` - Process video (upload + stabilize + detect + track)

### Analysis
- `GET /api/v1/analysis/{video_id}` - Get analysis data

### AI Query
- `POST /api/v1/ai/query-video` - Query video with natural language (SSE)

### Billing
- `POST /api/v1/billing/upgrade-pro` - Upgrade to Pro plan

## Database Migrations

```bash
cd backend

# Create new migration
alembic revision --autogenerate -m "description"

# Apply migrations
alembic upgrade head

# Rollback
alembic downgrade -1
```

## Deployment

### Vercel (Frontend)
1. Connect GitHub repository to Vercel
2. Set `REACT_APP_BACKEND_URL` to your backend URL
3. Deploy

### Backend Options
- **Railway/Render/Fly.io**: Deploy FastAPI with PostgreSQL
- **Docker**: Use provided Dockerfile (create one)
- **Vercel**: Use vercel.json with Python runtime

### Database
- **Production**: Use PostgreSQL (Neon, Supabase, Railway, etc.)
- Update `DATABASE_URL` in backend .env
- Run `alembic upgrade head` after deployment

## Implementing the Video Pipeline

The `pipeline_service.py` contains a structured placeholder. To implement the real pipeline:

1. **Install dependencies**:
   ```bash
   pip install opencv-python ultralytics supervision filterpy
   ```

2. **Implement stabilization** in `stabilize_kalman()`, `stabilize_optical_flow()`, `stabilize_dis()`

3. **Implement detection** using `ultralytics.YOLO`

4. **Implement tracking** using BoT-SORT (via supervision or custom)

5. **Implement metrics computation** in `compute_metrics()`

## Testing

```bash
# Backend tests
cd backend
pytest tests/

# Frontend tests
cd frontend
yarn test
```

## License

MIT License - see LICENSE file for details.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## Support

For issues and questions, please open a GitHub issue.