from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.routes import router as tarifs_router
from app.core.config import ALLOWED_ORIGINS



def create_app() -> FastAPI:
    app = FastAPI(title="BNA API")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.include_router(tarifs_router,     prefix="/api")
    app.include_router(conditions_router, prefix="/api")
    return app