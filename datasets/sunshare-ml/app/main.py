"""SunShare FastAPI ML Service entrypoint."""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from app import __version__
from app.api.routes import anomaly, consumption, generation, health, recommendations
from app.config import Settings, get_settings
from app.models.load_models import ModelRegistry
from app.services.anomaly_service import AnomalyService
from app.services.consumption_service import ConsumptionService
from app.services.generation_service import GenerationService
from app.services.recommendation_service import RecommendationService


def _configure_logging(level: str) -> None:
    logging.basicConfig(
        level=getattr(logging, level, logging.INFO),
        format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
    )


def create_app(settings: Settings | None = None) -> FastAPI:
    cfg = settings or get_settings()
    _configure_logging(cfg.log_level)
    logger = logging.getLogger("sunshare.api")

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        logger.info("Starting SunShare ML Service v%s (env=%s)", __version__, cfg.env)
        yield
        logger.info("Shutting down SunShare ML Service")

    app = FastAPI(
        title="SunShare ML Service",
        description=(
            "Internal FastAPI microservice providing anomaly checks, monthly consumption "
            "forecasting, weather-based solar generation prototypes, and hybrid energy-saving "
            "recommendations for the SunShare community renewable-energy coordination platform. "
            "Called ONLY by Spring Boot — never directly by React."
        ),
        version=__version__,
        lifespan=lifespan,
    )

    registry = ModelRegistry(cfg)
    app.state.settings = cfg
    app.state.registry = registry
    app.state.anomaly_service = AnomalyService(registry)
    app.state.consumption_service = ConsumptionService(registry)
    app.state.generation_service = GenerationService(registry)
    app.state.recommendation_service = RecommendationService(registry)

    @app.exception_handler(Exception)
    async def safe_global_exception_handler(request: Request, exc: Exception) -> JSONResponse:
        # Never leak stack traces, local file paths, or secrets in HTTP responses.
        logger.exception("Unhandled error processing %s", request.url.path)
        return JSONResponse(
            status_code=500,
            content={"detail": "Internal ML service error."},
        )

    app.include_router(health.router)
    app.include_router(anomaly.router)
    app.include_router(consumption.router)
    app.include_router(generation.router)
    app.include_router(recommendations.router)
    return app


app = create_app()
