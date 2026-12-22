#!/bin/bash
set -e
cd "$(dirname "$0")"

if ! command -v node >/dev/null 2>&1; then
  echo 'Для запуска нужен Node.js.'
  read -r -p 'Нажмите Enter, чтобы закрыть окно... ' _ || true
  exit 1
fi

echo 'Открываю сайт: http://127.0.0.1:4173/'
node preview-server.js --host 127.0.0.1 --port 4173 &
server_pid=$!
trap 'kill "$server_pid" 2>/dev/null || true' EXIT INT TERM
sleep 1
if ! kill -0 "$server_pid" 2>/dev/null; then
  echo 'Сервер не запустился. Возможно, порт 4173 занят.'
  read -r -p 'Нажмите Enter, чтобы закрыть окно... ' _ || true
  exit 1
fi
open 'http://127.0.0.1:4173/'
echo 'Для остановки нажмите Control+C.'
wait "$server_pid"
