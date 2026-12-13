(() => {
 'use strict';
 const search=document.getElementById('campusSearch');
 const input=document.getElementById('search');
 const nav=document.getElementById('nav');
 if(!search||!input||!nav)return;
 function focusSearch(){
  if(location.hash!=='#topicos') location.hash='#topicos';
  requestAnimationFrame(()=>requestAnimationFrame(()=>input.focus()));
 }
 search.addEventListener('click',focusSearch);
 document.addEventListener('keydown',event=>{
  if((event.ctrlKey||event.metaKey)&&!event.altKey&&event.key.toLowerCase()==='k'&&!document.querySelector('dialog[open]')){
   event.preventDefault();focusSearch();
  }
 });
 function update(){
  const hash=location.hash||'#inicio';
  for(const a of document.querySelectorAll('#nav a[href^="#"], .campus-mobilebar a[href^="#"]')){
   if(a.getAttribute('href')===hash)a.setAttribute('aria-current','location');
   else a.removeAttribute('aria-current');
  }
 }
 window.addEventListener('hashchange',update);update();
})();
