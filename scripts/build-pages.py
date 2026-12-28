#!/usr/bin/env python3
"""Сборка страниц сайта из общих HTML-компонентов."""
from pathlib import Path
import re
import sys
from article_renderer import render_article
from case_renderer import render_case

ROOT = Path(__file__).resolve().parent.parent
PATTERN = re.compile(r'\{\{component:([a-z][a-z0-9-]*)\}\}')
PAGES = {
    'design-service': ('src/design-service.html', 'proektirovanie-videonablyudeniya/index.html', '/videonablyudenie-dlya-chastnogo-doma/', '#final-form'),
    'maintenance-service': ('src/maintenance-service.html', 'obsluzhivanie-videonablyudeniya/index.html', '/videonablyudenie-dlya-chastnogo-doma/', '#final-form'),
    'pages': ('src/pages.html', 'pages/index.html', None, '#final-form'),
    'zelenodolsk': ('src/zelenodolsk.html', 'videonablyudenie-zelenodolsk/index.html', '/videonablyudenie-dlya-chastnogo-doma/', '#final-form'),
    'outdoor': ('src/outdoor.html', 'ulichnoe-videonablyudenie/index.html', '/videonablyudenie-dlya-chastnogo-doma/', '#final-form'),
    'case-osinovo': ('src/cases/osinovo.json', 'projects/dom-180m2-osinovo/index.html', '/projects/', '#final-form'),
    'article-six-cameras': ('src/articles/skolko-kamer.json', 'articles/skolko-kamer-nuzhno-dlya-chastnogo-doma/index.html', '/articles/', '#final-form'),
    'articles': ('src/articles.html', 'articles/index.html', '/articles/', '#final-form'),
    'projects': ('src/projects.html', 'projects/index.html', '/projects/', '#final-form'),
    'contacts': ('src/contacts.html', 'contacts/index.html', '/contacts/', '#final-form'),
    'kit-detail': ('src/kit-detail.html', 'komplekty-videonablyudeniya/dlya-doma-6-kamer/index.html', '/komplekty-videonablyudeniya/', '#final-form'),
    'prices': ('src/prices.html', 'prices/index.html', '/prices/', '#final-form'),
    'catalog': ('src/catalog.html', 'komplekty-videonablyudeniya/index.html', '/komplekty-videonablyudeniya/', '#final-form'),
    'home': ('src/home.html', 'index.html', '/', '#calculate'),
    'about': ('src/about.html', 'about/index.html', '/about/', '#final-form'),
    'intercom': ('src/intercom.html', 'videodomofon-dlya-chastnogo-doma/index.html', '/videodomofon-dlya-chastnogo-doma/', '#final-form'),
    'surveillance': ('src/surveillance.html', 'videonablyudenie-dlya-chastnogo-doma/index.html', '/videonablyudenie-dlya-chastnogo-doma/', '#final-form'),
}
REQUIRED = {'header', 'footer', 'lead-form'}
LEGACY_FOOTER_PAGES = (
    'ip-videonablyudenie/index.html',
    'videonablyudenie-dlya-dachi/index.html',
    'videonablyudenie-dlya-kvartiry/index.html',
    'videonablyudenie-s-dostupom-s-telefona/index.html',
    'videonablyudenie-s-sim-kartoy-4g/index.html',
    'videonablyudenie-vhod-vezd-dvor/index.html',
    'wifi-videonablyudenie/index.html',
)
FOOTER_PATTERN = re.compile(r'<footer class="site-footer"(?: [^>]*)?>.*?</footer>', re.DOTALL)


def render(name):
    source, _, active, cta = PAGES[name]
    template = (render_case(source) if source.startswith('src/cases/') else render_article(source)) if source.endswith('.json') else (ROOT / source).read_text(encoding='utf-8')
    components = PATTERN.findall(template)
    required = {'header', 'footer'} if name == 'pages' else {'header', 'footer', 'service-request-form'} if name in {'design-service', 'maintenance-service'} else REQUIRED
    if not required.issubset(components) or len(components) != len(set(components)):
        raise ValueError(f'{source}: общие компоненты отсутствуют или повторяются')

    def insert(match):
        component = match.group(1)
        path = ROOT / 'src/components' / (component + '.html')
        html = path.read_text(encoding='utf-8').removesuffix('\n')
        if component == 'header':
            html = html.replace('href="/" class="active">Главная', 'href="/">Главная')
            if active:
                html = html.replace(f'<a href="{active}">', f'<a href="{active}" class="active" aria-current="page">', 1)
            html = html.replace('href="#calculate"', f'href="{cta}"')
        return html

    result = PATTERN.sub(insert, template)
    if '{{component:' in result:
        raise ValueError(f'{source}: осталась необработанная вставка')
    return result


def render_legacy_footer(path):
    html = path.read_text(encoding='utf-8')
    if len(FOOTER_PATTERN.findall(html)) != 1:
        raise ValueError(f'{path}: футер не найден или повторяется')
    footer = (ROOT / 'src/components/footer.html').read_text(encoding='utf-8').strip()
    return FOOTER_PATTERN.sub(footer, html, count=1)


def main():
    args = set(sys.argv[1:]); check = '--check' in args
    names = [name for name in PAGES if not args - {'--check'} or name in args]
    if args - {'--check'} - PAGES.keys():
        raise ValueError('Неизвестная страница')
    stale = []
    for name in names:
        target = ROOT / PAGES[name][1]
        result = render(name)
        if check:
            if not target.exists() or target.read_text(encoding='utf-8') != result:
                stale.append(str(target.relative_to(ROOT)))
        else:
            target.write_text(result, encoding='utf-8')
            print(f'Собрана: {target.relative_to(ROOT)}')
    if not args - {'--check'}:
        for name in LEGACY_FOOTER_PAGES:
            target = ROOT / name
            result = render_legacy_footer(target)
            if check:
                if target.read_text(encoding='utf-8') != result:
                    stale.append(name)
            elif target.read_text(encoding='utf-8') != result:
                target.write_text(result, encoding='utf-8')
                print(f'Обновлён футер: {name}')
    if stale:
        print('Не соответствуют исходникам: ' + ', '.join(stale), file=sys.stderr)
        return 1
    if check:
        print('Страницы соответствуют исходникам')
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except (OSError, ValueError) as error:
        print(error, file=sys.stderr)
        sys.exit(1)
