(()=>{'use strict';
const root=document.getElementById('studentArea');if(!root)return;
const $=id=>document.getElementById(id);
let user=null,completed=new Set(),curriculum=null,certificateEligibility=null;
function organizeStudentDashboard(){
 const dashboard=$('studentDashboard');if(!dashboard||dashboard.dataset.organized)return;
 const views={study:$('studentViewStudy'),lessons:$('studentViewLessons'),progress:$('studentViewProgress'),exam:$('studentViewExam'),grant:$('studentViewGrant'),certificate:$('studentViewCertificate'),community:$('studentViewCommunity'),account:$('studentViewAccount')};
 if(Object.values(views).some(x=>!x))return;
 const move=(selector,to)=>{const node=dashboard.querySelector(selector);if(node)views[to].appendChild(node)};
 move('.student-dash-hero','study');
 for(const node of ['.student-overview-label','.student-dash-stats','#studentStats','.student-track'])move(node,'progress');
 for(const node of ['.student-lessons-heading','#studentCourseList'])move(node,'lessons');
 const summary=document.createElement('p');summary.id='academicOverviewProgress';views.study.append(summary);
 const lessonsLink=document.createElement('a');lessonsLink.href='#studentLessonsHeading';lessonsLink.textContent='Abrir minhas aulas';views.study.append(lessonsLink);
 move('.student-certificate','certificate');

 const hub=$('studentHubExtras');
 if(hub){const cert=hub.querySelector('.student-hub-cert'),main=views.certificate.querySelector('.student-certificate');if(cert&&main){while(cert.firstChild)main.appendChild(cert.firstChild);cert.remove()}else if(cert)views.certificate.appendChild(cert)}
 move('#studentNotices','community');move('#studentHubExtras','community');move('#studentCommentSection','community');
 move('.student-password-settings','account');
 const accountHeading=document.createElement('div');accountHeading.className='student-account-intro';const accountTitle=document.createElement('h3');accountTitle.textContent='Minha conta';const accountName=document.createElement('p');accountName.id='studentAccountName';accountName.textContent='Gerencie sua conta da Academia.';accountHeading.append(accountTitle,accountName);views.account.prepend(accountHeading);
 const logout=$('studentLogout');if(logout){logout.classList.add('student-account-logout');views.account.appendChild(logout)}
 const nav=dashboard.querySelector('.student-quick-nav');
 nav.setAttribute('role','tablist');nav.setAttribute('aria-label','Áreas de Minha Academia');
 for(const button of nav.querySelectorAll('[data-student-view]')){const name=button.dataset.studentView;button.id='studentTab-'+name;button.setAttribute('role','tab');button.removeAttribute('aria-pressed');button.setAttribute('aria-controls',views[name].id);views[name].setAttribute('role','tabpanel');views[name].setAttribute('aria-labelledby',button.id)}
 const select=name=>{if(!views[name])return;for(const [key,view]of Object.entries(views))view.hidden=key!==name;nav.querySelectorAll('[data-student-view]').forEach(button=>{const active=button.dataset.studentView===name;button.classList.toggle('is-active',active);button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1})};
 nav.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;const tabs=[...nav.querySelectorAll('[data-student-view]:not([hidden])')],index=tabs.indexOf(document.activeElement);if(index<0)return;event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?tabs.length-1:(index+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;select(tabs[next].dataset.studentView);tabs[next].focus()});
 nav.addEventListener('click',event=>{const button=event.target.closest('[data-student-view]');if(button){select(button.dataset.studentView);if(['exam','grant'].includes(button.dataset.studentView))window.refreshAcademicStudent?.(!!user)}});
 dashboard.addEventListener('click',event=>{const link=event.target.closest('a[href^="#student"]');if(!link)return;const id=link.getAttribute('href').slice(1);const target=document.getElementById(id);if(!target)return;for(const [name,view]of Object.entries(views))if(view.contains(target)){event.preventDefault();select(name);nav.querySelector('[data-student-view='+name+']')?.focus({preventScroll:true});target.scrollIntoView({block:'start',behavior:'smooth'});break}});
 dashboard.dataset.organized='true';select('study');window.academiaSelectStudentView=select;
}
organizeStudentDashboard();

function route(){const show=location.hash==='#minha-academia';root.hidden=!show;document.body.classList.toggle('student-page-mode',show);if(show)window.scrollTo({top:0,behavior:'instant'})}
window.addEventListener('hashchange',route);route();
async function api(path,method='GET',data){const r=await fetch('/api/student/'+path,{method,credentials:'same-origin',headers:data?{'content-type':'application/json'}:{},body:data?JSON.stringify(data):undefined});const b=await r.json();if(!r.ok)throw Error(b.error||'Erro na solicitação');return b}
function message(t){$('studentMessage').textContent=t}
function safeText(el,value){el.textContent=value}
async function refresh(){try{const me=await api('me');user=me.user;completed=new Set();if(user){const [p,eligibility]=await Promise.all([api('progress'),api('certificate-eligibility')]);completed=new Set((p.items||[]).map(x=>x.lesson_key));certificateEligibility=eligibility}else certificateEligibility=null;}catch(e){message('Não foi possível carregar sua conta: '+e.message)}await refreshCurriculum();render();window.academiaRefreshStudentHub?.();window.refreshAcademicStudent?.(!!user)}
function visibleCourses(){const available=typeof courses!=='undefined'?courses:window.courses;return Array.isArray(available)?available.map((c,i)=>({c,i})).filter(x=>[0,1,2,4,5,8].includes(x.i)):[]}
async function refreshCurriculum(){try{const catalog=await fetch('/api/curriculum').then(r=>{if(!r.ok)throw Error('Catálogo indisponível');return r.json()});curriculum=catalog.topics.map(t=>({c:(typeof courses!=='undefined'?courses:window.courses)[t.topic],i:t.topic,lessons:t.lessons}));}catch{curriculum=[];message('Catálogo indisponível. Atualize a página para tentar novamente.')}}
function activeCourses(){return curriculum||visibleCourses().map(({c,i})=>({c,i,lessons:c.lessons.map((title,index)=>({title,index}))}))}
function total(){return activeCourses().reduce((n,x)=>n+x.lessons.length,0)}

function render(){Promise.resolve().then(()=>{const target=$('academicOverviewProgress');if(target)target.textContent=user?$('studentStats').textContent:''});root.classList.toggle('is-authenticated',!!user); $('studentAuth').hidden=!!user;$('studentDashboard').hidden=!user;$('studentLogout').hidden=!user;if(!user)return;
safeText($('studentWelcome'),'Bem-vindo(a), '+user.username);if($('studentAccountName'))safeText($('studentAccountName'),'Jogador: '+user.username);
const count=activeCourses().reduce((n,{lessons,i})=>n+lessons.filter(x=>completed.has('t'+i+'-l'+x.index)).length,0);
safeText($('studentStats'),count+' de '+total()+' aulas concluídas · '+Math.round(100*count/Math.max(1,total()))+'% do conteúdo');
$('studentProgressBar').style.width=(100*count/Math.max(1,total()))+'%';$('studentProgressBar').parentElement.setAttribute('aria-valuenow',String(Math.round(100*count/Math.max(1,total()))));
$('studentDoneCount').textContent=count;$('studentPercent').textContent=Math.round(100*count/Math.max(1,total()))+'%';$('studentStarted').textContent=activeCourses().filter(({lessons,i})=>lessons.some(x=>completed.has('t'+i+'-l'+x.index))).length;const percentage=certificateEligibility?.total?100*certificateEligibility.completed/certificateEligibility.total:0;const unlocked=certificateEligibility?.eligible===true;const remaining=Math.max(0,(certificateEligibility?.required||0)-(certificateEligibility?.completed||0));$('studentCertificatePercent').textContent=Math.round(percentage)+'%';$('studentCertificateFill').style.width=Math.min(100,percentage)+'%';$('studentCertificateFill').parentElement.setAttribute('aria-valuenow',String(Math.round(percentage)));$('studentCertificateStatus').textContent=unlocked?'Requisito acadêmico cumprido — solicitação disponível':remaining+' aula(s) para liberar a solicitação';const request=$('studentCertificateRequest');request.classList.toggle('is-locked',!unlocked);request.setAttribute('aria-disabled',String(!unlocked));request.tabIndex=unlocked?0:-1;request.textContent=unlocked?'✦ Solicitar certificado pelo painel':'🔒 Solicitação bloqueada';const list=$('studentCourseList');list.replaceChildren();if(!activeCourses().length){const hint=document.createElement('p');hint.textContent='Não foi possível carregar a lista de aulas. Atualize a página para tentar novamente.';list.append(hint)}
for(const {c,i,lessons} of activeCourses()){const section=document.createElement('section');section.className='student-course';const heading=document.createElement('h3');heading.textContent=c.title;section.append(heading);const done=lessons.filter(x=>completed.has('t'+i+'-l'+x.index)).length;const summary=document.createElement('p');summary.className='student-course-progress';summary.textContent=done+' de '+lessons.length+' aulas concluídas';section.append(summary);const track=document.createElement('div');track.className='student-mini-track';const fill=document.createElement('div');fill.style.width=Math.round(100*done/Math.max(1,lessons.length))+'%';track.append(fill);section.append(track);for(const {index:j,title:lessonTitle} of lessons){const key='t'+i+'-l'+j;const label=document.createElement('div');label.className='student-lesson';const check=document.createElement('input');check.type='checkbox';check.setAttribute('aria-label','Concluir aula: '+lessonTitle);check.checked=completed.has(key);check.addEventListener('change',async()=>{check.disabled=true;try{await mark(i,j,check.checked)}catch(e){check.checked=!check.checked;message(e.message)}finally{check.disabled=false}});const link=document.createElement('button');link.type='button';link.className='student-lesson-link';link.textContent=lessonTitle;link.onclick=()=>{location.hash='inicio';window.academiaOpenLesson?.(i,j)};label.append(check,link);section.append(label)}list.append(section)}}
function firstPending(){for(const {i,lessons} of activeCourses())for(const {index:j} of lessons)if(!completed.has('t'+i+'-l'+j))return [i,j];return null}
$('studentContinue').onclick=()=>{const next=firstPending();if(next){location.hash='inicio';window.academiaOpenLesson?.(...next)}else message('Você concluiu todas as aulas!')};
async function mark(i,j,value){if(!user)throw Error('Entre na sua conta para salvar o progresso.');const key='t'+i+'-l'+j;await api('progress','POST',{lessonKey:key,completed:value});if(value)completed.add(key);else completed.delete(key);certificateEligibility=null;render();try{certificateEligibility=await api('certificate-eligibility');render()}catch{message('Progresso salvo. Atualize a página para recalcular a elegibilidade do certificado.')}}
window.AcademiaStudent={mark,isLogged:()=>!!user,isDone:(i,j)=>completed.has('t'+i+'-l'+j),open:()=>{location.hash='minha-academia';route()}};
$('studentCommentForm').addEventListener('submit',async e=>{
 e.preventDefault();const form=e.currentTarget,input=$('studentCommentBody'),status=$('studentCommentStatus'),body=input.value.trim();
 if(!user){status.textContent='Entre na sua conta para publicar.';return}
 if(body.length<3){status.textContent='Escreva pelo menos 3 caracteres.';return}
 const button=form.querySelector('button[type="submit"]');button.disabled=true;status.textContent='Publicando...';
 try{await api('comments','POST',{body});input.value='';status.textContent='Comentário publicado! Ele já pode ser visto na página principal.'}
 catch(err){status.textContent=err.message}finally{button.disabled=false}
});
$('studentRegister').addEventListener('submit',async e=>{e.preventDefault();const form=e.currentTarget;const d=Object.fromEntries(new FormData(form));if(d.password!==d.confirm){message('As senhas não coincidem.');return}try{await api('register','POST',{username:d.username,password:d.password});form.reset();message('Conta criada!');await refresh()}catch(err){message(err.message)}});
$('studentLogin').addEventListener('submit',async e=>{e.preventDefault();const form=e.currentTarget;const d=Object.fromEntries(new FormData(form));try{const r=await fetch('/api/auth/login',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify(d)});const data=await r.json();if(!r.ok)throw Error(data.error||'Não foi possível entrar.');form.reset();if(data.user?.role==='admin'){location.hash='admin';location.reload();return}message('Login realizado.');await refresh()}catch(err){message(err.message)}});
$('studentChangePassword').addEventListener('submit',async e=>{e.preventDefault();const form=e.currentTarget,d=Object.fromEntries(new FormData(form));if(d.newPassword!==d.confirmPassword){$('studentChangeStatus').textContent='As novas senhas não coincidem.';return}try{await api('change-password','POST',{currentPassword:d.currentPassword,newPassword:d.newPassword});form.reset();$('studentChangeStatus').textContent='Senha atualizada com sucesso.'}catch(err){$('studentChangeStatus').textContent=err.message}});
$('studentCertificateRequest').addEventListener('click',e=>{if($('studentCertificateRequest').getAttribute('aria-disabled')==='true'){e.preventDefault();message('Conclua pelo menos 80% das aulas para solicitar o certificado.')}else{e.preventDefault();if(typeof window.academiaSendCertificateRequest==='function')window.academiaSendCertificateRequest();else message('O formulário de solicitação está indisponível. Atualize a página e tente novamente.')}});

$('studentLogout').addEventListener('click',async()=>{try{await api('logout','POST');message('Você saiu da sua conta.');await refresh()}catch(e){message(e.message)}});
refresh();
})();