import redis
from app.config import settings

# Shared Redis client (synchronous) used for Pub/Sub
redis_client = redis.from_url(settings.REDIS_URL, decode_responses=True)
