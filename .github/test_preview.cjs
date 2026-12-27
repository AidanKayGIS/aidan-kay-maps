'use strict';
const vm = require('node:vm');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const code = fs.readFileSync('checkout.js','utf8');
for (const test of [false,true]) {
  const els = new Map(), links = new Set(), selection = {};
  function el(id) {
    if(!els.has(id)) els.set(id,{
      options:[{value:'isle-of-skye'},{value:'orkney'}],
      selectedOptions:[{text:'Orkney'}], dataset:{}, parentElement:{remove(){}},
      getAttribute(key){return this[key]},remove(){},closest(){return this},focus(){},click(){this.onclick()},
      content:{cloneNode(){return {}}},childNodes:[],replaceChildren(){}
    });
    return els.get(id);
  }
  const document = {getElementById:el,querySelector:q=>q.endsWith(':checked')?
    {value:selection[q.split('"')[1]]||0}:el(q),querySelectorAll:()=>[]};
  const location={search:'?print=orkney'+(test?'&stripe=test':''),assign:u=>links.add(u)};
  vm.runInNewContext(code,{URLSearchParams,document,location,window:{top:null,self:null}},{timeout:1000});
  assert.equal(el('island').value,'orkney');
  for(let i=0;i<6;i++){
    selection.Size=Math.floor(i/3);
    selection.Frame=i%3;
    el('configuration').onchange();
    assert.equal(el('total').textContent,'£'+[34.99,54.99,54.99,49.99,79.99,79.99][i]);
    if(test) el('stripeTest').click();
  }
  if(test) {
    assert.equal(links.size,6);
    for(const url of links) assert.match(url,/^https:\/\/buy\.stripe\.com\/test_[A-Za-z0-9]+$/);
  } else {
    assert(!els.has('stripeTest'));
    for(let i=0;i<110;i++)el('plus').click();
    assert.equal(el('count').textContent,99);
    el('reviewButton').click();
    assert.equal(el('review').hidden,false);
    el('reset').click();
    assert.equal(el('review').hidden,true);
    assert.equal(el('count').textContent,1);
    assert.equal(links.size,0);
  }
}
for (const initial of ['arran',null,'older','blocked']) {
  let saved=initial;
  const status={focus(){}},button={};
  vm.runInNewContext(fs.readFileSync('preference.js','utf8'),{
    document:{querySelector:q=>q==='#status'?status:button},
    window:{addEventListener(){}},
    localStorage:{getItem(){if(saved==='blocked')throw Error();return saved},removeItem(){saved=null}}
  },{timeout:1000});
  assert.equal(button.hidden, initial===null||initial==='blocked');
  if(!button.hidden){button.onclick();assert.equal(saved,null);assert(button.hidden)}
}
console.log('Preview prices, reset, limits, test links and preference checks passed.');
