
import time
from fastapi import FastAPI, Request
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response
from prometheus_client import Counter, Histogram, generate_latest, CONTENT_TYPE_LATEST

# --- Métriques exposées ---

REQUEST_COUNT = Counter(
    "fastapi_requests_total",
    "Nombre total de requêtes reçues par l'API FastAPI",
    ["method", "handler", "status_code"],
)

REQUEST_LATENCY = Histogram(
    "fastapi_request_duration_seconds",
    "Durée des requêtes FastAPI en secondes",
    ["method", "handler"],
)


class PrometheusMiddleware(BaseHTTPMiddleware):
    """Mesure chaque requête HTTP entrante et alimente les métriques Prometheus."""

    async def dispatch(self, request: Request, call_next):
        # On utilise le path "template" (ex: /api/tarifs/{id}) si disponible,
        # sinon le path brut, pour éviter d'avoir une métrique par valeur d'id.
        start_time = time.time()
        response = await call_next(request)
        duration = time.time() - start_time

        handler = request.scope.get("route")
        handler_path = handler.path if handler is not None else request.url.path

        REQUEST_COUNT.labels(
            method=request.method,
            handler=handler_path,
            status_code=response.status_code,
        ).inc()

        REQUEST_LATENCY.labels(
            method=request.method,
            handler=handler_path,
        ).observe(duration)

        return response


def setup_metrics(app: FastAPI) -> None:
    """
    À appeler une seule fois dans main.py juste après la création de `app`.

    Exemple dans main.py :
        from metrics_middleware import setup_metrics
        app = FastAPI()
        setup_metrics(app)
    """
    app.add_middleware(PrometheusMiddleware)

    @app.get("/metrics", include_in_schema=False)
    async def metrics():
        return Response(generate_latest(), media_type=CONTENT_TYPE_LATEST)