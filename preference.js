'use strict';
const names = {"skye":"Isle of Skye","arran":"Isle of Arran","lewis-harris":"Lewis and Harris","orkney":"Orkney","islay":"Isle of Islay","shetland":"Shetland"};
const label=document.querySelector('#status'), forget=document.querySelector('#forget');
function refreshChoice(clear=false){
  try {
    if(clear===true) localStorage.removeItem('akm-room-island');
    const id=localStorage.getItem('akm-room-island');
    label.textContent=id===null?'No print is saved in this browser.':'Saved here: '+(Object.hasOwn(names,id)?names[id]:'an older selection');
    forget.hidden=id===null;
  } catch {
    label.textContent='Storage is unavailable. You can clear site data in your browser settings.';
    forget.hidden=true;
  }
}
forget.onclick=()=>{refreshChoice(true); label.tabIndex=-1;label.focus()};
window.addEventListener('storage',refreshChoice);
window.addEventListener('pageshow',refreshChoice);
refreshChoice();