"""Install local dependencies and start both EV Insight services."""

import hashlib
import shutil
import subprocess
import sys
import time
from pathlib import Path
from venv import EnvBuilder


ROOT = Path(__file__).resolve().parent
BACKEND = ROOT / "backend"
FRONTEND = ROOT / "frontend"
VENV = BACKEND / ".venv"
PYTHON = VENV / ("Scripts/python.exe" if sys.platform == "win32" else "bin/python")
NODE_MODULES = FRONTEND / "node_modules"
VITE = NODE_MODULES / "vite/bin/vite.js"


def install_if_changed(files, stamp, command, folder):
    fingerprint = hashlib.sha256(b"\0".join(file.read_bytes() for file in files)).hexdigest()
    if not stamp.exists() or stamp.read_text() != fingerprint:
        print(f"Installing {folder.name} dependencies...", flush=True)
        subprocess.run(command, cwd=folder, check=True)
        stamp.write_text(fingerprint)


def prepare(npm):
    for folder in (BACKEND, FRONTEND):
        env = folder / ".env"
        if not env.exists():
            shutil.copyfile(folder / ".env.example", env)

    if not PYTHON.exists():
        print("Creating the backend virtual environment...", flush=True)
        EnvBuilder(with_pip=True).create(VENV)

    install_if_changed(
        [BACKEND / "requirements.txt"],
        VENV / ".ev-insight-dependencies",
        [PYTHON, "-m", "pip", "--disable-pip-version-check", "install", "-r", "requirements.txt"],
        BACKEND,
    )
    install_if_changed(
        [FRONTEND / "package.json", FRONTEND / "package-lock.json"],
        NODE_MODULES / ".ev-insight-dependencies",
        [npm, "ci"],
        FRONTEND,
    )


def main():
    if sys.version_info[:2] != (3, 12):
        command = "py -3.12 dev.py" if sys.platform == "win32" else "python3.12 dev.py"
        print(f"Run EV Insight with Python 3.12: {command}", file=sys.stderr)
        return 1

    node = shutil.which("node")
    npm = shutil.which("npm.cmd" if sys.platform == "win32" else "npm")
    if not node or not npm:
        print("Install Node.js with npm, then run this command again.", file=sys.stderr)
        return 1

    processes = []
    try:
        prepare(npm)
        processes.append(subprocess.Popen(
            [PYTHON, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000"],
            cwd=BACKEND,
        ))
        processes.append(subprocess.Popen(
            [node, VITE, "--host", "localhost", "--port", "5173", "--strictPort"],
            cwd=FRONTEND,
        ))
        print("App: http://localhost:5173  |  API docs: http://127.0.0.1:8000/docs", flush=True)
        print("Press Ctrl+C to stop both services.", flush=True)
        while all(process.poll() is None for process in processes):
            time.sleep(0.25)
        return next((process.returncode for process in processes if process.returncode), 0)
    except KeyboardInterrupt:
        return 0
    except (OSError, subprocess.CalledProcessError) as error:
        print(f"Could not start EV Insight: {error}", file=sys.stderr)
        return 1
    finally:
        for process in processes:
            if process.poll() is None:
                process.terminate()
        for process in processes:
            process.wait()


if __name__ == "__main__":
    raise SystemExit(main())
