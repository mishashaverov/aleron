#!/bin/bash
# Двойной клик в Finder: обновить только рабочую ветку и открыть локальное превью.
set -u
cd "$(dirname "$0")" || exit 1

fail() {
  printf '\n%s\n' "$1"
  printf 'Скопируйте сообщение об ошибке и пришлите его в чат.\n'
  read -r -p 'Нажмите Enter, чтобы закрыть окно... ' _ || true
  exit 1
}

command -v git >/dev/null 2>&1 || fail 'Git не найден.'
command -v python3 >/dev/null 2>&1 || fail 'Python 3 не найден.'
command -v curl >/dev/null 2>&1 || fail 'curl не найден.'
branch=$(git branch --show-current) || fail 'Это не папка проекта Git.'
[ "$branch" = 'wip/about-harness' ] || fail "Открыта ветка '$branch'. Для этого просмотра нужна ветка wip/about-harness."
changes=$(git status --porcelain) || fail 'Не удалось проверить состояние проекта.'
[ -z "$changes" ] || fail 'В проекте есть локальные изменения. Автоматическое обновление остановлено, чтобы их сохранить.'
if lsof -nP -iTCP:8765 -sTCP:LISTEN >/dev/null 2>&1; then
  fail 'Порт 8765 занят. Остановите предыдущий сервер в его окне Терминала нажатием Control+C и запустите файл снова.'
fi
printf 'Обновляю ветку wip/about-harness...\n'
git pull --ff-only origin wip/about-harness || fail 'Не удалось безопасно обновить проект.'
[ -f preview-index.html ] || fail 'Страница preview-index.html не найдена.'
printf '\nЗапускаю локальный сервер...\n'
python3 -m http.server 8765 --bind 127.0.0.1 &
server_pid=$!
cleanup() { kill "$server_pid" 2>/dev/null || true; }
trap cleanup EXIT INT TERM
ready=0
for attempt in {1..30}; do
  if curl --fail --silent --output /dev/null http://127.0.0.1:8765/preview-index.html; then ready=1; break; fi
  if ! kill -0 "$server_pid" 2>/dev/null; then break; fi
  sleep 0.2
done
[ "$ready" -eq 1 ] || fail 'Сервер не запустился или страница не открылась.'
printf 'Открываю страницу. Держите это окно открытым; для остановки нажмите Control+C.\n'
open -a 'Google Chrome' 'http://localhost:8765/preview-index.html' || open 'http://localhost:8765/preview-index.html' || fail 'Не удалось открыть браузер.'
wait "$server_pid" || true
