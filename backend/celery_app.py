from celery import Celery

from core.config import settings


celery_app = Celery(
    "opspilot",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL,
    include=["monitoring.tasks"],
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,

    beat_schedule={
        "monitor-services-every-15-seconds": {
            "task": "monitoring.tasks.monitor_due_services",
            "schedule": 15.0,
        }
    },
)