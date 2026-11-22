import { useCallback, useEffect, useState } from "react";
import {
  getIncidents,
  getServices,
  getMonitoringChecks,
  updateService,
  runServiceCheck,
} from "./api";

import type {
  Incident,
  Service,
  MonitoringCheck,
} from "./api";

type BackendStatus = "online" | "offline" | "checking";

function MonitoringPanel() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [checks, setChecks] = useState<MonitoringCheck[]>([]);

  const [backendStatus, setBackendStatus] =
    useState<BackendStatus>("checking");

  const [selectedServiceId, setSelectedServiceId] =
    useState<number | "">("");

  const [endpointUrl, setEndpointUrl] = useState("");
  const [monitoringEnabled, setMonitoringEnabled] = useState(false);
  const [checkInterval, setCheckInterval] = useState(60);
  const [timeoutSeconds, setTimeoutSeconds] = useState(10);

  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const refresh = useCallback(async () => {
    try {
      const healthCheck = fetch(
        "http://127.0.0.1:8000/api/health"
      )
        .then((response) => {
          setBackendStatus(response.ok ? "online" : "offline");
        })
        .catch(() => {
          setBackendStatus("offline");
        });

      const [incidentData, serviceData, checkData] =
        await Promise.all([
          getIncidents(),
          getServices(),
          getMonitoringChecks(),
        ]);

      setIncidents(incidentData);
      setServices(serviceData);
      setChecks(checkData);

      setError("");
      setLastUpdated(new Date());

      await healthCheck;
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to retrieve monitoring data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();

    const interval = window.setInterval(() => {
      void refresh();
    }, 15000);

    return () => window.clearInterval(interval);
  }, [refresh]);

  useEffect(() => {
    const service = services.find(
      (item) => item.id === selectedServiceId
    );

    if (service) {
      setEndpointUrl(service.endpoint_url || "");
      setMonitoringEnabled(service.monitoring_enabled);
      setCheckInterval(service.check_interval_seconds);
      setTimeoutSeconds(service.timeout_seconds);
    }
  }, [selectedServiceId, services]);

  const saveConfiguration = async () => {
    if (!selectedServiceId) {
      setError("Select a service first.");
      return;
    }

    if (
      monitoringEnabled &&
      !endpointUrl.trim()
    ) {
      setError("Enter an endpoint URL before enabling monitoring.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await updateService(selectedServiceId, {
        endpoint_url: endpointUrl.trim() || null,
        monitoring_enabled: monitoringEnabled,
        check_interval_seconds: checkInterval,
        timeout_seconds: timeoutSeconds,
      });

      setSuccess("Monitoring configuration saved.");
      await refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save configuration."
      );
    } finally {
      setSaving(false);
    }
  };

  const performManualCheck = async () => {
    if (!selectedServiceId) {
      setError("Select a service first.");
      return;
    }

    setChecking(true);
    setError("");
    setSuccess("");

    try {
      await runServiceCheck(selectedServiceId);
      setSuccess("Health check completed.");
      await refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Health check failed."
      );
    } finally {
      setChecking(false);
    }
  };

  const activeIncidents = incidents.filter(
    (incident) => incident.status !== "resolved"
  );

  const criticalIncidents = activeIncidents.filter(
    (incident) => incident.priority === "critical"
  );

  const priorityCounts = {
    critical: activeIncidents.filter(
      (i) => i.priority === "critical"
    ).length,
    high: activeIncidents.filter(
      (i) => i.priority === "high"
    ).length,
    medium: activeIncidents.filter(
      (i) => i.priority === "medium"
    ).length,
    low: activeIncidents.filter(
      (i) => i.priority === "low"
    ).length,
  };

  const operational = services.filter(
    (service) => service.status === "operational"
  ).length;

  const degraded = services.filter(
    (service) => service.status === "degraded"
  ).length;

  const outages = services.filter(
    (service) => service.status === "outage"
  ).length;

  const maintenance = services.filter(
    (service) => service.status === "maintenance"
  ).length;

  const monitoredServices = services.filter(
    (service) => service.monitoring_enabled
  ).length;

  const averageUptime =
    monitoredServices > 0
      ? services
          .filter((service) => service.monitoring_enabled)
          .reduce(
            (total, service) =>
              total + Number(service.uptime_percentage),
            0
          ) / monitoredServices
      : null;

  const selectedService = services.find(
    (service) => service.id === selectedServiceId
  );

  return (
    <div>
      <div className="status-banner">
        <div className="status-symbol">
          {backendStatus === "online"
            ? "✓"
            : backendStatus === "offline"
              ? "!"
              : "…"}
        </div>

        <div>
          <strong>
            Backend API:{" "}
            {backendStatus === "online"
              ? "Online"
              : backendStatus === "offline"
                ? "Offline"
                : "Checking..."}
          </strong>

          <span>
            {backendStatus === "online"
              ? "Health endpoint responded successfully."
              : backendStatus === "offline"
                ? "Unable to reach the backend."
                : "Checking backend connectivity."}
          </span>
        </div>

        <button className="text-button" onClick={() => void refresh()}>
          Refresh ↻
        </button>
      </div>

      {error && <p role="alert">{error}</p>}
      {success && <p role="status">{success}</p>}

      <div className="section-heading">
        <div>
          <h2>Incident monitoring</h2>
          <p>Current incident workload and severity</p>
        </div>
      </div>

      <section className="metrics-grid">
        <MonitoringMetric
          label="Total incidents"
          value={incidents.length.toString()}
          detail="All recorded incidents"
        />

        <MonitoringMetric
          label="Active incidents"
          value={activeIncidents.length.toString()}
          detail="Not yet resolved"
        />

        <MonitoringMetric
          label="Critical incidents"
          value={criticalIncidents.length.toString()}
          detail="Unresolved critical incidents"
        />

        <MonitoringMetric
          label="Resolved incidents"
          value={incidents.filter(
            (i) => i.status === "resolved"
          ).length.toString()}
          detail="Successfully resolved"
        />
      </section>

      <div className="section-heading">
        <div>
          <h2>Incident priority breakdown</h2>
          <p>Active incidents grouped by priority</p>
        </div>
      </div>

      <div className="metrics-grid">
        {Object.entries(priorityCounts).map(([priority, count]) => (
          <MonitoringMetric
            key={priority}
            label={priority.charAt(0).toUpperCase() + priority.slice(1)}
            value={count.toString()}
            detail="Active incidents"
          />
        ))}
      </div>

      <div className="section-heading services-heading">
        <div>
          <h2>Live service health</h2>
          <p>Results from actual HTTP endpoint checks</p>
        </div>
      </div>

      <section className="metrics-grid">
        <MonitoringMetric
          label="Total services"
          value={services.length.toString()}
          detail="Registered services"
        />

        <MonitoringMetric
          label="Monitored services"
          value={monitoredServices.toString()}
          detail="Automatic monitoring enabled"
        />

        <MonitoringMetric
          label="Operational"
          value={operational.toString()}
          detail="Healthy services"
        />

        <MonitoringMetric
          label="Degraded / outages"
          value={`${degraded} / ${outages}`}
          detail="Affected services"
        />
      </section>

      <div className="metrics-grid">
        <MonitoringMetric
          label="Maintenance"
          value={maintenance.toString()}
          detail="Under maintenance"
        />

        <MonitoringMetric
          label="Average monitored uptime"
          value={
            averageUptime === null
              ? "N/A"
              : `${averageUptime.toFixed(2)}%`
          }
          detail="Calculated from monitoring history"
        />
      </div>

      <div className="section-heading">
        <div>
          <h2>Configure service monitoring</h2>
          <p>Set an endpoint and monitoring schedule</p>
        </div>
      </div>

      <div className="table-card" style={{ padding: 20 }}>
        <div style={{ display: "grid", gap: 15 }}>
          <label>
            <strong>Select service</strong>
            <select
              value={selectedServiceId}
              onChange={(event) =>
                setSelectedServiceId(
                  event.target.value
                    ? Number(event.target.value)
                    : ""
                )
              }
              style={{ display: "block", width: "100%", padding: 10, marginTop: 6 }}
            >
              <option value="">Choose a service</option>
              {services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            <strong>Endpoint URL</strong>
            <input
              type="url"
              value={endpointUrl}
              onChange={(event) => setEndpointUrl(event.target.value)}
              placeholder="https://example.com/health"
              style={{ display: "block", width: "100%", padding: 10, marginTop: 6 }}
            />
          </label>

          <label>
            <strong>Check interval (seconds)</strong>
            <input
              type="number"
              min={30}
              max={3600}
              value={checkInterval}
              onChange={(event) =>
                setCheckInterval(Number(event.target.value))
              }
              style={{ display: "block", width: "100%", padding: 10, marginTop: 6 }}
            />
          </label>

          <label>
            <strong>Request timeout (seconds)</strong>
            <input
              type="number"
              min={1}
              max={60}
              value={timeoutSeconds}
              onChange={(event) =>
                setTimeoutSeconds(Number(event.target.value))
              }
              style={{ display: "block", width: "100%", padding: 10, marginTop: 6 }}
            />
          </label>

          <label style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <input
              type="checkbox"
              checked={monitoringEnabled}
              onChange={(event) =>
                setMonitoringEnabled(event.target.checked)
              }
            />
            Enable automatic monitoring
          </label>

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <button
              className="text-button"
              disabled={!selectedServiceId || saving}
              onClick={() => void saveConfiguration()}
            >
              {saving ? "Saving..." : "Save configuration"}
            </button>

            <button
              className="text-button"
              disabled={!selectedServiceId || checking || !selectedService?.monitoring_enabled}
              onClick={() => void performManualCheck()}
            >
              {checking ? "Checking..." : "Run health check"}
            </button>
          </div>
        </div>
      </div>

      <div className="section-heading">
        <div>
          <h2>Monitored service register</h2>
          <p>Latest health status and measured response time</p>
        </div>
      </div>

      <div className="table-card">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>SERVICE</th>
                <th>MONITORING</th>
                <th>STATUS</th>
                <th>RESPONSE</th>
                <th>UPTIME</th>
                <th>LAST CHECK</th>
              </tr>
            </thead>

            <tbody>
              {services.map((service) => (
                <tr key={service.id}>
                  <td>
                    <div className="incident-name">
                      {service.name}
                      <span>
                        {service.endpoint_url || service.description || "No endpoint configured"}
                      </span>
                    </div>
                  </td>

                  <td>
                    {service.monitoring_enabled ? "Enabled" : "Disabled"}
                  </td>

                  <td>
                    <span className={`service-status ${service.status}`}>
                      <i />
                      {service.status.charAt(0).toUpperCase() +
                        service.status.slice(1)}
                    </span>
                  </td>

                  <td>
                    {service.last_response_time_ms !== null
                      ? `${service.last_response_time_ms} ms`
                      : "N/A"}
                  </td>

                  <td>
                    {Number(service.uptime_percentage).toFixed(2)}%
                  </td>

                  <td>
                    {service.last_checked_at
                      ? new Date(service.last_checked_at).toLocaleString()
                      : "Never"}
                  </td>
                </tr>
              ))}

              {services.length === 0 && (
                <tr>
                  <td colSpan={6} className="empty-state">
                    No registered services.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="section-heading">
        <div>
          <h2>Recent monitoring history</h2>
          <p>Latest recorded endpoint checks</p>
        </div>
      </div>

      <div className="table-card">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>SERVICE ID</th>
                <th>RESULT</th>
                <th>HTTP STATUS</th>
                <th>RESPONSE TIME</th>
                <th>TIME</th>
              </tr>
            </thead>

            <tbody>
              {checks.map((check) => (
                <tr key={check.id}>
                  <td>{check.service_id}</td>
                  <td>{check.status.toUpperCase()}</td>
                  <td>{check.http_status_code ?? "N/A"}</td>
                  <td>
                    {check.response_time_ms !== null
                      ? `${check.response_time_ms} ms`
                      : "N/A"}
                  </td>
                  <td>{new Date(check.checked_at).toLocaleString()}</td>
                </tr>
              ))}

              {checks.length === 0 && (
                <tr>
                  <td colSpan={5} className="empty-state">
                    No monitoring checks recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <p style={{ marginTop: 20, fontSize: 12, opacity: 0.65 }}>
        {loading
          ? "Loading monitoring data..."
          : lastUpdated
            ? `Dashboard refreshed: ${lastUpdated.toLocaleTimeString()} · Refresh every 15 seconds`
            : "Waiting for monitoring data."}
      </p>
    </div>
  );
}

function MonitoringMetric({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="metric-card">
      <div className="metric-top">
        <span>{label}</span>
      </div>

      <div className="metric-value">{value}</div>

      <div className="metric-change">
        <span className="change-dot" />
        {detail}
      </div>
    </div>
  );
}

export default MonitoringPanel;
