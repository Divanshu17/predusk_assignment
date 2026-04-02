"""
Service layer — business logic lives here, not in the route handlers.
"""

import os
import uuid
import shutil
from datetime import datetime
from typing import List, Optional, Tuple
from uuid import UUID

from fastapi import UploadFile
from sqlalchemy.orm import Session, joinedload

from app.config import settings
from app.models import Document, ProcessingJob, JobStatus
from app.schemas import JobOut, JobListItem


# ── Upload service ────────────────────────────────────────────────────────────

async def save_upload_and_create_job(
    file: UploadFile,
    db: Session,
) -> ProcessingJob:
    """Persist a file to disk and create initial DB records."""

    file_id = uuid.uuid4()
    extension = os.path.splitext(file.filename or "unknown")[1]
    stored_name = f"{file_id}{extension}"
    dest_path = os.path.join(settings.UPLOAD_DIR, stored_name)

    # Write file
    with open(dest_path, "wb") as out:
        shutil.copyfileobj(file.file, out)

    file_size = os.path.getsize(dest_path)

    # Persist document row
    doc = Document(
        id=file_id,
        filename=stored_name,
        original_filename=file.filename or "unknown",
        file_type=extension.lstrip(".").upper() or "UNKNOWN",
        file_size=file_size,
        file_path=dest_path,
    )
    db.add(doc)
    db.flush()  # get the ID without full commit

    # Persist job row (queued state)
    job = ProcessingJob(
        document_id=file_id,
        status=JobStatus.queued,
        current_stage="job_queued",
        progress=0.0,
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    db.refresh(doc)
    job.document  # eager load for the response

    return job


# ── Queue service ─────────────────────────────────────────────────────────────

def dispatch_processing_task(job: ProcessingJob, db: Session):
    """Send the Celery task and store the task ID on the job record."""
    from app.worker import process_document

    task = process_document.apply_async(
        kwargs={
            "job_id": str(job.id),
            "document_id": str(job.document_id),
            "file_path": job.document.file_path,
            "filename": job.document.original_filename,
        },
        queue="documents",
    )

    job.celery_task_id = task.id
    db.commit()


# ── List / filter service ─────────────────────────────────────────────────────

def list_jobs(
    db: Session,
    status: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "created_at",
    sort_dir: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> Tuple[List[ProcessingJob], int]:
    query = (
        db.query(ProcessingJob)
        .join(ProcessingJob.document)
        .options(joinedload(ProcessingJob.document))
    )

    if status:
        try:
            query = query.filter(ProcessingJob.status == JobStatus(status))
        except ValueError:
            pass

    if search:
        query = query.filter(
            Document.original_filename.ilike(f"%{search}%")
        )

    # Sorting
    sort_column = getattr(ProcessingJob, sort_by, ProcessingJob.created_at)
    if sort_dir == "asc":
        query = query.order_by(sort_column.asc())
    else:
        query = query.order_by(sort_column.desc())

    total = query.count()
    items = query.offset((page - 1) * page_size).limit(page_size).all()
    return items, total


# ── Detail service ────────────────────────────────────────────────────────────

def get_job_detail(job_id: UUID, db: Session) -> Optional[ProcessingJob]:
    return (
        db.query(ProcessingJob)
        .options(joinedload(ProcessingJob.document))
        .filter(ProcessingJob.id == job_id)
        .first()
    )


# ── Retry service ─────────────────────────────────────────────────────────────

def retry_job(job: ProcessingJob, db: Session) -> ProcessingJob:
    """Reset job state and re-dispatch the Celery task."""
    job.status = JobStatus.queued
    job.current_stage = "job_queued"
    job.progress = 0.0
    job.error_message = None
    job.retry_count += 1
    job.started_at = None
    job.completed_at = None
    job.celery_task_id = None
    db.commit()
    db.refresh(job)

    dispatch_processing_task(job, db)
    return job


# ── Review / finalize service ─────────────────────────────────────────────────

def update_reviewed_result(
    job: ProcessingJob,
    reviewed_result: dict,
    db: Session,
) -> ProcessingJob:
    job.reviewed_result = reviewed_result
    job.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(job)
    return job


def finalize_job(job: ProcessingJob, reviewed_result: Optional[dict], db: Session) -> ProcessingJob:
    if reviewed_result:
        job.reviewed_result = reviewed_result
    job.is_finalized = 1
    job.status = JobStatus.finalized
    job.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(job)
    return job
