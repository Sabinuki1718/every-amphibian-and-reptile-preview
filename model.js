'use strict';
const $ = selector => document.querySelector(selector);
const key = document.body.dataset.key;
const keys = document.body.dataset.keys.split(' ');
// A direct link always works. A visit from the gallery also keeps its filters.
try {
  const state = JSON.parse(sessionStorage.getItem('herps.examples'));
  if (state && Array.isArray(state.keys) && state.keys.includes(key)) {
    const items = keys.filter(k => state.keys.includes(k));
    const i = items.indexOf(key), n = items.length;
    $('#all').href = '../../#return';
    $('#count').textContent = (i+1)+' / '+n;
    if (n > 1) {
      $('#prev').href = '../'+items[(i+n-1)%n]+'/';
      $('#next').href = '../'+items[(i+1)%n]+'/';
    } else {
      $('#prev').remove();
      $('#next').remove();
    }
    sessionStorage.setItem('herps.examples',JSON.stringify({...state,focus:key}));
  }
} catch {}
document.addEventListener('keydown',e=>{
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (e.key==='ArrowLeft') $('#prev')?.click();
  if (e.key==='ArrowRight') $('#next')?.click();
});
