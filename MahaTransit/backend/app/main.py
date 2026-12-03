import os
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.routes_live import router as live_router
from app.api.routes_transit import router as transit_router
from app.services import db_service

app = FastAPI(title="MahaTransit API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(transit_router)
app.include_router(live_router)


@app.get("/api/health")
def health():
    db_exists = db_service.get_db_path().exists()
    return {"status": "ok", "service": "mahatransit", "sqlite_ready": db_exists}


if os.environ.get("MAHATRANSI_SERVE_FRONTEND") == "1":
    dist_dir = Path(os.environ.get("MAHATRANSI_FRONTEND_DIST", str(Path(__file__).resolve().parents[2] / "frontend" / "dist")))
    if dist_dir.exists():
        app.mount("/", StaticFiles(directory=str(dist_dir), html=True), name="spa")
