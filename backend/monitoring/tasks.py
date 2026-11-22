from celery_app import celery_app

from monitoring.monitor import run_due_checks


@celery_app.task(
    name="monitoring.tasks.monitor_due_services"
)
def monitor_due_services():

    return run_due_checks()