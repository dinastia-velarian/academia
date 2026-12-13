(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const node=(tag,text)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el};
 const money=value=>new Intl.NumberFormat('pt-BR').format(value)+' moedas do jogo';
 const formatDate=(ms,zone='America/Sao_Paulo')=>new Intl.DateTimeFormat('pt-BR',
  {dateStyle:'short',timeStyle:'short',timeZone:zone}).format(ms);
 const states={requested:'Solicitada',review:'Em análise',approved:'Aprovada para agendamento',
  scheduled:'Agendada',applying:'Em aplicação',completed:'Resultado registrado',rejected:'Rejeitada',
  cancelled:'Cancelada',pending:'Pendente de pagamento',paid:'Pago','retry-authorized':'Nova tentativa autorizada'};
 async function request(path,data){
  const response=await fetch(path,data?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)}:{});
  const payload=await response.json();
  if(!response.ok)throw Error(payload.error||'Não foi possível carregar.');
  return payload;
 }
 function form(host,caption,fields,submit){
  const f=node('form'),legend=node('h4',caption),feedback=node('p');
  f.className='admin-form academic-form';feedback.setAttribute('role','status');f.append(legend);
  const inputs={};
  for(const [name,label,type='text',value='',options] of fields){
   const input=node(options?'select':type==='textarea'?'textarea':'input'),wrap=node('label',label);
   if(options)for(const [key,title] of options){const option=node('option',title);option.value=key;input.append(option)}
   else if(type!=='textarea')input.type=type;
   if(type==='checkbox')input.checked=!!value;else input.value=value;
   if(type==='number')input.step='1';
   inputs[name]=input;wrap.append(input);f.append(wrap);
  }
  const button=node('button',caption);button.type='submit';button.className='primary';f.append(button,feedback);
  f.onsubmit=async event=>{
   event.preventDefault();button.disabled=true;
   try{
    await submit(Object.fromEntries(Object.entries(inputs).map(([key,input])=>[
     key,input.type==='checkbox'?input.checked:input.type==='number'?Number(input.value):input.value
    ])));
   }catch(e){feedback.textContent=e.message}
   finally{button.disabled=false}
  };
  host.append(f);
 }
 function card(host,title){
  const item=node('section');item.className='hub-card';item.append(node('h3',title));host.append(item);return item;
 }
 function tabVisible(name,show){
  const button=document.querySelector('[data-student-view="'+name+'"]');
  if(button)button.hidden=!show;
 }
 let studentLoad=0;
 window.refreshAcademicStudent=async logged=>{
  const exam=$('studentViewExam'),grant=$('studentViewGrant');
  if(!exam||!grant)return;
  const sequence=++studentLoad;
  exam.replaceChildren();grant.replaceChildren();
  if(!logged){tabVisible('exam',false);tabVisible('grant',false);return}
  try{
   const data=await request('/api/student/academic');
   if(sequence!==studentLoad)return;
   const latest=data.attempts[0];
   tabVisible('exam',data.enabled||!!latest);tabVisible('grant',data.grantsEnabled||!!data.grant);
   const e=card(exam,'Avaliação final');
   e.append(node('p',data.enabled?'Prova individual de 12 questões com examinador, realizada fora do site.':'Novas solicitações estão desativadas.'));
   if(data.eligibility)e.append(node('p',data.eligibility.completed+'/'+data.eligibility.total+' aulas obrigatórias concluídas.'));
   if(latest){
    for(const a of data.attempts){
     const entry=card(e,states[a.status]);
     if(a.schedule)entry.append(node('p',formatDate(a.schedule.at,a.schedule.timezone)+' · '+a.schedule.timezone+' · '+a.schedule.channel+' · '+a.schedule.examiner));
     if(a.result)entry.append(node('p',a.result.classification+' · '+a.result.score+'/12 · '+a.result.percent.toLocaleString('pt-BR')+'%'));
    }
    if(data.retry){
     const r=data.retry;
     e.append(node('p',!r.enabled?'Nova tentativa desativada.':!r.authorized?'Aguardando autorização do examinador.':
      r.canRequest?'Nova tentativa autorizada.':'Nova tentativa autorizada a partir de '+formatDate(r.availableAt)+'.'));
    }
   }
   if(data.enabled&&data.eligibility?.eligible&&(!latest||data.retry?.canRequest))form(e,latest?'Solicitar nova tentativa':'Solicitar avaliação',[
    ['contact','Contato mínimo para agendamento'],['availability','Disponibilidade e fuso']
   ],async values=>{await request('/api/student/academic',values);await window.refreshAcademicStudent(true)});
   else if(data.enabled&&!data.eligibility?.eligible)e.append(node('p','Conclua todas as aulas obrigatórias para solicitar a avaliação.'));
   const g=card(grant,'Bolsas');
   g.append(node('p',data.grant?states[data.grant.status]+' · '+money(data.grant.value):
    latest?.result?.calculated>0?'Valor calculado: '+money(latest.result.calculated)+' · Aguardando autorização.':'Nenhuma bolsa autorizada.'));
   if(data.grantHistory.length){
    const list=node('ul');
    for(const event of data.grantHistory)list.append(node('li',states[event.state]+' · '+formatDate(event.changed)));
    g.append(list);
   }
   if(data.grant?.paid_at)g.append(node('p','Pagamento manual registrado em '+formatDate(data.grant.paid_at)+'.'));
  }catch(e){
   if(sequence!==studentLoad)return;
   exam.append(node('p',e.message));grant.append(node('p',e.message));
  }
 };
 let selectedAdmin='',adminLoad=0,filter={};
 const reason=['reason','Justificativa ou observação','textarea'];
 async function showHistory(host,id,entity){
  const button=node('button','Ver histórico');button.type='button';
  button.onclick=async()=>{
   try{
    const {items}=await request('/api/admin/academic/history?'+new URLSearchParams({id,entity}));
    const list=node('ul');
    for(const x of items)list.append(node('li',formatDate(x.changed)+' · '+(states[x.state]||x.state)+' · '+x.reason+' · '+x.actor));
    button.replaceWith(list);
   }catch(e){button.insertAdjacentElement('afterend',node('p',e.message))}
  };
  host.append(button);
 }
 function questionForm(host,q={}){
  form(host,q.id?'Salvar questão':'Cadastrar questão',[
   ['lesson','ID da aula (ex.: t0-l0)','text',q.lesson],['prompt','Enunciado','textarea',q.prompt],
   ['answer','Resposta esperada','textarea',q.answer],['source','Fonte e revisão','text',q.source],
   ['difficulty','Dificuldade','text',q.difficulty||'basic',[['basic','Básica'],['intermediate','Intermediária'],['advanced','Avançada']]],
   ['active','Questão ativa','checkbox',q.active],['reviewed','Confirmei a aula e a fonte','checkbox'],reason
  ],async data=>{await request('/api/admin/academic/questions',{...data,id:q.id,version:q.version});await openAdmin(selectedAdmin)});
 }
 // Private files are parsed locally; only validated drafts go to the existing authenticated API.
 function questionImport(host){
  const box=card(host,'Importar banco privado (JSON)');
  const label=node('label','Arquivo JSON de questões'),input=node('input');
  input.type='file';input.accept='.json,application/json';label.append(input);
  const prepare=node('button','Conferir arquivo'),commit=node('button','Importar rascunhos'),status=node('p');
  prepare.type=commit.type='button';prepare.className=commit.className='secondary';
  commit.disabled=true;status.setAttribute('role','status');
  box.append(node('p','O arquivo permanece privado. Questões importadas ficam inativas, sem revisão ou ativação automática. Aulas ausentes e duplicidades são ignoradas.'),label,prepare,commit,status);
  let pending=[],busy=false;
  const key=q=>q.lesson+'\n'+q.prompt.trim().replace(/\s+/g,' ');
  const validText=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=max;
  input.onchange=()=>{pending=[];commit.disabled=true;status.textContent='Confira o arquivo antes de importar.'};
  prepare.onclick=async()=>{
   if(busy)return;
   busy=true;prepare.disabled=input.disabled=commit.disabled=true;pending=[];
   try{
    const file=input.files[0];
    if(!file||file.size>1048576)throw Error('Escolha um JSON de até 1 MB.');
    const raw=JSON.parse(await file.text()),rows=Array.isArray(raw)?raw:raw?.items;
    if(!Array.isArray(rows)||!rows.length||rows.length>500)throw Error('O arquivo deve conter de 1 a 500 questões.');
    const [catalog,existing]=await Promise.all([request('/api/curriculum'),request('/api/admin/academic/questions')]);
    const allowed=new Set(catalog.keys),seen=new Set(existing.items.map(key));
    let invalid=0,missing=0,duplicate=0;
    for(const row of rows){
     const q=row?.payload??row;
     if(!q||!validText(q.lesson,20)||!validText(q.prompt,2000)||!validText(q.answer,2000)||!validText(q.source,500)||
        !['basic','intermediate','advanced'].includes(q.difficulty)){invalid++;continue}
     const draft={lesson:q.lesson.trim(),prompt:q.prompt.trim(),answer:q.answer.trim(),difficulty:q.difficulty,source:q.source.trim(),
       active:false,reviewed:false,reason:'Importação privada em rascunho; aguarda revisão humana.'};
     if(!allowed.has(draft.lesson)){missing++;continue}
     const fingerprint=key(draft);
     if(seen.has(fingerprint)){duplicate++;continue}
     seen.add(fingerprint);pending.push(draft);
    }
    status.textContent=pending.length+' aptas para cadastro; '+missing+' aulas não publicadas; '+duplicate+' duplicadas; '+invalid+' inválidas. Nenhuma alteração foi realizada.';
   }catch(e){status.textContent='Não foi possível conferir: '+e.message}
   finally{busy=false;prepare.disabled=input.disabled=false;commit.disabled=!pending.length}
  };
  commit.onclick=async()=>{
   if(busy||!pending.length)return;
   busy=true;prepare.disabled=input.disabled=commit.disabled=true;
   let saved=0,skipped=0;const batch=pending;pending=[];
   try{
    const [catalog,existing]=await Promise.all([request('/api/curriculum'),request('/api/admin/academic/questions')]);
    const allowed=new Set(catalog.keys),seen=new Set(existing.items.map(key));
    for(const q of batch){
     const fingerprint=key(q);
     if(!allowed.has(q.lesson)||seen.has(fingerprint)){skipped++;continue}
     await request('/api/admin/academic/questions',q);seen.add(fingerprint);saved++;
     status.textContent='Importando: '+saved+' cadastradas; '+skipped+' ignoradas.';
    }
    status.textContent='Importação concluída: '+saved+' cadastradas como inativas; '+skipped+' ignoradas. Reabra Avaliações para revisar as questões.';
   }catch(e){
    status.textContent='Importação interrompida após '+saved+' cadastros confirmados. Confira novamente o arquivo para retomar sem repetir as questões já cadastradas. '+e.message;
   }finally{busy=false;prepare.disabled=input.disabled=false;commit.disabled=true}
  };
 }
 function attempts(host,data){
  for(const a of data.items){
   const item=card(host,(a.username||a.student)+' · '+states[a.status]);
   item.append(node('p',a.contact+' · '+a.availability));
   if(a.schedule){
    const s=JSON.parse(a.schedule);item.append(node('p',formatDate(s.at,s.timezone)+' · '+s.channel+' · '+s.examiner));
   }
   if(a.score!==null)item.append(node('p',a.score+'/12 acertos'));
   showHistory(item,a.id,'academic_attempts');
   const send=async(action,extra,values)=>{
    await request('/api/admin/academic',{action,id:a.id,revision:a.revision,...values,...extra});
    await openAdmin(selectedAdmin);
   };
   const transitions={requested:[['review','Iniciar análise']],review:[['approve','Aprovar'],['reject','Rejeitar']]};
   for(const [action,label] of transitions[a.status]||[])form(item,label,[reason],v=>send(action,{},v));
   if(['approved','scheduled'].includes(a.status))form(item,'Salvar agendamento',[
    ['examiner','Examinador'],['channel','Canal','text','telegram',[['telegram','Telegram'],['whatsapp','WhatsApp'],['ligacao','Ligação'],['mensagens','Mensagens']]],
    ['at','Data e hora ISO com deslocamento UTC'],['timezone','Fuso IANA','text','America/Sao_Paulo'],
    ['deadline','Prazo em minutos por pergunta, se regulamentado','number'],reason
   ],v=>{
    if(!/(Z|[+-][0-9]{2}:[0-9]{2})$/.test(v.at))throw Error('Informe o deslocamento UTC, por exemplo −03:00.');
    return send('schedule',{at:Date.parse(v.at),deadline:v.deadline||null},v);
   });
   if(a.status==='scheduled')form(item,'Iniciar aplicação',[
    ['ids','IDs de 12 questões, separados por espaços. Vazio para sortear.'],reason
   ],v=>send('start',{questionIds:v.ids.trim()?v.ids.trim().split(/\s+/):undefined},v));
   if(a.status==='applying'){
    const questions=JSON.parse(a.questions);
    const fields=questions.flatMap((q,i)=>[
     ['q'+i,(i+1)+'. '+q.prompt+' · Gabarito: '+q.answer,'checkbox'],
     ['note'+i,'Observação da questão '+(i+1)]
    ]);
    form(item,'Registrar resultado',[...fields,reason],v=>send('finish',{
     answers:questions.map((_,i)=>({correct:v['q'+i],note:v['note'+i]}))
    },v));
   }
   if(a.status==='completed'&&a.score!==null&&a.score<8&&a.attempt_count===1){
    if(a.retry_authorized)item.append(node('p','Nova tentativa autorizada · disponível a partir de '+formatDate(a.changed+7*24*60*60*1000)+'.'));
    else if(data.retryEnabled)form(item,'Autorizar nova tentativa (sete dias após o resultado)',[reason],v=>send('retry-authorize',{},v));
    else item.append(node('p','Novas tentativas desativadas pela política acadêmica.'));
   }
   if(!['completed','cancelled','rejected'].includes(a.status))form(item,'Cancelar avaliação',[reason],v=>send('cancel',{},v));
  }
  if(!data.items.length)host.append(node('p','Nenhuma avaliação encontrada.'));
 }
 function finances(host,data){
  const p=data.policy||{};
  const totals=card(host,'Orçamento e acompanhamento');
  const count=(lo,hi)=>data.attempts.filter(a=>a.score!==null&&a.score>=lo&&a.score<=hi).length;
  totals.append(node('p',data.attempts.length+' solicitações · '+count(8,12)+' aprovadas · '+count(5,7)+' em recuperação · '+count(0,4)+' reprovadas'));
  totals.append(node('p','Autorizado ou pago: '+money(data.spent)+' · Saldo do orçamento: '+money((p.budget||0)-data.spent)));
  totals.append(node('p',data.totals.map(x=>states[x.status]+': '+money(x.value)).join(' · ')));
  form(totals,'Simular orçamento',[
   ['approval','Aprovações (8–9)','number'],['high','Alto desempenho (10–11)','number'],['excellence','Excelência (12)','number']
  ],async v=>{
   if(Object.values(v).some(n=>!Number.isSafeInteger(n)||n<0||n>1000000))throw Error('Informe quantidades inteiras válidas.');
   let out=$('academicBudgetResult');if(!out){out=node('p');out.id='academicBudgetResult';out.setAttribute('role','status');totals.append(out)}
   out.textContent='Projeção: '+money(v.approval*3000000+v.high*4000000+v.excellence*5000000);
  });
  form(totals,'Salvar política (proprietário)',[
   ['regulation','Referência da regulamentação aprovada','text',p.regulation],['funding','Fonte de financiamento','text',p.funding],
   ['nationality','Público elegível','text',p.nationality||'all',[['all','Todos os jogadores'],['kingdom','Cidadãos do Reino']]],
   ['budget','Orçamento em moedas do jogo','number',p.budget||0],['exams','Ativar avaliação','checkbox',p.exams],
   ['grants','Ativar bolsas','checkbox',p.grants],['retryEnabled','Ativar uma nova tentativa autorizada após sete dias','checkbox',p.retryEnabled],['paused','Pausar novas concessões','checkbox',p.paused],reason
  ],async data=>{await request('/api/admin/academic/finance',{...data,action:'policy'});await openAdmin(selectedAdmin)});
  const existing=new Set(data.items.map(x=>x.student));
  for(const x of data.eligible.filter(a=>!existing.has(a.student))){
   const item=card(host,(x.username||x.student)+' · '+x.score+'/12 · Aguardando autorização');
   form(item,'Autorizar bolsa',[
    ['player','Identificador estável do jogador no Diplomacia'],['verified','Verifiquei identidade','checkbox'],
    ['citizenshipVerified','Verifiquei cidadania, se aplicável','checkbox'],reason
   ],async v=>{await request('/api/admin/academic/finance',{...v,id:x.id,action:'authorize'});await openAdmin(selectedAdmin)});
  }
  for(const x of data.items){
   const item=card(host,(x.username||x.student)+' · '+states[x.status]+' · '+money(x.value));
   if(x.reference)item.append(node('p',x.reference+' · '+formatDate(x.paid_at)));
   showHistory(item,x.id,'academic_grants');
   if(x.status==='paid')form(item,'Registrar retificação no histórico',[reason],async v=>{
    await request('/api/admin/academic/finance',{...v,id:x.id,action:'correct'});await openAdmin(selectedAdmin);
   });
   if(x.status==='pending'){
    form(item,'Registrar pagamento manual',[['reference','Referência do comprovante'],['paidAt','Data e hora','datetime-local'],reason],
     async v=>{await request('/api/admin/academic/finance',{...v,paidAt:Date.parse(v.paidAt),id:x.id,action:'pay'});await openAdmin(selectedAdmin)});
    form(item,'Cancelar autorização',[reason],async v=>{await request('/api/admin/academic/finance',{...v,id:x.id,action:'cancel'});await openAdmin(selectedAdmin)});
   }
  }
 }
 async function openAdmin(tab){
  const host=$('academicAdmin');if(!host)return;
  const generation=++adminLoad, previous=selectedAdmin;
  selectedAdmin=tab;
  if(tab!==previous)filter={};
  host.hidden=!['academicExams','academicFinance'].includes(tab);
  if(host.hidden)return;
  host.replaceChildren(node('p','Carregando…'));
  const financial=tab==='academicFinance';
  try{
   const path='/api/admin/academic'+(financial?'/finance':'');
   const data=await request(path+'?'+new URLSearchParams(filter));
   if(generation!==adminLoad)return;
   host.replaceChildren();
   form(host,'Filtrar registros',[
    ['student','Nome do aluno','text',filter.student],['status','Situação','text',filter.status||'',
    [['','Todas'],...Object.entries(states).filter(([key])=>financial?['pending','paid','cancelled'].includes(key):!['pending','paid'].includes(key))]],
    ['start','Início','date',filter.start],['end','Fim inclusive','date',filter.end]
   ],async v=>{
    filter={...v,...(v.start?{from:Date.parse(v.start)}:{}),...(v.end?{until:Date.parse(v.end)+86400000}:{})};
    await openAdmin(tab);
   });
   if(financial)finances(host,data);
   else{
    host.append(node('p',data.enabled?'Avaliações habilitadas.':'Avaliações desativadas.'));
    attempts(host,data);
    const questions=card(host,'Banco privado de questões');
    questionImport(questions);
    questionForm(questions);
    const list=await request('/api/admin/academic/questions');
    for(const q of list.items){
     const group=node('details');group.append(node('summary',q.prompt+' · '+(q.active?'ativa':'inativa')+' · '+q.id));
     questionForm(group,q);showHistory(group,q.id,'academic_questions');questions.append(group);
    }
   }
  }catch(e){if(generation===adminLoad)host.replaceChildren(node('p',e.message))}
 }
 window.openAcademicAdmin=openAdmin;
 const publicHome=$('studentArea');
 if(publicHome){
  const info=node('section');info.className='section academic-public';
  info.append(node('h2','Certificação e reconhecimento'),node('p','Conclua pelo menos 80% das aulas para solicitar a certificação. A administração confere os requisitos no Diplomacia.'));
  const link=node('a','Acompanhar em Minha Academia');link.href='#minha-academia';info.append(link);
  publicHome.before(info);
  request('/api/academic/program').then(p=>{
   if(p.exams)info.append(node('p','A avaliação final é individual, com examinador, após 100% das aulas obrigatórias.'));
   if(p.grants)info.append(node('p','O programa de bolsas segue as regras e a disponibilidade aprovadas.'));
  }).catch(()=>{});
 }
})();
