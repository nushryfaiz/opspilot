from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routers import incidents, services, monitoring


app = FastAPI(
    title="OpsPilot API",
    description="AI-powered IT Operations and Incident Management Platform",
    version="1.0.0",
)

app.include_router(incidents.router)
app.include_router(services.router)
app.include_router(monitoring.router)


app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {
        "message": "Welcome to OpsPilot API",
        "status": "running",
    }


@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "service": "OpsPilot Backend",
    }

