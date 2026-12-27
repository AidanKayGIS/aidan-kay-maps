"""Check the published catalogue's discovery metadata and references with the standard library."""
import csv
from hashlib import sha256
from html.parser import HTMLParser
import json
from pathlib import Path
from xml.etree import ElementTree

BASE='https://aidankaygis.github.io/aidan-kay-maps/'
class Head(HTMLParser):
    def __init__(self,source):
        super().__init__()
        self.title=''
        self.graph=[]
        self.in_title=False
        self.ld=False
        self.meta={}
        self.canonical=[]
        self.h1=0
        self.feed(source)
        self.close()
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='h1': self.h1+=1
        if tag=='title': self.in_title=True
        if tag=='meta':
            key=a.get('name') or a.get('property')
            if key:
                assert key not in self.meta, (key,'duplicate')
                self.meta[key]=a['content']
        if tag=='link' and a.get('rel')=='canonical': self.canonical.append(a['href'])
        if tag=='script' and a.get('type')=='application/ld+json': self.ld=True
    def handle_data(self,text):
        if self.in_title:self.title+=text
        if self.ld:self.graph.extend(json.loads(text)['@graph'])
    def handle_endtag(self,tag):
        if tag=='title':self.in_title=False
        if tag=='script':self.ld=False

sm=ElementTree.parse('sitemap.xml')
pages={x.text for x in sm.findall('./{*}url/{*}loc')}
titles,descriptions=set(),set()
for path in Path('.').rglob('*.html'):
    url=BASE+path.as_posix().removesuffix('index.html')
    h=Head(path.read_text(encoding='utf-8'))
    assert h.h1==1, path
    if url not in pages:
        assert 'noindex' in h.meta['robots'] and path.name in ('404.html','checkout.html'),path
        continue
    assert 'noindex' not in h.meta['robots'] and 'nosnippet' not in h.meta['robots'],path
    assert h.canonical==[url] and url==h.meta['og:url'],path
    assert h.title and h.title==h.meta['og:title'] and h.title not in titles,path
    titles.add(h.title)
    desc=h.meta['description']
    assert desc and desc==h.meta['og:description'] and desc not in descriptions,path
    descriptions.add(desc)
    nodes={n['@id']:n for n in h.graph if '@id' in n}
    page=nodes[url+'#page']
    assert page['name']==h.title and page['description']==desc and page['url']==url,path
    assert nodes[BASE+'#studio']['name']=='The Map Drawer',path
    if 'mainEntity' in page:assert page['mainEntity']['@id'] in nodes,path
    assert not any(n['@type'] in ('Product','Offer','AggregateRating') for n in h.graph),path
    if url.startswith(BASE+'maps/'):
        assert nodes[url+'#artwork']['creator']['@id']==BASE+'studio.html#aidan-kay',path
        assert nodes[url+'#image']['contentUrl']==h.meta['og:image'],path
assert len(titles)==len(pages)
rows=list(csv.DictReader(Path('island-print-measurements.csv').read_text().splitlines()))
assert len(rows)==6
comparison=Path('scottish-island-coastlines/index.html').read_text()
for row in rows:
    path=Path(row['artwork_url'].removeprefix(BASE))
    assert sha256(path.read_bytes()).hexdigest()==row['artwork_sha256'],f'Remeasure changed artwork: {path}'
    ratio=format(100*int(row['silhouette_pixels'])/int(row['map_panel_pixels']),'.1f')
    assert ratio==row['coverage_percent'] and ratio+'%' not in comparison
    study=Path('maps',path.stem,'index.html').read_text()
    assert '% of the map panel' not in study
    for source in (study, comparison, Path('index.html').read_text()):
        assert f'checkout.html?v=2&amp;print={path.stem}"' in source
print(f'{len(titles)} canonical pages and {len(rows)} measurements verified.')

# Empty-state messages should only appear in response to an unsuccessful search.
assert 'no prints found' not in Path('index.html').read_text().lower()
