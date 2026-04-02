"""
Server-Sent Events (SSE) endpoint for real-time job progress.

The frontend subscribes to  GET /api/v1/progress/{job_id}  and receives
a stream of events as the Celery worker publishes them via Redis Pub/Sub.
"""

import asyncio
import json
from uuid import UUID

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.models import ProcessingJob

router = APIRouter(prefix="/api/v1", tags=["progress"])


async def _sse_generator(job_id: str):
    """
    Subscribe to the Redis Pub/Sub channel for this job and forward each
    message as an SSE event to the connected client.

    Falls back gracefully if Redis is unavailable.
    """
    import redis.asyncio as aioredis

    try:
        r = aioredis.from_url(settings.REDIS_URL, decode_responses=True)
        pubsub = r.pubsub()
        await pubsub.subscribe(f"job_progress:{job_id}")

        # Send a heartbeat so the connection is established immediately
        yield f"data: {json.dumps({'event': 'connected', 'job_id': job_id})}\n\n"

        timeout_counter = 0
        max_idle_seconds = 120  # give up after 2 min of silence

        async for message in pubsub.listen():
            if message["type"] == "message":
                yield f"data: {message['data']}\n\n"
                timeout_counter = 0

                # Stop streaming once the job reaches a terminal state
                try:
                    payload = json.loads(message["data"])
                    if payload.get("event") in ("job_completed", "job_failed"):
                        break
                except Exception:
                    pass
            else:
                # Ping every second to detect dead connections
                await asyncio.sleep(1)
                timeout_counter += 1
                if timeout_counter >= max_idle_seconds:
                    break

        await pubsub.unsubscribe(f"job_progress:{job_id}")
        await r.aclose()
    except Exception as exc:
        yield f"data: {json.dumps({'event': 'error', 'message': str(exc)})}\n\n"


@router.get("/progress/{job_id}")
async def stream_progress(job_id: UUID, db: Session = Depends(get_db)):
    """SSE endpoint — streams live progress events for a single job."""
    return StreamingResponse(
        _sse_generator(str(job_id)),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )
