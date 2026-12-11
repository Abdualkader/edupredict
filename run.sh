#!/usr/bin/env bash
# ==============================================================================
# EduPredict — Student Grade Prediction System
# All-in-One Bootstrap & Runner Script for macOS & Linux
# ==============================================================================

set -e

# ANSI Color Codes
GREEN="\033[0;32m"
YELLOW="\033[1;33m"
CYAN="\033[0;36m"
RED="\033[0;31m"
BOLD="\033[1m"
RESET="\033[0m"

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="${ROOT_DIR}/backend"
FRONTEND_DIR="${ROOT_DIR}/frontend"
ARTIFACTS_DIR="${BACKEND_DIR}/artifacts"
VENV_DIR="${ROOT_DIR}/.venv"

CHECK_ONLY=false
SETUP_ONLY=false

for arg in "$@"; do
    case "$arg" in
        --check-only) CHECK_ONLY=true ;;
        --setup-only) SETUP_ONLY=true ;;
    esac
done

print_step() {
    echo -e "\n${BOLD}${CYAN}==> $1${RESET}"
}

print_success() {
    echo -e "  ${GREEN}[OK] $1${RESET}"
}

print_warning() {
    echo -e "  ${YELLOW}[!] $1${RESET}"
}

print_error() {
    echo -e "  ${RED}[X] $1${RESET}"
}

echo "==========================================================================="
echo -e "${BOLD}  EduPredict — Automatic Environment Verification & Application Launcher (macOS/Linux)${RESET}"
echo "==========================================================================="

# ------------------------------------------------------------------------------
# 1. Check Python Environment
# ------------------------------------------------------------------------------
print_step "Checking Python Environment"

PYTHON_CMD=""
if command -v python3 &>/dev/null; then
    PYTHON_CMD="python3"
elif command -v python &>/dev/null; then
    PYTHON_CMD="python"
else
    print_error "Python 3 is not installed or not in PATH."
    echo "  Please install Python 3.10+ (e.g., brew install python@3.11)"
    exit 1
fi

PY_VER=$($PYTHON_CMD -c "import sys; print(f'{sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro}')")
PY_MAJOR=$($PYTHON_CMD -c "import sys; print(sys.version_info.major)")
PY_MINOR=$($PYTHON_CMD -c "import sys; print(sys.version_info.minor)")

if [ "$PY_MAJOR" -lt 3 ] || { [ "$PY_MAJOR" -eq 3 ] && [ "$PY_MINOR" -lt 10 ]; }; then
    print_error "Python 3.10+ required. Found Python $PY_VER"
    exit 1
fi
print_success "Python $PY_VER found ($PYTHON_CMD)."

# ------------------------------------------------------------------------------
# 2. Virtual Environment (Essential for macOS Homebrew / PEP 668)
# ------------------------------------------------------------------------------
if [ ! -d "$VENV_DIR" ]; then
    echo "  Creating virtual environment at .venv..."
    $PYTHON_CMD -m venv "$VENV_DIR"
fi

# Activate virtual environment
source "${VENV_DIR}/bin/activate"
VENV_PYTHON="${VENV_DIR}/bin/python"
print_success "Virtual environment activated (${VENV_DIR})."

# ------------------------------------------------------------------------------
# 3. Check Node.js and npm
# ------------------------------------------------------------------------------
print_step "Checking Node.js & npm Environment"

if ! command -v node &>/dev/null || ! command -v npm &>/dev/null; then
    print_error "Node.js or npm is missing."
    echo "  Please install Node.js 18+ (e.g., brew install node)"
    exit 1
fi

NODE_VER=$(node -v)
NPM_VER=$(npm -v)
print_success "Node.js $NODE_VER and npm $NPM_VER found."

# ------------------------------------------------------------------------------
# 4. Check and Auto-Start MySQL (Port 3306)
# ------------------------------------------------------------------------------
print_step "Checking MySQL / MariaDB (XAMPP / Homebrew / Local)"

is_mysql_running() {
    $VENV_PYTHON -c "import socket; s = socket.socket(); s.settimeout(1); res = s.connect_ex(('127.0.0.1', 3306)); s.close(); exit(0 if res == 0 else 1)"
}

if is_mysql_running; then
    print_success "MySQL is running on 127.0.0.1:3306."
    USE_SQLITE=false
else
    print_warning "MySQL is not running on port 3306. Attempting to start MySQL..."
    
    if [[ "$OSTYPE" == "darwin"* ]]; then
        # macOS auto-start candidates
        if [ -f "/Applications/XAMPP/xamppfiles/xampp" ]; then
            echo "  Starting via XAMPP for Mac..."
            /Applications/XAMPP/xamppfiles/xampp startmysql >/dev/null 2>&1 || true
        elif command -v brew &>/dev/null; then
            echo "  Starting via Homebrew services..."
            brew services start mysql >/dev/null 2>&1 || brew services start mariadb >/dev/null 2>&1 || true
        elif [ -f "/usr/local/mysql/support-files/mysql.server" ]; then
            /usr/local/mysql/support-files/mysql.server start >/dev/null 2>&1 || true
        elif command -v mysql.server &>/dev/null; then
            mysql.server start >/dev/null 2>&1 || true
        fi
    else
        # Linux auto-start candidates
        if [ -f "/opt/lampp/lampp" ]; then
            /opt/lampp/lampp startmysql >/dev/null 2>&1 || true
        elif command -v systemctl &>/dev/null; then
            sudo systemctl start mysql >/dev/null 2>&1 || true
        elif command -v service &>/dev/null; then
            sudo service mysql start >/dev/null 2>&1 || true
        fi
    fi

    # Wait up to 12 seconds for port to open
    for i in {1..12}; do
        sleep 1
        if is_mysql_running; then
            print_success "MySQL started successfully on port 3306!"
            break
        fi
    done

    if ! is_mysql_running; then
        print_warning "Could not connect to MySQL on port 3306."
        print_warning "Switching automatically to SQLite database fallback (all ML models & predictions work seamlessly)."
        USE_SQLITE=true
    else
        USE_SQLITE=false
    fi
fi

# ------------------------------------------------------------------------------
# 5. Check Environment Configuration (.env)
# ------------------------------------------------------------------------------
print_step "Checking Environment Configuration (.env)"

ENV_FILE="${ROOT_DIR}/.env"
ENV_EXAMPLE="${ROOT_DIR}/.env.example"

if [ ! -f "$ENV_FILE" ]; then
    if [ -f "$ENV_EXAMPLE" ]; then
        cp "$ENV_EXAMPLE" "$ENV_FILE"
        print_success "Created .env from .env.example template."
    else
        print_warning ".env file missing and .env.example not found."
    fi
else
    print_success ".env configuration file is present."
fi

if [ "$CHECK_ONLY" = true ]; then
    print_step "Check Complete"
    print_success "All environment prerequisites are satisfied!"
    exit 0
fi

# ------------------------------------------------------------------------------
# 6. Install Backend Dependencies
# ------------------------------------------------------------------------------
print_step "Installing / Verifying Backend Python Dependencies"

"${VENV_DIR}/bin/pip" install --upgrade pip --quiet
"${VENV_DIR}/bin/pip" install -r "${BACKEND_DIR}/requirements.txt"
print_success "Python dependencies verified in virtual environment."

# ------------------------------------------------------------------------------
# 7. Install Frontend Dependencies
# ------------------------------------------------------------------------------
print_step "Installing / Verifying Frontend Node Dependencies"

if [ ! -d "${FRONTEND_DIR}/node_modules" ]; then
    echo "  Running npm install in frontend/..."
    (cd "$FRONTEND_DIR" && npm install)
    print_success "Frontend node_modules installed."
else
    print_success "Frontend node_modules already present."
fi

# ------------------------------------------------------------------------------
# 8. Setting Up MySQL Database & Migrations
# ------------------------------------------------------------------------------
print_step "Setting Up Database & Migrations"

if [ "$USE_SQLITE" = true ]; then
    echo "  Initializing SQLite database tables..."
    (cd "$BACKEND_DIR" && "$VENV_PYTHON" -c "from app.db.base import Base; from app.db.session import engine; Base.metadata.create_all(bind=engine); print('  [OK] SQLite tables created.')")
    print_success "Database schema initialized (SQLite fallback mode)."
else
    "$VENV_PYTHON" - << 'EOF'
import pymysql
try:
    conn = pymysql.connect(host='127.0.0.1', port=3306, user='root', password='')
    cur = conn.cursor()
    cur.execute("CREATE DATABASE IF NOT EXISTS edupredict_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;")
    conn.close()
    print("  [OK] Database 'edupredict_db' verified.")
except Exception as e:
    print(f"  [!] Note on database creation: {e}")
EOF

    (cd "$BACKEND_DIR" && "$VENV_PYTHON" -m alembic upgrade head)
    print_success "Alembic migrations applied (database schema is up to date)."

    (cd "$BACKEND_DIR" && "$VENV_PYTHON" scripts/seed.py)
    print_success "Development data seeded."
fi

# ------------------------------------------------------------------------------
# 9. Verifying Machine Learning Models
# ------------------------------------------------------------------------------
print_step "Verifying Machine Learning Models"

if [ ! -f "${ARTIFACTS_DIR}/preprocessor.joblib" ] || [ ! -f "${ARTIFACTS_DIR}/linear_regression.joblib" ]; then
    print_warning "ML artifacts not found. Running training pipeline..."
    (cd "$BACKEND_DIR" && $VENV_PYTHON training/train.py)
    print_success "Models trained and artifacts saved."
else
    print_success "Trained models & preprocessing artifacts are ready."
fi

if [ "$SETUP_ONLY" = true ]; then
    print_step "Setup Complete"
    print_success "All dependencies installed, database migrated/seeded, and ML models verified!"
    exit 0
fi

# ------------------------------------------------------------------------------
# 10. Run Application Concurrently
# ------------------------------------------------------------------------------
echo ""
echo "==========================================================================="
echo -e "${BOLD}${GREEN}           EduPredict — Starting Servers Concurrently${RESET}"
echo "==========================================================================="
echo -e "  ${CYAN}Backend URL:${RESET}         http://127.0.0.1:8000"
echo -e "  ${CYAN}API Docs (Swagger):${RESET}  http://127.0.0.1:8000/api/v1/docs"
echo -e "  ${CYAN}Frontend App:${RESET}        http://localhost:3000"
echo -e "  ${YELLOW}Press Ctrl+C to stop both servers at any time.${RESET}\n"

# Cleanup background processes on exit
cleanup() {
    echo -e "\n\nShutting down EduPredict servers gracefully..."
    kill "$BACKEND_PID" "$FRONTEND_PID" 2>/dev/null || true
    wait "$BACKEND_PID" "$FRONTEND_PID" 2>/dev/null || true
    echo -e "${GREEN}[OK] All servers stopped successfully. Goodbye!${RESET}"
    exit 0
}
trap cleanup SIGINT SIGTERM

# Start FastAPI Backend
(cd "$BACKEND_DIR" && $VENV_PYTHON -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload) &
BACKEND_PID=$!

# Start Next.js Frontend
(cd "$FRONTEND_DIR" && npm run dev) &
FRONTEND_PID=$!

# Open Browser (macOS 'open' or Linux 'xdg-open')
sleep 2
if command -v open &>/dev/null; then
    open "http://localhost:3000" || true
elif command -v xdg-open &>/dev/null; then
    xdg-open "http://localhost:3000" || true
fi

# Keep script running
wait
