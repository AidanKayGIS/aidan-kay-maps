"""Regression checks for the preview catalogue and its links, without network access."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from xml.etree import ElementTree

base='https://aidankaygis.github.io/aidan-kay-maps/'
pages={}
class Page(HTMLParser):
    def __init__(self,path):
        super().__init__()
        self.ids=set()
        self.links=[]
        self.images=[]
        self.scripts=[]
        self.feed(path.read_text(encoding='utf-8'))
        self.close()
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if 'id' in a:
            assert a['id'] not in self.ids, (path,'duplicate id',a['id'])
            self.ids.add(a['id'])
        if tag=='a':
            self.links.append(a['href'])
        if tag=='script' and 'src' in a:
            assert 'defer' in a, (path,'parser-blocking script')
            self.scripts.append(a['src'])
        if tag=='img':
            self.images.append(a)
            assert 'alt' in a and int(a['width'])>0 and int(a['height'])>0, (path,'image geometry or alt missing')
        if tag=='input':
            assert 'checked' not in a or a.get('type')=='radio', (path,'optional preference preselected')
for path in Path('.').rglob('*.html'):
    key=base+path.as_posix().removesuffix('index.html')
    pages[key]=Page(path)
    assert 'main' in pages[key].ids, key
for url,page in pages.items():
    resolved={urljoin(url,l) for l in page.links}
    for target in resolved:
        if not target.startswith(base): continue
        dest=target.split('#')[0].split('?')[0]
        if dest.endswith('.png'): continue
        if dest==base+'island-print-measurements.csv':
            assert Path('island-print-measurements.csv').is_file()
            continue
        assert dest in pages, (url,target)
        anchor=urlsplit(target).fragment
        assert not anchor or anchor in pages[dest].ids, (url,anchor)
    for link in ('privacy.html','terms.html','cookies.html','delivery.html','help.html#contact'):
        assert base+link in resolved,(url,link)
assert 'complaints' in pages[base+'privacy.html'].ids
assert {n.text for n in ElementTree.parse('sitemap.xml').findall('./{*}url/{*}loc')} == set(pages)-{base+'404.html',base+'checkout.html'}
home=pages[base]
assert sum(i.get('loading')=='lazy' for i in home.images)==9
assert sum(i.get('fetchpriority')=='high' for i in home.images)==1
print(f'{len(pages)} pages checked for navigation, optional storage defaults, image dimensions and script loading.')
