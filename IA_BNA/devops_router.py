"""
devops_router.py — Monitoring et gestion des conteneurs Docker (bna-spring-boot, bna-fastapi, bna-angular)
"""
from fastapi import APIRouter, HTTPException, Query
from typing import List
import docker
from docker.errors import NotFound, APIError

router = APIRouter(prefix="/api/devops", tags=["devops"])

# Connexion au démon Docker.
# En local (hors conteneur) : utilise la config par défaut (npipe sur Windows, socket sur Linux/Mac).
# Si FastAPI tourne DANS un conteneur, il faut monter /var/run/docker.sock (voir docker-compose.yml).
try:
    client = docker.from_env()
except Exception as e:
    print(f"⚠️ Impossible de se connecter au démon Docker : {e}")
    client = None


def _service_name_from_container(container_name: str) -> str:
    """Déduit un nom de service lisible à partir du nom du conteneur."""
    mapping = {
        "bna-spring-boot": "Backend Spring Boot",
        "bna-fastapi": "Backend FastAPI (IA)",
        "bna-angular": "Frontend Angular",
    }
    return mapping.get(container_name, container_name)


def _uptime_str(container) -> str:
    try:
        started_at = container.attrs["State"]["StartedAt"]
        from datetime import datetime, timezone
        started = datetime.fromisoformat(started_at.replace("Z", "+00:00"))
        delta = datetime.now(timezone.utc) - started
        heures = int(delta.total_seconds() // 3600)
        minutes = int((delta.total_seconds() % 3600) // 60)
        return f"{heures}h{minutes:02d}m"
    except Exception:
        return "inconnu"


@router.get("/services")
def get_services():
    """Liste les conteneurs bna-* avec leur statut."""
    if client is None:
        raise HTTPException(status_code=503, detail="Démon Docker inaccessible depuis le backend.")

    noms_recherches = ["bna-spring-boot", "bna-fastapi", "bna-angular"]
    resultat = []

    for nom in noms_recherches:
        try:
            container = client.containers.get(nom)
            statut = "UP" if container.status == "running" else "DOWN"
            resultat.append({
                "serviceName": _service_name_from_container(nom),
                "containerName": nom,
                "status": statut,
                "image": container.image.tags[0] if container.image.tags else container.image.short_id,
                "containerId": container.short_id,
                "uptime": _uptime_str(container) if statut == "UP" else "-",
            })
        except NotFound:
            resultat.append({
                "serviceName": _service_name_from_container(nom),
                "containerName": nom,
                "status": "INCONNU",
                "image": "-",
                "containerId": "-",
                "uptime": "-",
            })
        except APIError as e:
            resultat.append({
                "serviceName": _service_name_from_container(nom),
                "containerName": nom,
                "status": "INCONNU",
                "image": "-",
                "containerId": "-",
                "uptime": f"erreur: {e}",
            })

    return resultat


@router.get("/services/{container_name}/logs")
def get_logs(container_name: str, lines: int = Query(100, ge=1, le=2000)):
    """Récupère les N dernières lignes de logs d'un conteneur."""
    if client is None:
        raise HTTPException(status_code=503, detail="Démon Docker inaccessible depuis le backend.")
    try:
        container = client.containers.get(container_name)
    except NotFound:
        raise HTTPException(status_code=404, detail=f"Conteneur '{container_name}' introuvable.")

    raw_logs = container.logs(tail=lines, timestamps=False).decode("utf-8", errors="replace")
    log_lines = raw_logs.splitlines()

    return {
        "containerName": container_name,
        "lines": log_lines,
    }


@router.post("/services/{container_name}/restart")
def restart_service(container_name: str):
    """Redémarre un conteneur Docker."""
    if client is None:
        raise HTTPException(status_code=503, detail="Démon Docker inaccessible depuis le backend.")
    try:
        container = client.containers.get(container_name)
        container.restart(timeout=10)
        return {
            "success": True,
            "message": f"Le service '{container_name}' a été redémarré avec succès.",
        }
    except NotFound:
        raise HTTPException(status_code=404, detail=f"Conteneur '{container_name}' introuvable.")
    except APIError as e:
        return {
            "success": False,
            "message": f"Erreur lors du redémarrage : {e}",
        }