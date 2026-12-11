import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import { test } from 'node:test';
import { localWorker } from './helpers/local-worker.mjs';

createRequire(import.meta.url)('../public/calculator-engine.js');
const math = globalThis.VelarianMath;

test('TEC01 selects the highest eligible version in either insertion order', async () => {
 for (const versions of [[9, 13, 14], [14, 13, 9]]) {
  const h = localWorker();
  for (const version of versions) {
   h.setting('lesson_v'+version+':t0-l0', JSON.stringify({topic:0,index:0,title:'Versão '+version}));
  }
  h.setting('lesson:untouched', JSON.stringify({topic:3,index:3,title:'Layout aposentado'}));
  h.setting('lesson_v13:hidden', JSON.stringify({topic:5,index:0,title:'Layout aposentado'}));
  h.setting('lesson:compatible', JSON.stringify({topic:7,index:0,title:'Legado'}));
  // Topic 8 legacy filtering is applied before mapping (topic 7 maps to 8).
  const items = (await (await h.request('/api/lessons')).json()).items;
  assert.deepEqual(items.map(item => [item.topic,item.index,item.title]), [[0,0,'Versão 14'],[8,0,'Legado']]);
 }
});

test('TEC02 current and legacy sponsors coexist without duplicate IDs or deletion', async () => {
 const h = localWorker();
 const owner = await h.account({ name: 'Victor Velarian', role: 'admin' });
 const restricted = await h.account({ name: 'Equipe QA', role: 'admin' });
 const now = Date.now();
 await h.request('/api/sponsors');
 for (const id of ['current','legacy','expired','inactive']) {
  h.setting('sponsor:'+id,JSON.stringify({
   id,title:'Patrocínio '+id,position:1,active:id!=='inactive',
   url:'https://example.test/',image:'/assets/brasao-academia.svg',
   endAt:id==='expired'?'2024-01-01T00:00:00Z':'',
  }));
 }
 h.db.prepare('INSERT INTO academy_sponsors VALUES (?,?,?,?,?,?,?,?)')
  .run('current','Contrato atual','master','/assets/brasao-academia.svg','',now-1000,now+3600000,now);
 h.db.prepare('INSERT INTO academy_sponsors VALUES (?,?,?,?,?,?,?,?)')
  .run('expired','Contrato vencido','master','/assets/brasao-academia.svg','',now-2000,now-1000,now);
 const publicItems = async () => (await (await h.request('/api/sponsors')).json()).items;
 assert.deepEqual((await publicItems()).map(item => item.name),['Contrato atual','Patrocínio legacy']);
 assert.equal((await h.request('/api/admin/sponsors',{cookie:restricted.cookie})).status,403);
 for (let i=0;i<2;i++) {
  assert.equal((await h.request('/api/admin/sponsors/delete',{
   method:'POST',cookie:owner.cookie,data:{id:'current'},
  })).status,200);
 }
 assert.deepEqual((await publicItems()).map(item => item.id),['legacy']);
 const history = (await (await h.request('/api/admin/sponsors',{cookie:owner.cookie})).json()).items;
 assert.equal(history.length,4);
 assert.equal(history.find(item => item.id==='current').archived,true);
 assert.equal(h.db.prepare('SELECT COUNT(*) AS n FROM academy_sponsors').get().n,2);
 assert.equal(h.db.prepare("SELECT COUNT(*) AS n FROM settings WHERE key GLOB 'sponsor:*'").get().n,4);
});

test('TEC03/TEC10 metrics honor publication and a shared concurrent ingestion limit', async () => {
 const h = localWorker();
 const session = crypto.randomUUID();
 const send = (path,data) => h.fetch(new Request('https://academy.test'+path,{
  method:'POST',headers:{'content-type':'application/json','CF-Connecting-IP':'192.0.2.15'},
  body:JSON.stringify({session,...data}),
 }));
 const usage = (kind,item) => send('/api/usage-event',{kind,item});
 assert.equal((await usage('topic','7')).status,400);
 assert.equal((await usage('lesson','0:199')).status,400);
 assert.equal((await usage('lesson','0:0')).status,200);
 h.setting('topic_display_order',JSON.stringify([1]));
 assert.equal((await usage('lesson','0:0')).status,400);
 assert.equal((await usage('calculator','inexistente')).status,400);
 assert.equal((await send('/api/visit',{})).status,200);
 const responses = await Promise.all(Array.from({length:130},() =>
  send('/api/usage-event',{session:crypto.randomUUID(),kind:'calculator',item:'skills'})));
 assert.equal(responses.filter(response => response.status===200).length,115);
 assert.equal(responses.filter(response => response.status===429).length,15);
 assert.equal(h.db.prepare('SELECT COUNT(*) AS n FROM academy_usage_events').get().n,116);
});

test('TEC04 reports missing build metadata explicitly', async () => {
 const h = localWorker();
 const release = await (await h.request('/api/release')).json();
 assert.equal(release.workerVersionId,null);
 assert.equal(release.publishedSha,null);
 const originalFetch = h.env.ASSETS.fetch;
 h.env.ASSETS.fetch = request => new URL(request.url).pathname==='/build-revision.json'
  ? Response.json({commit:'a'.repeat(40)})
  : originalFetch(request);
 h.env.WORKER_VERSION = {id:'version-qa',timestamp:'2026-12-02T20:00:00Z'};
 h.env.ACADEMY_ENVIRONMENT = 'teste';
 const built = await (await h.request('/api/release')).json();
 assert.equal(built.commit,'a'.repeat(40));
 assert.equal(built.publishedSha,built.commit);
 assert.equal(built.workerVersionId,'version-qa');
 assert.equal(built.environment,'teste');
 h.env.ACADEMY_ENVIRONMENT='homologacao-local';
 const local=await (await h.request('/api/release')).json();
 assert.equal(local.commit,built.commit);
 assert.equal(local.publishedSha,null);
});

test('CAL02 factory planning accepts 200 and rejects 201 for each factory family', () => {
 for (const [type,stepXp] of [['diamantes',500],['ouro',150]]) {
  const input = {type,current:199,target:200};
  assert.equal(math.factory(input).xp,Math.floor(stepXp * 1.06**198));
  assert.equal(math.factory(input).diamonds,1005);
  assert.throws(() => math.factory({...input,target:201}));
 }
});

test('construction keeps per-level prices at progression boundaries', () => {
 const zero = {escolaCurrent:0,escolaTarget:0,baseCurrent:0,baseTarget:0,
  estradaCurrent:0,estradaTarget:0,costMode:'progressive'};
 for(const [current,target,expected] of [[25,26,121000],[50,51,132000],[100,101,154000],[274,279,1144000]]){
  const result=math.construction({...zero,hospitalCurrent:current,hospitalTarget:target});
  assert.equal(Math.round(result.money),expected);
  assert.deepEqual(Object.keys(result),['money','leather','gold','nte','oil']);
 }
});

test('TEC03 overview counts current approvals and uses the enrolled student total', async () => {
 const h = localWorker();
 const reports = await h.account({name:'Relatórios QA',role:'admin',permissions:{reports:true}});
 const student = await h.account({name:'Certificado QA'});
 const other = await h.account({name:'Pedido QA'});
 const read = () => h.request('/api/admin/statistics',{cookie:reports.cookie});
 assert.equal((await read()).status,200);
 const now = Date.now();
 const add = h.db.prepare('INSERT INTO academy_certificates VALUES(?,?,?,?,?,?)');
 add.run('approved',student.id,'cert-approved','approved',now,now);
 add.run('pending',other.id,'cert-pending','pending',now,now);
 const data = await (await read()).json();
 assert.equal(data.students,2);
 assert.equal(data.calculatorCount,8);
 assert.equal(data.issuedCertificates,1);
 assert.equal((await h.request('/api/admin/statistics',{cookie:student.cookie})).status,403);
});

test('educational corrections preserve media, IDs and newer operator edits', async () => {
 const h=localWorker();
 const get=async ()=>(await (await h.request('/api/lessons')).json()).items;
 const audited="Trabalhar em fábricas rende dinheiro e, conforme a fábrica, diamantes ou recursos.";
 const fixture=(await (await h.env.ASSETS.fetch(new Request('https://academy.test/approved-lessons.json'))).json()).items;
 const auditedLessons=JSON.parse(await readFile(new URL('../docs/knowledge-base/conteudos-auditados.json',import.meta.url),'utf8'));
 const original=auditedLessons.find(x=>x.id==='t2-l1');
 assert.ok(original.current.startsWith(audited));
 const videoUrl='https://youtu.be/dQw4w9WgXcQ';
 h.setting('lesson_v4:2:1',JSON.stringify({topic:2,index:1,title:original.title,body:original.current,videoUrl}));
 const [corrected]=await get();
 assert.equal(corrected.body,fixture.find(x=>x.topic===2&&x.index===1).body);
 assert.equal(corrected.videoUrl,videoUrl);
 const curriculum=async ()=>(await (await h.request('/api/curriculum')).json());
 assert.equal((await curriculum()).total,44);
 for(const [topic,index,version] of [[1,7,5],[2,5,4]]){
  const row=auditedLessons.find(x=>x.id==='t'+topic+'-l'+index);
  h.setting('lesson_v'+version+':'+topic+':'+index,JSON.stringify({topic,index,title:row.title,body:row.current}));
 }
 h.setting('lesson_order_v2:1',JSON.stringify([0,1,2,3,4,5,6,7]));
 assert.equal((await curriculum()).total,46);
 h.setting('lesson_v15:2:1',JSON.stringify({...corrected,body:'Edição posterior do operador'}));
 assert.equal((await get()).find(row=>row.topic===2&&row.index===1).body,'Edição posterior do operador');
 assert.ok(h.db.prepare('SELECT value FROM settings WHERE key=?').get('lesson_v4:2:1').value.includes('100 comprimidos'));
});

test('FAQ retains the entry identifier and respects a new editorial version', async () => {
 const h=localWorker();
 const editor=await h.account({name:'Editor QA',role:'admin',permissions:{content:true}});
 const id=crypto.randomUUID();
 h.setting('catalog:'+id,JSON.stringify({id,kind:'faq',title:'O que é um Front?',body:'Toda guerra dura 24 horas.'}));
 const read=async()=>JSON.parse((await (await h.request('/api/catalog')).json()).items[0].value);
 assert.equal((await read()).id,id);
 assert.match((await read()).body,/30 minutos de preparação/);
 assert.equal((await h.request('/api/admin/catalog',{cookie:editor.cookie,method:'POST',data:{
  id,kind:'faq',title:'O que é um Front?',body:'Revisão posterior de QA',
 }})).status,200);
 assert.equal((await read()).body,'Revisão posterior de QA');
});

test('TEC09 Unicode PDF embeds glyphs and keeps download scoped to the approved account', async () => {
 const h=localWorker();
 const student=await h.account({name:'Çağrı Αλεξей'});
 const other=await h.account({name:'Outra pessoa QA'});
 const owner=await h.account({name:'Victor Velarian',role:'admin'});
 await h.request('/api/admin/statistics',{cookie:owner.cookie});
 const now=Date.now();
 h.db.prepare('INSERT INTO academy_certificates VALUES(?,?,?,?,?,?)')
  .run('qa-unicode',student.id,'AV-QA-UNICODE','approved',now,now);
 const response=await h.request('/api/student/certificate-pdf',{cookie:student.cookie});
 assert.equal(response.status,200);
 assert.match(response.headers.get('cache-control'),/private, no-store/);
 const pdf=Buffer.from(await response.arrayBuffer());
 const text=pdf.toString('latin1');
 assert.match(text,/\/FontFile2 10 0 R/);
 assert.match(text,/\/ToUnicode 11 0 R/);
 assert.match(text,/<[0-9a-f]{4}> <011f>/);
 assert.match(text,/<[0-9a-f]{4}> <0391>/);
 assert.match(text,/<[0-9a-f]{4}> <0435>/);
 assert.equal((await h.request('/api/student/certificate-pdf',{cookie:other.cookie})).status,403);
 if(process.env.VELARIAN_QA_UNICODE_PDF){
  await writeFile(process.env.VELARIAN_QA_UNICODE_PDF,pdf);
 }
});

test('a failed metadata write rolls back the guide edit and its history', async t => {
 const h=localWorker();
 const editor=await h.account({name:'Guias QA',role:'admin',permissions:{content:true}});
 const id=crypto.randomUUID();
 const post=title=>h.request('/api/admin/content',{cookie:editor.cookie,method:'POST',
  data:{id,kind:'guide',title,body:'Conteúdo de teste',status:'published',category:'QA'}});
 assert.equal((await post('Original')).status,200);
 h.db.exec(`CREATE TRIGGER fail_content_meta BEFORE INSERT ON settings
  WHEN new.key GLOB 'content_meta:*' BEGIN SELECT RAISE(ABORT,'falha de QA'); END`);
 const log=t.mock.method(console,'error',()=>{});
 assert.equal((await post('Alteração interrompida')).status,500);
 assert.equal(log.mock.callCount(),1);
 log.mock.restore();
 assert.equal(h.db.prepare('SELECT title FROM content WHERE id=?').get(id).title,'Original');
 assert.equal(h.db.prepare("SELECT count(*) AS total FROM settings WHERE key GLOB 'history:*'").get().total,0);
 h.db.exec('DROP TRIGGER fail_content_meta');
 assert.equal((await post('Edição concluída')).status,200);
 const history=JSON.parse(h.db.prepare("SELECT value FROM settings WHERE key GLOB 'history:*'").get().value);
 assert.equal(history.content.title,'Original');
});
