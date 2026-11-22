from sqlalchemy import select
from sqlalchemy.orm import Session

from models.service import Service
from schemas.service import ServiceCreate, ServiceUpdate


def get_services(db: Session) -> list[Service]:
    statement = select(Service).order_by(
        Service.created_at.desc()
    )
    return list(db.scalars(statement).all())


def get_service(db: Session, service_id: int) -> Service | None:
    return db.get(Service, service_id)


def create_service(
    db: Session,
    service_data: ServiceCreate,
) -> Service:

    existing = db.scalar(
        select(Service).where(
            Service.name == service_data.name
        )
    )

    if existing:
        raise ValueError(
            "A service with this name already exists."
        )

    if service_data.monitoring_enabled and not service_data.endpoint_url:
        raise ValueError(
            "An endpoint URL is required to enable monitoring."
        )

    service = Service(**service_data.model_dump())

    try:
        db.add(service)
        db.commit()
        db.refresh(service)
        return service

    except Exception:
        db.rollback()
        raise


def update_service(
    db: Session,
    service_id: int,
    service_data: ServiceUpdate,
) -> Service | None:

    service = db.get(Service, service_id)

    if service is None:
        return None

    updates = service_data.model_dump(
        exclude_unset=True
    )

    for field, value in updates.items():
        if value is None and field != "endpoint_url":
            raise ValueError(
                "Service fields cannot be null."
            )

    new_endpoint = updates.get(
        "endpoint_url",
        service.endpoint_url,
    )

    new_monitoring_status = updates.get(
        "monitoring_enabled",
        service.monitoring_enabled,
    )

    if new_monitoring_status and not new_endpoint:
        raise ValueError(
            "An endpoint URL is required to enable monitoring."
        )

    if "name" in updates:
        existing = db.scalar(
            select(Service).where(
                Service.name == updates["name"],
                Service.id != service_id,
            )
        )

        if existing:
            raise ValueError(
                "A service with this name already exists."
            )

    try:
        for field, value in updates.items():
            setattr(service, field, value)

        db.commit()
        db.refresh(service)

        return service

    except Exception:
        db.rollback()
        raise


def delete_service(
    db: Session,
    service_id: int,
) -> bool:

    service = db.get(Service, service_id)

    if service is None:
        return False

    try:
        db.delete(service)
        db.commit()
        return True

    except Exception:
        db.rollback()
        raise