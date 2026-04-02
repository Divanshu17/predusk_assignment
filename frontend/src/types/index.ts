// Central type definitions for DocFlow

export type JobStatus = 'queued' | 'processing' | 'completed' | 'failed' | 'finalized';

export interface DocumentRecord {
  id: string;
  filename: string;
  original_filename: string;
  file_type: string;
  file_size: number;
  uploaded_at: string;
  updated_at: string;
}

export interface ProcessedResult {
  title?: string;
  filename?: string;
  file_type?: string;
  file_size_bytes?: number;
  file_size_kb?: number;
  category?: string;
  summary?: string;
  extracted_keywords?: string[];
  status?: string;
  processed_at?: string;
  word_count_estimate?: number;
  character_count?: number;
  [key: string]: unknown;
}

export interface Job {
  id: string;
  document_id: string;
  celery_task_id: string | null;
  status: JobStatus;
  current_stage: string | null;
  progress: number;
  error_message: string | null;
  retry_count: number;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
  updated_at: string;
  result: ProcessedResult | null;
  reviewed_result: ProcessedResult | null;
  is_finalized: number;
  document: DocumentRecord | null;
}

export interface JobListItem {
  id: string;
  document_id: string;
  status: JobStatus;
  current_stage: string | null;
  progress: number;
  retry_count: number;
  created_at: string;
  updated_at: string;
  is_finalized: number;
  document: DocumentRecord | null;
}

export interface JobListResponse {
  items: JobListItem[];
  total: number;
  page: number;
  page_size: number;
}

export interface UploadResponse {
  message: string;
  jobs: Job[];
}

export interface ProgressEvent {
  job_id: string;
  event: string;
  stage: string;
  progress: number;
  message: string;
  timestamp: string;
}

export interface ListParams {
  status?: string;
  search?: string;
  sort_by?: string;
  sort_dir?: 'asc' | 'desc';
  page?: number;
  page_size?: number;
}
