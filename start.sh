#!/usr/bin/env bash

set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

mkdir -p .runtime

for port in 8000 5173; do
    if lsof -nP -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1; then
        echo "Port $port is already occupied."
        echo "Stop the existing server before launching."
        exit 1
    fi
done

if [ ! -x .venv/bin/python ]; then
    echo "Python environment is missing."
    exit 1
fi

if [ ! -x frontend/node_modules/.bin/vite ]; then
    echo "Frontend dependencies are missing."
    exit 1
fi

BACKEND_PID=""
FRONTEND_PID=""

cleanup() {
    if [ -n "$FRONTEND_PID" ]; then
        kill "$FRONTEND_PID" 2>/dev/null || true
    fi

    if [ -n "$BACKEND_PID" ]; then
        kill "$BACKEND_PID" 2>/dev/null || true
    fi

    rm -f .runtime/backend.pid .runtime/frontend.pid
}

trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

echo "Starting LyricLens backend..."

.venv/bin/python -m uvicorn api.main:app \
    --host 127.0.0.1 \
    --port 8000 \
    --workers 1 \
    > .runtime/backend.log 2>&1 &

BACKEND_PID=$!
echo "$BACKEND_PID" > .runtime/backend.pid

READY=0

for i in $(seq 1 60); do
    if curl -fs http://127.0.0.1:8000/api/health >/dev/null; then
        READY=1
        break
    fi

    if ! kill -0 "$BACKEND_PID" 2>/dev/null; then
        break
    fi

    sleep 1
done

if [ "$READY" -ne 1 ]; then
    echo "Backend startup failed."
    tail -30 .runtime/backend.log
    exit 1
fi

echo "Starting LyricLens frontend..."

(
    cd frontend
    exec ./node_modules/.bin/vite \
        --host 127.0.0.1 \
        --port 5173 \
        --strictPort
) > .runtime/frontend.log 2>&1 &

FRONTEND_PID=$!
echo "$FRONTEND_PID" > .runtime/frontend.pid

READY=0

for i in $(seq 1 30); do
    if curl -fs http://127.0.0.1:5173 >/dev/null; then
        READY=1
        break
    fi

    if ! kill -0 "$FRONTEND_PID" 2>/dev/null; then
        break
    fi

    sleep 1
done

if [ "$READY" -ne 1 ]; then
    echo "Frontend startup failed."
    tail -30 .runtime/frontend.log
    exit 1
fi

echo ""
echo "LyricLens is ready."
echo "Frontend: http://127.0.0.1:5173"
echo "Backend:  http://127.0.0.1:8000"
echo "API docs: http://127.0.0.1:8000/docs"
echo ""
echo "Press Ctrl+C to stop both servers."

open http://127.0.0.1:5173

while kill -0 "$BACKEND_PID" 2>/dev/null &&
      kill -0 "$FRONTEND_PID" 2>/dev/null; do
    sleep 2
done
