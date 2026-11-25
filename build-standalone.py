from pathlib import Path
import base64, mimetypes, re

root=Path(__file__).parent
html=(root/'index.html').read_text()
css=(root/'styles.css').read_text()
js=(root/'app.js').read_text()

def data_uri(path):
    p=root/path
    mime=mimetypes.guess_type(p.name)[0] or 'application/octet-stream'
    return f'data:{mime};base64,'+base64.b64encode(p.read_bytes()).decode()

def css_url(match):
    value=match.group(1).strip('"\'')
    if value.startswith(('data:','http:','#')): return match.group(0)
    return f'url("{data_uri(Path(value))}")'

css=re.sub(r'url\(([^)]+)\)',css_url,css)
html=re.sub(r'<link rel="stylesheet" href="\./styles\.css">',f'<style>{css}</style>',html)
html=re.sub(r'<script src="\./app\.js" defer></script>',f'<script defer>{js}</script>',html)
agentation=(root/'agentation.js').read_text()
html=re.sub(r'\s*<script src="\./agentation\.js" defer></script>', '', html)
html=html.replace('</body>',f'<script>{agentation}</script></body>')

def html_asset(match):
    path=Path(match.group(1))
    return f'src="{data_uri(path)}"'
html=re.sub(r'src="(\./assets/[^"]+)"',html_asset,html)
(root/'Aleron-homepage.html').write_text(html)
print(root/'Aleron-homepage.html')
