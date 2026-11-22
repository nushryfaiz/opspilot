from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from database import get_db
from models.monitoring_check import MonitoringCheck
from models.service import Service
from schemas.monitoring import MonitoringCheckResponse
from monitoring.monitor import perform_service_check


router = APIRouter(
    prefix="/api/monitoring",
    tags=["Monitoring"],
)


@router.get("/checks", response_model=list[MonitoringCheckResponse])
def read_monitoring_checks(
    service_id: int | None = None,
    limit: int = Query(default=50, ge=1, le=500),
    db: Session = Depends(get_db),
):

    statement = select(MonitoringCheck)

    if service_id is not None:
        statement = statement.where(
            MonitoringCheck.service_id == service_id
        )

    statement = statement.order_by(
        MonitoringCheck.checked_at.desc()
    ).limit(limit)

    return list(db.scalars(statement).all())


@router.post(
    "/services/{service_id}/check",
    response_model=MonitoringCheckResponse,
)
def run_manual_check(
    service_id: int,
    db: Session = Depends(get_db),
):

    service = db.get(Service, service_id)

    if service is None:
        raise HTTPException(
            status_code=404,
            detail="Service not found.",
        )

    try:
        return perform_service_check(db, service_id)

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        )