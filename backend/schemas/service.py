from datetime import datetime
from decimal import Decimal
from typing import Literal
from urllib.parse import urlparse

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
)


ServiceStatus = Literal[
    "operational",
    "degraded",
    "outage",
    "maintenance",
]


class ServiceCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    description: str = ""

    status: ServiceStatus = "operational"

    uptime_percentage: Decimal = Field(
        default=Decimal("100.00"),
        ge=0,
        le=100,
    )

    endpoint_url: str | None = Field(
        default=None,
        max_length=500,
    )

    monitoring_enabled: bool = False

    check_interval_seconds: int = Field(
        default=60,
        ge=30,
        le=3600,
    )

    timeout_seconds: int = Field(
        default=10,
        ge=1,
        le=60,
    )

    @field_validator("endpoint_url")
    @classmethod
    def validate_endpoint(cls, value):
        if value is None:
            return value

        parsed = urlparse(value)

        if parsed.scheme not in ("http", "https") or not parsed.netloc:
            raise ValueError("Endpoint must be a valid HTTP or HTTPS URL.")

        return value


class ServiceUpdate(BaseModel):
    name: str | None = Field(
        default=None,
        min_length=2,
        max_length=120,
    )

    description: str | None = None
    status: ServiceStatus | None = None

    uptime_percentage: Decimal | None = Field(
        default=None,
        ge=0,
        le=100,
    )

    endpoint_url: str | None = Field(
        default=None,
        max_length=500,
    )

    monitoring_enabled: bool | None = None

    check_interval_seconds: int | None = Field(
        default=None,
        ge=30,
        le=3600,
    )

    timeout_seconds: int | None = Field(
        default=None,
        ge=1,
        le=60,
    )

    @field_validator("endpoint_url")
    @classmethod
    def validate_endpoint(cls, value):
        if value is None:
            return value

        parsed = urlparse(value)

        if parsed.scheme not in ("http", "https") or not parsed.netloc:
            raise ValueError("Endpoint must be a valid HTTP or HTTPS URL.")

        return value


class ServiceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: str
    status: str
    uptime_percentage: Decimal

    endpoint_url: str | None
    monitoring_enabled: bool
    check_interval_seconds: int
    timeout_seconds: int

    last_checked_at: datetime | None
    last_check_status: str | None
    last_response_time_ms: int | None
    last_http_status_code: int | None

    created_at: datetime
    updated_at: datetime