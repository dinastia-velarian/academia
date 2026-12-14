// Only explicitly public settings may leave the authenticated API.
const PUBLIC_SETTING_KEYS=new Set(["heroTitle","heroText","aboutText","donationAccountUrl","certificateFee","heroImage","campusHeroImage","supportImage","brandName","brandMotto","heroEyebrow","heroPrimaryButton","heroSecondaryButton","heroFact1","heroFact2","heroFact3","introFact1","introFact2","introFact3","guidesEyebrow","guidesTitle","guidesDescription","topicsEyebrow","topicsTitle","topicsDescription","certEyebrow","certTitle","certDescription","certButton","certTelegramUrl","aboutEyebrow","aboutTitle","aboutText2","aboutButton","aboutImage","aboutMotto","supportEyebrow","supportTitle","supportDescription","supportNote","supportFinalNote","donationButton","footerMotto","footerDescription","footerSupport","footerTelegramLabel","footerTelegramUrl","brandImage","guidesImage","topicsImage","tradeEnabled","tradePremium1","tradePremium6","tradeDiamonds1k","tradeDiamonds5k","tradeDiamonds15k","tradeDiamonds50k","tradeTelegram","tradePromo","tradeAvailability"]);
const FINANCIAL_SETTING_KEYS=new Set(["financeDonations","financeCertificates","financeSales"]);
const ADMIN_PERMISSION_KEYS=['content','students','certificates','comments','notices','suggestions','reports','settings','media','exams','grants'];
const adminOwner=u=>usernameKey(u?.username)==='victor velarian';
async function adminPermissions(env,u){
 if(adminOwner(u))return Object.fromEntries(ADMIN_PERMISSION_KEYS.map(k=>[k,true]));
 const row=await env.DB.prepare('SELECT value FROM settings WHERE key=?').bind('admin_permissions:'+u.id).first();
 // Sem configuração explícita, negar permissões para evitar escalada de privilégios.
 if(!row)return Object.fromEntries(ADMIN_PERMISSION_KEYS.map(k=>[k,false]));
 try{const saved=JSON.parse(row.value);return Object.fromEntries(ADMIN_PERMISSION_KEYS.map(k=>[k,saved[k]===true]))}catch{return Object.fromEntries(ADMIN_PERMISSION_KEYS.map(k=>[k,false]))}
}
function permissionFor(path,method){
 if(path==='/api/admin/administrators'||path.startsWith('/api/admin/administrators/'))return null;
 if(path==='/api/admin/hub')return null;
 if(path==='/api/admin/hub-action')return null;
 if(path.includes('certificate'))return 'certificates';
 if(path.includes('student'))return 'students';
 if(path.includes('comment'))return 'comments';
 if(path.includes('statistics')||path.includes('history')||path.includes('backup'))return 'reports';
 if(path.includes('media'))return 'media';
 if(path.includes('sponsors'))return 'settings';
 if(path.includes('settings'))return 'settings';
 if(path.includes('topic')||path.includes('lesson')||path.includes('catalog')||path.includes('content'))return 'content';
 return null;
}
const enc=new TextEncoder();
const json=(x,status=200,extra={})=>new Response(JSON.stringify(x),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff',...extra}});
const fail=(msg,status=400)=>json({error:msg},status);
const hex=a=>[...new Uint8Array(a)].map(x=>x.toString(16).padStart(2,'0')).join('');
const random=()=>crypto.randomUUID();
const token=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const sha=async s=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)));
const normalize=s=>String(s||'').normalize('NFKC').trim().replace(/\s+/g,' ');
const usernameKey=s=>normalize(s).toLocaleLowerCase('pt-BR');
const validName=s=>s.length>=3&&s.length<=48&&!/[<>\u0000-\u001f]/.test(s);
const iter=100000;
async function derive(password,salt,iterations=iter){const key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']);return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(salt),iterations},key,256));}
async function body(request){if(Number(request.headers.get('content-length')||0)>120000)return null;try{return await request.json()}catch{return null}}
function safeUrl(s){if(!s)return '';try{const u=new URL(s);return u.protocol==='https:'?u.href:''}catch{return ''}}
function imageUrl(s){if(!s)return '';if(/^\/(?:media|assets)\/[\w.\-\/]+$/.test(s))return s;return safeUrl(s)}
function youtubeId(s){if(!s)return '';try{const u=new URL(String(s).trim());if(u.protocol!=='https:')return '';const host=u.hostname.toLowerCase().replace(/^(www\.|m\.)/,'');const segments=u.pathname.split('/').filter(Boolean);const id=host==='youtu.be'?segments[0]:['youtube.com','youtube-nocookie.com'].includes(host)?(['shorts','live','embed'].includes(segments[0])?segments[1]:segments[0]==='watch'?u.searchParams.get('v'):''):'';return /^[A-Za-z0-9_-]{11}$/.test(id||'')?id:''}catch{return ''}}
function videoUrl(s){const id=youtubeId(s);return id?'https://www.youtube.com/watch?v='+id:''}
function originOK(req){const origin=req.headers.get('origin');return !origin||origin===new URL(req.url).origin}
async function current(req,env){const cookie=req.headers.get('cookie')||'';const m=cookie.match(/(?:^|;\s*)av_session=([a-f0-9]{64})(?:;|$)/);if(!m)return null;const hash=await sha(m[1]);return env.DB.prepare('SELECT u.id,u.username,u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.id_hash=? AND s.expires_at>?').bind(hash,Date.now()).first()}
function setCookie(t,maxAge){return `av_session=${t}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`}
async function makeSession(env,u){const t=token();await env.DB.prepare('INSERT INTO sessions(id_hash,user_id,expires_at) VALUES(?,?,?)').bind(await sha(t),u.id,Date.now()+7*86400000).run();return {t, user:{id:u.id,username:u.username,role:u.role}}}
async function ensureHub(env){await env.DB.batch([
 env.DB.prepare("CREATE TABLE IF NOT EXISTS academy_messages (id TEXT PRIMARY KEY,user_id TEXT NOT NULL,kind TEXT NOT NULL,body TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',reply TEXT NOT NULL DEFAULT '',created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL)"),
 env.DB.prepare("CREATE TABLE IF NOT EXISTS academy_notices (id TEXT PRIMARY KEY,title TEXT NOT NULL,body TEXT NOT NULL,created_at INTEGER NOT NULL,active INTEGER NOT NULL DEFAULT 1)"),
 env.DB.prepare("CREATE TABLE IF NOT EXISTS academy_certificates (id TEXT PRIMARY KEY,user_id TEXT NOT NULL UNIQUE,code TEXT NOT NULL UNIQUE,status TEXT NOT NULL DEFAULT 'pending',created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL)"),
 env.DB.prepare("CREATE TABLE IF NOT EXISTS academy_events (id TEXT PRIMARY KEY,user_id TEXT,actor TEXT NOT NULL,action TEXT NOT NULL,detail TEXT NOT NULL,created_at INTEGER NOT NULL)")
 ])}
async function lessonOverrides(env){
 const {results=[]}=await env.DB.prepare("SELECT key,value FROM settings WHERE key GLOB 'lesson:*' OR key GLOB 'lesson_v[0-9]*:*'").all();
 const winners=new Map();
 for(const row of results){
  const match=/^lesson(?:_v([1-9][0-9]*))?:/.exec(row.key);
  if(!match)continue;
  const version=Number(match[1]||1);
  if(!Number.isSafeInteger(version)||(match[1]&&version<2))continue;
  let lesson;
  try{lesson=JSON.parse(row.value)}catch{continue}
  if(!Number.isInteger(lesson?.topic)||lesson.topic<0||lesson.topic>8||
     !Number.isInteger(lesson.index)||lesson.index<0||lesson.index>=200)continue;
  const {topic,index}=lesson;
  // Preserve exclusions for retired layouts before comparing version numbers.
  if(version===1&&[0,1,3].includes(topic))continue;
  if(version===2&&[0,1,3,4,5,6,7,8].includes(topic))continue;
  if((version===2||version===3)&&topic===2)continue;
  if(version<14&&[5,8].includes(topic))continue;
  const mappedTopic=version===1?topic+1:topic;
  const id=mappedTopic*200+index;
  const prior=winners.get(id);
  if(!prior||version>prior.version||(version===prior.version&&row.key>prior.key)){
   winners.set(id,{version,key:row.key,lesson:{...lesson,topic:mappedTopic}});
  }
 }
 const overrides=[...winners.entries()].sort(([a],[b])=>a-b).map(([,value])=>value.lesson);
 if(!overrides.length)return overrides;
 const readAsset=path=>env.ASSETS.fetch(new Request('https://academy.internal/'+path));
 const [revisions,approved]=await Promise.all([readAsset('audit-lesson-revisions.json'),readAsset('approved-lessons.json')]);
 if(!revisions.ok||!approved.ok)return overrides;
 const existing=await revisions.json();
 const reference=await approved.json();
 const changes=new Map(existing.map(row=>[row.topic*200+row.index,row]));
 const revised=new Map(reference.items.map(row=>[row.topic*200+row.index,row.body]));
 return Promise.all(overrides.map(async lesson=>{
  const key=lesson.topic*200+lesson.index;
  const change=changes.get(key);
  const replacement=change?.body??revised.get(key);
  if(replacement&&typeof lesson.body==='string'&&change?.previousBodyHashes.includes(await sha(lesson.body))){
   return {...lesson,body:replacement};
  }
  return lesson;
 }));
}
const FAQ_REVISIONS=[
 [/\bbuffer(s)?\b/i,'Buffer diplomático é uma estratégia. Se uma província muda de soberania, guerras ainda ativas podem passar ao novo dono preservando o dano registrado. Uma guerra em que o novo dono passa a combater a si mesmo é anulada. O resultado depende das guerras ativas, dos prazos e da soberania. Fonte: Wiki oficial, How Provinces Change Hands.'],
 [/\bblitzkrieg\b/i,'Blitzkrieg descreve uma estratégia de pressão rápida. Na conquista, o limite documentado é uma guerra ofensiva e uma proposta pendente por país-alvo. Consulte adjacência, autorização, localização e períodos de paz. Fonte: Wiki oficial, War Mechanics.'],
 [/\bfronts?\b/i,'Um front é uma frente de combate. Na conquista, há 30 minutos de preparação e 24 horas de guerra. Operações, revoltas e independências têm regras de duração próprias. Fonte: Wiki oficial, War Mechanics.'],
 [/carreira acad[eê]mica/i,'A carreira acadêmica usa o índice educacional da província vinculada enquanto o vínculo está ativo. Educação 11 reduz o tempo-base em 30%: 24 horas passam a 16 horas e 48 minutos antes de outros bônus. Educação, Engenharia e Premium somam até 90%; a classe Acadêmica aplica seu fator depois. Fonte: Wiki oficial, Skill System.']
];
function reviseFaq(row){
 try{
  const value=JSON.parse(row.value);
  if(value?.kind!=='faq'||typeof value.title!=='string'||value.updatedAt)return row;
  const correction=FAQ_REVISIONS.find(([pattern])=>pattern.test(value.title));
  return correction?{...row,value:JSON.stringify({...value,body:correction[1]})}:row;
 }catch{return row}
}
async function publishedCurriculum(env,req){
 const origin=new URL(req.url).origin;
 const read=async path=>{const request=new Request(origin+path);const response=await api(request,env,new URL(request.url));if(!response.ok)throw Error('Catálogo indisponível.');return response.json()};
 const [approvedResponse,lessons,orders,topicOrder]=await Promise.all([env.ASSETS.fetch(new Request('https://academy.internal/approved-lessons.json')),read('/api/lessons'),read('/api/lesson-order'),read('/api/topic-order')]);
 if(!approvedResponse.ok)throw Error('Catálogo indisponível.');
 const approved=await approvedResponse.json();
 const map=new Map([...approved.items||[],...lessons.items||[]].filter(x=>Number.isInteger(x.topic)&&Number.isInteger(x.index)&&x.index>=0&&x.index<200).map(x=>[x.topic+':'+x.index,x]));
 const defaults={0:4,1:7,2:6,4:5,5:13,8:10};
 const requested=topicOrder.configured&&Array.isArray(topicOrder.order)?topicOrder.order:[0,1,2,4,5,8];
 const ids=[...new Set(requested.filter(i=>Object.hasOwn(defaults,i)))];
 const topics=ids.map(topic=>{const saved=orders.items?.find(x=>x.topic===topic)?.order;const indexes=Array.isArray(saved)?saved:Array.from({length:defaults[topic]},(_,i)=>i);return {topic,lessons:[...new Set(indexes)].filter(index=>Number.isInteger(index)&&map.has(topic+':'+index)).map(index=>({index,title:map.get(topic+':'+index).title}))}});
 const keys=topics.flatMap(t=>t.lessons.map(l=>'t'+t.topic+'-l'+l.index));
 return {topics,topicCount:topics.length,total:keys.length,required:Math.ceil(keys.length*.8),keys};
}
async function certificateEligibility(env,userId){
 const catalog=await publishedCurriculum(env,new Request('https://academy.internal/api/curriculum'));
 const visible=new Set(catalog.keys);
 const progress=await env.DB.prepare('SELECT lesson_key FROM student_progress WHERE user_id=?').bind(userId).all();
 const completed=(progress.results||[]).filter(x=>visible.has(x.lesson_key)).length;
 return {total:catalog.total,completed,required:catalog.required,eligible:catalog.total>0&&completed>=catalog.required};
}
const xmlEscape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
function generatedCertificateSvg(username,code,issuedAt){
 const name=xmlEscape(username),registration=xmlEscape(code),date=xmlEscape(new Date(issuedAt).toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo'}));
 return `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="990" viewBox="0 0 1400 990" role="img" aria-label="Certificado Academia Velarian"><rect width="1400" height="990" fill="#111015"/><rect x="35" y="35" width="1330" height="920" rx="10" fill="#19171b" stroke="#c7a565" stroke-width="5"/><rect x="56" y="56" width="1288" height="878" fill="none" stroke="#705b39" stroke-width="2"/><text x="700" y="190" fill="#d6b77a" text-anchor="middle" font-family="Georgia,serif" font-size="37" letter-spacing="9">ACADEMIA VELARIAN</text><text x="700" y="315" fill="#f6e9cd" text-anchor="middle" font-family="Georgia,serif" font-size="82">CERTIFICADO</text><text x="700" y="405" fill="#d8cbb4" text-anchor="middle" font-family="Georgia,serif" font-size="27">Certificamos a conclusão dos requisitos acadêmicos por</text><text x="700" y="535" fill="#e8c68b" text-anchor="middle" font-family="Georgia,serif" font-size="49" textLength="1080" lengthAdjust="spacingAndGlyphs">${name}</text><text x="700" y="618" fill="#d8cbb4" text-anchor="middle" font-family="Georgia,serif" font-size="27">com aprovação da administração da Academia Velarian.</text><path d="M330 690 H1070" stroke="#a98953" stroke-width="2"/><text x="700" y="765" fill="#e5d5b7" text-anchor="middle" font-family="Georgia,serif" font-size="25">Registro: ${registration}</text><text x="700" y="817" fill="#e5d5b7" text-anchor="middle" font-family="Georgia,serif" font-size="25">Data de emissão: ${date}</text><text x="700" y="892" fill="#b59a70" text-anchor="middle" font-family="Georgia,serif" font-size="19">Diplomacia • Formação e desenvolvimento de jogadores</text></svg>`;
}

const HELVETICA_WIDTHS=[761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,761,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500];
const winAnsiName=/^[\u0020-\u007e\u00a0-\u00ff]*$/u;
const pdfHex=(number,width=4)=>number.toString(16).padStart(width,'0');
const utf16Hex=value=>Array.from({length:value.length},(_,i)=>pdfHex(value.charCodeAt(i))).join('');
async function certificateNameFont(env,username){
 if(winAnsiName.test(username))return null;
 const path='https://academy.internal/assets/fonts/NotoSans-certificate.';
 const [font,map]=await Promise.all(['ttf','json'].map(ext=>env.ASSETS.fetch(new Request(path+ext))));
 if(!font.ok||!map.ok)return null;
 return {data:new Uint8Array(await font.arrayBuffer()),glyphs:await map.json()};
}
function pdfNameGlyphs(name,font){
 const chars=[...name];
 const alphabet=[...new Set(chars)];
 const cids=new Map(alphabet.map((character,index)=>[character,index+1]));
 const fallback=font.glyphs[63];
 const glyphs=alphabet.map(character=>font.glyphs[character.codePointAt(0)]||fallback);
 const widths=chars.map(character=>glyphs[cids.get(character)-1][1]);
 const mapping=Uint8Array.from([0,0,...glyphs.flatMap(([id])=>[id>>>8,id&255])]);
 const textMap=alphabet.map((character,index)=>'<'+pdfHex(index+1)+'> <'+utf16Hex(character)+'>').join('\n');
 const cmap='/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n'+
  '/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n'+
  '/CMapName /VelarianUnicode def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n'+
  alphabet.length+' beginbfchar\n'+textMap+'\nendbfchar\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend\n';
 return {encoded:chars.map(c=>pdfHex(cids.get(c))).join(''),mapping,cmap,
  nameUnits:widths.reduce((total,width)=>total+width,0)/1000,
  widths:glyphs.map(([,width])=>width).join(' ')};
}
function generatedCertificatePdf(username,code,issuedAt,font=null){
 const clean=v=>String(v).normalize('NFC').replace(/[^\u0020-\u007e\u00a0-\u00ff]/g,'?');
 const esc=v=>clean(v).replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)');
 const date=new Date(issuedAt).toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo'});
 const line=(value,x,y,size)=>'BT /F1 '+size+' Tf 1 0 0 1 '+x+' '+y+' Tm ('+esc(value)+') Tj ET';
 const displayName=clean(username).slice(0,48);
 const unicode=font?pdfNameGlyphs(String(username).normalize('NFC'),font):null;
 const nameUnits=unicode?.nameUnits??[...displayName].reduce((sum,c)=>sum+HELVETICA_WIDTHS[c.charCodeAt(0)],0)/1000;
 const nameSize=Math.min(34,712/Math.max(1,nameUnits));
 const nameX=(842-nameUnits*nameSize)/2;
 const nameLine=unicode?'BT /F3 '+nameSize+' Tf 1 0 0 1 '+nameX+' 202 Tm <'+unicode.encoded+'> Tj ET':
  line(displayName,nameX,202,nameSize);
 const centered=(value,y,size,font='F1')=>{const units=[...clean(value)].reduce((sum,c)=>sum+(HELVETICA_WIDTHS[c.charCodeAt(0)]||556),0)/1000;return 'BT /'+font+' '+size+' Tf 1 0 0 1 '+Math.max(45,(842-units*size)/2)+' '+y+' Tm ('+esc(value)+') Tj ET'};
 const rays=[];for(let k=0;k<24;k++){const a=k*Math.PI/12;const x=421+Math.cos(a)*48,y=451+Math.sin(a)*48,xx=421+Math.cos(a)*58,yy=451+Math.sin(a)*58;rays.push(x.toFixed(2)+' '+y.toFixed(2)+' m '+xx.toFixed(2)+' '+yy.toFixed(2)+' l S')}
 const commands=[
 '0.055 0.051 0.068 rg 0 0 842 595 re f',
 '0.095 0.084 0.096 rg 18 18 806 559 re f',
 '0.73 0.56 0.31 RG 2.5 w 24 24 794 547 re S',
 '0.42 0.32 0.19 RG 0.8 w 34 34 774 527 re S',
 '0.27 0.21 0.15 RG 0.5 w 45 45 752 505 re S',
 '0.75 0.59 0.34 RG 1 w 50 530 m 126 530 l S 716 530 m 792 530 l S',
 '0.75 0.59 0.34 RG 1 w 50 65 m 126 65 l S 716 65 m 792 65 l S',
 '0.58 0.43 0.25 RG 0.8 w 465 451 m 465 475.3 445.3 495 421 495 c 396.7 495 377 475.3 377 451 c 377 426.7 396.7 407 421 407 c 445.3 407 465 426.7 465 451 c S',
 '0.82 0.65 0.36 RG 1.2 w',...rays,
 '0.72 0.56 0.30 rg',centered('V',439,39,'F2'),
 '0.86 0.71 0.46 rg',centered('ACADEMIA VELARIAN',377,21,'F2'),
 '0.54 0.44 0.31 rg',centered('VALOR NON MORITUR',353,10),
 '0.92 0.85 0.73 rg',centered('CERTIFICADO DE CONCLUSÃO',303,30,'F2'),
 '0.72 0.56 0.33 RG 1 w 240 284 m 602 284 l S',
 '0.86 0.81 0.74 rg',centered('A Academia Velarian certifica que',255,15),
 '0.95 0.79 0.50 rg',nameLine,
 '0.86 0.81 0.74 rg',centered('cumpriu os requisitos de formação e conclusão acadêmica,',166,14),
 centered('com aprovação da administração da Academia.',145,14),
 '0.67 0.52 0.31 RG 0.8 w 146 119 m 696 119 l S',
 '0.82 0.71 0.53 rg',line('REGISTRO',149,99,10),line('EMISSÃO',536,99,10),
 '0.94 0.86 0.73 rg',line(code,149,80,13),line(date,536,80,13),
 '0.63 0.53 0.39 rg',centered('DIPLOMACIA  -  CONHECIMENTO, ESTRATÉGIA E LEGADO',49,10)
 ].join('\n')+'\n';
 const bytes=[];const append=t=>{for(let i=0;i<t.length;i++)bytes.push(t.charCodeAt(i)&255)};
 const offsets=[0];append('%PDF-1.4\n');
 const stream=(n,data,extra='')=>{
  offsets[n]=bytes.length;
  append(n+' 0 obj\n<< /Length '+data.length+' '+extra+' >>\nstream\n');
  for(const byte of data)bytes.push(byte);
  append('\nendstream\nendobj\n');
 };
 const obj=(n,content)=>{offsets[n]=bytes.length;append(n+' 0 obj\n'+content+'\nendobj\n')};
 obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
 obj(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
 obj(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /Font << /F1 4 0 R /F2 6 0 R '+(unicode?'/F3 7 0 R':'')+' >> >> /Contents 5 0 R >>');
 obj(4,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
 obj(5,'<< /Length '+commands.length+' >>\nstream\n'+commands+'endstream');
 obj(6,'<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >>');
 if(unicode){
  obj(7,'<< /Type /Font /Subtype /Type0 /BaseFont /NotoSans-Regular /Encoding /Identity-H /DescendantFonts [8 0 R] /ToUnicode 11 0 R >>');
  obj(8,'<< /Type /Font /Subtype /CIDFontType2 /BaseFont /NotoSans-Regular /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor 9 0 R /W [1 ['+unicode.widths+']] /CIDToGIDMap 12 0 R >>');
  obj(9,'<< /Type /FontDescriptor /FontName /NotoSans-Regular /Flags 32 /FontBBox [-650 -500 3000 1100] /ItalicAngle 0 /Ascent 1069 /Descent -293 /CapHeight 714 /StemV 80 /FontFile2 10 0 R >>');
  stream(10,font.data,'/Length1 '+font.data.length);
  stream(11,enc.encode(unicode.cmap));
  stream(12,unicode.mapping);
 }
 const xref=bytes.length;append('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
 for(let i=1;i<offsets.length;i++)append(String(offsets[i]).padStart(10,'0')+' 00000 n \n');
 append('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF');
 return new Uint8Array(bytes);
}

async function ensureCertificateImages(env){await env.DB.prepare('CREATE TABLE IF NOT EXISTS academy_certificate_images (user_id TEXT PRIMARY KEY, mime TEXT NOT NULL, data BLOB NOT NULL, updated_at INTEGER NOT NULL)').run()}
async function hubLog(env,userId,actor,action,detail){await ensureHub(env);await env.DB.prepare('INSERT INTO academy_events(id,user_id,actor,action,detail,created_at) VALUES(?,?,?,?,?,?)').bind(random(),userId||null,actor,action,String(detail).slice(0,500),Date.now()).run()}
async function recordLastLogin(env,u){if(u.role!=='student')return;await env.DB.prepare("CREATE TABLE IF NOT EXISTS student_last_login (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,logged_at INTEGER NOT NULL)").run();await env.DB.prepare("INSERT INTO student_last_login(user_id,logged_at) VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET logged_at=excluded.logged_at").bind(u.id,Date.now()).run()}
async function ensureStudentBlocks(env){await env.DB.prepare("CREATE TABLE IF NOT EXISTS student_blocks (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, blocked_at INTEGER NOT NULL)").run()}
async function rateLimit(env,key){const now=Date.now(),start=now-60*1000;const r=await env.DB.prepare('SELECT count,window_start FROM login_attempts WHERE key=?').bind(key).first();if(r&&r.window_start>start&&r.count>=30)return true;await env.DB.prepare('INSERT INTO login_attempts(key,count,window_start) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN window_start<? THEN 1 ELSE count+1 END,window_start=CASE WHEN window_start<? THEN ? ELSE window_start END').bind(key,now,start,start,now).run();return false}

async function ensureTracks(env){await env.DB.batch([
 env.DB.prepare("CREATE TABLE IF NOT EXISTS academy_tracks (id TEXT PRIMARY KEY,title TEXT NOT NULL,description TEXT NOT NULL,fee INTEGER NOT NULL DEFAULT 10000000,lesson_keys TEXT NOT NULL DEFAULT '[]',active INTEGER NOT NULL DEFAULT 0,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL)"),
 env.DB.prepare("CREATE TABLE IF NOT EXISTS academy_track_unlocks (id TEXT PRIMARY KEY,track_id TEXT NOT NULL,user_id TEXT NOT NULL,status TEXT NOT NULL CHECK(status IN ('pending','approved','rejected')),requested_at INTEGER NOT NULL,reviewed_at INTEGER,reviewed_by TEXT,UNIQUE(track_id,user_id))")
])}
function trackKeys(raw){try{const v=JSON.parse(raw);return Array.isArray(v)?v.filter(k=>typeof k==='string'&&/^t(?:0|1|2|4|5|8)-l(?:0|[1-9]\d{0,2})$/.test(k)).slice(0,150):[]}catch{return []}}
async function trackPayload(env,req,user,admin=false){
 await ensureTracks(env);
 const catalog=await publishedCurriculum(env,req),valid=new Set(catalog.keys);
 const rows=await env.DB.prepare(admin?"SELECT * FROM academy_tracks ORDER BY created_at":"SELECT * FROM academy_tracks WHERE active=1 ORDER BY created_at").all();
 const unlocks=user?await env.DB.prepare("SELECT track_id,status,requested_at,reviewed_at FROM academy_track_unlocks WHERE user_id=?").bind(user.id).all():{results:[]};
 const states=new Map((unlocks.results||[]).map(x=>[x.track_id,x]));
 if(user)await env.DB.prepare("CREATE TABLE IF NOT EXISTS student_progress (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, lesson_key TEXT NOT NULL, completed_at INTEGER NOT NULL, PRIMARY KEY(user_id,lesson_key))").run();
 const completed=user?await env.DB.prepare("SELECT lesson_key FROM student_progress WHERE user_id=?").bind(user.id).all():{results:[]};
 const done=new Set((completed.results||[]).map(x=>x.lesson_key));
 return {items:(rows.results||[]).map(t=>{const keys=trackKeys(t.lesson_keys).filter(k=>valid.has(k)),state=states.get(t.id),count=keys.filter(k=>done.has(k)).length;return {id:t.id,title:t.title,description:t.description,fee:t.fee,active:!!t.active,lessonKeys:keys,unlockStatus:state?.status||null,requestedAt:state?.requested_at||null,reviewedAt:state?.reviewed_at||null,completed:state?.status==='approved'?count:0,total:keys.length,finished:state?.status==='approved'&&keys.length>0&&count===keys.length}}),catalog:admin?catalog.topics:undefined}
}
async function ensureSponsors(env){await env.DB.prepare("CREATE TABLE IF NOT EXISTS academy_sponsors (id TEXT PRIMARY KEY,name TEXT NOT NULL,tier TEXT NOT NULL CHECK(tier IN ('apoiador','patrocinador','master')),image_url TEXT NOT NULL DEFAULT '',target_url TEXT NOT NULL DEFAULT '',starts_at INTEGER NOT NULL,ends_at INTEGER NOT NULL,created_at INTEGER NOT NULL)").run()}
const SPONSOR_DEFAULT_PLANS={apoiador:{price:2,days:15},patrocinador:{price:10,days:15},master:{price:25,days:15}};
async function sponsorPlans(env){const row=await env.DB.prepare("SELECT value FROM settings WHERE key='sponsor_plans'").first();if(!row)return SPONSOR_DEFAULT_PLANS;try{const data=JSON.parse(row.value);return Object.fromEntries(Object.entries(SPONSOR_DEFAULT_PLANS).map(([tier,defaults])=>[tier,{price:Number.isFinite(Number(data[tier]?.price))?Number(data[tier].price):defaults.price,days:Number.isInteger(Number(data[tier]?.days))?Number(data[tier].days):defaults.days}]))}catch{return SPONSOR_DEFAULT_PLANS}}
function sponsorSafeUrl(v,allowInternalMedia=false){const s=String(v||'').trim();if(!s)return '';if(allowInternalMedia&&/^\/media\/[A-Za-z0-9._/-]+$/.test(s)&&!s.includes('..'))return s;try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password?s:''}catch{return ''}}
const SPONSOR_COLUMNS='id,name,tier,image_url AS imageUrl,target_url AS targetUrl,starts_at AS startsAt,ends_at AS endsAt';
const SPONSOR_PRIORITY={master:0,patrocinador:1,apoiador:2};
function legacySponsorUrl(value,internal=false){
 if(internal&&/^\/(assets|media)\/[\w./-]+$/.test(value)&&!value.includes('..'))return value;
 try{
  const url=new URL(value);
  return ['https:','http:'].includes(url.protocol)&&!url.username&&!url.password?url.href:'';
 }catch{return ''}
}
async function readSponsors(env,includeHistory=false){
 await ensureSponsors(env);
 const [current,legacy,archives]=await Promise.all([
  env.DB.prepare('SELECT '+SPONSOR_COLUMNS+' FROM academy_sponsors').all(),
  env.DB.prepare("SELECT key,value FROM settings WHERE key GLOB 'sponsor:*'").all(),
  env.DB.prepare("SELECT key FROM settings WHERE key GLOB 'sponsor_archived:*'").all()
 ]);
 // A row in the current table owns its identifier, including outside its validity window.
 const records=new Map((current.results||[]).map(row=>[row.id,row]));
 for(const row of legacy.results||[]){
  const id=row.key.slice('sponsor:'.length);
  if(!id||records.has(id))continue;
  let record;
  try{record=JSON.parse(row.value)}catch{continue}
  const name=record?.title??record?.name;
  if(typeof name!=='string'||!name.trim())continue;
  const startsAt=record.startAt?Date.parse(record.startAt):null;
  const endsAt=record.endAt?Date.parse(record.endAt):null;
  const tier=['master','patrocinador','apoiador'][record.position]||'apoiador';
  records.set(id,{id,name,tier,imageUrl:legacySponsorUrl(record.image??record.imageUrl,true),
   targetUrl:legacySponsorUrl(record.url??record.targetUrl),startsAt,endsAt,legacy:true,active:record.active!==false,
   description:typeof record.description==='string'?record.description:''});
 }
 const archived=new Set((archives.results||[]).map(row=>row.key.slice('sponsor_archived:'.length)));
 for(const id of archived){
  const item=records.get(id);
  if(item)records.set(id,{...item,archived:true,active:false});
 }
 const now=Date.now();
 const items=[...records.values()].filter(item=>includeHistory||(
  item.active!==false&&(item.startsAt===null||item.startsAt<=now)&&
  (item.endsAt===null||item.endsAt>now)));
 items.sort((a,b)=>SPONSOR_PRIORITY[a.tier]-SPONSOR_PRIORITY[b.tier]||
  (b.startsAt??0)-(a.startsAt??0)||a.id.localeCompare(b.id));
 return includeHistory?items:items.slice(0,50);
}
async function releaseMetadata(env,url){
 let commit=null;
 try{
  const response=await env.ASSETS.fetch(new Request('https://academy.internal/build-revision.json'));
  if(response.ok){
   const value=await response.json();
   if(/^[a-f0-9]{40}$/.test(value.commit))commit=value.commit;
  }
 }catch{}
 const metadata=env.WORKER_VERSION;
 const local=['localhost','127.0.0.1','[::1]'].includes(url.hostname)||
  /(?:^|-)local$/.test(env.ACADEMY_ENVIRONMENT??'');
 return {release:'2.1.0-rc.1',commit,publishedSha:metadata?.id&&!local?commit:null,
  workerVersionId:metadata?.id??null,versionCreatedAt:metadata?.timestamp??null,
  environment:env.ACADEMY_ENVIRONMENT??null,certificate:'imperial-pdf'};
}
const USAGE_LIMIT=120;
const SESSION_ID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const CALCULATOR_IDS=new Set(['skills','xp','account','factory','work','construction','army','profit']);
async function allowMetric(env,req,session){
 const ip=req.headers.get('CF-Connecting-IP');
 const key='metrics:'+await sha(ip?'ip:'+ip:'session:'+session);
 const now=Date.now(),cutoff=now-60000;
 const row=await env.DB.prepare(`INSERT INTO login_attempts(key,count,window_start) VALUES(?,1,?)
 ON CONFLICT(key) DO UPDATE SET
 count=CASE WHEN window_start<=? THEN 1 ELSE count+1 END,
 window_start=CASE WHEN window_start<=? THEN excluded.window_start ELSE window_start END
 WHERE window_start<=? OR count<?
 RETURNING count`).bind(key,now,cutoff,cutoff,cutoff,USAGE_LIMIT).first();
 return !!row;
}
async function ensureUsageEvents(env){
 await env.DB.batch([
  env.DB.prepare('CREATE TABLE IF NOT EXISTS academy_usage_events (kind TEXT NOT NULL,item TEXT NOT NULL,session_id TEXT NOT NULL,occurred_at INTEGER NOT NULL)'),
  env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_academy_usage_time ON academy_usage_events(occurred_at)')
 ]);
}
const academicRetryDelay=7*24*60*60*1000;
const academicActive = "('requested','review','approved','scheduled','applying')";
async function ensureAcademic(env){
 const sql=[
  `CREATE TABLE IF NOT EXISTS academic_policy (
   id INTEGER PRIMARY KEY CHECK(id=1), exams INTEGER NOT NULL CHECK(exams IN (0,1)),
   grants INTEGER NOT NULL CHECK(grants IN (0,1) AND grants<=exams),
   paused INTEGER NOT NULL CHECK(paused IN (0,1)), budget INTEGER NOT NULL CHECK(budget>=0),
   nationality TEXT NOT NULL, funding TEXT NOT NULL, regulation TEXT NOT NULL,
   actor TEXT NOT NULL, reason TEXT NOT NULL, changed INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS academic_questions (
   id TEXT PRIMARY KEY, lesson TEXT NOT NULL, prompt TEXT NOT NULL, answer TEXT NOT NULL,
   difficulty TEXT NOT NULL CHECK(difficulty IN ('basic','intermediate','advanced')),
   source TEXT NOT NULL, version INTEGER NOT NULL, active INTEGER NOT NULL CHECK(active IN (0,1)),
   actor TEXT NOT NULL, reason TEXT NOT NULL, changed INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS academic_attempts (
   id TEXT PRIMARY KEY, student TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN
   ('requested','review','approved','scheduled','applying','completed','rejected','cancelled')),
   curriculum TEXT NOT NULL, contact TEXT NOT NULL, availability TEXT NOT NULL,
   schedule TEXT, questions TEXT, answers TEXT, score INTEGER CHECK(score BETWEEN 0 AND 12),
   actor TEXT NOT NULL, reason TEXT NOT NULL, changed INTEGER NOT NULL, created INTEGER NOT NULL,
   revision INTEGER NOT NULL DEFAULT 1)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS academic_one_active ON academic_attempts(student) WHERE status IN ${academicActive}`,
  'CREATE INDEX IF NOT EXISTS academic_attempts_student ON academic_attempts(student,created)',
  `CREATE TABLE IF NOT EXISTS academic_grants (
   id TEXT PRIMARY KEY, student TEXT NOT NULL UNIQUE, player TEXT NOT NULL UNIQUE,
   value INTEGER NOT NULL CHECK(value IN (3000000,4000000,5000000)),
   status TEXT NOT NULL CHECK(status IN ('pending','paid','cancelled')), reference TEXT UNIQUE,
   paid_at INTEGER, actor TEXT NOT NULL, reason TEXT NOT NULL, changed INTEGER NOT NULL, created INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS academic_retry_policy (
   id INTEGER PRIMARY KEY CHECK(id=1), enabled INTEGER NOT NULL CHECK(enabled IN (0,1)),
   actor TEXT NOT NULL, reason TEXT NOT NULL, changed INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS academic_retry_authorizations (
   attempt TEXT PRIMARY KEY, actor TEXT NOT NULL, reason TEXT NOT NULL, changed INTEGER NOT NULL)`,
  `CREATE TRIGGER IF NOT EXISTS academic_retry_authorization_audit
   AFTER INSERT ON academic_retry_authorizations BEGIN
    INSERT INTO academic_history(entity,record,state,actor,reason,changed,revision)
    VALUES('academic_attempts',NEW.attempt,'retry-authorized',NEW.actor,NEW.reason,NEW.changed,NULL);
   END`,
  `CREATE TABLE IF NOT EXISTS academic_retry_reviews (
   id TEXT PRIMARY KEY, attempt TEXT NOT NULL UNIQUE, actor TEXT NOT NULL,
   reason TEXT NOT NULL, changed INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS academic_history (
   sequence INTEGER PRIMARY KEY, entity TEXT NOT NULL, record TEXT NOT NULL, state TEXT NOT NULL,
   actor TEXT NOT NULL, reason TEXT NOT NULL, changed INTEGER NOT NULL, revision INTEGER)`
 ];
 for(const [entity,key,state,revision] of [
  ['academic_policy','id',"'configuração'",'NULL'],
  ['academic_retry_policy','id',"'configuração de retentativa'",'NULL'],
  ['academic_questions','id','CAST(NEW.active AS TEXT)','NEW.version'],
  ['academic_attempts','id','NEW.status','NEW.revision'],
  ['academic_grants','id','NEW.status','NULL']
 ]){
  for(const verb of ['INSERT','UPDATE'])sql.push(`CREATE TRIGGER IF NOT EXISTS ${entity}_audit_${verb}
   AFTER ${verb} ON ${entity} BEGIN
    INSERT INTO academic_history(entity,record,state,actor,reason,changed,revision)
    VALUES('${entity}',NEW.${key},${state},NEW.actor,NEW.reason,NEW.changed,${revision});
   END`);
 }
 await env.DB.batch(sql.map(statement=>env.DB.prepare(statement)));
}
function scoreAcademic(score){
 if(!Number.isInteger(score)||score<0||score>12)return null;
 const [classification,value]=score===12?['Excelência acadêmica',5000000]:
  score>=10?['Alto desempenho',4000000]:score>=8?['Aprovação',3000000]:
  score>=5?['Recuperação',0]:['Reprovação',0];
 return {score,percent:Math.round(score*10000/12)/100,classification,value};
}
const academicText=(v,max)=>typeof v==='string'&&v.trim().length<=max?v.trim():'';
const academicId=v=>typeof v==='string'&&/^[0-9a-f-]{36}$/.test(v);
async function academicEligibility(env,req,student){
 const catalog=await publishedCurriculum(env,req);
 const keys=catalog.keys;
 const progress=await env.DB.prepare('SELECT lesson_key FROM student_progress WHERE user_id=?').bind(student).all();
 const completed=progress.results.filter(row=>keys.includes(row.lesson_key)).length;
 return {keys,version:await sha(JSON.stringify(catalog.topics)),total:keys.length,completed,eligible:keys.length>0&&completed===keys.length};
}
async function academicApi(req,env,url,user,permissions){
 const {pathname:path}=url;
 const method=req.method;
 const student=path==='/api/student/academic';
 const finance=path==='/api/admin/academic/finance';
 const questions=path==='/api/admin/academic/questions';
 const history=path==='/api/admin/academic/history';
 if(!student&&!finance&&!questions&&!history&&path!=='/api/admin/academic')return fail('Rota inexistente.',404);
 if(!user)return fail('Entre na sua conta.',401);
 if(!student&&!(history?(permissions.exams||permissions.grants):finance?permissions.grants:permissions.exams)){
  return fail('Sem permissão para este módulo.',403);
 }
 if(!['GET','POST'].includes(method)||history&&method!=='GET')return fail('Método inválido.',405);
 await ensureAcademic(env);
 const db=env.DB;
 const policy=await db.prepare('SELECT * FROM academic_policy WHERE id=1').first();
 const retryPolicy=await db.prepare('SELECT enabled FROM academic_retry_policy WHERE id=1').first();
 const retryEnabled=!!(policy?.exams&&retryPolicy?.enabled);
 if(student&&method==='GET'){
  const {results}=await db.prepare('SELECT id,status,schedule,score,created,changed FROM academic_attempts WHERE student=? ORDER BY created DESC').bind(user.id).all();
  const grant=await db.prepare('SELECT value,status,paid_at,changed FROM academic_grants WHERE student=?').bind(user.id).first();
  const grantHistory=grant?(await db.prepare(`SELECT h.state,h.changed
   FROM academic_history h JOIN academic_grants g ON g.id=h.record
   WHERE h.entity='academic_grants' AND g.student=? ORDER BY h.sequence DESC`).bind(user.id).all()).results:[];
  const prior=results.length===1&&results[0].status==='completed'&&results[0].score!==null&&results[0].score<8?results[0]:null;
  const authorization=prior?await db.prepare('SELECT attempt FROM academic_retry_authorizations WHERE attempt=?').bind(prior.id).first():null;
  const retry=prior?{enabled:retryEnabled,authorized:!!authorization,availableAt:prior.changed+academicRetryDelay,
   canRequest:retryEnabled&&!!authorization&&Date.now()>=prior.changed+academicRetryDelay}:null;
  return json({enabled:!!policy?.exams,grantsEnabled:!!policy?.grants,grantHistory,retry,
   eligibility:policy?.exams?await academicEligibility(env,req,user.id):null,grant,
   attempts:results.map(a=>{
    const schedule=a.schedule?JSON.parse(a.schedule):null;
    const result=a.score===null?null:scoreAcademic(a.score);
    return {...a,schedule,result:result?{score:result.score,percent:result.percent,classification:result.classification,
     calculated:policy?.grants?result.value:null}:null};
   })});
 }
 if(history){
  const id=url.searchParams.get('id');
  const entity=url.searchParams.get('entity');
  if(!academicId(id)||!(entity==='academic_grants'?permissions.grants:
   ['academic_attempts','academic_questions'].includes(entity)&&permissions.exams))return fail('Histórico indisponível.',403);
  const {results}=await db.prepare('SELECT * FROM academic_history WHERE entity=? AND record=? ORDER BY sequence DESC').bind(entity,id).all();
  return json({items:results});
 }
 if(method==='GET'){
  if(questions){
   const {results}=await db.prepare('SELECT * FROM academic_questions ORDER BY changed DESC').all();
   return json({items:results});
  }
  const filter=(url.searchParams.get('student')??'').slice(0,100);
  const status=(url.searchParams.get('status')??'').slice(0,20);
  const from=Number(url.searchParams.get('from')??0);
  const until=Number(url.searchParams.get('until')??Date.now()+1);
  if(!Number.isSafeInteger(from)||!Number.isSafeInteger(until)||until<=from)return fail('Período inválido.');
  if(finance){
   const args=[from,until,filter,filter];
   const [attempts,grants,totals]=await Promise.all([
    db.prepare(`SELECT a.id,a.student,u.username,a.status,a.score,a.created FROM academic_attempts a
     LEFT JOIN users u ON u.id=a.student WHERE a.created>=? AND a.created<?
     AND (?='' OR instr(lower(coalesce(u.username,a.student)),lower(?))>0) ORDER BY a.created DESC`).bind(...args).all(),
    db.prepare(`SELECT g.*,u.username FROM academic_grants g LEFT JOIN users u ON u.id=g.student
     WHERE g.created>=? AND g.created<? AND (?='' OR instr(lower(coalesce(u.username,g.student)),lower(?))>0)
     AND (?='' OR g.status=?) ORDER BY g.created DESC`).bind(...args,status,status).all(),
    db.prepare("SELECT status,SUM(value) AS value FROM academic_grants GROUP BY status").all()
   ]);
   const outstanding=attempts.results.filter(a=>a.status==='completed'&&a.score>=8);
   const spent=totals.results.filter(x=>x.status!=='cancelled').reduce((total,x)=>total+x.value,0);
   return json({policy:policy?{...policy,retryEnabled}:null,attempts:attempts.results,eligible:outstanding,items:grants.results,totals:totals.results,spent});
  }
  const {results}=await db.prepare(`SELECT a.*,u.username,
   EXISTS(SELECT 1 FROM academic_retry_authorizations r WHERE r.attempt=a.id) AS retry_authorized,
   (SELECT count(*) FROM academic_attempts prior WHERE prior.student=a.student) AS attempt_count
   FROM academic_attempts a LEFT JOIN users u ON u.id=a.student
   WHERE a.created>=? AND a.created<? AND (?='' OR instr(lower(coalesce(u.username,a.student)),lower(?))>0)
   AND (?='' OR a.status=?) ORDER BY a.created DESC LIMIT 200`).bind(from,until,filter,filter,status,status).all();
  return json({enabled:!!policy?.exams,retryEnabled,items:results});
 }
 const b=await body(req);
 if(!b||typeof b!=='object')return fail('Dados inválidos.');
 const now=Date.now(), actor=user.id;
 if(student){
  if(!policy?.exams)return fail('Avaliações desativadas.',409);
  const contact=academicText(b.contact,120),availability=academicText(b.availability,300);
  if(!contact||!availability)return fail('Informe contato e disponibilidade.');
  const snapshot=await academicEligibility(env,req,user.id);
  if(!snapshot.eligible)return fail('Conclua todas as aulas obrigatórias.',409);
  const id=random();
  const {meta}=await db.prepare(`INSERT OR IGNORE INTO academic_attempts
   (id,student,status,curriculum,contact,availability,actor,reason,changed,created)
   SELECT ?,?,'requested',?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM academic_policy WHERE exams=1)
   AND (NOT EXISTS(SELECT 1 FROM academic_attempts WHERE student=?) OR (
    EXISTS(SELECT 1 FROM academic_retry_policy WHERE id=1 AND enabled=1)
    AND (SELECT count(*) FROM academic_attempts WHERE student=?)=1
    AND EXISTS(SELECT 1 FROM academic_attempts previous JOIN academic_retry_authorizations auth ON auth.attempt=previous.id
     WHERE previous.student=? AND previous.status='completed' AND previous.score BETWEEN 0 AND 7
     AND previous.changed<=?)))`).bind(id,user.id,JSON.stringify(snapshot),
   contact,availability,actor,'Solicitação',now,now,user.id,user.id,user.id,now-academicRetryDelay).run();
  return meta.changes?json({id},201):fail('Solicitação existente ou nova tentativa indisponível. Confira autorização, prazo e limite.',409);
 }
 const reason=academicText(b.reason,800);
 if(!reason)return fail('Informe a justificativa.');
 if(finance&&b.action==='policy'){
  const regulation=academicText(b.regulation,500),funding=academicText(b.funding,300),nationality=b.nationality;
  if(!adminOwner(user))return fail('Apenas o proprietário configura o programa.',403);
  if(!['exams','grants','paused'].every(k=>typeof b[k]==='boolean')||
   !['all','kingdom'].includes(nationality)||!Number.isSafeInteger(b.budget)||b.budget<0||
   b.exams&&!regulation||b.grants&&(!b.exams||!funding||!b.budget)||
   b.retryEnabled!==undefined&&typeof b.retryEnabled!=='boolean'||b.retryEnabled===true&&!b.exams)
   return fail('Confira regulamento, público, financiamento e orçamento.');
  const policyUpdate=db.prepare(`INSERT INTO academic_policy VALUES(1,?,?,?,?,?,?,?,?,?,?)
   ON CONFLICT(id) DO UPDATE SET exams=excluded.exams,grants=excluded.grants,paused=excluded.paused,
   budget=excluded.budget,nationality=excluded.nationality,funding=excluded.funding,
   regulation=excluded.regulation,actor=excluded.actor,reason=excluded.reason,changed=excluded.changed`)
   .bind(+b.exams,+b.grants,+b.paused,b.budget,nationality,funding,regulation,actor,reason,now);
  if(b.retryEnabled!==undefined||!b.exams){
   await db.batch([policyUpdate,db.prepare(`INSERT INTO academic_retry_policy VALUES(1,?,?,?,?)
    ON CONFLICT(id) DO UPDATE SET enabled=excluded.enabled,actor=excluded.actor,reason=excluded.reason,changed=excluded.changed`)
    .bind(+(b.exams&&b.retryEnabled===true),actor,reason,now)]);
  }else await policyUpdate.run();
  return json({ok:true});
 }
 if(questions){
  const lesson=academicText(b.lesson,20),prompt=academicText(b.prompt,2000),
   answer=academicText(b.answer,2000),source=academicText(b.source,500);
  const difficulty=b.difficulty,active=b.active===true;
  if(!prompt||!answer||!source||!['basic','intermediate','advanced'].includes(difficulty)||
   typeof b.active!=='boolean'||active&&b.reviewed!==true||
   !(await publishedCurriculum(env,req)).keys.includes(lesson))return fail('Confira a aula pública, a fonte e a revisão humana.');
  if(b.id){
   if(!academicId(b.id)||!Number.isInteger(b.version))return fail('Versão inválida.');
   const {meta}=await db.prepare(`UPDATE academic_questions SET lesson=?,prompt=?,answer=?,difficulty=?,source=?,
    active=?,version=version+1,actor=?,reason=?,changed=? WHERE id=? AND version=?`)
    .bind(lesson,prompt,answer,difficulty,source,+active,actor,reason,now,b.id,b.version).run();
   return meta.changes?json({ok:true}):fail('A questão foi alterada. Atualize a lista.',409);
  }
  await db.prepare('INSERT INTO academic_questions VALUES(?,?,?,?,?,?,1,?,?,?,?)')
   .bind(random(),lesson,prompt,answer,difficulty,source,+active,actor,reason,now).run();
  return json({ok:true},201);
 }
 if(!academicId(b.id))return fail('Identificador inválido.');
 if(finance){
  if(b.action==='authorize'){
   const player=academicText(b.player,120).normalize('NFKC').toLowerCase();
   const attempt=await db.prepare("SELECT student,score FROM academic_attempts WHERE id=? AND status='completed'").bind(b.id).first();
   const value=scoreAcademic(attempt?.score)?.value;
   if(!player||b.verified!==true||!value||!policy?.grants||
    policy.nationality==='kingdom'&&b.citizenshipVerified!==true)return fail('Verifique o jogador, a elegibilidade e o programa.');
   const {meta}=await db.prepare(`INSERT OR IGNORE INTO academic_grants
    (id,student,player,value,status,actor,reason,changed,created)
    SELECT ?,?,?,?,'pending',?,?,?,? FROM academic_policy WHERE id=1 AND grants=1 AND paused=0
    AND nationality=? AND ?+coalesce((SELECT sum(value) FROM academic_grants WHERE status!='cancelled'),0)<=budget`)
    .bind(b.id,attempt.student,player,value,actor,reason,now,now,policy.nationality,value).run();
   return meta.changes?json({ok:true}):fail('Prêmio já registrado, orçamento insuficiente ou concessões pausadas.',409);
  }
  if(b.action==='correct'){
   const {meta}=await db.prepare(`UPDATE academic_grants SET actor=?,reason=?,changed=?
    WHERE id=? AND status='paid'`).bind(actor,'Retificação: '+reason,now,b.id).run();
   return meta.changes?json({ok:true}):fail('Pagamento registrado não encontrado.',409);
  }
  if(!['pay','cancel'].includes(b.action))return fail('Ação financeira inválida.');
  const paid=b.action==='pay',reference=academicText(b.reference,120),paidAt=b.paidAt;
  if(paid&&(!reference||!Number.isSafeInteger(paidAt)||paidAt<=0||paidAt>now))return fail('Informe referência e data do pagamento manual.');
  const {meta}=await db.prepare(`UPDATE OR IGNORE academic_grants SET status=?,reference=?,paid_at=?,actor=?,reason=?,changed=?
   WHERE id=? AND status='pending'`).bind(paid?'paid':'cancelled',paid?reference:null,paid?paidAt:null,actor,reason,now,b.id).run();
  return meta.changes?json({ok:true}):fail('Pagamento ou situação já registrados.',409);
 }
 const attempt=await db.prepare('SELECT * FROM academic_attempts WHERE id=?').bind(b.id).first();
 if(!attempt)return fail('Avaliação inexistente.',404);
 if(b.action==='retry-review'){
  if(!['completed','cancelled','rejected'].includes(attempt.status)||attempt.score>=8)return fail('Tentativa inelegível.',409);
  const {meta}=await db.prepare('INSERT OR IGNORE INTO academic_retry_reviews VALUES(?,?,?,?,?)')
   .bind(random(),attempt.id,actor,reason,now).run();
  return meta.changes?json({pendingRegulation:true},201):fail('Autorização individual já registrada.',409);
 }
 if(b.action==='retry-authorize'){
  if(!retryEnabled)return fail('Novas tentativas desativadas.',409);
  const {meta}=await db.prepare(`INSERT OR IGNORE INTO academic_retry_authorizations(attempt,actor,reason,changed)
   SELECT a.id,?,?,? FROM academic_attempts a WHERE a.id=? AND a.status='completed' AND a.score BETWEEN 0 AND 7
   AND (SELECT count(*) FROM academic_attempts WHERE student=a.student)=1
   AND EXISTS(SELECT 1 FROM academic_policy WHERE id=1 AND exams=1)
   AND EXISTS(SELECT 1 FROM academic_retry_policy WHERE id=1 AND enabled=1)`).bind(actor,reason,now,b.id).run();
  return meta.changes?json({ok:true},201):fail('Tentativa inelegível ou já autorizada.',409);
 }
 if(b.action==='retry')return fail('A nova tentativa deve ser solicitada pelo aluno após autorização e sete dias.',409);
 if(b.revision!==attempt.revision)return fail('Avaliação atualizada. Recarregue.',409);
 const transitions={
  review:[['requested'],'review'],approve:[['review'],'approved'],reject:[['review'],'rejected'],
  schedule:[['approved','scheduled'],'scheduled'],start:[['scheduled'],'applying'],
  finish:[['applying'],'completed'],cancel:[['requested','review','approved','scheduled','applying'],'cancelled']
 };
 const transition=Object.hasOwn(transitions,b.action)?transitions[b.action]:null;
 if(!transition?.[0].includes(attempt.status))return fail('Transição inválida.',409);
 if(!policy?.exams&&b.action!=='cancel')return fail('Avaliações desativadas.',409);
 let schedule=attempt.schedule, selected=attempt.questions, answers=null, score=null;
 if(b.action==='approve'&&!(await academicEligibility(env,req,attempt.student)).eligible)return fail('O currículo vigente ainda não foi concluído.',409);
 if(b.action==='schedule'){
  const examiner=academicText(b.examiner,100),timezone=academicText(b.timezone,80);
  const channels=['telegram','whatsapp','ligacao','mensagens'];
  try{new Intl.DateTimeFormat('pt-BR',{timeZone:timezone})}catch{return fail('Fuso inválido.');}
  if(!examiner||!channels.includes(b.channel)||!Number.isSafeInteger(b.at)||b.at<=now||
   b.deadline!=null&&(!Number.isSafeInteger(b.deadline)||b.deadline<=0||b.channel!=='mensagens'))return fail('Confira examinador, horário, canal e prazo.');
  schedule=JSON.stringify({examiner,timezone,channel:b.channel,at:b.at,deadline:b.deadline??null});
 }
 if(b.action==='start'){
  const {keys}=await publishedCurriculum(env,req);
  const {results}=await db.prepare('SELECT * FROM academic_questions WHERE active=1 ORDER BY random()').all();
  const available=results.filter(q=>keys.includes(q.lesson));
  const previous=await db.prepare("SELECT questions FROM academic_attempts WHERE student=? AND id<>? AND status='completed' ORDER BY created DESC LIMIT 1").bind(attempt.student,attempt.id).first();
  const previousIds=new Set(previous?.questions?JSON.parse(previous.questions).map(q=>q.id):[]);
  const fresh=available.filter(q=>!previousIds.has(q.id));
  const preferred=[...fresh,...available.filter(q=>previousIds.has(q.id))];
  const ids=b.questionIds??preferred.slice(0,12).map(q=>q.id);
  if(!Array.isArray(ids)||ids.length!==12||new Set(ids).size!==12||!ids.every(id=>available.some(q=>q.id===id)))return fail('Selecione 12 questões distintas, publicadas e revisadas.');
  selected=JSON.stringify(ids.map(id=>available.find(q=>q.id===id)));
 }
 if(b.action==='finish'){
  if(!Array.isArray(b.answers)||b.answers.length!==12||
   !b.answers.every(a=>a&&typeof a.correct==='boolean'&&(a.note===undefined||
    typeof a.note==='string'&&a.note.length<=500)))return fail('Registre as 12 correções.');
  answers=JSON.stringify(b.answers.map(a=>({correct:a.correct,note:academicText(a.note,500)})));
  score=b.answers.filter(a=>a.correct).length;
 }
 const {meta}=await db.prepare(`UPDATE academic_attempts SET status=?,schedule=?,questions=?,answers=?,score=?,
  actor=?,reason=?,changed=?,revision=revision+1 WHERE id=? AND revision=?
  AND (?='cancelled' OR EXISTS(SELECT 1 FROM academic_policy WHERE exams=1))`)
  .bind(transition[1],schedule,selected,answers,score,actor,reason,now,b.id,b.revision,transition[1]).run();
 return meta.changes?json({ok:true}):fail('Avaliação atualizada. Recarregue.',409);
}
async function api(req,env,url){const path=url.pathname,method=req.method;
 if(method!=='GET'&&!originOK(req))return fail('Origem não autorizada.',403);
 if(path==='/api/academic/program'&&method==='GET'){
  const table=await env.DB.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='academic_policy'").first();
  const policy=table?await env.DB.prepare('SELECT exams,grants,paused FROM academic_policy WHERE id=1').first():null;
  return json({exams:!!policy?.exams,grants:!!policy?.grants&&!policy.paused});
 }
 if(path==='/api/release'&&method==='GET')return json(await releaseMetadata(env,url));
 if(path==='/api/curriculum'&&method==='GET')return json(await publishedCurriculum(env,req));
 if(path==='/api/sponsor-plans'&&method==='GET')return json({plans:await sponsorPlans(env)});
 if(path==='/api/sponsors'&&method==='GET')return json({items:await readSponsors(env)});
 if(path==='/api/usage-event'&&method==='POST'){
  const b=await body(req),session=String(b?.session||''),kind=String(b?.kind||''),item=String(b?.item||'');
  if(!SESSION_ID.test(session)||!['calculator','topic','lesson'].includes(kind))return fail('Evento inválido.');
  if(kind==='calculator'&&!CALCULATOR_IDS.has(item))return fail('Calculadora inválida.');
  if(kind==='topic'&&!/^[0-8]$/.test(item))return fail('Tópico inválido.');
  if(kind==='lesson'&&!/^[0-8]:[0-9]{1,3}$/.test(item))return fail('Aula inválida.');
  if(!await allowMetric(env,req,session))return fail('Limite de métricas atingido.',429);
  if(kind!=='calculator'){
   const catalog=await publishedCurriculum(env,req);
   const valid=kind==='topic'
    ?catalog.topics.some(({topic})=>String(topic)===item)
    :catalog.keys.includes('t'+item.replace(':','-l'));
   if(!valid)return fail('Conteúdo indisponível.');
  }
  await ensureUsageEvents(env);
  await env.DB.prepare('INSERT INTO academy_usage_events(kind,item,session_id,occurred_at) VALUES(?,?,?,?)').bind(kind,item,session,Date.now()).run();
  return json({ok:true});
 }
 if(path==='/api/section-view'&&method==='POST'){const b=await body(req);const id=String(b?.session||''),section=String(b?.section||'');if(!SESSION_ID.test(id)||!['inicio','topicos','minha-academia','sobre','calculadoras','ferramentas'].includes(section))return fail('Dados de navegação inválidos.',400);if(!await allowMetric(env,req,id))return fail('Limite de métricas atingido.',429);await env.DB.prepare("CREATE TABLE IF NOT EXISTS academy_section_views (session_id TEXT NOT NULL,section TEXT NOT NULL,view_day TEXT NOT NULL,first_seen INTEGER NOT NULL,PRIMARY KEY(session_id,section,view_day))").run();const now=Date.now(),day=new Date(now).toISOString().slice(0,10);await env.DB.prepare('INSERT OR IGNORE INTO academy_section_views(session_id,section,view_day,first_seen) VALUES(?,?,?,?)').bind(id,section,day,now).run();return json({ok:true})}
 if(path==='/api/visit'&&method==='POST'){const b=await body(req),id=String(b?.session||'');if(!SESSION_ID.test(id))return fail('Sessão inválida.');if(!await allowMetric(env,req,id))return fail('Limite de métricas atingido.',429);await env.DB.prepare("CREATE TABLE IF NOT EXISTS academy_site_visits (session_id TEXT PRIMARY KEY,created_at INTEGER NOT NULL)").run();await env.DB.prepare('INSERT OR IGNORE INTO academy_site_visits(session_id,created_at) VALUES(?,?)').bind(id,Date.now()).run();return json({ok:true})}
 if(path==='/api/bootstrap'&&method==='POST'){
  if(!env.ADMIN_SETUP_TOKEN)return fail('Configure o segredo ADMIN_SETUP_TOKEN antes.',503);
  const b=await body(req);if(!b||b.setupToken!==env.ADMIN_SETUP_TOKEN)return fail('Token de configuração inválido.',403);
  const exists=await env.DB.prepare("SELECT id FROM users WHERE role='admin' LIMIT 1").first();if(exists)return fail('Administrador já configurado.',409);
  const name='Victor Velarian';if(typeof b.password!=='string'||b.password.length<6||b.password.length>12)return fail('Use senha de 6 a 12 caracteres.');
  const salt=token(),id=random();
  let passwordHash;
  try {
    passwordHash=await derive(b.password,salt);
  } catch(error) {
    console.error('ADMIN_BOOTSTRAP_HASH_ERROR', error?.message, error?.stack);
    return fail('Falha ao preparar a senha. Consulte os logs do Worker.',500);
  }
  try {
    await env.DB.prepare('INSERT INTO users(id,username,username_key,password_hash,salt,iterations,role) VALUES(?,?,?,?,?,?,?)')
      .bind(id,name,usernameKey(name),passwordHash,salt,iter,'admin').run();
  } catch(error) {
    console.error('ADMIN_BOOTSTRAP_DB_ERROR', error?.message, error?.cause?.message);
    const message=String(error?.message||'');
    if (/UNIQUE constraint failed|SQLITE_CONSTRAINT_UNIQUE|SQLITE_CONSTRAINT_PRIMARYKEY/i.test(message)) {
      return fail('Nome já cadastrado.',409);
    }
    return fail('Falha ao gravar administrador no banco. Consulte os logs do Worker.',500);
  }
  return json({ok:true,message:'Administrador Victor Velarian criado. Remova ADMIN_SETUP_TOKEN após configurar.'},201);
 }
 // Entrada unica: identifica o papel no servidor sem tentar autenticar duas vezes.
 if(path==='/api/auth/login'&&method==='POST'){
  const b=await body(req),name=usernameKey(b?.username),password=b?.password;
  if(!name||typeof password!=='string')return fail('Informe seu usuário e sua senha.',400);
  const ip=req.headers.get('cf-connecting-ip')||'unknown';
  if(await rateLimit(env,'unified-login:'+ip+':'+name))return fail('Muitas tentativas de acesso. Tente novamente em instantes.',429);
  const u=await env.DB.prepare('SELECT * FROM users WHERE username_key=?').bind(name).first();
  if(!u||await derive(password,u.salt,u.iterations)!==u.password_hash)return fail('Usuário ou senha inválidos.',401);
  if(u.role==='student'){await ensureStudentBlocks(env);if(await env.DB.prepare('SELECT user_id FROM student_blocks WHERE user_id=?').bind(u.id).first())return fail('Seu cadastro está bloqueado. Entre em contato com a administração.',403)}
  const session=await makeSession(env,u);await recordLastLogin(env,u);
  const cookie=u.role==='admin'?setCookie(session.t,7*86400):`av_student=${session.t}; Path=/api/student; HttpOnly; Secure; SameSite=Strict; Max-Age=${7*86400}`;
  return json({user:session.user},200,{'set-cookie':cookie});
 }
 // Contas opcionais de alunos: sessão separada do administrador.
 if(path.startsWith('/api/student/')){
  const cookie=req.headers.get('cookie')||'';
  const sessionToken=cookie.match(/(?:^|;\s*)av_student=([a-f0-9]{64})(?:;|$)/)?.[1];
  const studentCookie=(t,age)=>`av_student=${t}; Path=/api/student; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;
  await ensureStudentBlocks(env);
  const student=async()=>sessionToken?env.DB.prepare("SELECT u.id,u.username FROM sessions s JOIN users u ON u.id=s.user_id LEFT JOIN student_blocks b ON b.user_id=u.id WHERE s.id_hash=? AND s.expires_at>? AND u.role='student' AND b.user_id IS NULL").bind(await sha(sessionToken),Date.now()).first():null;
 if(path==='/api/student/tracks'&&method==='GET'){const account=await student();if(!account)return fail('Entre no painel do aluno.',401);return json(await trackPayload(env,req,account,false))}
 if(path==='/api/student/tracks/request'&&method==='POST'){const learner=await student();if(!learner)return fail('Entre no painel do aluno.',401);await ensureTracks(env);const b=await body(req),id=String(b?.trackId||'');const t=await env.DB.prepare('SELECT id FROM academy_tracks WHERE id=? AND active=1').bind(id).first();if(!t)return fail('Trilha indisponível.',404);const existing=await env.DB.prepare('SELECT status FROM academy_track_unlocks WHERE track_id=? AND user_id=?').bind(id,learner.id).first();if(existing?.status==='approved'||existing?.status==='pending')return fail('Solicitação já registrada.',409);if(existing)await env.DB.prepare("UPDATE academy_track_unlocks SET status='pending',requested_at=?,reviewed_at=NULL,reviewed_by=NULL WHERE track_id=? AND user_id=?").bind(Date.now(),id,learner.id).run();else await env.DB.prepare("INSERT INTO academy_track_unlocks(id,track_id,user_id,status,requested_at) VALUES(?,?,?,'pending',?)").bind(random(),id,learner.id,Date.now()).run();return json({ok:true,status:'pending'})}
  if(path==='/api/student/register'&&method==='POST'){
   const b=await body(req);const name=normalize(b?.username),password=b?.password;
   if(!validName(name)||typeof password!=='string'||password.length<6||password.length>128)return fail('Informe nome válido e senha de 6 a 128 caracteres.');
   const ip=req.headers.get('cf-connecting-ip')||'unknown';
   if(await rateLimit(env,'student-register:'+ip))return fail('Muitas tentativas de acesso. Tente novamente em instantes.',429);
   const id=random(),salt=token(),hash=await derive(password,salt);
   try{await env.DB.prepare("INSERT INTO users(id,username,username_key,password_hash,salt,iterations,role) VALUES(?,?,?,?,?,?,'student')").bind(id,name,usernameKey(name),hash,salt,iter).run()}
   catch(e){if(/UNIQUE|CONSTRAINT/i.test(String(e)))return fail('Nome de jogador já cadastrado.',409);throw e}
   const session=await makeSession(env,{id,username:name,role:'student'});
   await recordLastLogin(env,{id,role:'student'});
   return json({user:session.user},201,{'set-cookie':studentCookie(session.t,7*86400)});
  }
  if(path==='/api/student/login'&&method==='POST'){
   const b=await body(req),name=usernameKey(b?.username),password=b?.password,ip=req.headers.get('cf-connecting-ip')||'unknown';
   if(!name||typeof password!=='string')return fail('Usuário ou senha inválidos.',401);
   if(await rateLimit(env,'student-login:'+ip+':'+name))return fail('Muitas tentativas de acesso. Tente novamente em instantes.',429);
   const u=await env.DB.prepare("SELECT * FROM users WHERE username_key=? AND role='student'").bind(name).first();
   if(!u||await derive(password,u.salt,u.iterations)!==u.password_hash)return fail('Usuário ou senha inválidos.',401);
   if(await env.DB.prepare('SELECT user_id FROM student_blocks WHERE user_id=?').bind(u.id).first())return fail('Seu cadastro está bloqueado. Entre em contato com a administração.',403);
   const session=await makeSession(env,u);await recordLastLogin(env,u);await hubLog(env,u.id,u.username,'login','Acesso ao painel do aluno');return json({user:session.user},200,{'set-cookie':studentCookie(session.t,7*86400)});
  }
  if(path==='/api/student/me'&&method==='GET'){const me=await student();if(me)await recordLastLogin(env,{id:me.id,role:'student'});return json({user:me})}
  if(path==='/api/student/certificate-pdf'&&method==='GET'){const me=await student();if(!me)return fail('Acesso não autorizado.',401);await ensureHub(env);const cert=await env.DB.prepare("SELECT code,status,updated_at FROM academy_certificates WHERE user_id=?").bind(me.id).first();if(cert?.status!=='approved')return fail('Certificado ainda não aprovado.',403);return new Response(generatedCertificatePdf(me.username,cert.code,cert.updated_at,await certificateNameFont(env,me.username)),{headers:{'content-type':'application/pdf','cache-control':'private, no-store','content-disposition':'attachment; filename="certificado-academia-velarian.pdf"','x-content-type-options':'nosniff'}})}
  if(path==='/api/student/certificate-image'&&method==='GET'){const me=await student();if(!me)return fail('Acesso não autorizado.',401);await ensureHub(env);await ensureCertificateImages(env);const cert=await env.DB.prepare("SELECT status,code,updated_at FROM academy_certificates WHERE user_id=?").bind(me.id).first();if(cert?.status!=='approved')return fail('Certificado ainda não aprovado.',403);const img=await env.DB.prepare('SELECT mime,data FROM academy_certificate_images WHERE user_id=?').bind(me.id).first();if(!img){const svg=generatedCertificateSvg(me.username,cert.code,cert.updated_at);return new Response(svg,{headers:{'content-type':'image/svg+xml; charset=utf-8','cache-control':'private, no-store','content-disposition':'inline; filename="certificado-velarian.svg"','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; style-src 'unsafe-inline'; sandbox"}})}return new Response(img.data,{headers:{'content-type':img.mime,'cache-control':'private, no-store','content-disposition':'inline; filename="certificado-velarian.png"','x-content-type-options':'nosniff'}})}
  if(path==='/api/student/logout'&&method==='POST'){
   if(sessionToken)await env.DB.prepare('DELETE FROM sessions WHERE id_hash=?').bind(await sha(sessionToken)).run();
   return json({ok:true},200,{'set-cookie':studentCookie('',0)});
  }
  const u=await student();if(!u)return fail('Entre na sua conta para salvar o progresso.',401);
  if(path==='/api/student/academic')return academicApi(req,env,url,await student(),{});
  if(path==='/api/student/certificate-eligibility'&&method==='GET'){await env.DB.prepare('CREATE TABLE IF NOT EXISTS student_progress (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, lesson_key TEXT NOT NULL, completed_at INTEGER NOT NULL, PRIMARY KEY(user_id,lesson_key))').run();return json(await certificateEligibility(env,u.id))}
  if(path==='/api/student/hub'&&method==='GET'){await ensureHub(env);const messages=await env.DB.prepare('SELECT id,kind,body,status,reply,created_at AS createdAt FROM academy_messages WHERE user_id=? ORDER BY created_at DESC LIMIT 30').bind(u.id).all();const cert=await env.DB.prepare('SELECT code,status,created_at AS createdAt,updated_at AS updatedAt FROM academy_certificates WHERE user_id=?').bind(u.id).first();await ensureCertificateImages(env);const img=await env.DB.prepare('SELECT user_id FROM academy_certificate_images WHERE user_id=?').bind(u.id).first();return json({messages:messages.results||[],certificate:cert?{...cert,hasImage:!!img||cert.status==='approved',generated:!img&&cert.status==='approved'}:null})}
  if(path==='/api/student/hub'&&method==='POST'){
   const b=await body(req),kind=String(b?.kind||''),bodyText=String(b?.body||'').trim();
   if(!['suggestion','certificate'].includes(kind))return fail('Solicitação inválida.');
   if(kind==='suggestion'&&(bodyText.length<10||bodyText.length>1500))return fail('Escreva entre 10 e 1.500 caracteres.');
   await ensureHub(env);
   if(kind==='certificate'){
    const existing=await env.DB.prepare('SELECT id,status FROM academy_certificates WHERE user_id=?').bind(u.id).first();
    if(existing&&existing.status!=='rejected')return fail('Já existe uma solicitação de certificado: '+existing.status,409);
    const eligibility=await certificateEligibility(env,u.id);
    if(!eligibility.eligible)return fail('Conclua pelo menos '+eligibility.required+' das '+eligibility.total+' aulas disponíveis para solicitar o certificado.');
    const result=await env.DB.prepare("INSERT INTO academy_certificates(id,user_id,code,status,created_at,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET status='pending',updated_at=excluded.updated_at WHERE academy_certificates.status='rejected'").bind(random(),u.id,'AV-'+token().slice(0,12).toUpperCase(),'pending',Date.now(),Date.now()).run();
    if(!result.meta?.changes)return fail('Já existe uma solicitação de certificado em análise ou aprovada.',409);
   }else{
    const recent=await env.DB.prepare("SELECT created_at FROM academy_messages WHERE user_id=? AND kind='suggestion' ORDER BY created_at DESC LIMIT 1").bind(u.id).first();
    if(recent&&Date.now()-Number(recent.created_at)<60000)return fail('Aguarde um minuto antes de enviar outra sugestão.',429);
    await env.DB.prepare('INSERT INTO academy_messages(id,user_id,kind,body,created_at,updated_at) VALUES(?,?,?,?,?,?)').bind(random(),u.id,kind,bodyText,Date.now(),Date.now()).run();
   }
   await hubLog(env,u.id,u.username,'student_'+kind,kind);return json({ok:true},201);
  }
  if(path==='/api/student/comments'&&method==='POST'){
   const b=await body(req),comment=String(b?.body||'').trim();
   if(comment.length<3||comment.length>1000)return fail('Escreva um comentário de 3 a 1.000 caracteres.');
   await env.DB.prepare("CREATE TABLE IF NOT EXISTS site_comments (id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,body TEXT NOT NULL,created_at INTEGER NOT NULL)").run();
   const recent=await env.DB.prepare('SELECT created_at FROM site_comments WHERE user_id=? ORDER BY created_at DESC LIMIT 1').bind(u.id).first();
   if(recent&&Date.now()-Number(recent.created_at)<60000)return fail('Aguarde um minuto antes de comentar novamente.',429);
   await env.DB.prepare('INSERT INTO site_comments(id,user_id,body,created_at) VALUES(?,?,?,?)').bind(random(),u.id,comment,Date.now()).run();await hubLog(env,u.id,u.username,'comment_posted',comment.slice(0,120));
   return json({ok:true},201);
  }
  if(path==='/api/student/change-password'&&method==='POST'){
   const b=await body(req),old=b?.currentPassword,next=b?.newPassword;
   if(typeof old!=='string'||typeof next!=='string'||next.length<6||next.length>128)return fail('Use uma nova senha de 6 a 128 caracteres.');
   const account=await env.DB.prepare("SELECT password_hash,salt,iterations FROM users WHERE id=? AND role='student'").bind(u.id).first();
   if(!account||await derive(old,account.salt,account.iterations)!==account.password_hash)return fail('Senha atual incorreta.',401);
   const salt=token(),hash=await derive(next,salt);
   await env.DB.prepare("UPDATE users SET password_hash=?,salt=?,iterations=? WHERE id=? AND role='student'").bind(hash,salt,iter,u.id).run();
   return json({ok:true});
  }
  if(path==='/api/student/progress')await env.DB.prepare('CREATE TABLE IF NOT EXISTS student_progress (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, lesson_key TEXT NOT NULL, completed_at INTEGER NOT NULL, PRIMARY KEY(user_id,lesson_key))').run();
  if(path==='/api/student/progress'&&method==='GET'){
   const rows=await env.DB.prepare('SELECT lesson_key,completed_at FROM student_progress WHERE user_id=?').bind(u.id).all();
   return json({items:rows.results||[]});
  }
  if(path==='/api/student/progress'&&method==='POST'){
   const b=await body(req),key=b?.lessonKey;
   if(typeof key!=='string'||!/^t[0-8]-l(?:0|[1-9]\d?|1\d\d)$/.test(key)||typeof b.completed!=='boolean')return fail('Aula inválida.');
   if(b.completed)await env.DB.prepare('INSERT INTO student_progress(user_id,lesson_key,completed_at) VALUES(?,?,?) ON CONFLICT(user_id,lesson_key) DO NOTHING').bind(u.id,key,Date.now()).run();
   else await env.DB.prepare('DELETE FROM student_progress WHERE user_id=? AND lesson_key=?').bind(u.id,key).run();
   await hubLog(env,u.id,u.username,b.completed?'lesson_completed':'lesson_unmarked',key);
   return json({ok:true});
  }
  return fail('Rota não encontrada.',404);
 }

 if(path==='/api/login'&&method==='POST'){
  const b=await body(req);if(!b)return fail('Dados inválidos.');const name=usernameKey(b.username),ip=req.headers.get('cf-connecting-ip')||'unknown';try{if(await rateLimit(env,'login:'+ip+':'+name))return fail('Muitas tentativas de acesso. Tente novamente em instantes.',429)}catch(error){console.error('ADMIN_LOGIN_RATE_LIMIT_ERROR',error?.message);return fail('Falha no controle de tentativas de login. Consulte os logs do Worker.',500)}
  const u=await env.DB.prepare("SELECT * FROM users WHERE username_key=? AND role='admin'").bind(name).first();if(!u||typeof b.password!=='string')return fail('Usuário ou senha inválidos.',401);
  let candidate;try{candidate=await derive(b.password,u.salt,u.iterations)}catch(error){console.error('ADMIN_LOGIN_HASH_ERROR',error?.message);return fail('Erro na verificação da senha.',500)}if(candidate!==u.password_hash)return fail('Usuário ou senha inválidos.',401);
  let session;try{session=await makeSession(env,u)}catch(error){console.error('ADMIN_LOGIN_SESSION_ERROR',error?.message);return fail('Erro ao iniciar a sessão administrativa.',500)}return json({user:session.user},200, {'set-cookie':setCookie(session.t,7*86400)});
 }
 if(path==='/api/me'&&method==='GET'){const u=await current(req,env);return json({user:u?.role==='admin'?u:null})}
 if(path==='/api/logout'&&method==='POST'){const m=(req.headers.get('cookie')||'').match(/av_session=([a-f0-9]{64})/);if(m)await env.DB.prepare('DELETE FROM sessions WHERE id_hash=?').bind(await sha(m[1])).run();return json({ok:true},200,{'set-cookie':setCookie('',0)})}
 if(path==='/api/topics'&&method==='GET'){const rows=await env.DB.prepare("SELECT key,value FROM settings WHERE key LIKE 'topic:%' OR key LIKE 'topic_v2:%'").all();const items=new Map();for(const x of rows.results||[]){try{const v=JSON.parse(x.value);if(x.key.startsWith('topic_v2:'))items.set(v.index,v);else if(v.index>=1&&v.index<=7)items.set(v.index+1,{...v,index:v.index+1})}catch{}}return json({items:[...items.values()]})}
 if(path==='/api/topic-videos'&&method==='GET'){const rows=await env.DB.prepare("SELECT key,value FROM settings WHERE key LIKE 'topic_video:%'").all();return json({items:(rows.results||[]).map(x=>{try{return {topic:Number(x.key.split(':')[1]),videoUrl:JSON.parse(x.value)}}catch{return null}}).filter(Boolean)})}
 if(path==='/api/topic-order'&&method==='GET'){const row=await env.DB.prepare("SELECT value FROM settings WHERE key='topic_display_order'").first();let order=[];try{order=JSON.parse(row?.value||'[]')}catch{}return json({order:Array.isArray(order)?order:[],configured:!!row})}
 if(path==='/api/lesson-order'&&method==='GET'){const rows=await env.DB.prepare("SELECT key,value FROM settings WHERE key LIKE 'lesson_order:%' OR key LIKE 'lesson_order_v2:%'").all();const items=new Map();for(const x of rows.results||[]){try{const old=x.key.startsWith('lesson_order:');const n=Number(x.key.split(':')[1]);if(old&&n===0)continue;const topic=old?n+1:n;if(old&&items.has(topic))continue;items.set(topic,{topic,order:JSON.parse(x.value)})}catch{}}return json({items:[...items.values()]})}
 if(path==='/api/lessons'&&method==='GET')return json({items:await lessonOverrides(env)});
 if(path==='/api/catalog'&&method==='GET'){const rows=await env.DB.prepare("SELECT key,value FROM settings WHERE key LIKE 'catalog:%'").all();return json({items:(rows.results||[]).map(reviseFaq)})}
 if(path==='/api/public'&&method==='GET'){const s=await env.DB.prepare('SELECT key,value FROM settings').all();const c=await env.DB.prepare("SELECT id,kind,title,summary,body,video_url AS videoUrl,image_url AS imageUrl FROM content WHERE status='published' ORDER BY updated_at DESC").all();return json({settings:Object.fromEntries((s.results||[]).filter(x=>PUBLIC_SETTING_KEYS.has(x.key)).map(x=>[x.key,x.value])),content:(c.results||[]).map(x=>{const m=(s.results||[]).find(z=>z.key==='content_meta:'+x.id);let meta={};try{meta=JSON.parse(m?.value||'{}')}catch{}return {...x,...meta}})})}
 if(path==='/api/academy/notices'&&method==='GET'){await ensureHub(env);const rows=await env.DB.prepare('SELECT id,title,body,created_at AS createdAt FROM academy_notices WHERE active=1 ORDER BY created_at DESC LIMIT 10').all();return json({items:rows.results||[]})}
 if(path==='/api/academy/certificate'&&method==='GET'){await ensureHub(env);const code=String(url.searchParams.get('code')||'').trim().toUpperCase();if(!/^[A-Z0-9-]{8,36}$/.test(code))return fail('Código inválido.',400);const row=await env.DB.prepare("SELECT c.code,c.status,u.username FROM academy_certificates c JOIN users u ON u.id=c.user_id WHERE c.code=? AND c.status='approved'").bind(code).first();return json({valid:!!row,certificate:row||null})}
 if(path==='/api/comments'&&method==='GET'){
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS site_comments (id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,body TEXT NOT NULL,created_at INTEGER NOT NULL)").run();
  const rows=await env.DB.prepare("SELECT c.id,c.body,c.created_at AS createdAt,u.username FROM site_comments c JOIN users u ON u.id=c.user_id ORDER BY c.created_at DESC LIMIT 100").all();
  const count=await env.DB.prepare('SELECT COUNT(*) AS total FROM site_comments').first();
  return json({items:rows.results||[],total:Number(count?.total||0)});
 }
 if(path==='/api/comments'&&method==='POST'){
  const b=await body(req),comment=String(b?.body||'').trim();
  if(comment.length<3||comment.length>1000)return fail('Escreva um comentário de 3 a 1.000 caracteres.');
  const user=await current(req,env);
  let author=user;
  if(!author){
   const cookie=req.headers.get('cookie')||'',t=cookie.match(/(?:^|;\s*)av_student=([a-f0-9]{64})(?:;|$)/)?.[1];
   if(t){await ensureStudentBlocks(env);author=await env.DB.prepare("SELECT u.id,u.username,u.role FROM sessions s JOIN users u ON u.id=s.user_id LEFT JOIN student_blocks b ON b.user_id=u.id WHERE s.id_hash=? AND s.expires_at>? AND b.user_id IS NULL").bind(await sha(t),Date.now()).first()}
  }
  if(!author)return fail('Entre na sua conta para comentar.',401);
  const recent=await env.DB.prepare('SELECT created_at FROM site_comments WHERE user_id=? ORDER BY created_at DESC LIMIT 1').bind(author.id).first().catch(()=>null);
  if(recent&&Date.now()-recent.created_at<60000)return fail('Aguarde um minuto antes de comentar novamente.',429);
  await env.DB.prepare('INSERT INTO site_comments(id,user_id,body,created_at) VALUES(?,?,?,?)').bind(random(),author.id,comment,Date.now()).run();
  return json({ok:true},201);
 }
 const user=await current(req,env);if(!user||user.role!=='admin')return fail('Acesso restrito ao administrador.',403);
 const permissions=await adminPermissions(env,user);
 if(path==='/api/admin/academic'||path.startsWith('/api/admin/academic/'))return academicApi(req,env,url,user,permissions);
 if(path==='/api/admin/sponsor-plans'&&method==='PUT'){if(!permissions.settings)return fail('Sem permissão.',403);const b=await body(req),plans={};for(const tier of Object.keys(SPONSOR_DEFAULT_PLANS)){const price=Number(b?.[tier]?.price),days=Number(b?.[tier]?.days);if(!Number.isFinite(price)||price<0||price>1000000||!Number.isInteger(days)||days<1||days>365)return fail('Informe preços válidos e vigência de 1 a 365 dias.',400);plans[tier]={price,days}}await env.DB.prepare("INSERT INTO settings(key,value) VALUES('sponsor_plans',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(JSON.stringify(plans)).run();return json({plans})}
 if(path==='/api/admin/sponsors'&&method==='GET'){if(!permissions.settings)return fail('Sem permissão.',403);return json({items:await readSponsors(env,true)})}
 if(path==='/api/admin/sponsors'&&method==='POST'){if(!permissions.settings)return fail('Sem permissão.',403);await ensureSponsors(env);const b=await body(req),name=String(b?.name||'').trim(),tier=String(b?.tier||''),imageUrl=sponsorSafeUrl(b?.imageUrl,true),targetUrl=sponsorSafeUrl(b?.targetUrl),startsAt=Number(b?.startsAt),id=String(b?.id||'');if(name.length<2||name.length>100||!['apoiador','patrocinador','master'].includes(tier)||!Number.isSafeInteger(startsAt)||startsAt<1700000000000||startsAt>4102444800000||String(b?.imageUrl||'').trim()!==imageUrl||String(b?.targetUrl||'').trim()!==targetUrl||!imageUrl||(tier!=='apoiador'&&!targetUrl))return fail('Dados inválidos: informe nome, imagem interna /media/ ou URL HTTPS e link HTTPS para os planos com link.');const plans=await sponsorPlans(env);const duration=plans[tier].days;const endsAt=startsAt+duration*86400000;if(id){const old=await env.DB.prepare('SELECT id FROM academy_sponsors WHERE id=?').bind(id).first();if(!old)return fail('Patrocinador não encontrado.',404);await env.DB.prepare('UPDATE academy_sponsors SET name=?,tier=?,image_url=?,target_url=?,starts_at=?,ends_at=? WHERE id=?').bind(name,tier,imageUrl,targetUrl,startsAt,endsAt,id).run()}else await env.DB.prepare('INSERT INTO academy_sponsors(id,name,tier,image_url,target_url,starts_at,ends_at,created_at) VALUES(?,?,?,?,?,?,?,?)').bind(random(),name,tier,imageUrl,targetUrl,startsAt,endsAt,Date.now()).run();return json({ok:true})}
 if((path==='/api/admin/sponsors/delete'&&method==='POST')||
    (path==='/api/admin/sponsors'&&method==='DELETE')){
  if(!permissions.settings)return fail('Sem permissão.',403);
  const b=await body(req),id=String(b?.id||'');
  if(!/^[a-zA-Z0-9-]{1,64}$/.test(id))return fail('Identificador inválido.');
  if((await readSponsors(env,true)).some(item=>item.id===id)){
   await env.DB.prepare('INSERT OR IGNORE INTO settings(key,value) VALUES(?,?)')
    .bind('sponsor_archived:'+id,String(Date.now())).run();
  }
  return json({ok:true});
 }
 if(path==='/api/admin/tracks'&&method==='GET'){if(!permissions.content)return fail('Sem permissão.',403);const data=await trackPayload(env,req,null,true);const pending=await env.DB.prepare("SELECT x.id,x.track_id,x.user_id,x.status,x.requested_at,u.username,t.title FROM academy_track_unlocks x JOIN users u ON u.id=x.user_id JOIN academy_tracks t ON t.id=x.track_id ORDER BY x.requested_at DESC LIMIT 150").all();return json({...data,requests:pending.results||[]})}
 if(path==='/api/admin/tracks'&&method==='POST'){if(!permissions.content)return fail('Sem permissão.',403);await ensureTracks(env);const b=await body(req),id=String(b?.id||''),title=String(b?.title||'').trim(),description=String(b?.description||'').trim(),fee=Number(b?.fee),active=b?.active===true;const catalog=await publishedCurriculum(env,req),valid=new Set(catalog.keys);const keys=[...new Set(Array.isArray(b?.lessonKeys)?b.lessonKeys:[])];if(title.length<3||title.length>120||description.length>600||!Number.isSafeInteger(fee)||fee<0||fee>1000000000||keys.length>150||keys.some(k=>!valid.has(k)))return fail('Dados inválidos. Selecione aulas publicadas e um valor válido.');if(id){const old=await env.DB.prepare('SELECT id FROM academy_tracks WHERE id=?').bind(id).first();if(!old)return fail('Trilha não encontrada.',404);await env.DB.prepare('UPDATE academy_tracks SET title=?,description=?,fee=?,lesson_keys=?,active=?,updated_at=? WHERE id=?').bind(title,description,fee,JSON.stringify(keys),active?1:0,Date.now(),id).run()}else await env.DB.prepare('INSERT INTO academy_tracks(id,title,description,fee,lesson_keys,active,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)').bind(random(),title,description,fee,JSON.stringify(keys),active?1:0,Date.now(),Date.now()).run();return json({ok:true})}
 if(path==='/api/admin/tracks/review'&&method==='POST'){if(!permissions.students)return fail('Sem permissão para alunos.',403);await ensureTracks(env);const b=await body(req),id=String(b?.id||''),status=String(b?.status||'');if(!['approved','rejected'].includes(status))return fail('Decisão inválida.');const row=await env.DB.prepare("SELECT id FROM academy_track_unlocks WHERE id=? AND status='pending'").bind(id).first();if(!row)return fail('Solicitação pendente não encontrada.',404);await env.DB.prepare("UPDATE academy_track_unlocks SET status=?,reviewed_at=?,reviewed_by=? WHERE id=? AND status='pending'").bind(status,Date.now(),user.id,id).run();return json({ok:true})}
 if(path==='/api/admin/hub-action'&&method==='POST'){const action=await body(req.clone());const actionPermission=action?.kind==='certificate'?'certificates':action?.kind==='notice'||action?.kind==='notice-toggle'?'notices':action?.kind==='suggestion'?'suggestions':null;if(!actionPermission)return fail('Operação administrativa inválida.',400);if(actionPermission&&!permissions[actionPermission])return fail('Sua conta não possui permissão para esta operação.',403)}
 const requiredPermission=permissionFor(path,method);
 if(requiredPermission&&!permissions[requiredPermission])return fail('Sua conta não possui permissão para esta operação.',403);

 if(path==='/api/admin/administrators'&&method==='GET'){if(!adminOwner(user))return fail('Acesso exclusivo do administrador principal.',403);const rows=await env.DB.prepare("SELECT id,username FROM users WHERE role='admin' ORDER BY username").all();const items=await Promise.all((rows.results||[]).map(async u=>({...u,permissions:await adminPermissions(env,u),owner:adminOwner(u)})));return json({items,permissionKeys:ADMIN_PERMISSION_KEYS})}
 if(path==='/api/admin/administrators'&&method==='POST'){if(usernameKey(user.username)!==usernameKey('Victor Velarian'))return fail('Somente o administrador principal pode gerenciar administradores.',403);const b=await body(req);const name=normalize(b?.username),password=b?.password;if(!validName(name)||typeof password!=='string'||password.length<6||password.length>128)return fail('Informe nome válido e senha de 6 a 128 caracteres.');if(await env.DB.prepare('SELECT id FROM users WHERE username_key=?').bind(usernameKey(name)).first())return fail('Nome de usuário já cadastrado.',409);const salt=token(),hash=await derive(password,salt);try{await env.DB.prepare("INSERT INTO users(id,username,username_key,password_hash,salt,iterations,role) VALUES(?,?,?,?,?,?,'admin')").bind(random(),name,usernameKey(name),hash,salt,iter).run()}catch(e){if(/UNIQUE|CONSTRAINT/i.test(String(e.message)))return fail('Nome já cadastrado.',409);throw e}await hubLog(env,user.id,user.username,'admin_created',name);return json({ok:true},201)}
 if(path.startsWith('/api/admin/administrators/')&&method==='PUT'){if(!adminOwner(user))return fail('Acesso exclusivo do administrador principal.',403);const id=path.split('/').pop();const target=await env.DB.prepare("SELECT id,username FROM users WHERE id=? AND role='admin'").bind(id).first();if(!target)return fail('Administrador não encontrado.',404);if(adminOwner(target))return fail('Não é permitido restringir o administrador principal.',403);const b=await body(req);if(!b||typeof b.permissions!=='object'||!b.permissions||Array.isArray(b.permissions)||Object.keys(b.permissions).some(k=>!ADMIN_PERMISSION_KEYS.includes(k))||Object.values(b.permissions).some(v=>typeof v!=='boolean'))return fail('Permissões inválidas.',400);await env.DB.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').bind('admin_permissions:'+id,JSON.stringify(Object.fromEntries(ADMIN_PERMISSION_KEYS.map(k=>[k,b.permissions[k]===true])))).run();await hubLog(env,user.id,user.username,'admin_permissions_updated',target.username);return json({ok:true,permissions:b.permissions})}
 if(path.startsWith('/api/admin/administrators/')&&method==='DELETE'){if(usernameKey(user.username)!==usernameKey('Victor Velarian'))return fail('Somente o administrador principal pode gerenciar administradores.',403);const id=path.split('/').pop();if(!/^[a-f0-9-]{36}$/.test(id))return fail('Identificador inválido.');const target=await env.DB.prepare("SELECT username FROM users WHERE id=? AND role='admin'").bind(id).first();if(!target)return fail('Administrador não encontrado.',404);if(usernameKey(target.username)===usernameKey('Victor Velarian')||id===user.id)return fail('Não é permitido remover o administrador principal.',403);await env.DB.batch([env.DB.prepare('DELETE FROM sessions WHERE user_id=?').bind(id),env.DB.prepare("DELETE FROM users WHERE id=? AND role='admin'").bind(id)]);await hubLog(env,user.id,user.username,'admin_removed',target.username);return json({ok:true})}
 if(path==='/api/admin/certificate-template'&&method==='GET'){await env.DB.prepare("CREATE TABLE IF NOT EXISTS academy_certificate_template (id INTEGER PRIMARY KEY CHECK(id=1), mime TEXT NOT NULL, data BLOB NOT NULL, filename TEXT NOT NULL, updated_at INTEGER NOT NULL)").run();const item=await env.DB.prepare('SELECT filename,updated_at FROM academy_certificate_template WHERE id=1').first();return json({template:item||null})}
 if(path==='/api/admin/certificate-template'&&method==='POST'){const form=await req.formData(),file=form.get('file');if(!(file instanceof File)||file.type!=='application/pdf'||file.size<1||file.size>5*1024*1024)return fail('Selecione um PDF de até 5 MB.');const bytes=await file.arrayBuffer();if(new TextDecoder().decode(bytes.slice(0,5))!=='%PDF-')return fail('O arquivo não parece ser um PDF válido.');await env.DB.prepare("CREATE TABLE IF NOT EXISTS academy_certificate_template (id INTEGER PRIMARY KEY CHECK(id=1), mime TEXT NOT NULL, data BLOB NOT NULL, filename TEXT NOT NULL, updated_at INTEGER NOT NULL)").run();await env.DB.prepare('INSERT INTO academy_certificate_template(id,mime,data,filename,updated_at) VALUES(1,?,?,?,?) ON CONFLICT(id) DO UPDATE SET mime=excluded.mime,data=excluded.data,filename=excluded.filename,updated_at=excluded.updated_at').bind('application/pdf',bytes,String(file.name).slice(0,120),Date.now()).run();return json({ok:true})}
 if(path==='/api/admin/certificate-template/download'&&method==='GET'){await env.DB.prepare("CREATE TABLE IF NOT EXISTS academy_certificate_template (id INTEGER PRIMARY KEY CHECK(id=1), mime TEXT NOT NULL, data BLOB NOT NULL, filename TEXT NOT NULL, updated_at INTEGER NOT NULL)").run();const item=await env.DB.prepare('SELECT data FROM academy_certificate_template WHERE id=1').first();if(!item)return fail('Nenhum modelo cadastrado.',404);return new Response(item.data,{headers:{'content-type':'application/pdf','content-disposition':'attachment; filename="modelo-certificado-velarian.pdf"','cache-control':'private, no-store','x-content-type-options':'nosniff'}})}
 if(path==='/api/admin/certificate-image'&&method==='POST'){await ensureHub(env);await ensureCertificateImages(env);const form=await req.formData();const studentId=String(form.get('studentId')||'');const file=form.get('image');if(!(file instanceof File)||!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>3*1024*1024||file.size<1)return fail('Envie uma imagem PNG, JPG ou WebP de até 3 MB.');const cert=await env.DB.prepare('SELECT status FROM academy_certificates WHERE user_id=?').bind(studentId).first();if(!cert||cert.status!=='approved')return fail('Aprove o certificado do aluno antes de enviar a imagem.',409);await env.DB.prepare('INSERT INTO academy_certificate_images(user_id,mime,data,updated_at) VALUES(?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET mime=excluded.mime,data=excluded.data,updated_at=excluded.updated_at').bind(studentId,file.type,await file.arrayBuffer(),Date.now()).run();await hubLog(env,studentId,user.username,'certificate_image_uploaded','Certificado enviado ao painel do aluno');return json({ok:true})}
 if(path==='/api/admin/hub'&&method==='GET'){
  if(!['reports','students','certificates','suggestions','notices'].some(k=>permissions[k]))return fail('Sem permissão para consultar o painel.',403);
  await ensureHub(env);
  const messages=await env.DB.prepare("SELECT m.id,m.user_id AS userId,u.username,m.kind,m.body,m.status,m.reply,m.created_at AS createdAt FROM academy_messages m JOIN users u ON u.id=m.user_id ORDER BY m.created_at DESC LIMIT 200").all();const students=await env.DB.prepare("SELECT username,created_at AS createdAt FROM users WHERE role='student' ORDER BY created_at DESC LIMIT 500").all();
  const certs=await env.DB.prepare("SELECT c.id,c.user_id AS userId,u.username,c.code,c.status,c.created_at AS createdAt FROM academy_certificates c JOIN users u ON u.id=c.user_id ORDER BY c.created_at DESC LIMIT 200").all();
  const notices=await env.DB.prepare('SELECT id,title,body,active,created_at AS createdAt FROM academy_notices ORDER BY created_at DESC LIMIT 40').all();
  const events=await env.DB.prepare('SELECT actor,action,detail,created_at AS createdAt FROM academy_events ORDER BY created_at DESC LIMIT 100').all();
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS academy_site_visits (session_id TEXT PRIMARY KEY,created_at INTEGER NOT NULL)").run();const visits=await env.DB.prepare('SELECT COUNT(*) AS total FROM academy_site_visits').first();const finances=await env.DB.prepare("SELECT key,value FROM settings WHERE key IN ('financeDonations','financeCertificates','financeSales')").all();return json({messages:permissions.suggestions?messages.results||[]:[],certificates:permissions.certificates?certs.results||[]:[],notices:permissions.notices?notices.results||[]:[],events:permissions.reports?events.results||[]:[],students:permissions.students?students.results||[]:[],siteVisits:permissions.reports?visits?.total||0:0,finances:permissions.reports?Object.fromEntries((finances.results||[]).map(x=>[x.key,x.value])):{}});
 }
 if(path==='/api/admin/hub-action'&&method==='POST'){
  const b=await body(req),kind=String(b?.kind||''),id=String(b?.id||'');
  await ensureHub(env);
  if(kind==='notice'){
   const title=String(b?.title||'').trim(),bodyText=String(b?.body||'').trim();
   if(title.length<3||title.length>120||bodyText.length<3||bodyText.length>1000)return fail('Título ou aviso inválido.');
   await env.DB.prepare('INSERT INTO academy_notices(id,title,body,created_at,active) VALUES(?,?,?,?,1)').bind(random(),title,bodyText,Date.now()).run();
  }else if(kind==='notice-toggle'){
   await env.DB.prepare('UPDATE academy_notices SET active=CASE WHEN active=1 THEN 0 ELSE 1 END WHERE id=?').bind(id).run();
  }else if(kind==='suggestion'){
   if(!['resolved','rejected','pending'].includes(b?.status))return fail('Status inválido.');
   await env.DB.prepare("UPDATE academy_messages SET status=?,reply=?,updated_at=? WHERE id=? AND kind='suggestion'").bind(b.status,String(b.reply||'').slice(0,1500),Date.now(),id).run();
  }else if(kind==='certificate'){
   if(!['approved','rejected','pending'].includes(b?.status))return fail('Status inválido.');
   const target=await env.DB.prepare('SELECT user_id FROM academy_certificates WHERE id=?').bind(id).first();if(!target)return fail('Solicitação não encontrada.',404);
   if(b.status==='approved'){if(b.levelVerified!==true||b.skillsVerified!==true||b.feeVerified!==true)return fail('Confirme nível 50, habilidades 100 e taxa de emissão antes de aprovar.',400);const eligibility=await certificateEligibility(env,target.user_id);if(!eligibility.eligible)return fail('Aluno não atende ao requisito de 80% das aulas disponíveis.',409)}
   await env.DB.prepare('UPDATE academy_certificates SET status=?,updated_at=? WHERE id=?').bind(b.status,Date.now(),id).run();
  }else return fail('Ação inválida.');
  await hubLog(env,null,user.username,'admin_'+kind,id||String(b.title||''));if(kind==='certificate'&&b.status==='approved')await hubLog(env,null,user.username,'certificate_requirements_verified','Nível 50, habilidades 100 e taxa de emissão conferidos para '+id);return json({ok:true});
 }
 if(path==='/api/admin/student-profile'&&method==='GET'){
  const id=String(url.searchParams.get('id')||'');const u=await env.DB.prepare("SELECT id,username,created_at AS createdAt FROM users WHERE id=? AND role='student'").bind(id).first();if(!u)return fail('Aluno não encontrado.',404);
  await ensureHub(env);
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS site_comments (id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,body TEXT NOT NULL,created_at INTEGER NOT NULL)").run();const comments=await env.DB.prepare('SELECT id,body,created_at AS createdAt FROM site_comments WHERE user_id=? ORDER BY created_at DESC LIMIT 30').bind(id).all();
  const events=await env.DB.prepare('SELECT action,detail,created_at AS createdAt FROM academy_events WHERE user_id=? ORDER BY created_at DESC LIMIT 40').bind(id).all();
  const certificate=await env.DB.prepare('SELECT id,code,status,created_at AS createdAt,updated_at AS updatedAt FROM academy_certificates WHERE user_id=?').bind(id).first();
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS student_last_login (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,logged_at INTEGER NOT NULL)").run();const login=await env.DB.prepare('SELECT logged_at AS lastLoginAt FROM student_last_login WHERE user_id=?').bind(id).first();const activity=await env.DB.prepare('SELECT MAX(completed_at) AS lastLesson FROM student_progress WHERE user_id=?').bind(id).first();
  return json({student:u,comments:comments.results||[],events:events.results||[],certificate:certificate||null,lastLesson:activity?.lastLesson||null,lastLoginAt:login?.lastLoginAt||null});
 }
 if(path==='/api/admin/statistics'&&method==='GET'){
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS student_progress (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, lesson_key TEXT NOT NULL, completed_at INTEGER NOT NULL, PRIMARY KEY(user_id,lesson_key))').run();
  await ensureHub(env);
  const certificates=await env.DB.prepare("SELECT COUNT(*) AS issued FROM academy_certificates WHERE status='approved'").first();
  const overview=await env.DB.prepare("SELECT COUNT(*) AS students, SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) AS new30d FROM users WHERE role='student'").bind(Date.now()-30*86400000).first();
  const progress=await env.DB.prepare("SELECT COUNT(*) AS completions, COUNT(DISTINCT user_id) AS learners, SUM(CASE WHEN completed_at >= ? THEN 1 ELSE 0 END) AS completions30d FROM student_progress").bind(Date.now()-30*86400000).first();
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS student_last_login (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,logged_at INTEGER NOT NULL)").run();
  const activity=await env.DB.prepare("SELECT COUNT(*) AS active30d FROM student_last_login l JOIN users u ON u.id=l.user_id WHERE u.role='student' AND l.logged_at >= ?").bind(Date.now()-30*86400000).first();
  const lessons=await env.DB.prepare("SELECT lesson_key AS lessonKey, COUNT(*) AS completions FROM student_progress GROUP BY lesson_key ORDER BY completions DESC,lesson_key ASC LIMIT 10").all();
  const studentTotals=await env.DB.prepare("SELECT u.id,COUNT(p.lesson_key) AS completed FROM users u LEFT JOIN student_progress p ON p.user_id=u.id WHERE u.role='student' GROUP BY u.id").all();
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS academy_site_visits (session_id TEXT PRIMARY KEY,created_at INTEGER NOT NULL)").run();
  const visits=await env.DB.prepare("SELECT COUNT(*) AS total, SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) AS last7d, SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) AS last30d FROM academy_site_visits").bind(Date.now()-7*86400000,Date.now()-30*86400000).first();

  await env.DB.prepare("CREATE TABLE IF NOT EXISTS academy_section_views (session_id TEXT NOT NULL,section TEXT NOT NULL,view_day TEXT NOT NULL,first_seen INTEGER NOT NULL,PRIMARY KEY(session_id,section,view_day))").run();
  const sectionRows=await env.DB.prepare('SELECT section,COUNT(*) AS total,SUM(CASE WHEN first_seen>=? THEN 1 ELSE 0 END) AS last7d,SUM(CASE WHEN first_seen>=? THEN 1 ELSE 0 END) AS last30d FROM academy_section_views GROUP BY section ORDER BY last30d DESC,section ASC').bind(Date.now()-7*86400000,Date.now()-30*86400000).all();
  return json({calculatorCount:CALCULATOR_IDS.size,issuedCertificates:Number(certificates?.issued||0),students:Number(overview?.students||0),new30d:Number(overview?.new30d||0),learners:Number(progress?.learners||0),active30d:Number(activity?.active30d||0),completions:Number(progress?.completions||0),completions30d:Number(progress?.completions30d||0),sections:(sectionRows.results||[]).map(x=>({section:x.section,total:Number(x.total||0),last7d:Number(x.last7d||0),last30d:Number(x.last30d||0)})),visits:{total:Number(visits?.total||0),last7d:Number(visits?.last7d||0),last30d:Number(visits?.last30d||0)},topLessons:lessons.results||[],studentTotals:(studentTotals.results||[]).map(x=>Number(x.completed||0))});
 }
 if(path==='/api/admin/engagement'&&method==='GET'){
  if(!permissions.reports&&!permissions.settings)return fail('Sem permissão para relatórios.',403);
  const period=url.searchParams.get('period')||'monthly';
  const days=new Map([['daily',1],['weekly',7],['monthly',30],['yearly',365]]).get(period);
  if(!days)return fail('Período inválido.',400);
  const now=Date.now(),span=days*86400000,start=now-span,previous=start-span;
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS academy_site_visits (session_id TEXT PRIMARY KEY,created_at INTEGER NOT NULL)").run();
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS academy_section_views (session_id TEXT NOT NULL,section TEXT NOT NULL,view_day TEXT NOT NULL,first_seen INTEGER NOT NULL,PRIMARY KEY(session_id,section,view_day))").run();
  await ensureUsageEvents(env);
  const visits=await env.DB.prepare("SELECT SUM(CASE WHEN created_at>=? THEN 1 ELSE 0 END) AS current,SUM(CASE WHEN created_at>=? AND created_at<? THEN 1 ELSE 0 END) AS previous FROM academy_site_visits WHERE created_at>=?").bind(start,previous,start,previous).first();
  const sectionRows=await env.DB.prepare("SELECT section,COUNT(*) AS views,COUNT(DISTINCT session_id) AS sessions FROM academy_section_views WHERE first_seen>=? GROUP BY section ORDER BY views DESC").bind(start).all();
  const usageRows=await env.DB.prepare("SELECT kind,item,COUNT(*) AS actions,COUNT(DISTINCT session_id) AS sessions FROM academy_usage_events WHERE occurred_at>=? GROUP BY kind,item ORDER BY actions DESC").bind(start).all();
  const usagePrevious=await env.DB.prepare("SELECT kind,item,COUNT(*) AS actions FROM academy_usage_events WHERE occurred_at>=? AND occurred_at<? GROUP BY kind,item").bind(previous,start).all();
  const dailyVisits=await env.DB.prepare("SELECT strftime('%Y-%m-%d',created_at/1000,'unixepoch') AS day,COUNT(*) AS count FROM academy_site_visits WHERE created_at>=? GROUP BY day ORDER BY day ASC").bind(start).all();
  const dailyUsage=await env.DB.prepare("SELECT strftime('%Y-%m-%d',occurred_at/1000,'unixepoch') AS day,kind,COUNT(*) AS count FROM academy_usage_events WHERE occurred_at>=? GROUP BY day,kind ORDER BY day ASC").bind(start).all();
  const prev=new Map((usagePrevious.results||[]).map(x=>[x.kind+':'+x.item,Number(x.actions||0)]));
  return json({period,days,from:new Date(start).toISOString(),to:new Date(now).toISOString(),visits:{current:Number(visits?.current||0),previous:Number(visits?.previous||0)},sections:(sectionRows.results||[]).map(x=>({section:x.section,views:Number(x.views||0),sessions:Number(x.sessions||0)})),usage:(usageRows.results||[]).map(x=>({kind:x.kind,item:x.item,actions:Number(x.actions||0),sessions:Number(x.sessions||0),previous:prev.get(x.kind+':'+x.item)||0})),dailyVisits:(dailyVisits.results||[]).map(x=>({day:x.day,count:Number(x.count||0)})),dailyUsage:(dailyUsage.results||[]).map(x=>({day:x.day,kind:x.kind,count:Number(x.count||0)}))});
 }
 if(path==='/api/admin/students'&&method==='GET'){
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS student_last_login (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,logged_at INTEGER NOT NULL)").run();
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS student_progress (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, lesson_key TEXT NOT NULL, completed_at INTEGER NOT NULL, PRIMARY KEY(user_id,lesson_key))').run();
  await ensureStudentBlocks(env);
  const students=await env.DB.prepare("SELECT u.id,u.username,u.created_at AS createdAt,CASE WHEN b.user_id IS NOT NULL THEN 1 ELSE 0 END AS blocked,COUNT(p.lesson_key) AS completedLessons,MAX(p.completed_at) AS lastProgressAt,MAX(l.logged_at) AS lastLoginAt FROM users u LEFT JOIN student_progress p ON p.user_id=u.id LEFT JOIN student_blocks b ON b.user_id=u.id LEFT JOIN student_last_login l ON l.user_id=u.id WHERE u.role='student' GROUP BY u.id,u.username,u.created_at,b.user_id ORDER BY u.created_at DESC LIMIT 500").all();
  const count=await env.DB.prepare("SELECT COUNT(*) AS total FROM users WHERE role='student'").first();
  return json({total:count?.total||0,items:students.results||[]});
 }
 if(path==='/api/admin/student-detail'&&method==='GET'){
  const id=url.searchParams.get('id')||'';
  const u=await env.DB.prepare("SELECT id,username,created_at AS createdAt FROM users WHERE id=? AND role='student'").bind(id).first();
  if(!u)return fail('Aluno não encontrado.',404);
  await env.DB.prepare('CREATE TABLE IF NOT EXISTS student_progress (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, lesson_key TEXT NOT NULL, completed_at INTEGER NOT NULL, PRIMARY KEY(user_id,lesson_key))').run();
  const p=await env.DB.prepare('SELECT lesson_key AS lessonKey,completed_at AS completedAt FROM student_progress WHERE user_id=? ORDER BY completed_at DESC').bind(id).all();
  return json({student:u,progress:p.results||[]});
 }
 if(path==='/api/admin/comment-delete'&&method==='POST'){
  const b=await body(req),id=String(b?.id||'');
  if(!b||b.confirm!==true||!/^[a-f0-9-]{36}$/.test(id))return fail('Confirme a exclusão do comentário.');
  const result=await env.DB.prepare('DELETE FROM site_comments WHERE id=?').bind(id).run();
  return json({ok:true,deleted:result.meta?.changes||0});
 }
 if(path==='/api/admin/student-block'&&method==='POST'){
  const b=await body(req),id=String(b?.id||'');
  if(!b||b.confirm!==true||typeof b.blocked!=='boolean')return fail('Confirme a alteração de acesso.');
  const u=await env.DB.prepare("SELECT id,username FROM users WHERE id=? AND role='student'").bind(id).first();
  if(!u)return fail('Aluno não encontrado.',404);
  await ensureStudentBlocks(env);
  if(b.blocked){await env.DB.batch([env.DB.prepare('INSERT INTO student_blocks(user_id,blocked_at) VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET blocked_at=excluded.blocked_at').bind(id,Date.now()),env.DB.prepare('DELETE FROM sessions WHERE user_id=?').bind(id)])}
  else await env.DB.prepare('DELETE FROM student_blocks WHERE user_id=?').bind(id).run();
  await hubLog(env,id,user.username,b.blocked?'student_blocked':'student_unblocked',u.username);return json({ok:true,blocked:b.blocked,username:u.username});
 }
 if(path==='/api/admin/student-delete'&&method==='POST'){
  const b=await body(req),id=String(b?.id||'');
  if(!b||b.confirm!==true||typeof b.username!=='string')return fail('Confirme a exclusão informando o nome do aluno.');
  const u=await env.DB.prepare("SELECT id,username FROM users WHERE id=? AND role='student'").bind(id).first();
  if(!u)return fail('Aluno não encontrado.',404);
  if(b.username!==u.username)return fail('Nome de confirmação incorreto.');
  await env.DB.prepare('DELETE FROM sessions WHERE user_id=?').bind(id).run();
  await env.DB.prepare('DELETE FROM student_progress WHERE user_id=?').bind(id).run();
  const tables=await env.DB.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('student_notes','student_suggestions','student_blocks','site_comments')").all();
  for(const table of tables.results||[])await env.DB.prepare('DELETE FROM '+table.name+' WHERE user_id=?').bind(id).run();
  await ensureHub(env);for(const table of ['academy_messages','academy_certificates','academy_events'])await env.DB.prepare('DELETE FROM '+table+' WHERE user_id=?').bind(id).run();
  await env.DB.prepare("DELETE FROM users WHERE id=? AND role='student'").bind(id).run();
  await hubLog(env,null,user.username,'student_deleted',u.username);
  return json({ok:true,username:u.username});
 }
 if(path==='/api/admin/student-reset'&&method==='POST'){
  const b=await body(req),id=String(b?.id||'');
  if(!b||b.confirm!==true)return fail('Confirme a redefinição da senha.');
  const u=await env.DB.prepare("SELECT id,username FROM users WHERE id=? AND role='student'").bind(id).first();
  if(!u)return fail('Aluno não encontrado.',404);
  const temporaryPassword=token().slice(0,16),salt=token(),hash=await derive(temporaryPassword,salt);
  await env.DB.batch([
   env.DB.prepare('UPDATE users SET password_hash=?,salt=?,iterations=? WHERE id=? AND role=\'student\'').bind(hash,salt,iter,id),
   env.DB.prepare('DELETE FROM sessions WHERE user_id=?').bind(id)
  ]);
  return json({ok:true,username:u.username,temporaryPassword,message:'Senha temporária gerada. Envie apenas ao titular após verificar sua identidade.'});
 }
 if(path==='/api/admin/all'&&method==='GET'){
  if(!ADMIN_PERMISSION_KEYS.some(key=>permissions[key]))return fail('Sem permissão para consultar o painel.',403);
  // Keep the response shape used by the panel while omitting unauthorized resources.
  const settingsRows=permissions.settings||permissions.reports||permissions.content
   ?(await env.DB.prepare('SELECT key,value FROM settings').all()).results||[]:[];
  const settings=Object.fromEntries(settingsRows.filter(x=>
   (permissions.settings&&PUBLIC_SETTING_KEYS.has(x.key))||
   (permissions.reports&&FINANCIAL_SETTING_KEYS.has(x.key))
  ).map(x=>[x.key,x.value]));
  const content=permissions.content?(await env.DB.prepare('SELECT * FROM content ORDER BY updated_at DESC').all()).results||[]:[];
  const media=permissions.media?(await env.DB.prepare('SELECT id,mime,created_at FROM media ORDER BY created_at DESC LIMIT 100').all()).results||[]:[];
  return json({settings,content:content.map(x=>{const row=settingsRows.find(z=>z.key==='content_meta:'+x.id);let meta={};try{meta=JSON.parse(row?.value||'{}')}catch{}return {...x,...meta}}),media});
 }
 if(path==='/api/admin/history'&&method==='GET'){const rows=await env.DB.prepare("SELECT value FROM settings WHERE key LIKE 'history:%' LIMIT 200").all();return json({items:(rows.results||[]).map(x=>JSON.parse(x.value))})}
 if(path==='/api/admin/topic'&&method==='POST'){const b=await body(req);const index=Number(b?.index);if(!Number.isInteger(index)||index<0||index>8)return fail('Topico invalido.');const item={index,title:String(b.title||'').trim().slice(0,140),desc:String(b.desc||'').trim().slice(0,900),level:String(b.level||'Iniciante'),icon:String(b.icon||'✦').slice(0,8)};if(!item.title||!['Iniciante','Intermediário','Avançado'].includes(item.level))return fail('Dados do topico invalidos.');await env.DB.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').bind('topic_v2:'+index,JSON.stringify(item)).run();return json({ok:true})}
 if(path==='/api/admin/topic-video'&&method==='POST'){const b=await body(req),topic=Number(b?.topic),videoUrl=String(b?.videoUrl||'').trim();if(!Number.isInteger(topic)||topic<0||topic>8||videoUrl.length>400)return fail('Dados do vídeo inválidos.');if(videoUrl&&!youtubeId(videoUrl))return fail('Informe um link válido do YouTube.');await env.DB.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').bind('topic_video:'+topic,JSON.stringify(videoUrl)).run();return json({ok:true})}
 if(path==='/api/admin/topic-order'&&method==='POST'){const b=await body(req),order=b?.order;if(!Array.isArray(order)||order.length>9||order.some(x=>!Number.isInteger(x)||x<0||x>8)||new Set(order).size!==order.length)return fail('Ordem dos tópicos inválida.',400);await env.DB.prepare("INSERT INTO settings(key,value) VALUES('topic_display_order',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(JSON.stringify(order)).run();return json({ok:true})}
 if(path==='/api/admin/lesson-order'&&method==='POST'){const b=await body(req),topic=Number(b?.topic),order=b?.order;if(!Number.isInteger(topic)||topic<0||topic>8||!Array.isArray(order)||order.length>100||order.some(x=>!Number.isInteger(x)||x<0||x>199)||new Set(order).size!==order.length)return fail('Ordem invalida.');await env.DB.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').bind('lesson_order_v2:'+topic,JSON.stringify(order)).run();return json({ok:true})}
 if(path==='/api/admin/lesson'&&method==='POST'){const b=await body(req);const topic=Number(b?.topic),index=Number(b?.index);if(!Number.isInteger(topic)||topic<0||topic>8||!Number.isInteger(index)||index<0||index>199)return fail('Subtopico invalido.');const item={topic,index,title:String(b.title||'').trim().slice(0,160),body:String(b.body||'').slice(0,30000),videoUrl:String(b.videoUrl||'').slice(0,400),imageUrl:String(b.imageUrl||'').slice(0,400)};if(!item.title)return fail('Informe o titulo.');if(item.videoUrl&&!videoUrl(item.videoUrl))return fail('Informe um link válido do YouTube.');if(item.imageUrl&&!imageUrl(item.imageUrl))return fail('Informe uma URL válida de imagem.');await env.DB.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').bind('lesson_v15:'+topic+':'+index,JSON.stringify(item)).run();return json({ok:true})}
 if(path==='/api/admin/backup'&&method==='GET'){const settings=await env.DB.prepare('SELECT key,value FROM settings').all();const content=await env.DB.prepare('SELECT * FROM content').all();return json({exportedAt:new Date().toISOString(),version:1,settings:settings.results||[],content:content.results||[]})}
 if(path==='/api/admin/catalog'&&method==='POST'){const b=await body(req);if(!b||!['faq','glossary'].includes(b.kind))return fail('Tipo invalido.');const id=/^[a-f0-9-]{36}$/.test(b.id||'')?b.id:random();const item={id,updatedAt:Date.now(),kind:b.kind,title:String(b.title||'').trim().slice(0,150),body:String(b.body||'').slice(0,4000),category:String(b.category||'Geral').slice(0,80)};if(!item.title)return fail('Titulo obrigatorio.');await env.DB.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').bind('catalog:'+id,JSON.stringify(item)).run();return json({ok:true,id})}
 if(path.startsWith('/api/admin/catalog/')&&method==='DELETE'){const id=path.split('/').pop();if(!/^[a-f0-9-]{36}$/.test(id))return fail('Identificador invalido.');await env.DB.prepare('DELETE FROM settings WHERE key=?').bind('catalog:'+id).run();return json({ok:true})}
 if(path==='/api/admin/settings'&&method==='PUT'){const b=await body(req);if(!b||typeof b!=='object')return fail('Dados inválidos.');const allowed=[...PUBLIC_SETTING_KEYS,...FINANCIAL_SETTING_KEYS],updates=[];for(const k of allowed){if(!(k in b))continue;if(FINANCIAL_SETTING_KEYS.has(k)&&!['string','number'].includes(typeof b[k]))return fail('Valor financeiro inválido. Use milhões de moedas, até três casas decimais.');let v=String(b[k]??'').slice(0,4000);if(FINANCIAL_SETTING_KEYS.has(k)&&(!/^(?:0|[1-9]\d*)(?:\.\d{1,3})?$/.test(v)||Number(v)>1000000000))return fail('Valor financeiro inválido. Use milhões de moedas, até três casas decimais.');if(['donationAccountUrl','certTelegramUrl','footerTelegramUrl','tradeTelegram'].includes(k)&&v&&!safeUrl(v))return fail('Link de doação deve começar com https://');if(['heroImage','campusHeroImage','supportImage','aboutImage','brandImage','guidesImage','topicsImage'].includes(k)&&v&&!imageUrl(v))return fail('Imagem precisa ter URL https:// ou caminho /media/ ou /assets/');updates.push(env.DB.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').bind(k,v))}if(updates.length)await env.DB.batch(updates);return json({ok:true})}
 if(path==='/api/admin/content'&&method==='POST'){
  const b=await body(req);
  if(!b||!['guide','topic'].includes(b.kind))return fail('Tipo inválido.');
  const id=typeof b.id==='string'&&/^[a-f0-9-]{36}$/.test(b.id)?b.id:random();
  const title=String(b.title||'').trim().slice(0,140);
  if(!title)return fail('Título obrigatório.');
  const summary=String(b.summary||'').slice(0,1000),txt=String(b.body||'').slice(0,50000);
  const status=b.status==='published'?'published':'draft',video=videoUrl(b.videoUrl),img=imageUrl(b.imageUrl);
  if(b.videoUrl&&!video)return fail('Use URL válida do YouTube.');
  if(b.imageUrl&&!img)return fail('Use URL de imagem válida.');
  const metadata={category:String(b.category||'Geral').slice(0,60),sortOrder:Math.max(0,Math.min(9999,Number(b.sortOrder)||100))};
  const settings=env.DB.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value');
  const save=env.DB.prepare('INSERT INTO content(id,kind,title,summary,body,video_url,image_url,status) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET kind=excluded.kind,title=excluded.title,summary=excluded.summary,body=excluded.body,video_url=excluded.video_url,image_url=excluded.image_url,status=excluded.status,updated_at=CURRENT_TIMESTAMP');
  const historyId=random();
  const history=env.DB.prepare(`INSERT INTO settings(key,value)
   SELECT ?,json_object('id',?,'contentId',id,'savedAt',?,'content',
    json_object('id',id,'kind',kind,'title',title,'summary',summary,
     'body',body,'video_url',video_url,'image_url',image_url,'status',status,
     'created_at',created_at,'updated_at',updated_at))
   FROM content WHERE id=?`).bind('history:'+historyId,historyId,new Date().toISOString(),id);
  await env.DB.batch([history,save.bind(id,b.kind,title,summary,txt,video,img,status),
   settings.bind('content_meta:'+id,JSON.stringify(metadata))]);
  return json({ok:true,id});
 }
 if(path.startsWith('/api/admin/content/')&&method==='DELETE'){const id=path.split('/').pop();await env.DB.prepare('DELETE FROM content WHERE id=?').bind(id).run();return json({ok:true})}
 if(path.startsWith('/api/admin/media/')&&method==='DELETE'){
  const id=path.slice('/api/admin/media/'.length);
  if(!/^[a-f0-9-]{36}$/.test(id))return fail('Imagem inválida.',400);
  const found=await env.DB.prepare('SELECT id FROM media WHERE id=?').bind(id).first();
  if(!found)return fail('Imagem não encontrada.',404);
  await env.DB.prepare('DELETE FROM media WHERE id=?').bind(id).run();
  return json({ok:true});
 }
 if(path==='/api/admin/media'&&method==='POST'){const ct=req.headers.get('content-type')||'';if(!ct.includes('multipart/form-data'))return fail('Envie um arquivo de imagem.');const form=await req.formData(),f=form.get('image');if(!(f instanceof File))return fail('Arquivo ausente.');if(f.size>2*1024*1024||f.size<1)return fail('Imagem deve ter no máximo 2 MB.');const mime=f.type;if(!['image/png','image/jpeg','image/webp','image/gif'].includes(mime))return fail('Formato não permitido.');const id=random(),data=await f.arrayBuffer();await env.DB.prepare('INSERT INTO media(id,mime,data) VALUES(?,?,?)').bind(id,mime,data).run();return json({url:'/media/'+id,id},201)}
 return fail('Rota não encontrada.',404)
}
export default {async fetch(req,env){try{const url=new URL(req.url);if(url.pathname.startsWith('/api/'))return await api(req,env,url);if(url.pathname==='/admin/trilhas'||url.pathname==='/gestao-trilhas.js'){const u=await current(req,env);if(u?.role!=='admin')return new Response('Acesso restrito.',{status:403,headers:{'cache-control':'no-store'}});const assetPath=url.pathname==='/admin/trilhas'?'/gestao-trilhas.asset':'/gestao-trilhas.js';const page=await env.ASSETS.fetch(new Request(new URL(assetPath,url),{redirect:'manual'}));if(!page.ok||page.status>=300)return new Response('Indisponível.',{status:503});return new Response(page.body,{status:200,headers:{'content-type':url.pathname==='/admin/trilhas'?'text/html; charset=utf-8':'application/javascript; charset=utf-8','cache-control':'private, no-store','x-content-type-options':'nosniff'}})}if(url.pathname==='/gestao-trilhas.asset')return new Response('Not found',{status:404});if(['/ferramentas.html','/ferramentas','/ferramentas/','/ferramentas.js','/ferramentas.css','/calculator-engine.js','/calculators.js'].includes(decodeURIComponent(url.pathname))){const normalized=decodeURIComponent(url.pathname);const isPage=['/ferramentas','/ferramentas/','/ferramentas.html'].includes(normalized);const target=isPage?'/ferramentas.asset':normalized;const asset=await env.ASSETS.fetch(new Request(new URL(target,url),{method:'GET',redirect:'manual'}));if(!asset.ok||asset.status>=300)return new Response('Ferramenta indisponível.',{status:503});const headers=new Headers(asset.headers);if(isPage)headers.set('content-type','text/html; charset=utf-8');headers.set('x-frame-options','DENY');headers.set('cache-control','private, no-store');headers.set('x-content-type-options','nosniff');return new Response(asset.body,{status:200,headers})}if(decodeURIComponent(url.pathname)==='/ferramentas.asset')return new Response('Not found',{status:404});if(url.pathname==='/admin.html'||url.pathname==='/admin-panel.asset')return new Response('Not found',{status:404});if(url.pathname==='/admin'||url.pathname==='/admin/'){const u=await current(req,env);if(u?.role==='admin'){const assetUrl=new URL('/admin-panel.asset',url);const assetReq=new Request(assetUrl,{method:'GET',redirect:'manual'});const page=await env.ASSETS.fetch(assetReq);if(!page.ok||page.status>=300||page.status<200)return fail('Arquivo administrativo indisponível.',503);const headers=new Headers({'content-type':'text/html; charset=utf-8','cache-control':'private, no-store','x-frame-options':'DENY','x-content-type-options':'nosniff'});return new Response(page.body,{status:200,headers})}const loginPage=`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Administração — Academia Velarian</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#101116;color:#f5e9d6;font:16px Arial,sans-serif}main{width:min(420px,90vw);padding:32px;background:#201b1a;border:1px solid #6e563c;border-radius:14px}h1{font-size:1.5rem;color:#e7bc75}label{display:block;margin:20px 0}input{display:block;box-sizing:border-box;width:100%;padding:12px;margin-top:7px;border:1px solid #7d6951;border-radius:7px;background:#111;color:#fff}button{padding:13px 20px;background:#b9935d;border:0;border-radius:7px;cursor:pointer;font-weight:bold}a{color:#e7bc75}#status{min-height:1.5em}</style></head><body><main><h1>Administração Velarian</h1><p>Acesso exclusivo ao administrador.</p><form id="login"><label>Usuário<input name="username" autocomplete="username" required></label><label>Senha<input name="password" type="password" autocomplete="current-password" required></label><button type="submit">Entrar</button></form><p id="status" role="status"></p><a href="/">Voltar à Academia</a></main><script>document.getElementById('login').addEventListener('submit',async e=>{e.preventDefault();const f=e.currentTarget;const status=document.getElementById('status');status.textContent='Verificando...';try{const r=await fetch('/api/login',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(f)))});const b=await r.json();if(!r.ok)throw Error(b.error||'Acesso negado');location.replace('/admin#admin')}catch(err){status.textContent=err.message}})</script></body></html>`;return new Response(loginPage,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-frame-options':'DENY','x-content-type-options':'nosniff'}})};if(url.pathname.startsWith('/media/')){const id=url.pathname.split('/')[2];if(!/^[a-f0-9-]{36}$/.test(id||''))return new Response('Not found',{status:404});const m=await env.DB.prepare('SELECT mime,data FROM media WHERE id=?').bind(id).first();if(!m)return new Response('Not found',{status:404});return new Response(m.data instanceof ArrayBuffer||ArrayBuffer.isView(m.data)?m.data:new Uint8Array(m.data),{headers:{'content-type':m.mime,'cache-control':'public, max-age=86400','x-content-type-options':'nosniff'}})}return env.ASSETS.fetch(req)}catch(e){console.error(e);return fail('Erro interno. Verifique o banco D1 e os logs do Worker.',500)}}};
