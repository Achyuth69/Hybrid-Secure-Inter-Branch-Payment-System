#!/bin/sh
set -e

# Validate required environment variables
if [ -z "$DATABASE_URL" ]; then
  echo "ERROR: DATABASE_URL environment variable is required" >&2
  exit 1
fi

if [ -z "$SESSION_SECRET" ]; then
  echo "ERROR: SESSION_SECRET environment variable is required" >&2
  exit 1
fi

if [ -z "$PORT" ]; then
  PORT=8080
fi

echo "Starting API server on port $PORT..."

# Start the API server in the background
PORT=$PORT node --enable-source-maps /app/artifacts/api-server/dist/index.mjs &
API_PID=$!

# Give the API server a moment to start, then check it's alive
sleep 2
if ! kill -0 $API_PID 2>/dev/null; then
  echo "ERROR: API server failed to start" >&2
  exit 1
fi

echo "API server started (PID $API_PID)"
echo "Starting nginx..."

# Start nginx in the foreground (keeps the container alive)
exec nginx -g "daemon off;"
