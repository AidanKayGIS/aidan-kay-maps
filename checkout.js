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
 const size=selected('Size'),frame=selected('Frame'),finish=selected('Finish');
 const extra=size?3000:2000;
 const price=(size?4999:3499)+(frame?extra:0);
 const description=[size?'A1':'A2',['Unframed','Natural oak frame','Black frame'][frame],finish?'Gloss':'Matt'].join(' · ');
 el('fee1').textContent=el('fee2').textContent='+'+money(extra);
 el('description').textContent=description;
 el('unit').textContent=money(price)+' each';
 el('art').dataset.frame=frame;
 const summary=quantity+' × '+island.selectedOptions[0].text+' · '+description;
 el('spec').textContent=summary;
 const links=["https://buy.stripe.com/9B628j4aw6R56CsehMgYU06","https://buy.stripe.com/14AcMXcH25N1bWM8XsgYU07","https://buy.stripe.com/fZu14fayUcbp1i81v0gYU0b","https://buy.stripe.com/8x28wH9uQfnBd0Q2z4gYU0a","https://buy.stripe.com/5kQ28jePaa3h8KA1v0gYU08","https://buy.stripe.com/5kQeV50Yk8Zde4U6PkgYU09"];
 el('ask').href=links[3*size+frame];
 const imagePath='maps/artwork/'+island.value+'.png';
 el('detail').href=imagePath;
 if (el('art').getAttribute('src')!==imagePath) el('art').src=imagePath;
 el('title').textContent=island.selectedOptions[0].text+' map print';
 el('study').href='maps/'+island.value+'/';
 el('art').alt=island.selectedOptions[0].text+' print preview';
 el('total').textContent=money(price+500);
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
