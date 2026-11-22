import MonitoringPanel from "./MonitoringPanel";
import { useEffect, useState } from "react";
import {
  getIncidents,
  getServices,
  createIncident as createIncidentApi,
  updateIncident as updateIncidentApi,
  deleteIncident as deleteIncidentApi,
  createService as createServiceApi,
  updateService as updateServiceApi,
  deleteService as deleteServiceApi,
  type Incident as ApiIncident,
  type Service as ApiService,
} from "./api";
import "./App.css";

type DashboardIncident = {
  apiId: number;
  id: string;
  title: string;
  description: string;
  service: string;
  serviceId: number | null;
  priority: string;
  status: string;
  time: string;
};

type DashboardService = {
  apiId: number;
  name: string;
  detail: string;
  status: string;
  uptime: string;
};

const statusLabels: Record<string, string> = {
  open: "Open",
  investigating: "Investigating",
  in_progress: "In Progress",
  monitoring: "Monitoring",
  resolved: "Resolved",
};

const serviceStatusLabels: Record<string, string> = {
  operational: "Operational",
  degraded: "Degraded",
  outage: "Outage",
  maintenance: "Maintenance",
};

const priorityValues = ["Low", "Medium", "High", "Critical"];

const statusValues = [
  "Open",
  "Investigating",
  "In Progress",
  "Monitoring",
  "Resolved",
];

const serviceStatusValues = [
  "Operational",
  "Degraded",
  "Outage",
  "Maintenance",
];

function formatTime(dateString: string): string {
  const seconds = Math.floor(
    (Date.now() - new Date(dateString).getTime()) / 1000
  );

  if (seconds < 60) return "Just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;

  return `${Math.floor(seconds / 86400)} days ago`;
}

function mapIncident(
  incident: ApiIncident,
  availableServices: ApiService[]
): DashboardIncident {
  const service = availableServices.find(
    (item) => item.id === incident.service_id
  );

  return {
    apiId: incident.id,
    id: incident.incident_number,
    title: incident.title,
    description: incident.description ?? "",
    service: service?.name ?? "Unassigned",
    serviceId: incident.service_id,
    priority:
      incident.priority.charAt(0).toUpperCase() +
      incident.priority.slice(1),
    status: statusLabels[incident.status] ?? incident.status,
    time: formatTime(incident.created_at),
  };
}

function mapService(service: ApiService): DashboardService {
  return {
    apiId: service.id,
    name: service.name,
    detail: service.description || "No description available",
    status: serviceStatusLabels[service.status] ?? service.status,
    uptime: `${Number(service.uptime_percentage).toFixed(2)}%`,
  };
}

function App() {
  const [activePage, setActivePage] = useState("Overview");

  const [incidents, setIncidents] = useState<DashboardIncident[]>([]);
  const [services, setServices] = useState<DashboardService[]>([]);

  // Incident modal state
  const [showForm, setShowForm] = useState(false);
  const [selectedIncident, setSelectedIncident] =
    useState<DashboardIncident | null>(null);

  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newPriority, setNewPriority] = useState("Medium");
  const [newServiceId, setNewServiceId] = useState("");

  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editPriority, setEditPriority] = useState("Medium");
  const [editStatus, setEditStatus] = useState("Open");
  const [editServiceId, setEditServiceId] = useState("");

  // Service modal state
  const [showServiceForm, setShowServiceForm] = useState(false);
  const [selectedService, setSelectedService] =
    useState<DashboardService | null>(null);

  const [serviceName, setServiceName] = useState("");
  const [serviceDescription, setServiceDescription] = useState("");
  const [serviceStatus, setServiceStatus] = useState("Operational");
  const [serviceUptime, setServiceUptime] = useState("100");

  // General state
  const [search, setSearch] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [isSavingService, setIsSavingService] = useState(false);
  const [isUpdatingService, setIsUpdatingService] = useState(false);
  const [isDeletingService, setIsDeletingService] = useState(false);

  const [apiError, setApiError] = useState("");
  const [formError, setFormError] = useState("");
  const [editError, setEditError] = useState("");
  const [serviceError, setServiceError] = useState("");

  async function refreshDashboardData(showLoader = false) {
    try {
      if (showLoader) setIsLoading(true);

      setApiError("");

      const [apiIncidents, apiServices] = await Promise.all([
        getIncidents(),
        getServices(),
      ]);

      setServices(apiServices.map(mapService));

      setIncidents(
        apiIncidents.map((incident) =>
          mapIncident(incident, apiServices)
        )
      );
    } catch (error) {
      setApiError(
        error instanceof Error
          ? error.message
          : "Unable to load dashboard data."
      );
    } finally {
      if (showLoader) setIsLoading(false);
    }
  }

  useEffect(() => {
    void refreshDashboardData(true);
  }, []);

  const filteredIncidents = incidents.filter((incident) =>
    `${incident.id} ${incident.title} ${incident.service}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  // Incident functions

  async function createIncident(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!newTitle.trim()) return;

    try {
      setIsSaving(true);
      setFormError("");

      await createIncidentApi({
        title: newTitle.trim(),
        description: newDescription.trim() || undefined,
        priority: newPriority.toLowerCase() as ApiIncident["priority"],
        status: "open",
        service_id: newServiceId ? Number(newServiceId) : null,
      });

      setNewTitle("");
      setNewDescription("");
      setNewPriority("Medium");
      setNewServiceId("");
      setShowForm(false);
      setActivePage("Incidents");

      await refreshDashboardData();
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Unable to create incident."
      );
    } finally {
      setIsSaving(false);
    }
  }

  function openIncident(incident: DashboardIncident) {
    setSelectedIncident(incident);
    setEditTitle(incident.title);
    setEditDescription(incident.description);
    setEditPriority(incident.priority);
    setEditStatus(incident.status);
    setEditServiceId(
      incident.serviceId !== null ? String(incident.serviceId) : ""
    );
    setEditError("");
  }

  async function saveIncident(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!selectedIncident || !editTitle.trim()) return;

    try {
      setIsUpdating(true);
      setEditError("");

      await updateIncidentApi(selectedIncident.apiId, {
        title: editTitle.trim(),
        description: editDescription.trim() || null,
        priority: editPriority.toLowerCase() as ApiIncident["priority"],
        status: editStatus
          .toLowerCase()
          .replace(" ", "_") as ApiIncident["status"],
        service_id: editServiceId ? Number(editServiceId) : null,
      });

      setSelectedIncident(null);
      await refreshDashboardData();
    } catch (error) {
      setEditError(
        error instanceof Error
          ? error.message
          : "Unable to update incident."
      );
    } finally {
      setIsUpdating(false);
    }
  }

  async function deleteIncident() {
    if (!selectedIncident) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete ${selectedIncident.id}? This cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setIsDeleting(true);
      setEditError("");

      await deleteIncidentApi(selectedIncident.apiId);

      setSelectedIncident(null);
      await refreshDashboardData();
    } catch (error) {
      setEditError(
        error instanceof Error
          ? error.message
          : "Unable to delete incident."
      );
    } finally {
      setIsDeleting(false);
    }
  }

  // Service functions

  function openCreateService() {
    setSelectedService(null);
    setServiceName("");
    setServiceDescription("");
    setServiceStatus("Operational");
    setServiceUptime("100");
    setServiceError("");
    setShowServiceForm(true);
  }

  function openService(service: DashboardService) {
    setSelectedService(service);
    setServiceName(service.name);
    setServiceDescription(
      service.detail === "No description available" ? "" : service.detail
    );
    setServiceStatus(service.status);
    setServiceUptime(service.uptime.replace("%", ""));
    setServiceError("");
    setShowServiceForm(true);
  }

  async function saveService(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const uptime = Number(serviceUptime);

    if (!serviceName.trim()) {
      setServiceError("Service name is required.");
      return;
    }

    if (!Number.isFinite(uptime) || uptime < 0 || uptime > 100) {
      setServiceError("Uptime must be between 0 and 100.");
      return;
    }

    const serviceData = {
      name: serviceName.trim(),
      description: serviceDescription.trim(),
      status: serviceStatus.toLowerCase() as ApiService["status"],
      uptime_percentage: uptime,
    };

    try {
      setServiceError("");

      if (selectedService) {
        setIsUpdatingService(true);

        await updateServiceApi(selectedService.apiId, serviceData);
      } else {
        setIsSavingService(true);

        await createServiceApi(serviceData);
      }

      setShowServiceForm(false);
      setSelectedService(null);

      await refreshDashboardData();
    } catch (error) {
      setServiceError(
        error instanceof Error
          ? error.message
          : "Unable to save service."
      );
    } finally {
      setIsSavingService(false);
      setIsUpdatingService(false);
    }
  }

  async function deleteService() {
    if (!selectedService) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${selectedService.name}"? This cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setIsDeletingService(true);
      setServiceError("");

      await deleteServiceApi(selectedService.apiId);

      setShowServiceForm(false);
      setSelectedService(null);

      await refreshDashboardData();
    } catch (error) {
      setServiceError(
        error instanceof Error
          ? error.message
          : "Unable to delete service."
      );
    } finally {
      setIsDeletingService(false);
    }
  }

  const navItems = [
    { name: "Overview", icon: "▦" },
    { name: "Incidents", icon: "◈" },
    { name: "Services", icon: "◉" },
    { name: "Monitoring", icon: "⌁" },
  ];

  const serviceModalBusy =
    isSavingService || isUpdatingService || isDeletingService;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">O</div>
          <div>
            <h2>OpsPilot</h2>
            <span>INTELLIGENT OPERATIONS</span>
          </div>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <div className="workspace">
          <div className="workspace-avatar">AC</div>
          <div>
            <strong>Acme Corporation</strong>
            <span>Enterprise workspace</span>
          </div>
          <span className="workspace-arrow">⌄</span>
        </div>

        <div className="nav-label">PLATFORM</div>

        <nav>
          {navItems.map((item) => (
            <button
              key={item.name}
              className={`nav-item ${
                activePage === item.name ? "active" : ""
              }`}
              onClick={() => setActivePage(item.name)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.name}

              {item.name === "Incidents" && (
                <span className="nav-count">
                  {
                    incidents.filter(
                      (i) => i.status !== "Resolved"
                    ).length
                  }
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="ai-card">
            <div className="ai-card-icon">✳</div>
            <strong>AI Assistant</strong>
            <p>
              Intelligent incident investigation is coming soon.
            </p>
            <span className="coming-soon">COMING SOON</span>
          </div>

          <div className="user-profile">
            <div className="user-avatar">NF</div>
            <div>
              <strong>Administrator</strong>
              <span>Platform Admin</span>
            </div>
            <span className="user-menu">···</span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span>/</span> {activePage}
          </div>

          <div className="topbar-right">
            <span className="environment">
              <i /> All systems environment
            </span>
            <button className="icon-button" aria-label="Notifications">
              ♧
            </button>
            <div className="top-avatar">NF</div>
          </div>
        </header>

        <div className="page-content">
          <section className="page-heading">
            <div>
              <div className="eyebrow">
                OPERATIONS CENTER / 01
              </div>

              <h1>
                {activePage === "Overview"
                  ? "Operations overview"
                  : activePage}
              </h1>

              <p>
                {activePage === "Overview"
                  ? "Monitor your infrastructure and stay ahead of incidents."
                  : "Manage and monitor your IT operations from one place."}
              </p>
            </div>

            <button
              className="primary-button"
              onClick={() => {
                if (activePage === "Services") {
                  openCreateService();
                } else {
                  setFormError("");
                  setShowForm(true);
                }
              }}
            >
              <span>＋</span>
              {activePage === "Services"
                ? "Create service"
                : "Create incident"}
            </button>
          </section>

          {isLoading && <p>Loading dashboard data...</p>}

          {apiError && (
            <p role="alert">Dashboard error: {apiError}</p>
          )}

          {activePage === "Overview" && (
            <>
              <div className="status-banner">
                <div className="status-symbol">✓</div>
                <div>
                  <strong>
                    {services.some(
                      (service) => service.status !== "Operational"
                    )
                      ? "Systems operational with services requiring attention"
                      : "All monitored services operational"}
                  </strong>
                  <span>
                    {services.filter(
                      (service) => service.status !== "Operational"
                    ).length}{" "}
                    service(s) require attention.
                  </span>
                </div>
                <span className="banner-time">LIVE STATUS</span>
              </div>

              <section className="metrics-grid">
                <Metric
                  label="Total incidents"
                  value={incidents.length.toString()}
                  change="Across all records"
                  icon="◈"
                />

                <Metric
                  label="Active incidents"
                  value={incidents
                    .filter((i) => i.status !== "Resolved")
                    .length.toString()}
                  change="Requires attention"
                  icon="⚑"
                />

                <Metric
                  label="Operational services"
                  value={`${services.filter(
                    (s) => s.status === "Operational"
                  ).length}/${services.length}`}
                  change="Service availability"
                  icon="◉"
                />

                <Metric
                  label="Average service uptime"
                  value={
                    services.length
                      ? `${(
                          services.reduce(
                            (total, service) => total + Number(service.uptime.replace("%", "")),
                            0
                          ) / services.length
                        ).toFixed(2)}%`
                      : "N/A"
                  }
                  change="Last 30 days"
                  icon="⌁"
                />
              </section>

              <div className="section-heading">
                <div>
                  <h2>Recent incidents</h2>
                  <p>Latest events across your infrastructure</p>
                </div>

                <button
                  className="text-button"
                  onClick={() => setActivePage("Incidents")}
                >
                  View all incidents →
                </button>
              </div>

              <IncidentTable
                incidents={incidents.slice(0, 4)}
                onSelect={openIncident}
              />

              <div className="section-heading services-heading">
                <div>
                  <h2>Service health</h2>
                  <p>Current status of your monitored services</p>
                </div>

                <button
                  className="text-button"
                  onClick={() => setActivePage("Services")}
                >
                  View services →
                </button>
              </div>

              <ServiceGrid
                services={services}
                onSelect={openService}
              />
            </>
          )}

          {activePage === "Incidents" && (
            <>
              <section className="metrics-grid">
                <Metric
                  label="Total incidents"
                  value={incidents.length.toString()}
                  change="All recorded incidents"
                  icon="◈"
                />

                <Metric
                  label="Active incidents"
                  value={incidents
                    .filter((i) => i.status !== "Resolved")
                    .length.toString()}
                  change="Not yet resolved"
                  icon="⚑"
                />

                <Metric
                  label="Resolved"
                  value={incidents
                    .filter((i) => i.status === "Resolved")
                    .length.toString()}
                  change="Completed incidents"
                  icon="✓"
                />

                <Metric
                  label="Critical priority"
                  value={incidents
                    .filter((i) => i.priority === "Critical")
                    .length.toString()}
                  change="Highest severity"
                  icon="!"
                />
              </section>

              <div className="section-heading">
                <div>
                  <h2>Incident register</h2>
                  <p>
                    Track, search and manage operational incidents.
                    Select a row to view or edit it.
                  </p>
                </div>
              </div>

              <input
                className="search-input"
                placeholder="Search incidents..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              <IncidentTable
                incidents={filteredIncidents}
                onSelect={openIncident}
              />
            </>
          )}

          {activePage === "Services" && (
            <>
              <div className="metrics-grid">
                <Metric
                  label="Total services"
                  value={services.length.toString()}
                  change="Registered services"
                  icon="◉"
                />

                <Metric
                  label="Operational"
                  value={services.filter(
                    (s) => s.status === "Operational"
                  ).length.toString()}
                  change="Running normally"
                  icon="✓"
                />

                <Metric
                  label="Needs attention"
                  value={services.filter(
                    (s) =>
                      s.status === "Degraded" ||
                      s.status === "Outage"
                  ).length.toString()}
                  change="Degraded or unavailable"
                  icon="!"
                />

                <Metric
                  label="Maintenance"
                  value={services.filter(
                    (s) => s.status === "Maintenance"
                  ).length.toString()}
                  change="Under maintenance"
                  icon="⌁"
                />
              </div>

              <div className="section-heading">
                <div>
                  <h2>Monitored services</h2>
                  <p>
                    Select a service card to view or manage its details.
                  </p>
                </div>
              </div>

              <ServiceGrid
                services={services}
                onSelect={openService}
              />
            </>
          )}

          {activePage === "Monitoring" && <MonitoringPanel />}

          <footer>
            <span>
              OpsPilot <span className="footer-dot">●</span>{" "}
              Development environment
            </span>
            <span>Platform preview · v0.1.0</span>
          </footer>
        </div>
      </main>

      {/* Create incident modal */}

      {showForm && (
        <div
          className="modal-backdrop"
          onClick={() => {
            if (!isSaving) setShowForm(false);
          }}
        >
          <form
            className="incident-modal"
            onSubmit={createIncident}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-heading">
              <div>
                <span className="eyebrow">
                  INCIDENT MANAGEMENT
                </span>
                <h2>Create incident</h2>
              </div>

              <button
                type="button"
                className="close-button"
                disabled={isSaving}
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>

            <label>Incident title</label>
            <input
              autoFocus
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Describe the incident..."
            />

            <label>Description</label>
            <textarea
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="Add more information about the incident..."
              rows={3}
            />

            <label>Priority</label>
            <select
              value={newPriority}
              onChange={(e) => setNewPriority(e.target.value)}
            >
              {priorityValues.map((priority) => (
                <option key={priority}>{priority}</option>
              ))}
            </select>

            <label>Affected service</label>
            <select
              value={newServiceId}
              onChange={(e) => setNewServiceId(e.target.value)}
            >
              <option value="">Unassigned</option>

              {services.map((service) => (
                <option key={service.apiId} value={service.apiId}>
                  {service.name}
                </option>
              ))}
            </select>

            {formError && <p role="alert">{formError}</p>}

            <button
              type="submit"
              className="primary-button modal-submit"
              disabled={isSaving}
            >
              {isSaving ? "Creating..." : "Create incident →"}
            </button>
          </form>
        </div>
      )}

      {/* Edit incident modal */}

      {selectedIncident && (
        <div
          className="modal-backdrop"
          onClick={() => {
            if (!isUpdating && !isDeleting) {
              setSelectedIncident(null);
            }
          }}
        >
          <form
            className="incident-modal"
            onSubmit={saveIncident}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-heading">
              <div>
                <span className="eyebrow">
                  {selectedIncident.id} · INCIDENT MANAGEMENT
                </span>
                <h2>Edit incident</h2>
              </div>

              <button
                type="button"
                className="close-button"
                disabled={isUpdating || isDeleting}
                onClick={() => setSelectedIncident(null)}
              >
                ×
              </button>
            </div>

            <label>Incident title</label>
            <input
              required
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
            />

            <label>Description</label>
            <textarea
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              placeholder="Add incident details..."
              rows={3}
            />

            <label>Priority</label>
            <select
              value={editPriority}
              onChange={(e) => setEditPriority(e.target.value)}
            >
              {priorityValues.map((priority) => (
                <option key={priority}>{priority}</option>
              ))}
            </select>

            <label>Status</label>
            <select
              value={editStatus}
              onChange={(e) => setEditStatus(e.target.value)}
            >
              {statusValues.map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>

            <label>Affected service</label>
            <select
              value={editServiceId}
              onChange={(e) => setEditServiceId(e.target.value)}
            >
              <option value="">Unassigned</option>

              {services.map((service) => (
                <option key={service.apiId} value={service.apiId}>
                  {service.name}
                </option>
              ))}
            </select>

            {editError && <p role="alert">{editError}</p>}

            <button
              type="submit"
              className="primary-button modal-submit"
              disabled={isUpdating || isDeleting}
            >
              {isUpdating ? "Saving..." : "Save changes →"}
            </button>

            <button
              type="button"
              className="text-button"
              disabled={isUpdating || isDeleting}
              onClick={deleteIncident}
            >
              {isDeleting ? "Deleting..." : "Delete incident"}
            </button>
          </form>
        </div>
      )}

      {/* Create and edit service modal */}

      {showServiceForm && (
        <div
          className="modal-backdrop"
          onClick={() => {
            if (!serviceModalBusy) setShowServiceForm(false);
          }}
        >
          <form
            className="incident-modal"
            onSubmit={saveService}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-heading">
              <div>
                <span className="eyebrow">
                  SERVICE MANAGEMENT
                </span>
                <h2>
                  {selectedService ? "Edit service" : "Create service"}
                </h2>
              </div>

              <button
                type="button"
                className="close-button"
                disabled={serviceModalBusy}
                onClick={() => setShowServiceForm(false)}
              >
                ×
              </button>
            </div>

            <label>Service name</label>
            <input
              autoFocus
              required
              minLength={2}
              maxLength={120}
              value={serviceName}
              onChange={(e) => setServiceName(e.target.value)}
              placeholder="e.g. Payment API"
            />

            <label>Description</label>
            <textarea
              value={serviceDescription}
              onChange={(e) => setServiceDescription(e.target.value)}
              placeholder="Describe what this service does..."
              rows={3}
            />

            <label>Service status</label>
            <select
              value={serviceStatus}
              onChange={(e) => setServiceStatus(e.target.value)}
            >
              {serviceStatusValues.map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>

            <label>Uptime percentage</label>
            <input
              type="number"
              min="0"
              max="100"
              step="0.01"
              required
              value={serviceUptime}
              onChange={(e) => setServiceUptime(e.target.value)}
            />

            {serviceError && <p role="alert">{serviceError}</p>}

            <button
              type="submit"
              className="primary-button modal-submit"
              disabled={serviceModalBusy}
            >
              {isSavingService
                ? "Creating..."
                : isUpdatingService
                  ? "Saving..."
                  : selectedService
                    ? "Save changes →"
                    : "Create service →"}
            </button>

            {selectedService && (
              <button
                type="button"
                className="text-button"
                disabled={serviceModalBusy}
                onClick={deleteService}
              >
                {isDeletingService ? "Deleting..." : "Delete service"}
              </button>
            )}
          </form>
        </div>
      )}
    </div>
  );
}

function Metric({
  label,
  value,
  change,
  icon,
}: {
  label: string;
  value: string;
  change: string;
  icon: string;
}) {
  return (
    <div className="metric-card">
      <div className="metric-top">
        <span>{label}</span>
        <span className="metric-icon">{icon}</span>
      </div>

      <div className="metric-value">{value}</div>

      <div className="metric-change">
        <span className="change-dot" />
        {change}
      </div>
    </div>
  );
}

function IncidentTable({
  incidents,
  onSelect,
}: {
  incidents: DashboardIncident[];
  onSelect: (incident: DashboardIncident) => void;
}) {
  return (
    <div className="table-card">
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>INCIDENT</th>
              <th>SERVICE</th>
              <th>PRIORITY</th>
              <th>STATUS</th>
              <th>CREATED</th>
            </tr>
          </thead>

          <tbody>
            {incidents.map((item) => (
              <tr
                key={item.apiId}
                onClick={() => onSelect(item)}
                style={{ cursor: "pointer" }}
                title="Click to view and edit incident"
              >
                <td>
                  <div className="incident-name">
                    {item.title}
                    <span>{item.id}</span>
                  </div>
                </td>

                <td>{item.service}</td>

                <td>
                  <span
                    className={`priority ${item.priority.toLowerCase()}`}
                  >
                    {item.priority}
                  </span>
                </td>

                <td>
                  <span
                    className={`incident-status ${item.status
                      .toLowerCase()
                      .replace(" ", "-")}`}
                  >
                    <i />
                    {item.status}
                  </span>
                </td>

                <td className="time-cell">{item.time}</td>
              </tr>
            ))}

            {incidents.length === 0 && (
              <tr>
                <td colSpan={5} className="empty-state">
                  No matching incidents found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ServiceGrid({
  services,
  onSelect,
}: {
  services: DashboardService[];
  onSelect: (service: DashboardService) => void;
}) {
  return (
    <div className="service-grid">
      {services.map((service) => (
        <div
          className="service-card"
          key={service.apiId}
          onClick={() => onSelect(service)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onSelect(service);
            }
          }}
          role="button"
          tabIndex={0}
          title="Click to view and edit service"
        >
          <div className="service-card-top">
            <span className="service-symbol">◉</span>

            <span
              className={`service-status ${service.status.toLowerCase()}`}
            >
              <i />
              {service.status}
            </span>
          </div>

          <h3>{service.name}</h3>
          <p>{service.detail}</p>

          <div className="service-uptime">
            <span>30-day availability</span>
            <strong>{service.uptime}</strong>
          </div>

          <div className="uptime-bar">
            <span
              style={{
                width: `${Math.min(
                  100,
                  Math.max(0, Number.parseFloat(service.uptime))
                )}%`,
              }}
            />
          </div>
        </div>
      ))}

      {services.length === 0 && (
        <p className="empty-state">
          No services have been registered yet. Create your first service
          to get started.
        </p>
      )}
    </div>
  );
}

export default App;
