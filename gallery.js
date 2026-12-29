'use strict';
const byId = id => document.getElementById(id);
const tiles = [...document.querySelectorAll('.tile')];
const tabs = [...document.querySelectorAll('.tabs a')];
const search = document.querySelector('input[type=search]');
const collection = byId('collection');
const groups = {'#national-parks':'parks','#islands':'isles'};
const normalise = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const entries = tiles.map(tile => ({
  tile, group:tile.dataset.group,
  words:normalise(tile.dataset.tags+' '+tile.querySelector('h3').textContent)
}));
function filter() {
  const hash = location.hash;
  const group = groups[hash];
  const searching = hash === '#search';
  byId('lookup').hidden = !searching;
  if (!searching) search.value = '';
  const term = normalise(search.value).replace(/\b(snowdonia)\b/g,'eryri');
  tabs.forEach(link => {
    if (!searching && link.hash === (group ? hash : '#collection')) link.setAttribute('aria-current','true');
    else link.removeAttribute('aria-current');
  });
  let count=0;
  for (const item of entries) {
    const visible = group ? item.group===group : term.split(/\s+/).every(word => item.words.includes(word));
    if (item.tile.hidden === visible) item.tile.hidden = !visible;
    if (visible) count++;
  }
  byId('pricing').hidden = !entries.some(item => item.group === 'isles' && !item.tile.hidden);
  byId('empty').hidden = count>0;
  byId('result-count').textContent = searching && term ? (count ? count+(count===1?' result':' results') : 'No prints match your search. Try another place.') : '';
}
function navigate() {
  filter();
  if (location.hash === '#search') search.focus({preventScroll:true});
  if (groups[location.hash] || ['#search','#collection'].includes(location.hash)) collection.scrollIntoView();
}
search.oninput = filter;
search.addEventListener('keydown',event=>{
  if(event.key==='Escape'){
    event.preventDefault();
    location.hash='collection';
    tabs[0].focus({preventScroll:true});
  }
});
window.addEventListener('hashchange',navigate);
document.querySelectorAll('a[href*="#"]').forEach(link => {
  link.addEventListener('click',event => {
    if (link.hash === location.hash && (groups[link.hash] || link.hash === '#search')) {
      event.preventDefault();
      navigate();
    }
  });
});
const params = new URLSearchParams(location.search);
const maps = tiles.filter(tile => tile.dataset.group === 'isles');
const match = key => maps.find(tile => tile.dataset.key === key);
const shared = match(params.get('map'));
if (shared) {
  const target = new URL(shared.href);
  if (target.origin === location.origin && target.pathname === new URL('./checkout.html',location.href).pathname) location.replace(target.href);
}
const remember = byId('remember');
const choice = byId('choice');
const storageKey = 'akm-room-island';
let saved;
try {saved = match(localStorage.getItem(storageKey));} catch {}
let current = match(params.get('wall')) || saved || maps[0];
remember.checked = !!saved && current === saved;
function save() {
  try {
    byId('storage-feedback').textContent='';
    if (remember.checked) localStorage.setItem(storageKey,current.dataset.key);
    else localStorage.removeItem(storageKey);
  } catch {
    remember.checked=false;
    byId('storage-feedback').textContent='Storage is unavailable. You can still browse every print.';
  }
}
function syncChoice(){
 try { remember.checked = localStorage.getItem(storageKey) === current.dataset.key; }
 catch { remember.checked=false; }
}
window.addEventListener('pageshow',syncChoice);
window.addEventListener('storage',syncChoice);
const preview = byId('preview');
const wallImage=byId('frame').querySelector('img');
function display(tile) {
  current = tile;
  preview.href = tile.href;
  const frame = byId('frame');
  const image = tile.querySelector('.mount img');
  if (wallImage.src !== image.src) wallImage.src = image.src;
  wallImage.alt = image.alt;
  frame.href = byId('caption').href = tile.href;
  byId('caption').textContent = tile.querySelector('h3').textContent+' ↗';
  choice.value = tile.dataset.key;
}
function change(tile) {
  display(tile);
  if (remember.checked) save(); else syncChoice();
  if (params.has('wall')) {
    params.delete('wall');
    try {history.replaceState(null,'',location.pathname+location.hash);} catch {}
  }
}
remember.onchange=save;
choice.onchange=()=>change(match(choice.value));
for (const [id,step] of [['prev',-1],['next',1]]) {
  byId(id).onclick=()=>change(maps[(maps.indexOf(current)+step+maps.length)%maps.length]);
}
display(current);
document.documentElement.classList.add('ready');
navigate();
