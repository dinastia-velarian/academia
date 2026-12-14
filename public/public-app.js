const $=id=>document.getElementById(id);
let adminData={settings:{},content:[],media:[]},currentKind='guide';
async function api(path,method='GET',data){const opt={method,credentials:'same-origin',headers:{}};if(data instanceof FormData)opt.body=data;else if(data!==undefined){opt.headers['content-type']='application/json';opt.body=JSON.stringify(data)}const res=await fetch(path,opt);const body=await res.json().catch(()=>({error:'Erro de comunicação.'}));if(!res.ok)throw Error(body.error||'Erro de conexão');return body}
function text(node,value){if(node)node.textContent=value===null||value===undefined?'':String(value)}
function make(tag,cls,content){const el=document.createElement(tag);if(cls)el.className=cls;if(content!==undefined)el.textContent=content;return el}
function validImage(url){try{const u=new URL(url,location.href);return ['https:','http:'].includes(u.protocol)}catch{return false}}
// Campus artwork has its own setting. Legacy heroImage stays stored for rollback.
function setCampusHeroImage(value){
 const art=document.querySelector('.hero-art');
 if(!art)return;
 if(value&&validImage(value))art.style.setProperty('--campus-hero-image','url('+JSON.stringify(value)+')');
 else art.style.removeProperty('--campus-hero-image');
}
window.addEventListener('message',event=>{
 if(event.origin!==location.origin||window.parent===window||event.source!==window.parent||event.data?.type!=='academia-page-preview')return;
 if(Object.hasOwn(event.data.settings||{},'campusHeroImage'))setCampusHeroImage(event.data.settings.campusHeroImage);
});
function updatePublic(data){const s=data.settings||{};if(typeof applyPageSettings==='function')applyPageSettings(s);if(s.heroTitle)text(document.querySelector('.hero-content h1'),s.heroTitle);if(s.heroText)text(document.querySelector('.hero-content > p'),s.heroText);const heroActions=document.querySelectorAll('.hero .actions > a');if(s.heroPrimaryButton&&heroActions[0])heroActions[0].textContent=s.heroPrimaryButton;if(s.heroSecondaryButton&&heroActions[1])heroActions[1].textContent=s.heroSecondaryButton;if(s.aboutText)text(document.querySelector('.about-copy > p'),s.aboutText);setCampusHeroImage(s.campusHeroImage);if(s.supportImage&&validImage(s.supportImage)&&document.querySelector('.support-illustration img'))document.querySelector('.support-illustration img').src=s.supportImage;
const link=$('donationLink'),account=$('donationAccount');if(s.donationAccountUrl){try{const u=new URL(s.donationAccountUrl);if(u.protocol==='https:'&&link){link.href=u.href;link.hidden=false;text(account,u.hostname)}}catch{}}else if(window.ACADEMIA_CONFIG?.donationAccountUrl){/* configuração estática */}else{if(link)link.hidden=true;text(account,'Aguardando link da conta')}
if(s.certificateFee!==undefined)text($('certificateFee'),s.certificateFee?s.certificateFee+' (moeda do jogo)':'A definir pelo administrador');
const guideCards=$('guideCards');if(guideCards){guideCards.replaceChildren();const guides=(data.content||[]).filter(x=>x.kind==='guide');if(!guides.length){const e=make('article','guide');e.append(make('h3','', 'Guias em preparação'),make('p','', 'Em breve, dicas iniciais escritas pela Academia.'));guideCards.append(e)}for(const g of guides.sort((a,b)=>(a.sortOrder??100)-(b.sortOrder??100)))guideCards.append(contentCard(g))}
const dynamicTopics=(data.content||[]).filter(x=>x.kind==='topic'&&String(x.title||'').trim().replace(/\s+/g,' ').toLocaleLowerCase('pt-BR')!=='certificação e reconhecimento');const old=$('publishedTopics');if(old)old.remove();if(dynamicTopics.length){const container=make('div','cards');container.id='publishedTopics';for(const g of dynamicTopics.sort((a,b)=>(a.sortOrder??100)-(b.sortOrder??100)))container.append(contentCard(g));$('courseCards').before(container)}
}
function publicYoutubeId(value){try{const u=new URL(String(value).trim());if(u.protocol!=='https:')return '';const host=u.hostname.toLowerCase().replace(/^(www\.|m\.)/,'');const parts=u.pathname.split('/').filter(Boolean);const id=host==='youtu.be'?parts[0]:['youtube.com','youtube-nocookie.com'].includes(host)?(u.searchParams.get('v')||(['shorts','live','embed'].includes(parts[0])?parts[1]:'')):'';return /^[A-Za-z0-9_-]{11}$/.test(id||'')?id:''}catch{return ''}}
function contentCard(g){const card=make('article','guide public-content');if(g.imageUrl&&validImage(g.imageUrl)){const img=make('img','content-cover');img.src=g.imageUrl;img.loading='lazy';img.alt='';card.append(img)}card.append(make('div','guide-kicker',(g.category|| (g.kind==='guide'?'GUIA PUBLICADO':'TÓPICO PUBLICADO')).toLocaleUpperCase('pt-BR')),make('h3','',g.title),make('p','',g.summary||''));const btn=make('button','text-link','Ler conteúdo →');btn.addEventListener('click',()=>openPublished(g));card.append(btn);return card}
function openPublished(g){const area=$('courseDetail');area.replaceChildren();const heading=make('h2','',g.title);heading.id='courseTitle';area.append(heading,make('p','',g.summary));if(g.imageUrl&&validImage(g.imageUrl)){const img=make('img','article-image');img.src=g.imageUrl;img.alt='Imagem ilustrativa';area.append(img)}if(g.videoUrl){const id=publicYoutubeId(g.videoUrl);if(id){const frame=document.createElement('iframe');frame.src='https://www.youtube-nocookie.com/embed/'+id;frame.title='Videoaula';frame.loading='lazy';frame.allowFullscreen=true;frame.className='video-frame';area.append(frame)}}const body=make('div','article-body');body.textContent=g.body||'Conteúdo em preparação.';area.append(body);$('courseDialog').showModal()}
async function refreshPublic(){try{updatePublic(await api('/api/public'))}catch(e){console.warn('Conteúdo público indisponível:',e.message)}}

refreshPublic();
