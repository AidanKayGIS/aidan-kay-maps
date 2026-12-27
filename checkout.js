'use strict';

// Header-level frame restrictions must also be configured on a future shop host.
if (window.top !== window.self) {
  const direct = document.createElement('a');
  direct.href = location.href;
  direct.target = '_blank';
  direct.rel = 'noopener noreferrer';
  direct.textContent = 'Open the checkout preview on The Map Drawer';
  document.body.replaceChildren(direct);
} else {
const el=id=>document.getElementById(id), island=el('island'), form=el('guest');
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
 el('spec').textContent=quantity+' × '+island.selectedOptions[0].text+' · '+description+' · '+money(price*quantity)+' before delivery';
 const imagePath='maps/artwork/'+island.value+'.png';
 if (el('art').getAttribute('src')!==imagePath) el('art').src=imagePath;
 el('title').textContent=island.selectedOptions[0].text+' map print';
 el('study').href='maps/'+island.value+'/';
 el('art').alt=island.selectedOptions[0].text+' print preview';
 el('count').textContent=quantity;
 el('minus').disabled=quantity<=1;
 el('plus').disabled=quantity>=99;
 el('sub').textContent=el('total').textContent=money(price*quantity);
}
island.onchange=()=>{
 refresh();
 const url=new URL(location.href);
 url.searchParams.set('print',island.value);
 try { history.replaceState(history.state,'',url.href); }
 catch { /* The controls still work when history changes are restricted. */ }
};
el('plus').onclick=()=>{quantity=Math.min(99,quantity+1);refresh()};
el('minus').onclick=()=>{quantity=Math.max(1,quantity-1);refresh()};
refresh();
el('reviewButton').disabled=false;
el('reviewButton').onclick=()=>{
 form.hidden=true;el('review').hidden=false;el('heading').focus();
};
el('edit').onclick=()=>{form.hidden=false;el('review').hidden=true;el('reviewButton').focus()};
el('reset').onclick=()=>{document.querySelectorAll("#configuration input").forEach(input=>input.checked=input.defaultChecked);quantity=1;refresh();el('edit').click()};

// Only expose the rehearsal via the explicit test URL.
if(new URLSearchParams(location.search).get('stripe')==='test'){
 const links=[
  "https://buy.stripe.com/test_5kQdR1cAn4Wg0PM7SIco000",
  "https://buy.stripe.com/test_6oU5kv7g34Wg5620qgco001",
  "https://buy.stripe.com/test_5kQ28jcAn74o6a6dd2co004",
  "https://buy.stripe.com/test_8x2aEP43R74o5624Gwco002",
  "https://buy.stripe.com/test_8x2aEP9ob0G08ie3Csco003",
  "https://buy.stripe.com/test_5kQeV5gQD74o6a64Gwco005"
];
 document.querySelector('.tag').textContent='Stripe sandbox · Test only';
 document.querySelector('.note').textContent='Use fictional details and a Stripe test card. No charge or dispatch.';
 document.querySelector('.details').replaceChildren(el('sandbox').content.cloneNode(true));
 document.querySelector('.qty').parentElement.remove();
 island.parentElement.remove();
 el('art').remove();
 el('study').remove();
 el('title').textContent='Test checkout';
 document.querySelector('[name=Finish]').closest('fieldset').remove();
 el('configuration').onchange=()=>{
  const size=selected('Size'),frame=selected('Frame'),extra=size?3000:2000;
  el('fee1').textContent=el('fee2').textContent='+'+money(extra);
  el('description').textContent=(size?'A1':'A2')+' · '+['Unframed','Natural oak frame','Black frame'][frame];
  el('unit').textContent=el('sub').textContent=el('total').textContent=money((size?4999:3499)+(frame?extra:0));
 };
 el('configuration').onchange();
 el('stripeTest').onclick=()=>{
  const destination=links[3*selected('Size')+selected('Frame')];
  if(destination && /^https:\/\/buy\.stripe\.com\/test_[A-Za-z0-9]+$/.test(destination)) location.assign(destination);
 };
}

el('visual').hidden=false;
el('options').hidden=false;
document.querySelector('.details').hidden=false;
el('no-script').hidden=true;
}
