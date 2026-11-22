const API_BASE_URL = "http://127.0.0.1:8000";

export type Incident = {
  id: number;
  incident_number: string;
  title: string;
  description: string | null;
  priority: "critical" | "high" | "medium" | "low";
  status:
    | "open"
    | "investigating"
    | "in_progress"
    | "monitoring"
    | "resolved";
  service_id: number | null;
  created_at: string;
  updated_at: string;
};

export type Service = {
  id: number;
  name: string;
  description: string;
  status: "operational" | "degraded" | "outage" | "maintenance";
  uptime_percentage: string | number;

  endpoint_url: string | null;
  monitoring_enabled: boolean;
  check_interval_seconds: number;
  timeout_seconds: number;

  last_checked_at: string | null;
  last_check_status: string | null;
  last_response_time_ms: number | null;
  last_http_status_code: number | null;

  created_at: string;
  updated_at: string;
};

export type MonitoringCheck = {
  id: number;
  service_id: number;
  checked_at: string;
  status: string;
  is_success: boolean;
  response_time_ms: number | null;
  http_status_code: number | null;
  error_message: string | null;
};

export type CreateIncident = {
  title: string;
  description?: string;
  priority: Incident["priority"];
  status?: Incident["status"];
  service_id?: number | null;
};

export type UpdateIncident = {
  title?: string;
  description?: string | null;
  priority?: Incident["priority"];
  status?: Incident["status"];
  service_id?: number | null;
};

export type CreateService = {
  name: string;
  description?: string;
  status?: Service["status"];
  uptime_percentage?: number;
  endpoint_url?: string | null;
  monitoring_enabled?: boolean;
  check_interval_seconds?: number;
  timeout_seconds?: number;
};

export type UpdateService = {
  name?: string;
  description?: string;
  status?: Service["status"];
  uptime_percentage?: number;
  endpoint_url?: string | null;
  monitoring_enabled?: boolean;
  check_interval_seconds?: number;
  timeout_seconds?: number;
};

async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(error?.detail || `API error: ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

// Incidents

export function getIncidents(): Promise<Incident[]> {
  return apiRequest<Incident[]>("/api/incidents/");
}

export function createIncident(data: CreateIncident): Promise<Incident> {
  return apiRequest<Incident>("/api/incidents/", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateIncident(
  incidentId: number,
  data: UpdateIncident
): Promise<Incident> {
  return apiRequest<Incident>(`/api/incidents/${incidentId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function deleteIncident(incidentId: number): Promise<void> {
  return apiRequest<void>(`/api/incidents/${incidentId}`, {
    method: "DELETE",
  });
}

// Services

export function getServices(): Promise<Service[]> {
  return apiRequest<Service[]>("/api/services/");
}

export function createService(data: CreateService): Promise<Service> {
  return apiRequest<Service>("/api/services/", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateService(
  serviceId: number,
  data: UpdateService
): Promise<Service> {
  return apiRequest<Service>(`/api/services/${serviceId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function deleteService(serviceId: number): Promise<void> {
  return apiRequest<void>(`/api/services/${serviceId}`, {
    method: "DELETE",
  });
}

// Monitoring

export function getMonitoringChecks(
  serviceId?: number
): Promise<MonitoringCheck[]> {
  const query = serviceId
    ? `?service_id=${serviceId}&limit=50`
    : "?limit=50";

  return apiRequest<MonitoringCheck[]>(
    `/api/monitoring/checks${query}`
  );
}

export function runServiceCheck(
  serviceId: number
): Promise<MonitoringCheck> {
  return apiRequest<MonitoringCheck>(
    `/api/monitoring/services/${serviceId}/check`,
    {
      method: "POST",
    }
  );
}