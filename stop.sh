#!/usr/bin/env bash

ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

for service in frontend backend; do
    file=".runtime/$service.pid"

    if [ ! -f "$file" ]; then
        continue
    fi

    pid="$(cat "$file")"
    command="$(ps -p "$pid" -o command= 2>/dev/null || true)"

    case "$service:$command" in
        backend:*uvicorn*api.main:app*)
            kill "$pid" 2>/dev/null || true
            ;;
        frontend:*vite*5173*)
            kill "$pid" 2>/dev/null || true
            ;;
        *)
            echo "Skipping unverified process $pid"
            ;;
    esac

    rm -f "$file"
done

echo "Managed LyricLens shutdown complete."
