"""Reusable case template backed by project data."""
from pathlib import Path
from html import escape
from string import Template
import json,re
ROOT=Path(__file__).resolve().parent.parent

def render_case(source):
 d=json.loads((ROOT/source).read_text());site=json.loads((ROOT/'src/site.json').read_text());e=lambda v:escape(str(v),quote=True)
 if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*',d['slug']):raise ValueError('Invalid case slug')
 canonical=site['origin'].rstrip('/')+'/projects/'+d['slug']+'/'
 facts=''.join(f'<div><dt>{e(a)}</dt><dd>{e(b)}</dd></div>' for a,b in d['facts'])
 tabs=''.join(f'<button type="button" data-case-view="{i}" aria-pressed="{str(i==0).lower()}" '+('' if row.get('day') and row.get('night') else 'disabled title="Кадры не предоставлены в доступном состоянии макета"')+f'>{e(row["label"])}</button>' for i,row in enumerate(d['views']))
 views=''.join(f'<div class="ct-view-pair" data-case-panel="{i}" '+('' if i==0 else 'hidden')+'>'+''.join(f'<figure class="ct-camera ct-camera-{mode}"><img src="{e(row[mode])}" alt="{e(row[mode+"_alt"])}" width="688" height="417" decoding="async"><figcaption>{"ВХОД / ДЕНЬ" if mode=="day" else "ВХОД / НОЧЬ"}</figcaption></figure>' for mode in ('day','night'))+'</div>' for i,row in enumerate(d['views']) if row.get('day') and row.get('night'))
 zones=''.join(f'<li><span>{i+1}</span><div><h3>{e(a)}</h3><p>{e(b)}</p></div></li>' for i,(a,b) in enumerate(d['zones']))
 equipment=''.join(f'<div><dt>{e(a)}</dt><dd>{e(b)}</dd></div>' for a,b in d['equipment'])
 results=''.join(f'<li><img src="/assets/figma-case-template/imgCheck1.svg" alt="">{e(v)}</li>' for v in d['results'])
 related=''
 for im,title,desc in [('img2','Дача<br>в Столбище','4 камеры • 4G • удаленный доступ'),('img3','Дом<br>в Салмачах','8 камер • периметр • архив 30 дней'),('img4','Таунхаус<br>в Усадах','4 камеры · вход · парковка · доступ с телефона')]:
  related+=f'<article class="work-card"><div class="work-photo {"photo-1" if im != "img4" else ""}"><img src="/assets/figma-case-template/{im}.webp" alt="" width="427" height="390" loading="lazy" decoding="async"></div><div class="work-copy"><h3>{title}</h3><p>{desc}</p><span class="btn btn-outline work-disabled" aria-disabled="true">Подробнее <span>→</span></span></div></article>'
 schema={'@context':'https://schema.org','@graph':[{'@type':'WebPage','@id':canonical,'url':canonical,'name':d['title'],'description':d['description'],'inLanguage':'ru-RU'},{'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'Главная','item':site['origin']+'/'},{'@type':'ListItem','position':2,'name':d['title'],'item':canonical}]}]}
 values=dict(heading='<br>'.join(e(v) for v in d.get('heading_lines',[d['title']])),title=e(d['title']),description=e(d['description']),canonical=e(canonical),facts=facts,tabs=tabs,views=views,task=e(d['task']),zones=zones,equipment=equipment,results=results,related=related,diagram=(ROOT/'src/components/case-diagram.html').read_text(),schema=json.dumps(schema,ensure_ascii=False).replace('<','\\u003c'))
 return Template((ROOT/'src/case-template.html').read_text()).substitute(values)
