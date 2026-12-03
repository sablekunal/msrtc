import json
import os
import subprocess
from pathlib import Path
from typing import Any, Dict

from fastapi import HTTPException

ROOT_DIR = Path(__file__).resolve().parents[3]


def resolve_engine_path() -> Path:
    env_path = os.environ.get("MAHATRANSI_ENGINE_PATH")
    if env_path:
        p = Path(env_path)
        if p.exists():
            return p
    for candidate in [
        ROOT_DIR / "algorithm-engine" / "build" / "mahatransit_engine.exe",
        ROOT_DIR / "algorithm-engine" / "build" / "mahatransit_engine",
    ]:
        if candidate.exists():
            return candidate
    raise HTTPException(status_code=503, detail="MahaTransit C++ routing engine binary not found")


def invoke_engine(payload: Dict[str, Any], timeout_s: float = 30.0) -> Dict[str, Any]:
    binary = resolve_engine_path()
    try:
        proc = subprocess.run(
            [str(binary)],
            input=json.dumps(payload),
            text=True,
            capture_output=True,
            timeout=timeout_s,
            check=False,
        )
    except subprocess.TimeoutExpired as exc:
        raise HTTPException(status_code=504, detail="Routing engine timed out") from exc
    except OSError as exc:
        raise HTTPException(status_code=503, detail=f"Failed to launch routing engine: {exc}") from exc

    if proc.returncode != 0:
        raise HTTPException(status_code=502, detail=f"Routing engine error: {proc.stderr.strip() or proc.stdout.strip()}")

    try:
        return json.loads(proc.stdout)
    except json.JSONDecodeError as exc:
        raise HTTPException(status_code=502, detail="Invalid JSON from routing engine") from exc
