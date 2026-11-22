# opspilot
### AI-Ready IT Operations and Incident Management Platform

OpsPilot is a full-stack IT Operations and Incident Management platform designed to centralise service management, incident tracking, and automated service monitoring.

The project explores how modern software engineering, automation, and AI-assisted capabilities can improve IT operational efficiency, service reliability, and incident response.

**Project Status:** Active Development

---

## Overview

IT teams need reliable ways to monitor services, identify operational problems, manage incidents, and maintain service availability.

OpsPilot aims to address these challenges through a centralised platform combining a REST API, a modern web interface, persistent data storage, and background task processing.

The longer-term vision is to extend the platform with AI-assisted incident analysis, intelligent recommendations, and automated operational workflows.

## Core Features

### Incident Management
- Create and manage IT incidents.
- Track incident information and status.
- Maintain structured incident records.
- Generate and manage incident reference numbers.

### Service Management
- Register and manage IT services.
- Maintain service information and configurations.
- Retrieve and update service records.

### Automated Service Monitoring
- Configure service monitoring.
- Execute scheduled monitoring checks.
- Record monitoring results and history.
- Identify service availability and operational issues.

### Backend and API
- RESTful API architecture.
- Structured request and response schemas.
- Database-backed persistence.
- Database migration management.
- Background task processing.

## Technology Stack

| Component | Technology |
|---|---|
| Backend | Python, FastAPI |
| Frontend | React, TypeScript |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Database migrations | Alembic |
| Background processing | Celery |
| Message broker | Redis |
| Testing | Pytest, Playwright (planned/integration development) |
| Version control | Git, GitHub |

## Architecture

```text
                 OpsPilot
                     |
          React + TypeScript
              Frontend
                     |
                REST API
                     |
              FastAPI Backend
                     |
       +-------------+-------------+
       |             |             |
   Incidents      Services     Monitoring
       |             |             |
       +-------------+-------------+
                     |
                 PostgreSQL
                     |
              Redis + Celery
                     |
             Background Tasks
```

## Project Structure

```text
opspilot/
│
├── backend/
│   ├── core/
│   ├── migrations/
│   ├── models/
│   ├── monitoring/
│   ├── routers/
│   ├── schemas/
│   ├── services/
│   ├── main.py
│   ├── database.py
│   ├── celery_app.py
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── vite.config.ts
│
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

Install the following:

- Python
- Node.js and npm
- PostgreSQL
- Redis

### 1. Clone the repository

```bash
git clone https://github.com/nushryfaiz/opspilot.git
cd opspilot
```

### 2. Configure the backend

```bash
cd backend
python -m venv .venv
```

Activate the environment on Windows:

```powershell
.venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create your local environment configuration using `.env.example` as a template. Configure your own PostgreSQL and Redis connection details.

### 3. Run database migrations

```bash
alembic upgrade head
```

### 4. Start the backend

```bash
uvicorn main:app --reload
```

API documentation:

```text
http://127.0.0.1:8000/docs
```

### 5. Start the frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Use the local URL displayed by Vite.

### 6. Background processing

Redis and the Celery worker and scheduler must be running for background monitoring tasks.

Use the Celery application configuration in `backend/celery_app.py` to start the worker and beat scheduler.

---

## Future Development Roadmap

The long-term development vision includes:

- AI-assisted incident analysis.
- Retrieval-Augmented Generation (RAG) for operational knowledge.
- Intelligent incident classification and recommendations.
- Automated incident response workflows.
- Advanced service health analytics.
- Observability and operational dashboards.
- Comprehensive automated testing.
- Containerisation and CI/CD integration.

These capabilities are part of the planned development roadmap and are not all implemented yet.

## Engineering Objectives

OpsPilot is being developed to explore practical applications of:

- Backend and full-stack software engineering.
- IT service management and operational workflows.
- Automation and background task processing.
- System monitoring and reliability.
- Database design and API development.
- Future AI integration in operational environments.

## Author

**Mohamed Fais Mohamed Nusry**

Computing | IT Operations | Software Engineering | AI-Oriented Systems

GitHub: https://github.com/nushryfaiz

Portfolio: https://nushryfaiz.github.io/portfolio-website

---

*OpsPilot is an independent software engineering project under active development.*
