import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from agent_core.main import app, create_app
from agent_core.settings import CORS_ORIGINS, HOST, PORT


def test_module_exports_fastapi_app() -> None:
    assert isinstance(app, FastAPI)
    assert isinstance(create_app(), FastAPI)


def test_health_returns_ok() -> None:
    response = TestClient(create_app()).get("/health")

    assert response.status_code == 200
    assert response.headers["content-type"] == "application/json"
    assert response.json() == {"status": "ok"}


def test_local_server_defaults() -> None:
    assert HOST == "127.0.0.1"
    assert PORT == 8787
    assert CORS_ORIGINS == (
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    )


@pytest.mark.parametrize("origin", CORS_ORIGINS)
def test_cors_preflight_allows_vite_development_origins(origin: str) -> None:
    response = TestClient(create_app()).options(
        "/health",
        headers={
            "Origin": origin,
            "Access-Control-Request-Method": "GET",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == origin
    assert "GET" in response.headers["access-control-allow-methods"]
    assert response.headers.get("access-control-allow-credentials") is None


def test_cors_does_not_allow_unknown_origin() -> None:
    response = TestClient(create_app()).options(
        "/health",
        headers={
            "Origin": "http://example.com",
            "Access-Control-Request-Method": "GET",
        },
    )

    assert "access-control-allow-origin" not in response.headers
