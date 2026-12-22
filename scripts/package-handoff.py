#!/usr/bin/env python3
"""Create a portable snapshot of the site and both harness versions."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import hashlib

SITE = Path(__file__).resolve().parent.parent
WORKSPACE = SITE.parent
OUTPUT = WORKSPACE / 'aleron-site-and-harness.zip'
OMIT_DIRS = {'.git', 'node_modules', '__pycache__', '.DS_Store'}
OMIT_FILES = {'.DS_Store', 'Aleron-homepage.html'}  # obsolete single-file preview

INTRO = """# Алерон: сайт и харнесс

- `site/` — текущий сайт (23 HTML-страницы), исходники, ассеты и отчёты сверки.
- `site/harness/` — проектная копия харнесса, с которой связаны `site/design-qa/`.
- `harness/` — исходный отдельный харнесс владельца проекта.

Запуск сайта: `cd site && npm run dev`, затем открыть http://localhost:4173/.
Сборка шести страниц с общими компонентами: `cd site && npm run build` (нужен Python 3).
Зависимости харнесса: `cd harness && npm ci`; для проектной копии — `cd site/harness && npm ci`.

На главной есть раскрывающийся список всех существующих страниц. Отсутствующие детальные
страницы отмечены неактивными элементами. Отправка заявок не подключена.
Отчёты сверки в `site/design-qa/` отражают незавершённую визуальную проверку.
"""


def files(source):
    for path in sorted(source.rglob('*')):
        if not path.is_file() or path.name in OMIT_FILES:
            continue
        if any(part in OMIT_DIRS for part in path.relative_to(source).parts):
            continue
        yield path


def main():
    with ZipFile(OUTPUT, 'w', compression=ZIP_DEFLATED, compresslevel=6) as archive:
        archive.writestr('README-START.md', INTRO)
        for folder, source in [('site', SITE), ('harness', WORKSPACE / 'harness')]:
            for path in files(source):
                archive.write(path, f'{folder}/{path.relative_to(source)}')
    digest = hashlib.sha256(OUTPUT.read_bytes()).hexdigest()
    print(f'{OUTPUT} ({OUTPUT.stat().st_size:,} bytes)')
    print(f'SHA-256: {digest}')


if __name__ == '__main__':
    main()
