#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "Starting PathoPredict Backend (FastAPI + Hugging Face models) on http://127.0.0.1:8000 ..."
(
  cd "$ROOT/backend"
  if [ -x ".venv/bin/uvicorn" ]; then
    exec .venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
  else
    exec uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
  fi
) &
BACKEND_PID=$!

cleanup() {
  echo ""
  echo "Stopping PathoPredict services..."
  kill "$BACKEND_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

echo "Starting PathoPredict Frontend (Vite React) on http://localhost:5173 ..."
cd "$ROOT/frontend"
npm run dev
