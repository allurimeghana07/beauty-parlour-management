"""FastAPI entrypoint for Lumière Atelier Beauty Parlour Appointment Management System."""

from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.database.seed import init_db
from app.routers import (
    admin,
    appointments,
    auth,
    beauticians,
    customers,
    notifications,
    offers,
    payments,
    public,
    reviews,
    services,
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("lumiere")


@asynccontextmanager
async def lifespan(_: FastAPI):
    try:
        init_db()
        logger.info("Database schema verified and seeded.")
    except Exception as exc:
        logger.warning(
            "Could not auto-initialize database on startup (%s). "
            "Check your MySQL connection settings in .env.",
            exc,
        )
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="Complete REST API for the Lumière Atelier Beauty Parlour Appointment Management System.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.FRONTEND_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

API_PREFIX = "/api"
app.include_router(public.router, prefix=API_PREFIX)
app.include_router(auth.router, prefix=API_PREFIX)
app.include_router(services.router, prefix=API_PREFIX)
app.include_router(beauticians.router, prefix=API_PREFIX)
app.include_router(appointments.router, prefix=API_PREFIX)
app.include_router(customers.router, prefix=API_PREFIX)
app.include_router(payments.router, prefix=API_PREFIX)
app.include_router(reviews.router, prefix=API_PREFIX)
app.include_router(offers.router, prefix=API_PREFIX)
app.include_router(notifications.router, prefix=API_PREFIX)
app.include_router(admin.router, prefix=API_PREFIX)


@app.get("/")
def root():
    return {
        "name": settings.APP_NAME,
        "docs": "/docs",
        "api_prefix": API_PREFIX,
    }
