from datetime import datetime, timedelta, timezone
from decimal import Decimal
from time import perf_counter

import httpx

from sqlalchemy import select
from sqlalchemy.orm import Session

from database import SessionLocal
from models.service import Service
from models.incident import Incident
from models.monitoring_check import MonitoringCheck
from services.incident_service import generate_incident_number


def perform_service_check(
    db: Session,
    service_id: int,
) -> MonitoringCheck:

    service = db.get(Service, service_id)

    if service is None:
        raise ValueError("Service not found.")

    if not service.endpoint_url:
        raise ValueError("This service has no endpoint URL.")

    if not service.monitoring_enabled:
        raise ValueError("Monitoring is not enabled for this service.")

    checked_at = datetime.now(timezone.utc)

    response_time_ms = None
    http_status_code = None
    error_message = None

    try:
        start = perf_counter()

        response = httpx.get(
            service.endpoint_url,
            timeout=service.timeout_seconds,
            follow_redirects=True,
        )

        response_time_ms = int(
            (perf_counter() - start) * 1000
        )

        http_status_code = response.status_code

        if 200 <= response.status_code < 400:
            status_value = "operational"
            is_success = True

        elif response.status_code < 500:
            status_value = "degraded"
            is_success = False
            error_message = (
                f"HTTP error: {response.status_code}"
            )

        else:
            status_value = "outage"
            is_success = False
            error_message = (
                f"Server error: {response.status_code}"
            )

    except httpx.TimeoutException:
        status_value = "outage"
        is_success = False
        error_message = "Request timed out."

    except httpx.RequestError as error:
        status_value = "outage"
        is_success = False
        error_message = str(error)[:1000]

    check = MonitoringCheck(
        service_id=service.id,
        checked_at=checked_at,
        status=status_value,
        is_success=is_success,
        response_time_ms=response_time_ms,
        http_status_code=http_status_code,
        error_message=error_message,
    )

    try:
        db.add(check)

        service.last_checked_at = checked_at
        service.last_check_status = status_value
        service.last_response_time_ms = response_time_ms
        service.last_http_status_code = http_status_code

        if service.status != "maintenance":
            service.status = status_value

        db.flush()

        # Calculate uptime from actual checks in the last 24 hours.
        since = checked_at - timedelta(hours=24)

        history = db.scalars(
            select(MonitoringCheck).where(
                MonitoringCheck.service_id == service.id,
                MonitoringCheck.checked_at >= since,
            )
        ).all()

        if history:
            successful_checks = sum(
                1 for item in history if item.is_success
            )

            uptime = (
                successful_checks / len(history)
            ) * 100

            service.uptime_percentage = Decimal(
                str(round(uptime, 2))
            )

        # Automatic incident management.
        automatic_title = (
            f"[AUTO] Service unavailable: {service.name}"
        )

        active_incident = db.scalar(
            select(Incident).where(
                Incident.service_id == service.id,
                Incident.title == automatic_title,
                Incident.status != "resolved",
            )
        )

        if not is_success:

            if active_incident is None:
                incident = Incident(
                    incident_number=generate_incident_number(db),
                    title=automatic_title,
                    description=(
                        f"Automatic monitoring detected a "
                        f"{status_value} condition for "
                        f"{service.name}.\n"
                        f"Endpoint: {service.endpoint_url}\n"
                        f"HTTP status: {http_status_code}\n"
                        f"Details: {error_message}"
                    ),
                    priority=(
                        "critical"
                        if status_value == "outage"
                        else "high"
                    ),
                    status="open",
                    service_id=service.id,
                )

                db.add(incident)

        elif active_incident is not None:

            active_incident.status = "resolved"

        db.commit()
        db.refresh(check)

        return check

    except Exception:
        db.rollback()
        raise


def run_due_checks() -> int:

    db = SessionLocal()

    completed = 0

    try:
        now = datetime.now(timezone.utc)

        services = db.scalars(
            select(Service).where(
                Service.monitoring_enabled.is_(True),
                Service.endpoint_url.is_not(None),
            )
        ).all()

        for service in services:

            due = (
                service.last_checked_at is None
                or service.last_checked_at
                <= now - timedelta(
                    seconds=service.check_interval_seconds
                )
            )

            if not due:
                continue

            try:
                perform_service_check(db, service.id)
                completed += 1

            except Exception as error:
                print(
                    f"Monitoring error for service "
                    f"{service.id}: {error}"
                )

        return completed

    finally:
        db.close()