'use strict';
const byId = id => document.getElementById(id);
const tiles = [...document.querySelectorAll('.tile')];
const tabs = [...document.querySelectorAll('.tabs a')];
const search = document.querySelector('input[type=search]');
const collection = byId('collection');
const groups = {'#national-parks':'parks','#islands':'isles'};
function filter() {
  const hash = location.hash;
  const group = groups[hash];
  const searching = hash === '#search';
  byId('lookup').hidden = !searching;
  if (!searching) search.value = '';
  const term = search.value.trim().toLowerCase();
  tabs.forEach(link => {
    if (!searching && link.hash === (group ? hash : '#collection')) link.setAttribute('aria-current','true');
    else link.removeAttribute('aria-current');
  });
  for (const tile of tiles) {
    tile.hidden = group ? !tile.dataset.group.split(' ').includes(group) :
      !(tile.dataset.tags+' '+tile.textContent).toLowerCase().includes(term);
  }
  byId('empty').hidden = tiles.some(tile => !tile.hidden);
}
function navigate() {
  filter();
  if (location.hash === '#search') search.focus({preventScroll:true});
  if (groups[location.hash] || ['#search','#collection'].includes(location.hash)) collection.scrollIntoView();
}
search.oninput = filter;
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
  if (target.origin === location.origin && target.pathname.startsWith(new URL('./maps/',location.href).pathname)) location.replace(target.href);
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
    if (remember.checked) localStorage.setItem(storageKey,current.dataset.key);
    else localStorage.removeItem(storageKey);
  } catch {
    remember.checked=false;
    remember.parentElement.append(' Storage unavailable.');
  }
}
function syncChoice(){
 try { remember.checked = localStorage.getItem(storageKey) === current.dataset.key; }
 catch { remember.checked=false; }
}
window.addEventListener('pageshow',syncChoice);
window.addEventListener('storage',syncChoice);
const preview = document.createElement('a');
preview.textContent = 'Preview checkout →';
choice.parentElement.closest('section').append(preview);
function display(tile) {
  current = tile;
  preview.href = './checkout.html?print='+tile.href.split('/').filter(Boolean).pop();
  const frame = byId('frame');
  const art = tile.querySelector('.mount').firstElementChild.cloneNode(true);
  const image = art.querySelector('img') || art;
  image.loading = 'eager';
  frame.replaceChildren(art);
  frame.href = byId('caption').href = tile.href;
  byId('caption').textContent = tile.querySelector('h3').textContent+' ↗';
  choice.value = tile.dataset.key;
}
function change(tile) {
  display(tile);
  if (remember.checked) save(); else syncChoice();
  if (params.has('wall')) history.replaceState(null,'',location.pathname+location.hash);
}
remember.onchange=save;
choice.onchange=()=>change(match(choice.value));
for (const [id,step] of [['prev',-1],['next',1]]) {
  byId(id).onclick=()=>change(maps[(maps.indexOf(current)+step+maps.length)%maps.length]);
}
display(current);
navigate();
