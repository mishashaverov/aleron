#!/usr/bin/env python3
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parent.parent
TEMPLATE = ROOT / 'src' / 'about.html'
OUTPUT = ROOT / 'about' / 'index.html'
PATTERN = re.compile(r'\{\{component:([a-z][a-z0-9-]*)\}\}')


def component(match):
    name = match.group(1)
    html = (ROOT / 'src' / 'components' / (name + '.html')).read_text(encoding='utf-8').removesuffix('\n')
    html = html.replace('./assets/', '/assets/')
    if name == 'header':
        html = html.replace('href="#calculate"', 'href="#final-form"')
    if name == 'footer':
        html = html.replace('<p>Ежедневно, 9:00–20:00</p>', '<p>г. Казань, улица Аделя Кутуя, 72</p><p>Ежедневно, 9:00–20:00</p>')
    return html


def main():
    source = TEMPLATE.read_text(encoding='utf-8')
    names = PATTERN.findall(source)
    if sorted(names) != ['footer', 'header', 'lead-form']:
        raise ValueError('Неверный список общих блоков страницы')
    result = PATTERN.sub(component, source)
    if '--check' in sys.argv:
        if not OUTPUT.exists() or OUTPUT.read_text(encoding='utf-8') != result:
            print('Страница не соответствует исходникам', file=sys.stderr)
            return 1
        print('Страница соответствует исходникам')
    else:
        OUTPUT.write_text(result, encoding='utf-8')
        print(f'Страница собрана: {OUTPUT}')
    return 0

if __name__ == '__main__':
    sys.exit(main())
