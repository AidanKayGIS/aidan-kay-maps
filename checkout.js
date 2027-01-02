'use strict';

// Header-level frame restrictions must also be configured on a future shop host.
if (window.top !== window.self) {
  const direct = document.createElement('a');
  direct.href = location.href;
  direct.target = '_blank';
  direct.rel = 'noopener noreferrer';
  direct.textContent = 'Open the checkout on The Map Drawer';
  document.body.replaceChildren(direct);
} else {
const el=id=>document.getElementById(id), island=el('island');
let quantity=1;
const key=new URLSearchParams(location.search).get('print');
if([...island.options].some(o=>o.value===key)) island.value=key;
const selected=name=>Number(document.querySelector('input[name="'+name+'"]:checked').value);
const money=pence=>'£'+(pence/100).toFixed(2);
el('configuration').onchange=refresh;
function refresh(){
 const size=selected('Size');
 const price=size?4999:3499;
 const description=[size?'A1':'A2','Unframed','270 gsm satin'].join(' · ');
 el('description').textContent=description;
 el('unit').textContent=money(price)+' each';
 el('art').dataset.frame='0';
 const summary=quantity+' × '+island.selectedOptions[0].text+' · '+description;
 el('spec').textContent=summary;
 const imagePath='maps/artwork/'+island.value+'.png';
 el('detail').href=imagePath;
 if (el('art').getAttribute('src')!==imagePath) el('art').src=imagePath;
 el('title').textContent=island.selectedOptions[0].text+' map print';
 el('study').href='maps/'+island.value+'/';
 el('art').alt=island.selectedOptions[0].text+' print preview';
 el('total').textContent=money(price);
}
island.onchange=()=>{
 refresh();
 const url=new URL(location.href);
 url.searchParams.set('print',island.value);
 try { history.replaceState(history.state,'',url.href); }
 catch { /* The controls still work when history changes are restricted. */ }
};
refresh();
el('visual').hidden=false;
el('options').hidden=false;
document.querySelector('.details').hidden=false;
el('no-script').hidden=true;
}
