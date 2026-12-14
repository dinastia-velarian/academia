(() => {
 'use strict';
 const search=document.getElementById('campusSearch');
 const input=document.getElementById('search');
 const nav=document.getElementById('nav');
 if(!search||!input||!nav)return;
 const icons={"#inicio":"<path d=\"M3 10l9-7 9 7v10h-6v-7H9v7H3z\"/>","#topicos":"<path d=\"M12 6c-3-3-6-3-10-2v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-4-1-7-1-10 2v15\"/>","#ferramentas-destaque":"<rect x=\"5\" y=\"2\" width=\"14\" height=\"20\" rx=\"2\"/><path d=\"M8 6h8M8 11h1m6 0h1m-8 4h1m6 0h1\"/>","#minha-academia":"<circle cx=\"12\" cy=\"8\" r=\"4\"/><path d=\"M4 21v-2a8 8 0 0116 0v2\"/>","#sobre":"<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M3 12h18M12 3a15 15 0 010 18 15 15 0 010-18\"/>","#patrocinios":"<rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"2\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>","/admin":"<rect x=\"3\" y=\"3\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"14\" y=\"3\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"3\" y=\"14\" width=\"7\" height=\"7\" rx=\"1\"/><rect x=\"14\" y=\"14\" width=\"7\" height=\"7\" rx=\"1\"/>","#consulta":"<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M9 8a3 3 0 1 1 4 3c-1 .5-1 1-1 2m0 3h.01\"/>"};
 for(const a of nav.querySelectorAll('a')){
  const path=icons[a.getAttribute('href')];
  if(!path)continue;
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');svg.setAttribute('class','campus-icon');
  svg.innerHTML=path;a.prepend(svg);
 }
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
 // Legacy/editor-injected promotional certification blocks are not part of the public home.
 const main=document.querySelector('body.campus-rubi > main');
 if(main){
  const protectedIds=new Set(['inicio','topicos','ferramentas-destaque','patrocinios','sobre','consulta','studentArea']);
  const cleanHome=()=>{
   for(const block of main.querySelectorAll('section, article, aside')){
    if(block.closest('#studentArea')||protectedIds.has(block.id))continue;
    const heading=block.querySelector('h1,h2,h3');
    if(heading&&heading.closest('section,article,aside')===block&&heading.textContent.trim().replace(/\s+/g,' ').toLocaleLowerCase('pt-BR')==='certificação e reconhecimento')block.hidden=true;
   }
  };
  cleanHome();
  new MutationObserver(cleanHome).observe(main,{childList:true,subtree:true,characterData:true});
 }

})();
