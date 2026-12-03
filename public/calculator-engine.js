/* Implementação independente. Valores de referência levantados durante a auditoria em 28/10/2026.
   Paridade com a referência não equivale a confirmação oficial das regras do jogo. */
(function(root){
'use strict';

function num(v,name='Valor',min=0,max=1e12,integer=false){if(v===null||v===undefined||String(v).trim()==='')throw Error(name+': preencha o campo.');if(!['number','string'].includes(typeof v))throw Error(name+': tipo de valor inválido.');const n=Number(v);if(!Number.isFinite(n)||n<min||n>max||(integer&&!Number.isInteger(n)))throw Error(name+': informe '+(integer?'um inteiro':'um número')+' entre '+min+' e '+max+'.');return n}
function pct(v,name){return num(v,name,0,100)}
function range(a,b,max=200){a=num(a,'Nível atual',1,max,true);b=num(b,'Nível alvo',1,max,true);if(b<a)throw Error('O nível alvo deve ser igual ou superior ao atual.');return [a,b]}
function checked(r){for(const v of Object.values(r))if(typeof v==='number'&&(!Number.isFinite(v)||Math.abs(v)>Number.MAX_SAFE_INTEGER))throw Error('Resultado fora do limite de precisão. Reduza os valores.');return r}
function skills(d){
 const [a,b]=range(d.current,d.target,999);
 if(!['quartel','militar','ciencia','suprimentos'].includes(d.skill))throw Error('Selecione uma habilidade válida.');
 if(!['academico','burocrata','militar'].includes(d.class))throw Error('Selecione uma classe válida.');
 const edu=num(d.education,'Índice de educação',0,11,true),eng=num(d.engineering,'Engenharia',0,20);
 if(![0,3,5,7,10,12,15,20].includes(eng))throw Error('Selecione um índice de engenharia válido.');
 if(d.premium!==undefined&&typeof d.premium!=='boolean')throw Error('Premium: selecione uma opção válida.');
 const reduction=Math.min(90,(edu===11?30:edu*2)+eng+(d.premium?25:0));
 const factor=(1-reduction/100)*(d.class==='academico'?.9:1);
 let money=0,diamonds=0,seconds=0,diamondSeconds=0;
 for(let n=a;n<b;n++){
  money+=250*n;
  diamonds+=Math.ceil(Math.ceil(n/10)*7.5);
  const curve=(n/50)**2.5;
  // The Wiki specifies a one-minute base and rounding before discounts.
  // Half-minute ties and rounding after bonuses are estimates pending game previews.
  seconds+=Math.max(1,Math.round(18*curve))*60*factor;
  diamondSeconds+=Math.max(1,Math.round(4.5*curve))*60*factor;
 }
 return checked({money,diamonds,seconds:Math.max(0,Math.ceil(seconds-1e-9)),diamondSeconds:Math.max(0,Math.ceil(diamondSeconds-1e-9))});
}
// Preserve validated floating-point rounding, including level 96.
function xp(d){const [a,b]=range(d.current,d.target,150);let required=0,step=0,next=0;for(let n=1;n<=Math.max(a,b-1);n++){step=n<=80?Math.floor(250*Math.pow(1.085,n-1)):Math.floor(step*(n<=90?1.3:1.4));if(n===a)next=step;if(n>=a&&n<b)required+=step}const progress=num(d.progress,'XP já obtido no nível',0,Number.MAX_SAFE_INTEGER),daily=num(d.daily,'XP diário',0,1e12);if(!Number.isSafeInteger(progress))throw Error('XP parcial: informe um inteiro.');if(a<b&&progress>=next)throw Error('O XP parcial deve ser menor que o necessário para o próximo nível.');const remaining=Math.max(0,required-(a<b?progress:0));return checked({required,remaining,days:daily?remaining/daily:null})}
function factory(d){const [a,b]=range(d.current,d.target,200);const base=d.type==='diamantes'?500:['couro','ouro','petroleo','nte'].includes(d.type)?150:null;if(base===null)throw Error('Selecione uma fábrica válida.');let raw=0,all=0,diamonds=0,totalDiamonds=0;for(let n=1;n<b;n++){const ep=base*1.06**(n-1),dc=10+5*n;all+=ep;totalDiamonds+=dc;if(n>=a){raw+=ep;diamonds+=dc}}return checked({xp:Math.floor(raw+1e-8),diamonds,totalXp:Math.floor(all+1e-8),totalDiamonds})}
function bonus(d){const f=factory(d),workers=num(d.workers,'Trabalhadores',1,1e6,true),salary=d.mode==='fixed'?num(d.salary,'Salário por trabalho'):0,bonusXp=d.mode==='bonus'?num(d.bonusXp,'XP por bônus',1):1,amount=d.mode==='bonus'?num(d.bonusMoney,'Valor do bônus'):0;if(!['bonus','fixed'].includes(d.mode))throw Error('Selecione um modo de pagamento válido.');const jobs=Math.ceil(f.xp/100),rounds=Math.ceil(jobs/workers);return checked({...f,jobs,rounds,hours:rounds/6,payroll:d.mode==='bonus'?f.xp/bonusXp*amount:jobs*salary})}
const buildings={escola:[100000,400,440,300,0],base:[120000,300,0,400,400],estrada:[100000,500,0,400,400],hospital:[110000,0,440,500,300]};
const resourceNames=['money','leather','gold','nte','oil'];
function construction(d){let totals=[0,0,0,0,0];const costMultiplier=num(d.costMultiplier??1,'Multiplicador de custo',1,100);if(d.costMode!==undefined&&!['manual','progressive'].includes(d.costMode))throw Error('Modo de custo inválido.');for(const [key,base]of Object.entries(buildings)){const a=num(d[key+'Current'],'Nível atual',0,1000,true),b=num(d[key+'Target'],'Nível alvo',0,1000,true);if(b<a)throw Error('O nível alvo de cada construção deve ser igual ou superior ao atual.');base.forEach((x,i)=>{let cost=0;if(d.costMode==='progressive'){for(let level=a+1;level<=b;level++)cost+=x*(1+Math.floor((level-1)/25)*.1)}else cost=(b-a)*x*costMultiplier;totals[i]+=cost})}return checked(Object.fromEntries(resourceNames.map((k,i)=>[k,totals[i]])))}
const units={infantry:[1,5250,122,61,0,0],tank:[2,10500,0,0,182,122],ship:[3,21000,0,122,122,0],plane:[4,42000,243,0,0,122],missile:[5,94500,0,60,380,540]};
function army(d){const supply=num(d.supply,'Suprimentos',0,999,true),discount=supply*.0005,totals=[0,0,0,0,0,0];for(const [k,base]of Object.entries(units)){const q=num(d[k],'Quantidade de unidades',0,1e9,true);base.forEach((v,i)=>totals[i]+=q*v*(i===0?1:1-discount))}const market=num(d.leatherPrice,'Preço do couro')*totals[2]+num(d.goldPrice,'Preço do ouro')*totals[3]+num(d.ntePrice,'Preço do NTE')*totals[4]+num(d.oilPrice,'Preço do petróleo')*totals[5];return checked({power:totals[0],...Object.fromEntries(resourceNames.map((k,i)=>[k,totals[i+1]])),market:totals[1]+market,discount:discount*100})}
function work(d){if(d.payMode!==undefined&&!['salary','production'].includes(d.payMode))throw Error('Selecione uma remuneração válida.');const hp=num(d.health,'Regeneração a cada 6 min',3,7,true),wage=d.payMode==='production'?num(d.unitsPerJob,'Produção por trabalho')*num(d.unitPrice,'Cotação do produto'):num(d.wage,'Salário por trabalho'),bonusMoney=num(d.bonusMoney,'Valor do bônus'),bonusXp=bonusMoney?num(d.bonusXp,'EP por bônus',1):1,tax=pct(d.tax,'Imposto'),value=num(d.amount,'Quantidade do planejamento',0,1e7);if(!['hours','ep','diamonds'].includes(d.mode))throw Error('Selecione uma base de planejamento válida.');if(!['diamantes','outros'].includes(d.type))throw Error('Selecione um tipo de fábrica válido.');const rate=(100-hp*10/6)/5;let jobs=d.mode==='hours'?Math.floor(value*6):d.mode==='ep'?Math.floor(value/100):Math.floor(value/rate);if(d.mode==='diamonds')while(jobs>0&&Math.ceil((jobs*100-Math.floor(jobs*5/3)*hp)/5)>value)jobs--;const hours=jobs/6,ep=jobs*100,regen=Math.floor(jobs*5/3)*hp,spent=Math.ceil(Math.max(0,ep-regen)/5),earned=d.type==='diamantes'?jobs*20:0,base=jobs*wage,bonusPay=ep/bonusXp*bonusMoney;return checked({jobs,hours,ep,regen,spent,earned,netDiamonds:earned-spent,salary:base,bonusPay,tax:(base+bonusPay)*tax/100,netMoney:(base+bonusPay)*(1-tax/100)})}
function account(d){let money=0,diamonds=0,seconds=0,diamondSeconds=0;for(const skill of ['quartel','militar','ciencia','suprimentos']){const r=skills({...d,skill,current:d[skill+'Current'],target:d[skill+'Target']});money+=r.money;diamonds+=r.diamonds;seconds+=r.seconds;diamondSeconds+=r.diamondSeconds}const price=num(d.diamondPrice,'Preço de um diamante');return checked({money,diamonds,seconds,diamondSeconds,diamondsValue:diamonds*price})}
function tax(d){const gross=num(d.gross,'Valor bruto'),f=pct(d.federal,'União'),p=pct(d.province,'Província');if(f+p>100)throw Error('A soma dos impostos não pode ultrapassar 100%.');return checked({federal:gross*f/100,province:gross*p/100,total:gross*(f+p)/100,net:gross*(1-(f+p)/100)})}
// Continuous planning model; fractional work is an estimate, never an executable job.
function factoryEarnings(d){
 const hp=num(d.health,'Regeneração',3,7,true),amount=num(d.amount,'Quantidade',0,1e7);
 if(!['hours','ep','diamonds'].includes(d.mode))throw Error('Selecione uma base de planejamento válida.');
 if(!['diamantes','ouro','petroleo','nte','couro'].includes(d.type))throw Error('Selecione um tipo de fábrica válido.');
 if(!['salary','production'].includes(d.payMode))throw Error('Selecione uma remuneração válida.');
 for(const key of ['hasBonus','hasMarket','hasConversion'])if(typeof d[key]!=='boolean')throw Error('Selecione uma opção válida.');
 const production=d.type!=='diamantes'&&d.payMode==='production';
 const jobs=d.mode==='hours'?amount*6:d.mode==='ep'?amount/100:amount/((100-hp*10/6)/5),hours=jobs/6,ep=jobs*100,regen=hours*10*hp,spent=Math.max(0,(ep-regen)/5),earned=d.type==='diamantes'?jobs*20:0;
 const produced=production?jobs*num(d.unitsPerJob,'Produção por trabalho'):0;
 const salary=production?0:jobs*num(d.wage,'Salário por trabalho');
 const marketValue=production&&d.hasMarket?produced*num(d.unitPrice,'Preço unitário'):0;
 const bonusPay=d.hasBonus?ep/num(d.bonusXp,'EP por bônus',1)*num(d.bonusMoney,'Valor do bônus'):0;
 const netMoney=salary+marketValue+bonusPay;
 const r={jobs,hours,ep,regen,savedDiamonds:regen/5,spent,earned,netDiamonds:earned-spent,produced,salary,marketValue,bonusPay,moneyPerJob:jobs?netMoney/jobs:0,netMoney};
 if(d.hasConversion)r.convertedValue=production&&!d.hasMarket?null:netMoney/1e6*num(d.conversionRate,'Cotação por milhão');
 return checked(r)
}
function profit(d){const revenue=num(d.units,'Unidades')*num(d.price,'Preço unitário'),inputs=num(d.units,'Unidades')*num(d.materials,'Insumos'),wages=num(d.wages,'Salários'),other=num(d.other,'Outros custos'),tax=revenue*pct(d.rate,'Imposto')/100,cost=inputs+wages+other+tax;return checked({revenue,cost,tax,profit:revenue-cost,margin:revenue?(revenue-cost)/revenue*100:null,breakEven:num(d.units,'Unidades')&&Number(d.rate)<100?(inputs+wages+other)/(Number(d.units)*(1-Number(d.rate)/100)):null})}
function resources(d){const missing=Math.max(0,num(d.required,'Necessário')-num(d.stock,'Estoque'));return checked({missing,cost:missing*num(d.unitPrice,'Preço unitário')})}
root.VelarianMath=Object.freeze({num,skills,xp,factory,bonus,construction,army,work,account,tax,profit,factoryEarnings,resources});
})(typeof globalThis!=='undefined'?globalThis:this);
