#!/bin/bash
set -e
DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$DIR"

if [ -x "$DIR/node/bin/node" ]; then
  export PATH="$DIR/node/bin:$PATH"
elif [ -x "$DIR/nodejs/bin/node" ]; then
  export PATH="$DIR/nodejs/bin:$PATH"
elif [ -x "$DIR/node/node" ]; then
  export PATH="$DIR/node:$PATH"
fi

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js was not found. Install Node.js, or place it in a node/ folder next to this script."
  read -r _
  exit 1
fi

if [ ! -d "$DIR/node_modules" ]; then
  echo "Installing dependencies..."
  npm install
fi

echo "Starting AhaStation playground at http://localhost:9002/?board=main"
(sleep 2; open "http://localhost:9002/?board=main") &
npx vite --host 127.0.0.1 --port 9002 --strictPort
