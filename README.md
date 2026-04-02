# DocFlow — Async Document Processing Workflow System

A production-style full-stack application where users upload documents that are processed asynchronously through a multi-stage Celery pipeline, with live progress tracking via Redis Pub/Sub + Server-Sent Events.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                      Browser (React + TS)                    │
│  Upload Page │ Dashboard │ Job Detail (SSE live progress)    │
└──────────────────────┬──────────────────────────────────────┘
                       │ HTTP / SSE
┌──────────────────────▼──────────────────────────────────────┐
│                  FastAPI Application                         │
│  /api/v1/upload  │ /api/v1/jobs  │ /api/v1/progress/{id}   │
│  /api/v1/jobs/{id}/retry │ review │ finalize │ export       │
│                  Service Layer                               │
└──────────┬───────────────────────────────────┬──────────────┘
           │ SQLAlchemy ORM                    │ Celery .apply_async()
┌──────────▼──────────┐              ┌─────────▼──────────────┐
│     PostgreSQL       │              │    Redis (broker)       │
│  documents           │              │    Celery task queue    │
│  processing_jobs     │              │    Pub/Sub channels     │
└─────────────────────┘              └─────────┬──────────────┘
                                               │ consume task
                                    ┌──────────▼──────────────┐
                                    │     Celery Worker        │
                                    │  process_document task   │
                                    │  Stages:                 │
                                    │  1. document_received    │
                                    │  2. parsing_started      │
                                    │  3. parsing_completed    │
                                    │  4. extraction_started   │
                                    │  5. extraction_completed │
                                    │  6. storing_result       │
                                    │  7. job_completed/failed │
                                    │  → publishes to Redis    │
                                    │    Pub/Sub per stage     │
                                    └──────────────────────────┘
```

### Key Design Decisions

| Concern | Choice | Reason |
|---|---|---|
| Async transport | Server-Sent Events (SSE) | Simpler than WebSockets for unidirectional server→client streaming; works through proxies |
| Message broker | Redis | Doubles as Pub/Sub channel so no extra broker needed |
| Result backend | Redis (separate DB index) | Fast key-value store for Celery task state |
| ORM | SQLAlchemy (sync) | Mature, well-understood; async not needed since API layer is behind Uvicorn workers |
| File storage | Local disk (`uploads/`) | Simple default; abstracted behind `settings.UPLOAD_DIR` for easy swap to S3/GCS |
| Retry strategy | Celery `max_retries=3`, exponential back-off | Automatic retry with state reset; frontend supports manual retry too |

---

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, React Router v6, Axios, react-dropzone, react-hot-toast |
| Backend | Python 3.12, FastAPI, Uvicorn |
| Database | PostgreSQL 16 (SQLAlchemy ORM) |
| Queue / Broker | Celery 5 + Redis 7 |
| Progress streaming | Redis Pub/Sub → FastAPI SSE endpoint |
| Containerization | Docker, Docker Compose |
| Worker monitoring | Celery Flower |

---

## Project Structure

```
preduskAssignment/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py          # FastAPI app, CORS, routing
│   │   ├── config.py        # Settings via pydantic-settings
│   │   ├── database.py      # SQLAlchemy engine + session
│   │   ├── models.py        # Document, ProcessingJob ORM models
│   │   ├── schemas.py       # Pydantic request/response DTOs
│   │   ├── celery_app.py    # Celery factory
│   │   ├── worker.py        # Celery task + processing pipeline
│   │   ├── redis_client.py  # Shared Redis client
│   │   ├── routers/
│   │   │   ├── documents.py # Upload, list, detail, retry, review, finalize, export
│   │   │   └── progress.py  # SSE streaming endpoint
│   │   └── services/
│   │       └── document_service.py  # Business logic layer
│   ├── init_db.py
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── api/client.ts    # Axios API methods
│   │   ├── types/index.ts   # TypeScript type definitions
│   │   ├── components/
│   │   │   ├── Navbar.tsx
│   │   │   ├── StatusBadge.tsx
│   │   │   ├── ProgressBar.tsx
│   │   │   └── LiveProgress.tsx  # SSE consumer + timeline
│   │   ├── pages/
│   │   │   ├── DashboardPage.tsx
│   │   │   ├── UploadPage.tsx
│   │   │   └── JobDetailPage.tsx
│   │   ├── App.tsx
│   │   ├── index.tsx
│   │   └── index.css
│   ├── package.json
│   ├── tsconfig.json
│   ├── Dockerfile
│   └── nginx.conf
└── docker-compose.yml
```

---

## Prerequisites

- **Node.js** 20+
- **Python** 3.12+
- **PostgreSQL** 16 running locally (or via Docker)
- **Redis** 7 running locally (or via Docker)

---

## Local Development Setup (without Docker)

### 1. PostgreSQL

```bash
# Create the database
psql -U postgres -c "CREATE DATABASE docflow;"
```

### 2. Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # Linux/Mac

# Install dependencies
pip install -r requirements.txt

# Configure environment
copy .env.example .env
# Edit .env if your Postgres credentials differ

# Start FastAPI
uvicorn app.main:app --reload --port 8000
```

### 3. Celery Worker (separate terminal)

```bash
cd backend
venv\Scripts\activate

celery -A app.celery_app worker --loglevel=info -Q documents --concurrency=4 --pool=solo
# Note: --pool=solo is required on Windows
```

### 4. Frontend

```bash
cd frontend
npm install
npm start       # Starts on http://localhost:3000
```

---

## Docker Compose (quickest start)

```bash
# Build and start all services
docker compose up --build

# Services available:
#   Frontend  → http://localhost:3000
#   API       → http://localhost:8000
#   API Docs  → http://localhost:8000/docs
#   Flower    → http://localhost:5555
```

---

## API Endpoints

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/v1/upload` | Upload one or more documents |
| `GET` | `/api/v1/jobs` | List all jobs (search, filter, sort, paginate) |
| `GET` | `/api/v1/jobs/{id}` | Get job + document details |
| `GET` | `/api/v1/progress/{id}` | SSE stream for live progress |
| `POST` | `/api/v1/jobs/{id}/retry` | Retry a failed job |
| `PUT` | `/api/v1/jobs/{id}/review` | Save edited result |
| `POST` | `/api/v1/jobs/{id}/finalize` | Finalize (lock) a completed job |
| `GET` | `/api/v1/jobs/{id}/export/json` | Download finalized result as JSON |
| `GET` | `/api/v1/jobs/{id}/export/csv` | Download finalized result as CSV |
| `GET` | `/api/v1/export/bulk/csv` | Bulk CSV export of all finalized jobs |
| `GET` | `/health` | Health check |

Full interactive docs: `http://localhost:8000/docs`

---

## Document Processing Stages

```
job_queued → document_received → parsing_started → parsing_completed
→ extraction_started → extraction_completed → storing_result → job_completed
                                                              ↘ job_failed (→ retry)
```

Each stage publishes a progress event to Redis channel `job_progress:<job_id>`.  
The FastAPI SSE endpoint subscribes and forwards events to the browser in real time.

---

## Assumptions & Tradeoffs

- **Processing logic is simulated** — the assignment explicitly states this is acceptable. Real OCR/NLP could replace the extraction step without changing the architecture.
- **Local file storage** — files are stored in `uploads/`. The path is abstracted via `settings.UPLOAD_DIR` so swapping to S3 requires one service change.
- **Synchronous SQLAlchemy** — the API handles enough concurrency via Uvicorn's thread pool. An async ORM (sqlalchemy[asyncio]) can be swapped in if needed.
- **SSE over WebSockets** — SSE is simpler and sufficient for unidirectional server→client streaming.
- **No auth implemented** — would add JWT middleware as a router dependency in `main.py`.
- **Windows Celery requirement** — Celery requires `--pool=solo` on Windows due to missing `fork`.

---

## Limitations

- No authentication / authorization
- File previews not implemented (raw download only)
- Cancellation of in-progress jobs not supported
- Large file handling is not chunked (50 MB max enforced)

---

## Sample Files for Testing

Place any of the following in the upload dialog:
- Any `.txt`, `.csv`, `.json`, `.xml`, `.md` file (text will be parsed)
- Any `.pdf`, `.docx`, `.png`, `.jpg` (metadata extracted; binary content mocked)

Sample exported outputs are created after finalization via the Export buttons.

---

## AI Tool Usage

Cursor AI was used to assist with boilerplate scaffolding and type annotation suggestions. All architecture decisions, system design, and business logic were authored manually.
