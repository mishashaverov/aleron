#!/usr/bin/env python3
"""Сборка статической главной из отдельных HTML-блоков, без клиентских запросов."""
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parent.parent
TEMPLATE = ROOT / 'src' / 'home.html'
COMPONENTS = ROOT / 'src' / 'components'
OUTPUT = ROOT / 'index.html'
PATTERN = re.compile(r'\{\{component:([a-z][a-z0-9-]*)\}\}')


def replace_component(match):
    path = COMPONENTS / (match.group(1) + '.html')
    if not path.is_file():
        raise ValueError(f'Нет блока: {path}')
    return path.read_text(encoding='utf-8').removesuffix('\n')


def main():
    source = TEMPLATE.read_text(encoding='utf-8')
    components = PATTERN.findall(source)
    if not components or len(components) != len(set(components)):
        raise ValueError('Проверьте наличие и уникальность блоков в шаблоне')
    result = PATTERN.sub(replace_component, source)
    if '{{component:' in result:
        raise ValueError('Осталась неразобранная вставка блока')
    if '--check' in sys.argv:
        if not OUTPUT.exists() or OUTPUT.read_text(encoding='utf-8') != result:
            print('Главная не соответствует исходникам; запустите python3 scripts/build-home.py', file=sys.stderr)
            return 1
        print('Главная соответствует исходникам')
        return 0
    OUTPUT.write_text(result, encoding='utf-8')
    print(f'Собрана главная: {OUTPUT}')
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except (OSError, ValueError) as error:
        print(error, file=sys.stderr)
        sys.exit(1)
