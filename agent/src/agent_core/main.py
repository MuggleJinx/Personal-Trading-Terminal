from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from agent_core.settings import CORS_ORIGINS


def create_app() -> FastAPI:
    application = FastAPI()
    application.add_middleware(
        CORSMiddleware,
        allow_origins=list(CORS_ORIGINS),
        allow_methods=["GET"],
        allow_headers=["*"],
        allow_credentials=False,
    )

    @application.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    return application


app = create_app()
