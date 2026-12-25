"""Render crawlable article HTML and metadata from one article record."""
import json
import re
from datetime import datetime
from html import escape, unescape
from pathlib import Path
from string import Template
from urllib.parse import quote, urljoin, urlsplit

ROOT = Path(__file__).resolve().parent.parent

def render_article(record_path):
    data = json.loads((ROOT / record_path).read_text())
    site = json.loads((ROOT / 'src/site.json').read_text())
    origin = site['origin'].rstrip('/')
    if urlsplit(origin).scheme != 'https' or not urlsplit(origin).netloc:
        raise ValueError('site.origin must be an absolute HTTPS origin')
    if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', data['slug']):
        raise ValueError('Invalid article slug')
    for key in ('published', 'modified'):
        if datetime.fromisoformat(data[key]).tzinfo is None:
            raise ValueError('Article dates must include a timezone')
    if datetime.fromisoformat(data['modified']) < datetime.fromisoformat(data['published']):
        raise ValueError('dateModified precedes datePublished')
    canonical = origin + '/articles/' + data['slug'] + '/'
    body_path = (ROOT / data['body']).resolve()
    if not body_path.is_relative_to(ROOT / 'src/articles'):
        raise ValueError('Article body must be under src/articles')
    body = body_path.read_text()
    headings = re.findall(r'<section id="([^"]+)"><h2>(.*?)</h2>', body, re.S)
    if not headings or '<h1' in body:
        raise ValueError('Article body requires H2 sections and no H1')
    toc = ''.join(f'<li><a href="#{escape(anchor)}">{label}</a></li>' for anchor, label in headings)
    schema = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'Article', '@id': canonical + '#article', 'mainEntityOfPage': canonical,
         'headline': data['title'], 'description': data['description'], 'inLanguage': 'ru-RU',
         'image': [urljoin(origin, data['hero'])], 'datePublished': data['published'],
         'dateModified': data['modified'], 'author': {'@type': 'Person', 'name': data['author']['name'], 'jobTitle': data['author']['role']},
         'publisher': {'@type': 'Organization', 'name': site['name'], 'url': origin + '/', 'logo': {'@type':'ImageObject','url':origin+'/assets/logo_black.svg'}}},
        {'@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': i + 1, 'name': title, 'item': href}
            for i, (title, href) in enumerate([('Главная', origin + '/'), ('Статьи', origin + '/articles/'), (data['title'], canonical)])]}
    ]}
    related = ''
    for image, date, title, description in [
        ('img', '04 декабря 2026', 'IP или Wi-Fi: какую<br>систему выбрать<br>для дома', 'Сравниваем стабильность, монтаж и ограничения двух способов подключения.'),
        ('img2', '01 декабря 2026', 'Как работает<br>видеонаблюдение<br>с SIM-картой', 'Когда нужен 4G-роутер и что продолжит работать без мобильной связи.'),
        ('img3', '28 ноября 2026', 'На сколько дней<br>нужен архив', 'Как количество камер и качество записи влияют на объем накопителя.')]:
        related += f'<article class="article-card"><div class="article-photo"><img src="/assets/figma-article-template/{image}.webp" alt="" width="427" height="240" loading="lazy" decoding="async"></div><div class="article-copy"><time>{date}</time><h3>{title}</h3><p>{description}</p><span class="btn article-cta" aria-disabled="true">Читать статью <span>→</span></span></div></article>'
    values = {key: escape(str(data[key]), quote=True) for key in ('seo_title','description','title','published','modified','date_label','lead','hero','hero_alt')}
    values.update({key: escape(str(value), quote=True) for key, value in {
        'canonical': canonical, 'site_name': site['name'], 'social_image': urljoin(origin,data['hero']),
        'author_name':data['author']['name'], 'author_role':data['author']['role'], 'author_image':data['author']['image'],
        'vk_share': 'https://vk.com/share.php?url=' + quote(canonical,safe=''),
        'ok_share': 'https://connect.ok.ru/offer?url=' + quote(canonical,safe='')}.items()})
    values.update(body=body, toc=toc, related=related, schema=json.dumps(schema, ensure_ascii=False).replace('<','\\u003c'))
    return Template((ROOT / 'src/article-template.html').read_text()).substitute(values)
