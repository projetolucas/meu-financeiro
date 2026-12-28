/* ---------- utilidades ---------- */
const $=s=>document.querySelector(s);
function h(tag,attrs,...kids){
  const [t,...cls]=tag.split('.');const svg=/^(svg|g|rect|path|line|text|circle)$/.test(t);
  const e=svg?document.createElementNS('http://www.w3.org/2000/svg',t):document.createElement(t);
  if(cls.length)e.setAttribute('class',cls.join(' '));
  for(const[k,v]of Object.entries(attrs||{})){
    if(v==null||v===false)continue;
    if(k.startsWith('on'))e.addEventListener(k.slice(2),v);
    else if(k==='value')e.value=v;
    else if(k==='checked')e.checked=true;
    else if(k==='style')e.style.cssText=v;
    else e.setAttribute(k,v===true?'':v);
  }
  e.append(...kids.flat(9).filter(k=>k!=null&&k!==false));
  return e;
}
const pad=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today=()=>iso(new Date());
const lastDay=(y,m)=>new Date(Date.UTC(y,m,0)).getUTCDate();           // m = 1..12
const mkDate=(y,m,d)=>{const t=y*12+m-1;y=Math.floor(t/12);m=t%12+1;return`${y}-${pad(m)}-${pad(Math.min(d,lastDay(y,m)))}`};
const parts=s=>s.split('-').map(Number);
const addDays=(s,n)=>{const[y,m,d]=parts(s);return new Date(Date.UTC(y,m-1,d+n)).toISOString().slice(0,10)};
const addMonths=(s,n)=>{const[y,m,d]=parts(s);return mkDate(y,m+n,d)};
const ym=s=>s.slice(0,7);
const monthEnd=k=>{const[y,m]=parts(k);return`${k}-${pad(lastDay(y,m))}`};
const shiftM=(k,n)=>ym(addMonths(k+'-01',n));
const MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const monthName=k=>{const[y,m]=parts(k);return MES[m-1][0].toUpperCase()+MES[m-1].slice(1)+' de '+y};
const monthShort=k=>{const[y,m]=parts(k);return MES[m-1].slice(0,3)+'/'+String(y).slice(2)};
const br=s=>s.split('-').reverse().join('/');
const dayName=s=>{const[y,m,d]=parts(s);const w=new Date(y,m-1,d).toLocaleDateString('pt-BR',{weekday:'long'});return(s===today()?'Hoje, ':s===addDays(today(),-1)?'Ontem, ':'')+`${d} de ${MES[m-1]}, ${w}`};
const BRL=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'});
const money=c=>BRL.format((c||0)/100).replace(/^-/,'−');
const plain=c=>((c||0)/100).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
/* aceita 1.234,56 | 1234,5 | 1234.56 | R$ 10 ; devolve centavos ou null */
function parseMoney(s){
  s=String(s).replace(/R\$|\s/g,'').replace('−','-');if(!s)return null;
  if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');
  else if(/^-?\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');
  if(!/^-?\d*\.?\d+\.?$|^-?\d+\.$/.test(s))return null;
  const n=Math.round(Number(s)*100);return Number.isSafeInteger(n)?n:null;
}
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const norm=s=>(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const byName=(a,b)=>a.name.localeCompare(b.name,'pt-BR');
const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);

/* ---------- armazenamento (no navegador deste computador) ---------- */
let db,recs=new Map(),meta={},ver=0,cache={};
const chan='BroadcastChannel'in window?new BroadcastChannel('financeiro'):null;
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function openDb(){
  const r=indexedDB.open('meu-financeiro',1);
  r.onupgradeneeded=()=>{r.result.createObjectStore('recs',{keyPath:'id'});r.result.createObjectStore('meta')};
  db=await req(r);
}
async function loadAll(){
  const t=db.transaction(['recs','meta']);
  const[a,k,v]=await Promise.all([req(t.objectStore('recs').getAll()),req(t.objectStore('meta').getAllKeys()),req(t.objectStore('meta').getAll())]);
  recs=new Map(a.map(r=>[r.id,r]));meta=Object.fromEntries(k.map((x,i)=>[x,v[i]]));bump();
}
const bump=()=>{ver++;cache={}};
async function setMeta(k,v){meta[k]=v;const t=db.transaction('meta','readwrite');v==null?t.objectStore('meta').delete(k):t.objectStore('meta').put(v,k);await done(t)}
const done=t=>new Promise((ok,no)=>{t.oncomplete=ok;t.onerror=t.onabort=()=>no(t.error)});
async function putRaw(list){
  if(!list.length)return;
  const t=db.transaction('recs','readwrite');for(const r of list)t.objectStore('recs').put(r);
  await done(t);                                   // só muda a tela depois de gravado
  for(const r of list)recs.set(r.id,r);bump();chan&&chan.postMessage('x');
}
const stamp=r=>({...r,u:Math.max(Date.now(),(recs.get(r.id)?.u||0)+1)});
async function save(...list){
  try{await putRaw(list.flat().map(stamp))}
  catch(e){toast('Não foi possível gravar: '+(e?.message||e)+'. Faça uma cópia de segurança em Ajustes.');throw e}
  await materialize();queueSync();
}
async function remove(list,msg){
  const old=list.map(strip);                       // previsto apagado também fica marcado, para não voltar
  await save(old.map(r=>({...r,d:1})));render();
  toast(msg||'Apagado.',async()=>{await save(old.map(r=>({...r,d:0})));render()});
}
const strip=({v,...r})=>r;
const all=type=>cache[type]??=[...recs.values()].filter(r=>r.type===type&&!r.d);
const get=id=>{const r=id&&recs.get(id);return r&&!r.d?r:null};

/* ---------- juntar dados de dois computadores: vale sempre a alteração mais recente ---------- */
const canon=r=>JSON.stringify(Object.keys(r).sort().map(k=>[k,r[k]]));
const TYPES={profile:['name'],account:['name','kind'],cat:['name','kind'],sup:['name'],tx:['kind','date'],rule:['kind','start','freq'],budget:['catId']};
const okDate=s=>/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(s);
function validRec(r){
  if(!r||typeof r!=='object'||typeof r.id!=='string'||!TYPES[r.type]||!Number.isFinite(r.u))return false;
  if(!TYPES[r.type].every(k=>typeof r[k]==='string'))return false;
  if(r.type==='tx'&&!okDate(r.date)||r.type==='rule'&&(!okDate(r.start)||!FREQ[r.freq]))return false;
  if((r.type==='tx'||r.type==='rule'||r.type==='budget')&&!Number.isSafeInteger(r.amount))return false;
  if(r.img!=null&&!(typeof r.img==='string'&&r.img.length<2e5&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(r.img)))return false;
  return r.type!=='account'||Number.isSafeInteger(r.initial);
}
function readFileData(txt){
  const j=JSON.parse(txt);if(j.app!=='meu-financeiro'||!Array.isArray(j.recs))throw new Error('Este arquivo não é uma cópia deste aplicativo.');
  return j.recs.filter(validRec);
}
async function merge(list){
  const ch=list.filter(r=>{const o=recs.get(r.id);return!o||r.u>o.u||r.u===o.u&&canon(r)>canon(o)});
  await putRaw(ch);if(ch.length)await materialize();return ch.length;
}
const dump=()=>JSON.stringify({app:'meu-financeiro',v:1,when:new Date().toISOString(),recs:[...recs.values()]});

/* ---------- recorrências ---------- */
const FREQ={semanal:['Toda semana',0,7],quinzenal:['A cada 14 dias',0,14],mensal:['Todo mês',1],bimestral:['A cada 2 meses',2],trimestral:['A cada 3 meses',3],semestral:['A cada 6 meses',6],anual:['Todo ano',12]};
/* feriados nacionais (e os dias em que banco não abre). Feriados da cidade não entram. */
const holCache={};
function holidays(y){
  if(holCache[y])return holCache[y];
  const a=y%19,b=Math.floor(y/100),c=y%100,d=(19*a+b-Math.floor(b/4)-Math.floor((b-Math.floor((b+8)/25)+1)/3)+15)%30,e=(32+2*(b%4)+2*Math.floor(c/4)-d-c%4)%7,m=Math.floor((a+11*d+22*e)/451),
    easter=`${y}-${pad(Math.floor((d+e-7*m+114)/31))}-${pad((d+e-7*m+114)%31+1)}`;
  return holCache[y]=new Set([...['01-01','04-21','05-01','09-07','10-12','11-02','11-15','11-20','12-25'].map(x=>y+'-'+x),...[-48,-47,-2,60].map(n=>addDays(easter,n))]);
}
const weekday=s=>new Date(s+'T12:00:00Z').getUTCDay();
function firstBiz(month){let d=month+'-01';while(weekday(d)%6===0||holidays(+d.slice(0,4)).has(d))d=addDays(d,1);return d}
const monthly=r=>!!FREQ[r.freq][1];
/* regra de dia: 'u' = 1º dia útil; 1..31 = dia do mês */
const dayIn=(month,rule)=>rule==='u'?firstBiz(month):mkDate(+month.slice(0,4),+month.slice(5,7),+rule);
/* cada ocorrência tem: key (identifica o mês, não muda), date (previsão de pagamento) e due (vencimento) */
function occurrences(r,to){
  const out=[],[,m,d]=FREQ[r.freq],from=r.from&&r.from>r.start?r.from:r.start;
  if(r.paused)return out;if(r.end&&r.end<to)to=r.end;
  for(let k=0;k<5000;k++){
    const key=m?addMonths(r.start,k*m):addDays(r.start,k*d);let due=key,date=key;
    if(m&&(r.due||r.pay)){due=r.due?dayIn(ym(key),r.due):key;date=r.pay?dayIn(ym(key),r.pay):due}
    if(ym(key)>ym(to))break;
    if(date>=from&&date<=to)out.push({key,date,due});
  }
  return out;
}
const isCard=id=>get(id)?.kind==='cartao';
function occTx(r,o){
  const date=o.date;
  return{...(o.due!==date||r.due?{due:o.due}:{}),...(r.variable?{estimated:true}:{}),id:`r_${r.id}_${o.key}`,type:'tx',kind:r.kind,amount:r.amount,date,desc:r.desc||'',accountId:r.accountId,toAccountId:r.toAccountId||null,catId:r.catId||null,supplierId:r.supplierId||null,profileId:r.profileId,paid:!!r.auto||r.kind!=='transferencia'&&isCard(r.accountId),ruleId:r.id,notes:''};
}
/* o que já venceu vira lançamento de verdade: mudar a recorrência não altera o passado */
async function materialize(){
  const t=today(),add=[];
  for(const r of all('rule'))for(const d of occurrences(r,t)){const x=occTx(r,d);if(!recs.has(x.id))add.push({...x,u:1})}
  await putRaw(add);
}
/* lançamentos reais + previstos das recorrências até a data */
function txs(to){
  const k='txs'+to;if(cache[k])return cache[k];
  const out=all('tx').filter(t=>t.date<=to);
  for(const r of all('rule'))for(const d of occurrences(r,to)){const x=occTx(r,d);if(!recs.has(x.id))out.push({...x,v:1})}
  return cache[k]=out.sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:(b.u||0)-(a.u||0));
}

/* ---------- cálculos ---------- */
const isDone=t=>!!t.paid&&t.date<=today();
const isLate=t=>!t.paid&&(t.due||t.date)<today();
function effect(t,acc){
  if(t.kind==='transferencia')return(t.toAccountId===acc?t.amount:0)-(t.accountId===acc?t.amount:0);
  return t.accountId!==acc?0:t.kind==='receita'?t.amount:-t.amount;
}
const balance=(a,to)=>a.initial+sum(all('tx'),t=>isDone(t)&&(!to||t.date<=to)?effect(t,a.id):0);
function cardInfo(a){
  const t=today(),[y,m]=parts(t),c=a.close||1;let last=mkDate(y,m,c);
  if(last>t)last=mkDate(y,m-1,c);
  const[ly,lm]=parts(last),next=mkDate(ly,lm+1,c),v=a.due||10;
  let due=mkDate(ly,lm,v);if(due<=last)due=mkDate(ly,lm+1,v);
  let open=0,closed=-a.initial,used=-a.initial;
  for(const x of all('tx')){
    const e=effect(x,a.id);if(!e)continue;
    const pay=x.kind==='transferencia';if(pay&&!isDone(x))continue;
    used-=e;
    if(pay||x.date<last)closed-=e;else if(x.date<next)open-=e;
  }
  // um pagamento maior que a fatura fechada adianta a fatura aberta
  if(closed<0){open+=closed;closed=0}
  return{open,closed,due,next,used,free:a.limit?a.limit-used:null};
}
const viewId=()=>get(meta.view)?meta.view:null;
const inView=t=>!viewId()||t.profileId===viewId();
const accounts=()=>all('account').filter(a=>!viewId()||!a.owner||a.owner===viewId()).sort((a,b)=>(!!a.arch-!!b.arch)||byName(a,b));
const topCat=id=>{const c=get(id);return c?(get(c.parent)||c):null};
const catName=id=>{const c=get(id);if(!c)return'Sem categoria';const p=get(c.parent);return p?p.name+' › '+c.name:c.name};
const title=t=>t.desc||get(t.supplierId)?.name||(t.kind==='transferencia'?'Transferência':get(t.catId)?.name)||(t.kind==='receita'?'Receita':'Despesa');
function totals(list){const o={receita:0,despesa:0,pr:0,pd:0};for(const t of list){if(t.kind==='transferencia')continue;if(isDone(t))o[t.kind]+=t.amount;else o[t.kind==='receita'?'pr':'pd']+=t.amount}return o}
function groupBy(list,f){const m=new Map();for(const t of list){const k=f(t)||'';m.set(k,(m.get(k)||0)+t.amount)}return[...m].sort((a,b)=>b[1]-a[1])}

/* ---------- categorias iniciais (mesmos códigos nos dois computadores, para não duplicar) ---------- */
const SEED={despesa:{'Moradia':'Aluguel ou financiamento,Condomínio,Energia,Água,Gás,Internet e telefone,Manutenção da casa','Alimentação':'Supermercado,Restaurantes,Delivery,Padaria','Transporte':'Combustível,Aplicativo e táxi,Transporte público,Estacionamento e pedágio,Manutenção do carro,Seguro e IPVA','Saúde':'Plano de saúde,Farmácia,Consultas e exames,Academia','Educação':'Cursos,Escola ou faculdade,Livros','Lazer':'Viagens,Passeios,Streaming e assinaturas','Pessoal':'Roupas,Beleza,Presentes','Impostos e tarifas':'Impostos,Tarifas bancárias,Juros','Outros':''},receita:{'Salário':'Salário mensal,13º e férias,Bônus','Trabalho extra':'','Rendimentos':'Juros e dividendos','Vendas':'','Outros recebimentos':''}};
const slug=s=>norm(s).replace(/[^a-z0-9]+/g,'-');
const cid=(k,p,s)=>'c-'+k[0]+'-'+slug(p)+(s?'-'+slug(s):'');
async function seed(){
  const l=[];for(const k in SEED)for(const p in SEED[k]){l.push({id:cid(k,p),type:'cat',kind:k,name:p,parent:null,u:0});for(const s of SEED[k][p].split(',').filter(Boolean))l.push({id:cid(k,p,s),type:'cat',kind:k,name:s,parent:cid(k,p),u:0})}
  await putRaw(l.filter(r=>!recs.has(r.id)));
}

/* ---------- pasta: cópia automática e união entre computadores ---------- */
const fs={status:'none',msg:'',seen:{},busy:null,timer:0,last:null};
const canFolder=()=>'showDirectoryPicker'in window;
async function pickFolder(){
  let dir;try{dir=await showDirectoryPicker({id:'financeiro',mode:'readwrite'})}catch(e){if(e.name!=='AbortError')toast('Não foi possível abrir a pasta: '+e.message);return false}
  await setMeta('dir',dir);fs.seen={};await syncNow(true);return fs.status==='ok';
}
async function askFolder(){try{if(await meta.dir.requestPermission({mode:'readwrite'})==='granted')await syncNow(true)}catch(e){fs.status='err';fs.msg=e.message}render()}
function queueSync(){if(!meta.dir)return;clearTimeout(fs.timer);fs.timer=setTimeout(()=>syncNow(true),800)}
function syncNow(push){
  const run=async()=>{
    if(!meta.dir)return 0;
    const was=fs.status;let n=0;
    try{
      if(await meta.dir.queryPermission({mode:'readwrite'})!=='granted'){fs.status='perm';if(was!=='perm')render();return 0}
      const mine=`financeiro-${meta.device}.json`;let bad=0;
      for await(const e of meta.dir.values()){
        if(e.kind!=='file'||!/^financeiro-.*\.json$/.test(e.name)||e.name===mine)continue;
        try{const f=await e.getFile();if(fs.seen[e.name]===f.lastModified)continue;n+=await merge(readFileData(await f.text()));fs.seen[e.name]=f.lastModified}catch(x){bad++}
      }
      if(push||n){
        await writeTo(meta.dir,mine,dump());
        const day=today();if(meta.snap!==day&&all('profile').length){
          const sub=await meta.dir.getDirectoryHandle('copias',{create:true});await writeTo(sub,`copia-${meta.device}-${day}.json`,dump());
          const old=[];for await(const e of sub.values())if(e.name.startsWith(`copia-${meta.device}-`))old.push(e.name);
          for(const x of old.sort().slice(0,-15))await sub.removeEntry(x);
          await setMeta('snap',day);
        }
      }
      fs.status='ok';fs.last=new Date();fs.msg=bad?'Um arquivo da pasta ainda não pôde ser lido. Nova tentativa em instantes.':'';
    }catch(e){fs.status='err';fs.msg=e.message}
    if(n||was!==fs.status)softRender();
    return n;
  };
  return fs.busy=(fs.busy||Promise.resolve()).then(run,run);
}
async function writeTo(dir,name,txt){const f=await dir.getFileHandle(name,{create:true}),w=await f.createWritable();await w.write(txt);await w.close()}

/* ---------- ícones ---------- */
function ic(n,cls){const s=h('svg.i'+(cls||''),{viewBox:'0 0 24 24','aria-hidden':'true'});s.innerHTML=ICONS[n]||ICONS.tag;return s}
const chip=(n,color,size)=>h('span.chip'+(size||''),{style:color&&'--c:'+color},ic(n));
const RED='var(--out)',GREEN='var(--in)',BLUE='var(--tr)';
const COLORS=['#ff9f43','#ffd23f','#c6dd4f','#3fd0c0','#56b6f7','#7d8cff','#b98cff','#f58bc8','#e0a184','#a9b2bd'];
/* ícone automático pelo nome; quem quiser escolhe outro na categoria */
const AUTO=[['supermercado|mercado|feira|compras','shopping-cart'],['restaurante|almoco|jantar','utensils'],['delivery|pizza|lanche|ifood','pizza'],['padaria','croissant'],['cafe','coffee'],['bar$|bebida','beer'],['aliment','utensils',0],['iptu','file-text'],['aluguel|financiamento','key-round'],['condominio|predio','building-2'],['energia|luz','lightbulb'],['agua','droplets'],['^gas$','flame'],['internet|wifi','wifi'],['telefone|celular','smartphone'],['manutencao da casa|reforma','hammer'],['movel|moveis','sofa'],['moradia|casa','house',5],['combustivel|gasolina|(^| )posto','fuel'],['aplicativo|taxi|uber','car-taxi-front'],['onibus|metro|transporte publico','bus'],['estacionamento|pedagio','square-parking'],['manutencao do carro|oficina','wrench'],['seguro','shield-check'],['transporte|carro','car',4],['moto|bicicleta','bike'],['farmacia|remedio','pill'],['consulta|exame|medico|dentista','stethoscope'],['academia','dumbbell'],['plano de saude|saude','heart-pulse',7],['livro','book-open'],['escola|faculdade','school'],['educacao|curso','graduation-cap',1],['viage|viagem','plane'],['streaming|assinatura','tv'],['jogo','gamepad-2'],['passeio|cinema|show','ticket'],['lazer','party-popper',6],['roupa','shirt'],['beleza|cabelo','scissors'],['presente','gift'],['pessoal','sparkles',8],['tarifa|banco','landmark'],['juros e div','percent'],['juros','percent'],['imposto','file-text',9],['salario|13','badge-dollar-sign',2],['bonus','star'],['trabalho|extra|freela','laptop',3],['rendimento|investimento','trending-up',4],['venda','shopping-bag',7],['receb','hand-coins',8],['pet|cachorro|gato','paw-print'],['filho|bebe|crianca','baby'],['igreja|dizimo|doac','church'],['outro','circle-ellipsis',9]];
const auto=n=>{n=norm(n);return AUTO.find(a=>new RegExp(a[0]).test(n))};
const hash=s=>[...s].reduce((a,x)=>(a*31+x.charCodeAt(0))>>>0,7);
function catLook(c){
  if(!c)return['tag','#a9b2bd'];const p=get(c.parent),a=auto(c.name),t=p||c,ta=auto(t.name);
  return[c.icon||(a&&a[1])||(p&&catLook(p)[0])||'tag',c.color||(p&&p.color)||COLORS[ta&&ta[2]!=null?ta[2]:hash(t.id)%COLORS.length]];
}
const catChip=(id,size)=>{const c=typeof id==='string'?get(id):id;return chip(...catLook(c),size)};
const AVA={homem:'#56b6f7',mulher:'#f58bc8'};
const profChip=(id,size)=>{const p=get(id);return chip(AVA[p?.avatar]?p.avatar:'user-round',AVA[p?.avatar]||'#a9b2bd',size)};
const BANKRE={nubank:'nubank|^nu( |$)',bb:'banco do brasil|^bb( |$)',caixa:'caixa',itau:'itau',bradesco:'bradesco',santander:'santander',inter:'(^| )inter( |$)',c6:'(^| )c6',btg:'btg',picpay:'picpay',mercadopago:'mercado pago',pagbank:'pagbank|pagseguro',sicoob:'sicoob',sicredi:'sicredi'};
const guessBank=n=>Object.keys(BANKRE).find(k=>new RegExp(BANKRE[k]).test(norm(n)))||'';
const KICON={corrente:'landmark',poupanca:'piggy-bank',investimento:'trending-up',carteira:'banknote',cartao:'credit-card',outra:'wallet'},KCOL={corrente:'#56b6f7',poupanca:'#f58bc8',investimento:'#c6dd4f',carteira:'#3fd0c0',cartao:'#b98cff',outra:'#a9b2bd'};
function accChip(a,size){
  if(!a)return chip('wallet','#a9b2bd',size);const b=a.img?'':a.bank??guessBank(a.name),src=a.img||BANKS[b]?.[1];
  return src?h('span.chip'+(size||''),{title:BANKS[b]?.[0]},h('img',{src,alt:''})):chip(KICON[a.kind]||'wallet',KCOL[a.kind],size);
}
