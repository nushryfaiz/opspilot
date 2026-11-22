from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


IncidentPriority = Literal["critical", "high", "medium", "low"]

IncidentStatus = Literal[
    "open",
    "investigating",
    "in_progress",
    "monitoring",
    "resolved",
]


class IncidentCreate(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    description: str | None = None
    priority: IncidentPriority = "medium"
    status: IncidentStatus = "open"
    service_id: int | None = None


class IncidentUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=200)
    description: str | None = None
    priority: IncidentPriority | None = None
    status: IncidentStatus | None = None
    service_id: int | None = None


class IncidentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    incident_number: str
    title: str
    description: str | None
    priority: str
    status: str
    service_id: int | None
    created_at: datetime
    updated_at: datetime