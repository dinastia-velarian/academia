import { test } from 'node:test';
import assert from 'node:assert/strict';
import { localWorker } from './helpers/local-worker.mjs';
const root='/api/admin/academic',studentPath='/api/student/academic';
const reason='Homologação local';
async function setup(){
 const h=localWorker();
 const s=await h.account({name:'Estudante QA'}), other=await h.account({name:'Outro estudante QA'});
 const owner=await h.account({name:'Victor Velarian',role:'admin'});
 const examiner=await h.account({name:'Examinador QA',role:'admin',permissions:{exams:true}});
 const finance=await h.account({name:'Financeiro QA',role:'admin',permissions:{grants:true}});
 const send=(path,who,data)=>h.request(path,{cookie:who?.cookie,method:data?'POST':'GET',data});
 const policy=(changes={})=>send(root+'/finance',owner,{action:'policy',reason,exams:true,grants:true,
  paused:false,budget:5000000,nationality:'all',funding:'Tesouro QA',regulation:'Regulamento fictício',...changes});
 const curriculum=await (await send('/api/curriculum')).json();
 const progress=h.db.prepare('INSERT OR IGNORE INTO student_progress VALUES (?,?,?)');
 const complete=(who,keys=curriculum.keys)=>keys.forEach(key=>progress.run(who.id,key,Date.now()));
 return {h,s,other,owner,examiner,finance,send,policy,curriculum,complete};
}
test('activation, canonical 100%, snapshot, same-origin and empty curriculum',async()=>{
 const {h,s,other,examiner,finance,send,policy,curriculum,complete}=await setup();
 const data={contact:'contato QA',availability:'amanhã'};
 assert.equal((await send(studentPath,s,data)).status,409);
 assert.equal((await send(root,finance)).status,403);
 assert.equal((await send(root+'/finance',examiner)).status,403);
 assert.equal((await policy()).status,200);
 assert.equal((await send(studentPath,s,data)).status,409);
 complete(s,curriculum.keys.slice(0,curriculum.required));
 assert.equal((await send(studentPath,s,data)).status,409);
 complete(s,curriculum.keys.slice(0,-1));
 complete(s,['t8-l999']);
 assert.equal((await send(studentPath,s,data)).status,409);
 complete(s);
 const responses=await Promise.all([send(studentPath,s,data),send(studentPath,s,data)]);
 assert.deepEqual(responses.map(r=>r.status).sort(),[201,409]);
 const snapshot=JSON.parse(h.db.prepare('SELECT curriculum FROM academic_attempts').get().curriculum);
 assert.deepEqual(snapshot.keys,curriculum.keys);
 assert.match(snapshot.version,/^[a-f0-9]{64}$/);
 assert.equal(snapshot.total,snapshot.completed);
 assert.equal((await h.request(studentPath,{cookie:s.cookie,method:'POST',data,origin:'https://other.test'})).status,403);
 h.setting('topic_display_order','[]');
 complete(other);
 assert.equal((await send(studentPath,other,data)).status,409);
 assert.equal((await (await send(studentPath,other)).json()).attempts.length,0);
 h.db.close();
});
test('private question revisions, scoring, separate roles and atomic manual grants',async()=>{
 const {h,s,other,examiner,finance,send,policy,curriculum,complete}=await setup();
 assert.equal((await policy()).status,200);
 const q={lesson:curriculum.keys[0],difficulty:'basic',source:'Aula QA',answer:'Gabarito privado',active:true,reviewed:true,reason};
 for(let i=0;i<12;i++)assert.equal((await send(root+'/questions',examiner,{...q,prompt:'Questão '+i})).status,201);
 assert.equal((await send(root+'/questions',finance)).status,403);
 assert.equal((await send(root+'/questions',s)).status,403);
 const {items:questions}=await (await send(root+'/questions',examiner)).json();
 const run=async(who,score)=>{
  complete(who);
  const response=await send(studentPath,who,{contact:'Contato privado',availability:'dias úteis'});
  assert.equal(response.status,201);
  const {id}=await response.json();
  let revision=1;
  const step=async(action,data={},status=200)=>{
   const res=await send(root,examiner,{id,action,revision,reason,...data});
   assert.equal(res.status,status,action);
   if(status===200)revision++;
  };
  await step('approve',{},409);
  await step('review');
  if(who===s){
   h.db.prepare('DELETE FROM student_progress WHERE user_id=? AND lesson_key=?').run(s.id,curriculum.keys[0]);
   await step('approve',{},409);
   complete(s);
  }
  await step('approve');
  const schedule={examiner:'Examinador QA',at:Date.now()+60000,timezone:'America/Sao_Paulo',channel:'mensagens'};
  await step('schedule',schedule);
  await step('schedule',{...schedule,at:schedule.at+1000,deadline:10});
  await step('start',{questionIds:Array(12).fill(questions[0].id)},400);
  await step('start');
  const active=await (await send(studentPath,who)).text();
  assert.doesNotMatch(active,/Contato privado|Gabarito privado|Questão/);
  if(who===s){
   const edit=await send(root+'/questions',examiner,{...q,...questions[0],answer:'Alterada',active:true,reviewed:true});
   assert.equal(edit.status,200);
   const frozen=JSON.parse(h.db.prepare('SELECT questions FROM academic_attempts WHERE id=?').get(id).questions);
   assert.equal(new Set(frozen.map(x=>x.id)).size,12);
   assert.ok(frozen.every(x=>x.answer==='Gabarito privado'));
  }
  await step('finish',{score,answers:[{correct:true}]},400);
  await step('finish',{score:0,answers:Array.from({length:12},(_,i)=>({correct:i<score}))});
  assert.equal((await (await send(studentPath,who)).json()).attempts[0].result.score,score);
  await step('retry',{},409);
  return id;
 };
 const first=await run(s,12),second=await run(other,8);
 const authorize=(id,player,who=finance)=>send(root+'/finance',who,{action:'authorize',id,player,verified:true,reason});
 assert.equal((await authorize(first,'Player QA',examiner)).status,403);
 const results=await Promise.all([authorize(first,'Player QA'),authorize(second,'Outro QA')]);
 assert.equal(results[0].status,200);
 assert.equal(results[1].status,409);
 assert.equal((await authorize(first,'Player QA')).status,409);
 const payment={action:'pay',id:first,reference:'QA-001',paidAt:Date.now(),reason};
 assert.equal((await send(root+'/finance',finance,payment)).status,200);
 assert.equal((await send(root+'/finance',finance,payment)).status,409);
 assert.equal((await (await send(studentPath,s)).json()).grant.status,'paid');
 assert.equal((await (await send(studentPath,other)).json()).grant,null);
 assert.equal(h.db.prepare("SELECT count(*) n FROM academic_history WHERE entity='academic_grants'").get().n,2);
 h.db.close();
});
test('all scoring thresholds and fractional inputs',async()=>{
 const {readFile}=await import('node:fs/promises');
 const source=await readFile(new URL('../worker.js',import.meta.url),'utf8');
 const {scoreAcademic}=await import('data:text/javascript;base64,'+Buffer.from(source+'\nexport {scoreAcademic};').toString('base64'));
 for(let score=0;score<=12;score++){
  const r=scoreAcademic(score);
  assert.equal(r.value,[0,0,0,0,0,0,0,0,3000000,3000000,4000000,4000000,5000000][score]);
  assert.equal(r.classification,['Reprovação','Recuperação','Aprovação','Alto desempenho','Excelência acadêmica'][score<5?0:score<8?1:score<10?2:score<12?3:4]);
 }
 assert.equal(scoreAcademic(8).percent,66.67);
 for(const value of [-1,13,4.5,'8',null])assert.equal(scoreAcademic(value),null);
});

test('regulated retry: owner switch, review, seven days, revalidation, atomic limit and new questions',async()=>{
 const {h,s,other,owner,examiner,finance,send,policy,curriculum,complete}=await setup();
 const data={contact:'Contato QA',availability:'Dias úteis'};
 const q={lesson:curriculum.keys[0],difficulty:'basic',source:'Aula QA',answer:'Resposta QA',active:true,reviewed:true,reason};
 const action=(id,action,who=examiner,extra={})=>send(root,who,{id,action,reason,...extra});
 const schedule={examiner:'Examinador QA',at:Date.now()+600000,timezone:'America/Sao_Paulo',channel:'mensagens'};
 const run=async(id,score)=>{
  let revision=1;
  for(const [name,extra] of [['review',{}],['approve',{}],['schedule',schedule],['start',{}],['finish',{answers:Array.from({length:12},(_,i)=>({correct:i<score}))}]]){
   assert.equal((await action(id,name,examiner,{revision,...extra})).status,200,name);
   revision++;
  }
 };
 const submit=async who=>{
  const res=await send(studentPath,who,data);
  assert.equal(res.status,201);
  return (await res.json()).id;
 };
 assert.equal((await policy()).status,200);
 complete(s);complete(other);
 for(let i=0;i<24;i++)assert.equal((await send(root+'/questions',examiner,{...q,prompt:'Questão de retentativa '+i})).status,201);
 const first=await submit(s),passed=await submit(other);
 await run(first,5);await run(passed,8);
 assert.equal((await action(first,'retry-authorize')).status,409);
 assert.equal((await action(first,'retry-review')).status,201);
 assert.equal((await policy({retryEnabled:true,exams:false,grants:false})).status,400);
 assert.equal((await policy({retryEnabled:true})).status,200);
 assert.equal((await send(studentPath,s,data)).status,409,'legacy review is not authorization');
 assert.equal((await action(first,'retry-authorize',finance)).status,403);
 assert.equal((await action(first,'retry-authorize',s)).status,403);
 assert.equal((await action(passed,'retry-authorize')).status,409);
 assert.equal((await action(first,'retry-authorize')).status,201);
 assert.equal((await action(first,'retry-authorize')).status,409);
 let view=await (await send(studentPath,s)).json();
 assert.equal(view.retry.authorized,true);
 assert.equal(view.retry.canRequest,false);
 assert.equal((await send(studentPath,s,data)).status,409,'waiting period');
 h.db.prepare('UPDATE academic_attempts SET changed=? WHERE id=?').run(Date.now()-7*86400000-1000,first);
 view=await (await send(studentPath,s)).json();
 assert.equal(view.retry.canRequest,true);
 assert.equal((await policy({retryEnabled:false})).status,200);
 assert.equal((await send(studentPath,s,data)).status,409);
 assert.equal((await policy({retryEnabled:true})).status,200);
 h.db.prepare('DELETE FROM student_progress WHERE user_id=? AND lesson_key=?').run(s.id,curriculum.keys[0]);
 assert.equal((await send(studentPath,s,data)).status,409,'curriculum revalidation');
 complete(s);
 const responses=await Promise.all([send(studentPath,s,data),send(studentPath,s,data)]);
 assert.deepEqual(responses.map(r=>r.status).sort(),[201,409]);
 const second=(await responses.find(r=>r.status===201).json()).id;
 await run(second,12);
 const questions=id=>JSON.parse(h.db.prepare('SELECT questions FROM academic_attempts WHERE id=?').get(id).questions).map(q=>q.id);
 assert.equal(questions(second).filter(id=>questions(first).includes(id)).length,0);
 assert.equal((await action(second,'retry-authorize')).status,409);
 assert.equal((await send(studentPath,s,data)).status,409);
 assert.equal((await send(studentPath,other,data)).status,409);
 assert.equal((await (await send(studentPath,s)).json()).attempts.length,2);
 assert.equal((await send(root+'/finance',finance,{action:'authorize',id:second,player:'QA-retry',verified:true,reason})).status,200);
 assert.equal((await send(root+'/finance',finance,{action:'authorize',id:second,player:'QA-retry',verified:true,reason})).status,409);
 assert.equal((await send(root+'/finance',finance,{action:'pay',id:second,reference:'QA-retry-payment',paidAt:Date.now(),reason})).status,200);
 assert.equal((await (await send(studentPath,s)).json()).grant.status,'paid');
 assert.equal(h.db.prepare("SELECT count(*) n FROM academic_history WHERE record=? AND state='retry-authorized'").get(first).n,1);
 h.db.close();
});
