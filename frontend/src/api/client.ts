import axios from 'axios';
import type {
  Job,
  JobListResponse,
  ListParams,
  ProcessedResult,
  UploadResponse,
} from '../types';

const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30_000,
});

// ── Interceptors ──────────────────────────────────────────────────────────────

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const msg =
      err?.response?.data?.detail ||
      err?.response?.data?.message ||
      err?.message ||
      'An unexpected error occurred';
    return Promise.reject(new Error(typeof msg === 'string' ? msg : JSON.stringify(msg)));
  }
);

// ── Upload ────────────────────────────────────────────────────────────────────

export async function uploadDocuments(files: File[]): Promise<UploadResponse> {
  const form = new FormData();
  files.forEach((f) => form.append('files', f));
  const { data } = await api.post<UploadResponse>('/api/v1/upload', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

// ── Jobs ──────────────────────────────────────────────────────────────────────

export async function fetchJobs(params: ListParams = {}): Promise<JobListResponse> {
  const { data } = await api.get<JobListResponse>('/api/v1/jobs', { params });
  return data;
}

export async function fetchJob(jobId: string): Promise<Job> {
  const { data } = await api.get<Job>(`/api/v1/jobs/${jobId}`);
  return data;
}

export async function retryJob(jobId: string): Promise<Job> {
  const { data } = await api.post<Job>(`/api/v1/jobs/${jobId}/retry`);
  return data;
}

// ── Review / Finalize ─────────────────────────────────────────────────────────

export async function updateReview(
  jobId: string,
  reviewedResult: ProcessedResult
): Promise<Job> {
  const { data } = await api.put<Job>(`/api/v1/jobs/${jobId}/review`, {
    reviewed_result: reviewedResult,
  });
  return data;
}

export async function finalizeJob(
  jobId: string,
  reviewedResult?: ProcessedResult
): Promise<Job> {
  const { data } = await api.post<Job>(`/api/v1/jobs/${jobId}/finalize`, {
    reviewed_result: reviewedResult ?? null,
  });
  return data;
}

// ── Export ────────────────────────────────────────────────────────────────────

export function getExportJsonUrl(jobId: string): string {
  return `${BASE_URL}/api/v1/jobs/${jobId}/export/json`;
}

export function getExportCsvUrl(jobId: string): string {
  return `${BASE_URL}/api/v1/jobs/${jobId}/export/csv`;
}

export function getBulkExportCsvUrl(): string {
  return `${BASE_URL}/api/v1/export/bulk/csv`;
}

// ── SSE Progress ──────────────────────────────────────────────────────────────

export function createProgressEventSource(jobId: string): EventSource {
  return new EventSource(`${BASE_URL}/api/v1/progress/${jobId}`);
}

export default api;
