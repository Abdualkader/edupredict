#!/usr/bin/env python3
"""EduPredict All-in-One Bootstrap & Runner Script

Checks requirements, installs missing dependencies, configures database & models,
and starts both the FastAPI backend and Next.js frontend concurrently.
"""

import os
import sys
import time
import socket
import subprocess
import shutil
import webbrowser
import argparse
from typing import List

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass

# Enable ANSI colors in Windows terminal
if sys.platform == "win32":
    os.system("")

ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.join(ROOT_DIR, "backend")
FRONTEND_DIR = os.path.join(ROOT_DIR, "frontend")
DATA_DIR = os.path.join(ROOT_DIR, "data")
ARTIFACTS_DIR = os.path.join(BACKEND_DIR, "artifacts")

# ANSI Color codes for clean output
GREEN = "\033[92m"
YELLOW = "\033[93m"
CYAN = "\033[96m"
RED = "\033[91m"
BOLD = "\033[1m"
RESET = "\033[0m"


def print_step(title: str):
    print(f"\n{BOLD}{CYAN}==> {title}{RESET}")


def print_success(msg: str):
    print(f"  {GREEN}[OK] {msg}{RESET}")


def print_warning(msg: str):
    print(f"  {YELLOW}[!] {msg}{RESET}")


def print_error(msg: str):
    print(f"  {RED}[X] {msg}{RESET}")


def check_python_version():
    print_step("Checking Python Environment")
    ver = sys.version_info
    if ver.major < 3 or (ver.major == 3 and ver.minor < 10):
        print_error(f"Python 3.10+ required. Found Python {ver.major}.{ver.minor}.{ver.micro}")
        sys.exit(1)
    print_success(f"Python {ver.major}.{ver.minor}.{ver.micro} verified.")


def check_node_version():
    print_step("Checking Node.js & npm Environment")
    node_path = shutil.which("node")
    npm_path = shutil.which("npm")
    
    if not node_path or not npm_path:
        print_error("Node.js or npm is not installed or not in PATH. Please install Node.js (v18+).")
        sys.exit(1)
        
    try:
        node_ver = subprocess.check_output([node_path, "--version"], text=True).strip()
        npm_ver = subprocess.check_output([npm_path, "--version"], text=True).strip()
        print_success(f"Node.js {node_ver} and npm {npm_ver} found.")
    except Exception as e:
        print_warning(f"Could not check exact Node.js version: {e}")


def is_port_open(host: str, port: int, timeout: float = 1.0) -> bool:
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    s.settimeout(timeout)
    try:
        s.connect((host, port))
        s.close()
        return True
    except Exception:
        return False


def check_and_start_mysql():
    print_step("Checking MySQL / MariaDB (XAMPP / Local)")
    if is_port_open("127.0.0.1", 3306):
        print_success("MySQL is already running on 127.0.0.1:3306.")
        return True

    print_warning("MySQL is not running on port 3306. Attempting to start MySQL...")
    started = False

    if sys.platform == "win32":
        xampp_candidates = [
            r"C:\xampp\mysql_start.bat",
            r"C:\xampp\mysql\bin\mysqld.exe",
            r"D:\xampp\mysql_start.bat",
            r"D:\xampp\mysql\bin\mysqld.exe",
        ]
        for path in xampp_candidates:
            if os.path.exists(path):
                print(f"  Starting MySQL using: {path}")
                try:
                    if path.endswith(".bat"):
                        subprocess.Popen(["cmd.exe", "/c", path], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                    else:
                        my_ini = os.path.join(os.path.dirname(path), "my.ini")
                        cmd = [path]
                        if os.path.exists(my_ini):
                            cmd.append(f"--defaults-file={my_ini}")
                        subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                    started = True
                    break
                except Exception as e:
                    print_warning(f"Failed to start MySQL via {path}: {e}")

    elif sys.platform == "darwin":  # macOS
        mac_candidates = [
            # XAMPP for Mac
            ["/Applications/XAMPP/xamppfiles/xampp", "startmysql"],
            # Homebrew MySQL / MariaDB
            ["brew", "services", "start", "mysql"],
            ["brew", "services", "start", "mariadb"],
            # Official MySQL DMG installation
            ["/usr/local/mysql/support-files/mysql.server", "start"],
            # General mysql.server if available in PATH
            ["mysql.server", "start"],
        ]
        for cmd in mac_candidates:
            if shutil.which(cmd[0]) or os.path.exists(cmd[0]):
                print(f"  Attempting to start MySQL via: {' '.join(cmd)}")
                try:
                    res = subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                    if res.returncode == 0:
                        started = True
                        break
                except Exception:
                    pass

    else:  # Linux
        linux_candidates = [
            ["sudo", "systemctl", "start", "mysql"],
            ["sudo", "service", "mysql", "start"],
            ["/opt/lampp/lampp", "startmysql"],
        ]
        for cmd in linux_candidates:
            if shutil.which(cmd[0]) or os.path.exists(cmd[0]):
                try:
                    subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                    started = True
                    break
                except Exception:
                    pass

    # Wait for MySQL to bind to 3306
    for _ in range(12):
        time.sleep(1)
        if is_port_open("127.0.0.1", 3306):
            print_success("MySQL started successfully on port 3306!")
            return True

    print_warning("Could not automatically connect to MySQL on port 3306.")
    print_warning("Switching automatically to SQLite database fallback (all ML models and predictions work seamlessly).")
    return False


def ensure_env_file():
    print_step("Checking Environment Configuration (.env)")
    env_file = os.path.join(ROOT_DIR, ".env")
    env_example = os.path.join(ROOT_DIR, ".env.example")
    
    if not os.path.exists(env_file):
        if os.path.exists(env_example):
            shutil.copy(env_example, env_file)
            print_success("Created .env from .env.example template.")
        else:
            print_warning(".env not found and .env.example missing.")
    else:
        print_success(".env configuration file is present.")


def install_backend_dependencies():
    print_step("Installing / Verifying Backend Python Dependencies")
    req_file = os.path.join(BACKEND_DIR, "requirements.txt")
    if not os.path.exists(req_file):
        print_error(f"Missing {req_file}")
        return
        
    try:
        cmd = [sys.executable, "-m", "pip", "install", "-r", req_file, "--quiet"]
        subprocess.check_call(cmd)
        print_success("Python dependencies verified.")
    except subprocess.CalledProcessError as e:
        print_error(f"Pip install failed with code {e.returncode}")
        sys.exit(1)


def install_frontend_dependencies():
    print_step("Installing / Verifying Frontend Node Dependencies")
    npm_cmd = shutil.which("npm.cmd") or shutil.which("npm")
    node_modules = os.path.join(FRONTEND_DIR, "node_modules")
    
    if not os.path.exists(node_modules):
        print("  Running npm install in frontend/ (this may take a moment)...")
        try:
            subprocess.check_call([npm_cmd, "install"], cwd=FRONTEND_DIR)
            print_success("Frontend node_modules installed.")
        except subprocess.CalledProcessError as e:
            print_error(f"npm install failed with code {e.returncode}")
            sys.exit(1)
    else:
        print_success("Frontend node_modules already present.")


def ensure_database_and_migrations(use_mysql: bool = True):
    print_step("Setting Up Database & Migrations")
    if not use_mysql:
        print_warning("MySQL is not available; initializing SQLite database tables...")
        try:
            init_code = (
                "from app.db.base import Base\n"
                "from app.db.session import engine\n"
                "Base.metadata.create_all(bind=engine)\n"
                "print('  [OK] SQLite database initialized successfully.')\n"
            )
            subprocess.check_call([sys.executable, "-c", init_code], cwd=BACKEND_DIR)
            print_success("Database schema initialized (SQLite fallback mode).")
        except Exception as e:
            print_warning(f"Note on SQLite initialization: {e}")
        return

    # Verify/create edupredict_db database
    db_create_code = (
        "import pymysql\n"
        "conn = pymysql.connect(host='127.0.0.1', port=3306, user='root', password='')\n"
        "cur = conn.cursor()\n"
        "cur.execute('CREATE DATABASE IF NOT EXISTS edupredict_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;')\n"
        "conn.close()\n"
    )
    subprocess.check_call([sys.executable, "-c", db_create_code], cwd=BACKEND_DIR)
    print_success("Database 'edupredict_db' verified.")

    # Run Alembic migrations
    try:
        subprocess.check_call([sys.executable, "-m", "alembic", "upgrade", "head"], cwd=BACKEND_DIR)
        print_success("Alembic migrations applied (database schema is up to date).")
    except subprocess.CalledProcessError as e:
        print_error(f"Alembic migration failed with code {e.returncode}")
        sys.exit(1)

    # Seed development data
    try:
        subprocess.check_call([sys.executable, "scripts/seed.py"], cwd=BACKEND_DIR)
        print_success("Development data seeded.")
    except Exception as e:
        print_warning(f"Seeding check warning: {e}")


def ensure_ml_models():
    print_step("Verifying Machine Learning Models")
    preprocessor_joblib = os.path.join(ARTIFACTS_DIR, "preprocessor.joblib")
    linear_joblib = os.path.join(ARTIFACTS_DIR, "linear_regression.joblib")
    
    if not os.path.exists(preprocessor_joblib) or not os.path.exists(linear_joblib):
        print_warning("ML artifacts not found. Running training pipeline...")
        train_script = os.path.join(BACKEND_DIR, "training", "train.py")
        subprocess.check_call([sys.executable, train_script], cwd=BACKEND_DIR)
        print_success("Models trained and artifacts saved.")
    else:
        print_success("Trained models & preprocessing artifacts are ready.")


def run_application():
    print("\n" + "=" * 75)
    print(f"{BOLD}{GREEN}           EduPredict — Starting Servers Concurrently{RESET}")
    print("=" * 75)
    print(f"  {CYAN}Backend URL:{RESET}     http://127.0.0.1:8000")
    print(f"  {CYAN}API Docs (Swagger):{RESET} http://127.0.0.1:8000/api/v1/docs")
    print(f"  {CYAN}Frontend App:{RESET}    http://localhost:3000")
    print(f"  {YELLOW}Press Ctrl+C to stop both servers at any time.{RESET}\n")

    npm_cmd = shutil.which("npm.cmd") or shutil.which("npm")
    
    python_cmd = sys.executable
    if sys.platform != "win32":
        venv_py = os.path.join(ROOT_DIR, ".venv", "bin", "python")
        if os.path.exists(venv_py):
            python_cmd = venv_py

    # 1. Start FastAPI Backend
    backend_proc = subprocess.Popen(
        [python_cmd, "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"],
        cwd=BACKEND_DIR
    )
    
    # 2. Start Next.js Frontend
    frontend_proc = subprocess.Popen(
        [npm_cmd, "run", "dev"],
        cwd=FRONTEND_DIR
    )

    # Give backend 2 seconds to initialize then offer to open browser
    time.sleep(2)
    try:
        webbrowser.open("http://localhost:3000")
    except Exception:
        pass

    try:
        # Keep process alive
        while True:
            time.sleep(1)
            # If any process terminated prematurely
            if backend_proc.poll() is not None:
                print_error(f"Backend stopped with code {backend_proc.poll()}")
                break
            if frontend_proc.poll() is not None:
                print_error(f"Frontend stopped with code {frontend_proc.poll()}")
                break
    except KeyboardInterrupt:
        print("\n\nShutting down EduPredict servers gracefully...")
    finally:
        for p in [backend_proc, frontend_proc]:
            try:
                p.terminate()
                p.wait(timeout=3)
            except Exception:
                try:
                    p.kill()
                except Exception:
                    pass
        print_success("All servers stopped successfully. Goodbye!")


def main():
    parser = argparse.ArgumentParser(
        description="EduPredict System: Automatic Environment Verification, Dependency Installer, and Runner."
    )
    parser.add_argument(
        "--check-only",
        action="store_true",
        help="Only verify environment requirements (Python, Node, MySQL, .env) and exit.",
    )
    parser.add_argument(
        "--setup-only",
        action="store_true",
        help="Verify environment, install/download dependencies, run migrations and seed, then exit.",
    )
    args = parser.parse_args()

    print("=" * 75)
    print(f"{BOLD}  EduPredict — Automatic Environment Verification & Application Launcher{RESET}")
    print("=" * 75)
    
    check_python_version()
    check_node_version()
    mysql_available = check_and_start_mysql()
    ensure_env_file()

    if args.check_only:
        print_step("Check Complete")
        print_success("All environment prerequisites are satisfied!")
        return

    install_backend_dependencies()
    install_frontend_dependencies()
    ensure_database_and_migrations(use_mysql=mysql_available)
    ensure_ml_models()

    if args.setup_only:
        print_step("Setup Complete")
        print_success("All dependencies installed, database migrated/seeded, and ML models verified!")
        return

    run_application()


if __name__ == "__main__":
    main()
