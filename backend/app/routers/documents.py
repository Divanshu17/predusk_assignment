"""
Document / Job API routes.
"""

import csv
import io
import json
from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import JobStatus, ProcessingJob
from app.schemas import (
    FinalizeIn,
    JobListResponse,
    JobOut,
    ReviewedResultIn,
    UploadResponse,
)
from app.services.document_service import (
    dispatch_processing_task,
    finalize_job,
    get_job_detail,
    list_jobs,
    retry_job,
    save_upload_and_create_job,
    update_reviewed_result,
)

router = APIRouter(prefix="/api/v1", tags=["documents"])

ALLOWED_EXTENSIONS = {
    ".pdf", ".txt", ".docx", ".doc", ".csv", ".xlsx",
    ".xls", ".json", ".xml", ".html", ".htm", ".md", ".png", ".jpg", ".jpeg",
}


# ── Upload ─────────────────────────────────────────────────────────────────────

@router.post("/upload", response_model=UploadResponse, status_code=status.HTTP_202_ACCEPTED)
async def upload_documents(
    files: List[UploadFile] = File(...),
    db: Session = Depends(get_db),
):
    """Accept one or more files, persist them, and enqueue processing jobs."""
    if not files:
        raise HTTPException(status_code=400, detail="No files provided")

    created_jobs: List[JobOut] = []
    for file in files:
        import os as _os
        ext = _os.path.splitext(file.filename or "")[1].lower()
        if ext not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail=f"File type '{ext}' is not supported. Allowed: {sorted(ALLOWED_EXTENSIONS)}",
            )

        job = await save_upload_and_create_job(file, db)
        dispatch_processing_task(job, db)
        db.refresh(job)
        db.refresh(job.document)
        created_jobs.append(JobOut.model_validate(job))

    return UploadResponse(message=f"{len(created_jobs)} job(s) queued", jobs=created_jobs)


# ── List / Dashboard ───────────────────────────────────────────────────────────

@router.get("/jobs", response_model=JobListResponse)
def get_jobs(
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    sort_by: str = Query("created_at"),
    sort_dir: str = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """List all jobs with search, filter, sort, and pagination."""
    items, total = list_jobs(
        db=db,
        status=status,
        search=search,
        sort_by=sort_by,
        sort_dir=sort_dir,
        page=page,
        page_size=page_size,
    )
    from app.schemas import JobListItem
    return JobListResponse(
        items=[JobListItem.model_validate(j) for j in items],
        total=total,
        page=page,
        page_size=page_size,
    )


# ── Detail ─────────────────────────────────────────────────────────────────────

@router.get("/jobs/{job_id}", response_model=JobOut)
def get_job(job_id: UUID, db: Session = Depends(get_db)):
    """Fetch full details for a single job including processed result."""
    job = get_job_detail(job_id, db)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return JobOut.model_validate(job)


# ── Retry ──────────────────────────────────────────────────────────────────────

@router.post("/jobs/{job_id}/retry", response_model=JobOut)
def retry_failed_job(job_id: UUID, db: Session = Depends(get_db)):
    """Retry a failed job. Resets state and re-queues the Celery task."""
    job = get_job_detail(job_id, db)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if job.status not in (JobStatus.failed,):
        raise HTTPException(status_code=400, detail="Only failed jobs can be retried")
    updated = retry_job(job, db)
    return JobOut.model_validate(updated)


# ── Review / Update ────────────────────────────────────────────────────────────

@router.put("/jobs/{job_id}/review", response_model=JobOut)
def update_review(job_id: UUID, body: ReviewedResultIn, db: Session = Depends(get_db)):
    """Save the reviewer's edits to the extracted result."""
    job = get_job_detail(job_id, db)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if job.status not in (JobStatus.completed, JobStatus.finalized):
        raise HTTPException(status_code=400, detail="Job is not yet completed")
    updated = update_reviewed_result(job, body.reviewed_result, db)
    return JobOut.model_validate(updated)


# ── Finalize ───────────────────────────────────────────────────────────────────

@router.post("/jobs/{job_id}/finalize", response_model=JobOut)
def finalize(job_id: UUID, body: FinalizeIn, db: Session = Depends(get_db)):
    """Mark a job as finalized (locks the reviewed result)."""
    job = get_job_detail(job_id, db)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if job.status not in (JobStatus.completed, JobStatus.finalized):
        raise HTTPException(status_code=400, detail="Only completed jobs can be finalized")
    updated = finalize_job(job, body.reviewed_result, db)
    return JobOut.model_validate(updated)


# ── Export ─────────────────────────────────────────────────────────────────────

@router.get("/jobs/{job_id}/export/json")
def export_json(job_id: UUID, db: Session = Depends(get_db)):
    """Download the finalized result as a JSON file."""
    job = get_job_detail(job_id, db)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if not job.is_finalized:
        raise HTTPException(status_code=400, detail="Job has not been finalized yet")

    payload = job.reviewed_result or job.result or {}
    filename = (job.document.original_filename if job.document else f"job_{job_id}") + ".json"
    content = json.dumps(payload, indent=2, default=str)
    return StreamingResponse(
        io.BytesIO(content.encode()),
        media_type="application/json",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/jobs/{job_id}/export/csv")
def export_csv(job_id: UUID, db: Session = Depends(get_db)):
    """Download the finalized result as a CSV file."""
    job = get_job_detail(job_id, db)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if not job.is_finalized:
        raise HTTPException(status_code=400, detail="Job has not been finalized yet")

    payload = job.reviewed_result or job.result or {}
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["field", "value"])
    for key, value in payload.items():
        if isinstance(value, (list, dict)):
            value = json.dumps(value)
        writer.writerow([key, value])

    filename = (job.document.original_filename if job.document else f"job_{job_id}") + ".csv"
    output.seek(0)
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode()),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/export/bulk/csv")
def export_bulk_csv(
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    """Export all finalized jobs (optionally filtered by status) as CSV."""
    items, _ = list_jobs(db=db, status=status, page=1, page_size=1000)
    finalized = [j for j in items if j.is_finalized]

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["job_id", "filename", "status", "field", "value"])
    for job in finalized:
        payload = job.reviewed_result or job.result or {}
        fname = job.document.original_filename if job.document else ""
        for key, val in payload.items():
            if isinstance(val, (list, dict)):
                val = json.dumps(val)
            writer.writerow([str(job.id), fname, job.status, key, val])

    output.seek(0)
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode()),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="bulk_export.csv"'},
    )
