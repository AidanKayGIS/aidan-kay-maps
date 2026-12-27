"""Run from the repository root. Pass --refresh after reviewing script or stylesheet edits."""
import base64
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import sys
from urllib.parse import urljoin, urlsplit

SITE = 'https://aidankaygis.github.io/aidan-kay-maps/'
ROOT = Path.cwd()
SCRIPTS = {'index.html':'gallery.js','cookies.html':'preference.js','checkout.html':'checkout.js'}
STYLES = {'maps/studies.css','coastlines.css','checkout.css'}
errors = []

def check(ok, reason):
    if not ok:
        errors.append(f'{page}: {reason}')

def asset(src):
    url = urljoin(SITE + page, src)
    if not url.startswith(SITE):
        raise ValueError(f'External asset in {page}')
    return url.split('?')[0][len(SITE):]

def secure(html):
    # Regenerate only the policy and asset pins. Do not authorise new script names automatically.
    html = re.sub(r'<!-- protection -->.*?<!-- /protection -->\n?', '', html, flags=re.S)
    scripts, styles = [], []
    def pin(m):
        tag, key, src = m.groups()
        path = asset(src)
        if tag == 'script':
            if SCRIPTS.get(page) != path:
                raise ValueError(f'Unapproved script in {page}')
            scripts.append(SITE+path)
        else:
            if path not in STYLES:
                raise ValueError(f'Unapproved stylesheet in {page}')
            styles.append(SITE+path)
        digest = hashlib.sha384(Path(path).read_bytes())
        sri = base64.b64encode(digest.digest()).decode()
        src = src.split('?')[0]+'?v='+digest.hexdigest()[:16]
        return f'<{tag} {key}="{src}" integrity="sha384-{sri}">'
    html = re.sub(r'<(script|link) (defer src|rel="stylesheet" href)="([^"]+)"(?: integrity="[^"]+")?>', pin, html)
    none = "'none'"
    policy = (f"default-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'; "
              f"frame-src 'none'; connect-src 'none'; worker-src 'none'; "
              f"img-src {SITE}; style-src {' '.join(styles) or none}; "
              f"script-src {' '.join(scripts) or none}; script-src-attr 'none'; "
              "require-trusted-types-for 'script'; trusted-types 'none'; upgrade-insecure-requests")
    meta = ('<!-- protection -->\n<meta http-equiv="Content-Security-Policy" content="'+policy+'">\n'
            '<meta name="referrer" content="no-referrer">\n<!-- /protection -->\n')
    return re.sub(r'(<meta charset="utf-8">)',lambda m:m[1]+meta,html,count=1,flags=re.I)

class Audit(HTMLParser):
    def __init__(self):
        super().__init__()
        self.scripts = []
        self.policies = 0
        self.json_data = False
    def handle_starttag(self,tag,attrs):
        a = dict(attrs)
        if tag=='meta' and a.get('http-equiv','').lower()=='content-security-policy':
            self.policies += 1
        if tag in ('link','script','img','body'):
            check(self.policies == 1, 'missing or late CSP')
        check(tag not in ('iframe','embed','object','form','base','style','textarea'), 'unexpected '+tag)
        check(not any(k.startswith('on') or k in ('style','srcdoc') for k in a),'inline handler or style')
        if tag=='input':
            check(a.get('type') in ('search','checkbox','radio'), 'unexpected customer data field')
        for k in ('href','src'):
            if k in a:
                check(urlsplit(urljoin(SITE+page,a[k])).scheme in ('https','mailto'),'unexpected URL scheme')
        if tag=='script':
            self.json_data = a.get('type') == 'application/ld+json' and 'src' not in a
            if not self.json_data:
                check('src' in a and 'integrity' in a, 'script missing integrity or source')
                if 'src' in a:
                    self.scripts.append(asset(a['src']))
        if tag=='link' and a.get('rel')=='stylesheet':
            check('integrity' in a and asset(a['href']) in STYLES, 'unchecked stylesheet')
    def handle_data(self,data):
        if self.json_data:
            json.loads(data)
    def handle_endtag(self,tag):
        if tag=='script':
            self.json_data=False

pages = sorted(ROOT.rglob('*.html'))
for file in pages:
    page = file.relative_to(ROOT).as_posix()
    html = file.read_text()
    expected = secure(html)
    if sys.argv[1:]==['--refresh'] and html!=expected:
        file.write_text(expected)
        html = expected
    check(html==expected,'policy or integrity mismatch. Review changes before refreshing.')
    parser=Audit()
    parser.feed(html)
    parser.close()
    check(parser.policies==1,'expected one policy')
    check(parser.scripts==([SCRIPTS[page]] if page in SCRIPTS else []),'unexpected script list')
page='site'
check(all(Path(p).exists() for p in SCRIPTS),'required page missing')
check({p.relative_to(ROOT).as_posix() for p in ROOT.rglob('*.js')}==set(SCRIPTS.values()),'unexpected JavaScript file')
for page in SCRIPTS.values():
    code=Path(page).read_text()
    check(not re.search(r'innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\s*\(|new Function|\bfetch\s*\(|sendBeacon|XMLHttpRequest|WebSocket',code),'review unsafe DOM or network operation')
    links=re.findall(r'https?://[^"\s\x27]+',code)
    if page=='checkout.js':
        check(hashlib.sha256(' '.join(links).encode()).hexdigest()=='02e7ce33796f64ac12de35633f9a4bb925f4cd7e63dd5fcd515a5368dc485321','Stripe link list or order changed')
        check(len(set(links))==6 and all(re.fullmatch(r'https://buy\.stripe\.com/test_[A-Za-z0-9]+',u) for u in links),'unexpected payment destination')
    else:
        check(not links,'unexpected absolute URL')
for file in ROOT.rglob('*'):
    if not file.is_file() or '.git' in file.parts: continue
    page=str(file.relative_to(ROOT))
    check(not file.name.startswith('.env') and file.suffix not in ('.pem','.p12','.key'),'sensitive filename')
    if file.suffix in ('.html','.js','.css','.svg','.md','.yaml','.json','.yml','.xml'):
        check(not re.search(rb'(?:[sr]k_(?:live|test)_|gh[pousr]_)[A-Za-z0-9]{16,}|-----BEGIN [A-Z ]*PRIVATE KEY-----',file.read_bytes()),'possible credential')
if errors: sys.exit('\n'.join(errors))
print(f'Checked {len(pages)} pages, {len(SCRIPTS)} scripts and asset integrity.')
