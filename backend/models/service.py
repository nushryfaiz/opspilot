
from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import (
    Boolean,
    DateTime,
    Integer,
    Numeric,
    String,
    Text,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from database import Base


if TYPE_CHECKING:
    from models.incident import Incident
    from models.monitoring_check import MonitoringCheck


class Service(Base):
    __tablename__ = "services"

    id: Mapped[int] = mapped_column(
        primary_key=True,
        index=True,
    )

    name: Mapped[str] = mapped_column(
        String(120),
        unique=True,
        index=True,
    )

    description: Mapped[str] = mapped_column(
        Text,
        default="",
    )

    status: Mapped[str] = mapped_column(
        String(30),
        default="operational",
    )

    uptime_percentage: Mapped[Decimal] = mapped_column(
        Numeric(5, 2),
        default=Decimal("100.00"),
    )

    # Monitoring configuration
    endpoint_url: Mapped[str | None] = mapped_column(
        String(500),
        nullable=True,
    )

    monitoring_enabled: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        server_default="false",
    )

    check_interval_seconds: Mapped[int] = mapped_column(
        Integer,
        default=60,
        server_default="60",
    )

    timeout_seconds: Mapped[int] = mapped_column(
        Integer,
        default=10,
        server_default="10",
    )

    # Latest monitoring result
    last_checked_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    last_check_status: Mapped[str | None] = mapped_column(
        String(30),
        nullable=True,
    )

    last_response_time_ms: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True,
    )

    last_http_status_code: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
    )

    incidents: Mapped[list["Incident"]] = relationship(
        back_populates="service",
    )

    checks: Mapped[list["MonitoringCheck"]] = relationship(
        back_populates="service",
        cascade="all, delete-orphan",
    )
