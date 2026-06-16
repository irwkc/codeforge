#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIR="$ROOT/services/deepseek-free-api"
REPO="https://github.com/Ametist298/deepseek-free-api.git"

if [ ! -d "$DIR/.git" ]; then
  echo "→ Клонирую deepseek-free-api..."
  mkdir -p "$ROOT/services"
  git clone "$REPO" "$DIR"
fi

if [ ! -d "$DIR/node_modules" ]; then
  echo "→ npm install (Playwright + Chromium)..."
  (cd "$DIR" && npm install)
fi

echo "✓ DeepSeek proxy готов в services/deepseek-free-api"
