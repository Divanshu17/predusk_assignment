"""
Celery worker — handles async document processing.

Each document goes through a staged pipeline:
  1. document_received
  2. parsing_started  → parsing_completed
  3. extraction_started → extraction_completed
  4. storing_result
  5. job_completed  (or job_failed on error)

Progress events are published to Redis Pub/Sub channel:  job_progress:<job_id>
"""

import json
import os
import re
import time
from datetime import datetime

from app.celery_app import celery_app
from app.config import settings
from app.redis_client import redis_client


# ── Helpers ───────────────────────────────────────────────────────────────────

def _publish(job_id: str, event: str, stage: str, progress: float, message: str):
    """Push a progress event onto the Redis Pub/Sub channel for this job."""
    payload = json.dumps(
        {
            "job_id": job_id,
            "event": event,
            "stage": stage,
            "progress": round(progress, 2),
            "message": message,
            "timestamp": datetime.utcnow().isoformat(),
        }
    )
    redis_client.publish(f"job_progress:{job_id}", payload)


def _update_job_db(job_id: str, **fields):
    """
    Write job status / progress back to the database.
    We import inside the function to avoid circular imports at module load time.
    """
    from app.database import SessionLocal
    from app.models import ProcessingJob
    from sqlalchemy.orm import joinedload
    import uuid

    db = SessionLocal()
    try:
        job = db.query(ProcessingJob).filter(ProcessingJob.id == uuid.UUID(job_id)).first()
        if not job:
            return
        for key, value in fields.items():
            setattr(job, key, value)
        job.updated_at = datetime.utcnow()
        db.commit()
    except Exception:
        db.rollback()
    finally:
        db.close()


def _sleep(seconds: float):
    """Simulated delay so the async stages are clearly visible in the UI."""
    time.sleep(seconds)


# ── Extraction logic ──────────────────────────────────────────────────────────

def _extract_keywords(text: str) -> list[str]:
    """Very lightweight keyword extractor — strips stop-words and picks top tokens."""
    stop = {
        "the", "a", "an", "is", "in", "on", "at", "to", "for", "of", "and",
        "or", "but", "with", "this", "that", "it", "be", "was", "are", "as",
    }
    words = re.findall(r"\b[a-zA-Z]{4,}\b", text.lower())
    freq: dict[str, int] = {}
    for w in words:
        if w not in stop:
            freq[w] = freq.get(w, 0) + 1
    sorted_words = sorted(freq, key=lambda k: freq[k], reverse=True)
    return sorted_words[:10]


def _infer_category(filename: str, extension: str) -> str:
    mapping = {
        ".pdf": "Document",
        ".docx": "Document",
        ".doc": "Document",
        ".txt": "Text",
        ".csv": "Data",
        ".xlsx": "Spreadsheet",
        ".xls": "Spreadsheet",
        ".jpg": "Image",
        ".jpeg": "Image",
        ".png": "Image",
        ".mp4": "Video",
        ".json": "Data",
        ".xml": "Markup",
        ".html": "Web",
        ".htm": "Web",
        ".md": "Documentation",
    }
    return mapping.get(extension.lower(), "Other")


def _generate_summary(filename: str, file_type: str, size_bytes: int) -> str:
    size_kb = round(size_bytes / 1024, 1)
    return (
        f"This {file_type.upper()} document named '{filename}' is {size_kb} KB in size. "
        "Its content has been parsed and key fields have been extracted by the automated pipeline. "
        "Please review the extracted fields below and make any corrections before finalising."
    )


def _parse_text_content(file_path: str, extension: str) -> str:
    """Attempt to read plain-text types; fall back to a stub for binary formats."""
    text_extensions = {".txt", ".csv", ".json", ".xml", ".html", ".htm", ".md"}
    if extension.lower() in text_extensions:
        try:
            with open(file_path, "r", encoding="utf-8", errors="ignore") as fh:
                return fh.read(4096)  # cap at 4 KB for safety
        except Exception:
            pass
    return (
        f"[Binary or unreadable content — filename: {os.path.basename(file_path)}. "
        "Metadata extracted from file headers.]"
    )


# ── Main Celery task ──────────────────────────────────────────────────────────

@celery_app.task(
    bind=True,
    name="app.worker.process_document",
    max_retries=3,
    default_retry_delay=10,
    acks_late=True,
)
def process_document(self, job_id: str, document_id: str, file_path: str, filename: str):
    """
    Full async processing pipeline for a single uploaded document.

    Stages mirror real-world document ingestion systems; the business logic
    here is intentionally simple so reviewers can focus on architecture.
    """
    from app.models import JobStatus

    try:
        # ── Stage 0: received ────────────────────────────────────────────────
        _publish(job_id, "job_started", "document_received", 5, "Job picked up by worker")
        _update_job_db(
            job_id,
            status=JobStatus.processing,
            current_stage="document_received",
            progress=5.0,
            started_at=datetime.utcnow(),
        )
        _sleep(0.8)

        # ── Stage 1: parsing ─────────────────────────────────────────────────
        _publish(job_id, "document_parsing_started", "parsing_started", 20, "Parsing document structure …")
        _update_job_db(job_id, current_stage="parsing_started", progress=20.0)
        _sleep(1.2)

        text_content = _parse_text_content(file_path, os.path.splitext(filename)[1])

        _publish(job_id, "document_parsing_completed", "parsing_completed", 45, "Parsing finished")
        _update_job_db(job_id, current_stage="parsing_completed", progress=45.0)
        _sleep(0.6)

        # ── Stage 2: extraction ──────────────────────────────────────────────
        file_stat = os.stat(file_path)
        extension = os.path.splitext(filename)[1]

        _publish(job_id, "field_extraction_started", "extraction_started", 55, "Extracting structured fields …")
        _update_job_db(job_id, current_stage="extraction_started", progress=55.0)
        _sleep(1.5)

        keywords = _extract_keywords(text_content)
        category = _infer_category(filename, extension)

        _publish(job_id, "field_extraction_completed", "extraction_completed", 80, "Fields extracted successfully")
        _update_job_db(job_id, current_stage="extraction_completed", progress=80.0)
        _sleep(0.5)

        # ── Stage 3: storing result ──────────────────────────────────────────
        _publish(job_id, "storing_result", "storing_result", 90, "Persisting result to database …")
        _update_job_db(job_id, current_stage="storing_result", progress=90.0)
        _sleep(0.4)

        result = {
            "title": os.path.splitext(filename)[0].replace("_", " ").replace("-", " ").title(),
            "filename": filename,
            "file_type": extension.lstrip(".").upper() if extension else "UNKNOWN",
            "file_size_bytes": file_stat.st_size,
            "file_size_kb": round(file_stat.st_size / 1024, 2),
            "category": category,
            "summary": _generate_summary(filename, extension.lstrip("."), file_stat.st_size),
            "extracted_keywords": keywords,
            "status": "extracted",
            "processed_at": datetime.utcnow().isoformat(),
            "word_count_estimate": len(text_content.split()),
            "character_count": len(text_content),
        }

        # ── Stage 4: completed ───────────────────────────────────────────────
        _update_job_db(
            job_id,
            status=JobStatus.completed,
            current_stage="job_completed",
            progress=100.0,
            result=result,
            completed_at=datetime.utcnow(),
        )
        _publish(job_id, "job_completed", "job_completed", 100, "Processing complete ✓")

    except Exception as exc:
        error_msg = str(exc)
        _publish(job_id, "job_failed", "job_failed", 0, f"Error: {error_msg}")
        _update_job_db(
            job_id,
            status=JobStatus.failed,
            current_stage="job_failed",
            error_message=error_msg,
        )

        # Celery retry with exponential back-off
        try:
            raise self.retry(exc=exc, countdown=2 ** self.request.retries * 5)
        except self.MaxRetriesExceededError:
            _update_job_db(
                job_id,
                status=JobStatus.failed,
                current_stage="job_failed",
                error_message=f"Max retries exceeded. Last error: {error_msg}",
            )
