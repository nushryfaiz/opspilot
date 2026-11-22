
from sqlalchemy import func, select, text
from sqlalchemy.orm import Session


from models.incident import Incident
from schemas.incident import IncidentCreate, IncidentUpdate


def get_incidents(db: Session) -> list[Incident]:
    statement = select(Incident).order_by(Incident.created_at.desc())
    return list(db.scalars(statement).all())


def get_incident(db: Session, incident_id: int) -> Incident | None:
    return db.get(Incident, incident_id)


def generate_incident_number(db: Session) -> str:
    next_number = db.scalar(
        text("SELECT nextval('incident_number_seq')")
    )

    return f"INC-{next_number}"

def create_incident(
    db: Session,
    incident_data: IncidentCreate,
) -> Incident:
    incident = Incident(
        incident_number=generate_incident_number(db),
        **incident_data.model_dump(),
    )

    try:
        db.add(incident)
        db.commit()
        db.refresh(incident)
        return incident
    except Exception:
        db.rollback()
        raise


def update_incident(
    db: Session,
    incident_id: int,
    incident_data: IncidentUpdate,
) -> Incident | None:
    incident = db.get(Incident, incident_id)

    if incident is None:
        return None

    updates = incident_data.model_dump(exclude_unset=True)

    try:
        for field, value in updates.items():
            setattr(incident, field, value)

        db.commit()
        db.refresh(incident)
        return incident
    except Exception:
        db.rollback()
        raise


def delete_incident(db: Session, incident_id: int) -> bool:
    incident = db.get(Incident, incident_id)

    if incident is None:
        return False

    try:
        db.delete(incident)
        db.commit()
        return True
    except Exception:
        db.rollback()
        raise
