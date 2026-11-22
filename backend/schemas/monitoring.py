from datetime import datetime

from pydantic import BaseModel, ConfigDict


class MonitoringCheckResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    service_id: int
    checked_at: datetime
    status: str
    is_success: bool
    response_time_ms: int | None
    http_status_code: int | None
    error_message: str | None