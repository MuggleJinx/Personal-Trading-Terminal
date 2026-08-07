from fastapi import FastAPI
from fastapi.testclient import TestClient

from agent_core.main import app, create_app


def test_module_exports_fastapi_app() -> None:
    assert isinstance(app, FastAPI)
    assert isinstance(create_app(), FastAPI)


def test_health_returns_ok() -> None:
    response = TestClient(create_app()).get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
