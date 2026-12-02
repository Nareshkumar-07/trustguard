"""One-command TrustGuard launcher.

Checks Python & Node.js, creates/reuses virtual environment if needed,
installs dependencies, initializes SQLite + Knowledge Base + demo seed,
starts FastAPI backend (port 8000) and React frontend (port 3000),
and opens http://localhost:3000 in the default browser.
"""

from __future__ import annotations

import os
import shutil
import subprocess
import sys
import time
import urllib.request
import webbrowser
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent
BACKEND_DIR = ROOT_DIR / "backend"
FRONTEND_DIR = ROOT_DIR / "frontend"
VENV_DIR = BACKEND_DIR / ".venv"


def _venv_python() -> Path:
    if os.name == "nt":
        return VENV_DIR / "Scripts" / "python.exe"
    return VENV_DIR / "bin" / "python"


def _npm_cmd() -> str:
    return "npm.cmd" if os.name == "nt" else "npm"


def check_prerequisites() -> None:
    print("[1/7] Checking Python and Node.js availability...")
    if sys.version_info < (3, 10):
        raise RuntimeError(f"Python 3.10+ required, found {sys.version}")
    node = shutil.which("node")
    npm = shutil.which(_npm_cmd()) or shutil.which("npm")
    if not node or not npm:
        raise RuntimeError("Node.js and npm are required. Please install Node.js 18+.")
    print(f"      Python: {sys.version.split()[0]} | Node: {subprocess.check_output(['node', '--version'], text=True).strip()}")


def setup_backend_env() -> Path:
    print("[2/7] Preparing Python environment for backend...")
    vpy = _venv_python()
    # If core packages are already available in the active Python and no .venv exists yet,
    # reuse active Python or create venv with --system-site-packages for fast offline startup.
    if not vpy.exists():
        try:
            subprocess.check_call(
                [sys.executable, "-c", "import fastapi, uvicorn, pydantic"],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            print("      Core backend packages already available in active Python.")
            return Path(sys.executable)
        except Exception:
            pass
        try:
            subprocess.check_call([sys.executable, "-m", "venv", "--system-site-packages", str(VENV_DIR)])
        except Exception as exc:
            print(f"      Warning: could not create .venv ({exc}); using current Python interpreter.")
            return Path(sys.executable)

    py = vpy if vpy.exists() else Path(sys.executable)
    try:
        subprocess.check_call(
            [str(py), "-c", "import fastapi, uvicorn, pydantic, reportlab"],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        print("[3/7] Backend requirements already satisfied.")
        return py
    except Exception:
        pass

    print("[3/7] Installing backend requirements...")
    req_file = BACKEND_DIR / "requirements.txt"
    try:
        subprocess.check_call([str(py), "-m", "pip", "install", "-q", "-r", str(req_file)])
    except Exception as exc:
        print(f"      Note: pip install encountered an issue ({exc}). Checking if core packages are already installed...")
        subprocess.check_call([str(py), "-c", "import fastapi, uvicorn, pydantic"])
    return py


def setup_frontend_env() -> None:
    print("[4/7] Checking frontend dependencies...")
    node_modules = FRONTEND_DIR / "node_modules"
    if not node_modules.exists():
        subprocess.check_call([_npm_cmd(), "install"], cwd=str(FRONTEND_DIR))
    else:
        print("      node_modules already present.")


def init_data(py: Path) -> None:
    print("[5/7] Initializing SQLite database, knowledge base, and synthetic demo seed...")
    init_code = (
        "import sys; sys.path.insert(0, '.'); "
        "from database.db import init_db; "
        "from knowledge_base.vector_store import vector_store; "
        "from database.seed import seed_database; "
        "init_db(); kb = vector_store.load(); stats = seed_database(); "
        "print(f'      Loaded {kb} KB docs; Seed stats: {stats}')"
    )
    subprocess.check_call([str(py), "-c", init_code], cwd=str(BACKEND_DIR))


def wait_for_http(url: str, timeout_s: float = 35.0) -> bool:
    deadline = time.time() + timeout_s
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=2.0) as resp:
                if resp.status < 500:
                    return True
        except Exception:
            time.sleep(0.6)
    return False


def print_credentials() -> None:
    print("\n" + "=" * 68)
    print("  TrustGuard Clinical Triage & Decision-Support System is LIVE!")
    print("=" * 68)
    print("  Frontend UI : http://localhost:3000")
    print("  Backend API : http://localhost:8000/docs")
    print(f"  Mode        : {'MOCK_ENGINE (No OPENAI_API_KEY)' if not os.getenv('OPENAI_API_KEY') else 'OPENAI_GPT'}")
    print("\n  Demo Credentials:")
    print("    Patient       : patient.demo   / Patient123!")
    print("    Nurse         : nurse.demo     / Nurse123!")
    print("    Clinician     : clinician.demo / Clinician123!")
    print("    Administrator : admin.demo     / Admin123!")
    print("\n  Press Ctrl+C to stop both backend and frontend servers.")
    print("=" * 68 + "\n")


def main() -> None:
    check_prerequisites()
    py = setup_backend_env()
    setup_frontend_env()
    init_data(py)

    print("[6/7] Starting FastAPI backend on http://localhost:8000 ...")
    backend_proc = subprocess.Popen(
        [str(py), "-m", "uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"],
        cwd=str(BACKEND_DIR),
    )

    print("[7/7] Starting React frontend on http://localhost:3000 ...")
    frontend_proc = subprocess.Popen(
        [_npm_cmd(), "run", "dev", "--", "--port", "3000"],
        cwd=str(FRONTEND_DIR),
    )

    try:
        wait_for_http("http://127.0.0.1:8000/api/health", timeout_s=30.0)
        wait_for_http("http://127.0.0.1:3000", timeout_s=30.0)
        print_credentials()
        webbrowser.open("http://localhost:3000")

        while True:
            if backend_proc.poll() is not None:
                raise RuntimeError("Backend server exited unexpectedly.")
            if frontend_proc.poll() is not None:
                raise RuntimeError("Frontend server exited unexpectedly.")
            time.sleep(1.0)
    except KeyboardInterrupt:
        print("\nShutting down TrustGuard servers...")
    finally:
        for proc in (frontend_proc, backend_proc):
            if proc.poll() is None:
                proc.terminate()
                try:
                    proc.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    proc.kill()


if __name__ == "__main__":
    main()
