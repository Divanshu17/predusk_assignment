from datetime import datetime
from typing import Any, Dict, List, Optional
from uuid import UUID
from pydantic import BaseModel


# ── Document Schemas ──────────────────────────────────────────────────────────

class DocumentBase(BaseModel):
    filename: str
    original_filename: str
    file_type: str
    file_size: int


class DocumentOut(DocumentBase):
    id: UUID
    uploaded_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ── Job Schemas ───────────────────────────────────────────────────────────────

class JobStatusEnum(str):
    queued = "queued"
    processing = "processing"
    completed = "completed"
    failed = "failed"
    finalized = "finalized"


class JobOut(BaseModel):
    id: UUID
    document_id: UUID
    celery_task_id: Optional[str]
    status: str
    current_stage: Optional[str]
    progress: float
    error_message: Optional[str]
    retry_count: int
    created_at: datetime
    started_at: Optional[datetime]
    completed_at: Optional[datetime]
    updated_at: datetime
    result: Optional[Dict[str, Any]]
    reviewed_result: Optional[Dict[str, Any]]
    is_finalized: int
    document: Optional[DocumentOut]

    model_config = {"from_attributes": True}


class JobListItem(BaseModel):
    id: UUID
    document_id: UUID
    status: str
    current_stage: Optional[str]
    progress: float
    retry_count: int
    created_at: datetime
    updated_at: datetime
    is_finalized: int
    document: Optional[DocumentOut]

    model_config = {"from_attributes": True}


class JobListResponse(BaseModel):
    items: List[JobListItem]
    total: int
    page: int
    page_size: int


# ── Review / Finalize Schemas ─────────────────────────────────────────────────

class ReviewedResultIn(BaseModel):
    reviewed_result: Dict[str, Any]


class FinalizeIn(BaseModel):
    reviewed_result: Optional[Dict[str, Any]] = None


# ── Upload Response ───────────────────────────────────────────────────────────

class UploadResponse(BaseModel):
    message: str
    jobs: List[JobOut]


# ── Progress Event ────────────────────────────────────────────────────────────

class ProgressEvent(BaseModel):
    job_id: str
    event: str
    stage: str
    progress: float
    message: str
    timestamp: str
