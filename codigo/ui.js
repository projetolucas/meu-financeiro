/* ---------- estado da tela ---------- */
const KINDS={corrente:'Conta corrente',poupanca:'Poupança',investimento:'Investimento',carteira:'Dinheiro em mãos',cartao:'Cartão de crédito',outra:'Outra'};
let page='inicio',month=ym(today()),tab='todos',fl={q:'',acc:'',cat:'',sup:''},entering=true,rp={p:'mes',a:'',b:'',kind:'despesa',prev:false},catKind='despesa';
const PAGES=[['inicio','Início','house'],['lanc','Lançamentos','receipt-text'],['contas','Contas e cartões','wallet-cards'],['rec','Recorrências','repeat'],['orc','Orçamento','target'],['rel','Relatórios','chart-column'],null,['cat','Categorias','tags'],['forn','Fornecedores','store'],['perf','Perfis','users'],['aj','Ajustes e cópia','settings']];
const KLOOK={despesa:['arrow-up-right',RED,'.d','.neg'],receita:['arrow-down-left',GREEN,'.r','.pos'],transferencia:['arrow-left-right',BLUE,'.t','.trf']};
let toastT;
function toast(msg,undo){const t=$('#toast');t.replaceChildren(h('span',{},msg));if(undo)t.append(h('button',{onclick:()=>{t.style.display='none';undo()}},'Desfazer'));t.style.display='flex';clearTimeout(toastT);toastT=setTimeout(()=>t.style.display='none',7000)}
function tip(ev,head,rows){const t=$('#tip');t.replaceChildren(h('div.mut',{},head),...rows.map(([c,v,l])=>h('div',{},c&&h('i',{style:'background:'+c}),h('b',{},v),h('span.mut',{},l))));t.style.display='block';
  const b=ev.type==='focus'?ev.target.getBoundingClientRect():null,x=b?b.left+b.width/2:ev.clientX,y=b?b.top:ev.clientY;t.style.left=Math.max(4,Math.min(x+14,innerWidth-t.offsetWidth-8))+'px';t.style.top=Math.max(4,y-t.offsetHeight-10)+'px'}
const untip=()=>$('#tip').style.display='none';
const hover=(head,rows)=>({onpointermove:e=>tip(e,head,rows),onpointerleave:untip,onfocus:e=>tip(e,head,rows),onblur:untip});
const opt=(v,t,cur)=>h('option',{value:v,selected:v===(cur??'')},t);
const select=(attrs,opts,cur)=>{const s=h('select',attrs,opts.map(([v,t])=>opt(v,t,cur)));s.value=cur??'';if(s.selectedIndex<0)s.selectedIndex=0;return s};
const fld=(l,el,w)=>h(w?'label.w':'label',{},l,el);
function dialog(ttl,body,actions){
  const d=h('dialog',{'aria-label':ttl},h('h2',{style:'font-size:19px'},ttl),body,actions&&h('div.act',{},actions));
  d.addEventListener('close',()=>d.remove());document.body.append(d);d.showModal();return d;
}
/* formulário padrão: grava ao confirmar, mostra o erro dentro da janela */
function form(ttl,fields,onSave,extra){
  const err=h('div.err',{role:'alert'});let busy=false;
  const f=h('form',{novalidate:true,onsubmit:async e=>{e.preventDefault();e.stopPropagation();if(busy)return;busy=true;err.textContent='';
    try{const m=await onSave();if(typeof m==='string'){err.textContent=m;return}d.close();render()}catch(x){err.textContent='Não foi possível gravar: '+(x?.message||x)}finally{busy=false}}},
    h('div.f',{},fields),err,h('div.act',{},extra,h('span.sp'),h('button.btn',{type:'button',onclick:()=>d.close()},'Cancelar'),h('button.btn.pri',{type:'submit'},ic('check'),'Salvar')));
  const d=dialog(ttl,f);return d;
}
const ask=(q,txt,choices)=>new Promise(ok=>{const d=dialog(q,h('p.mut',{style:'margin:0'},txt),[h('button.btn',{onclick:()=>d.close()},'Cancelar'),h('span.sp'),choices.map(([v,t,c])=>h('button.btn'+(c||''),{onclick:()=>{d.returnValue=v;d.close(v)}},t))]);d.addEventListener('close',()=>ok(d.returnValue||null))});

function catSelect(kind,cur,extra){
  const s=h('select',extra||{});
  const fill=v=>{s.replaceChildren(opt('','Sem categoria'),...all('cat').filter(c=>c.kind===kind&&!c.parent).sort(byName).flatMap(p=>[opt(p.id,p.name),...all('cat').filter(c=>c.parent===p.id).sort(byName).map(c=>opt(c.id,'\u00a0\u00a0\u00a0\u00a0'+c.name))]),opt('+','+ Nova categoria…'));s.value=v||'';if(s.selectedIndex<0)s.value=''};
  let last=cur||'';fill(last);
  s.addEventListener('change',()=>{if(s.value!=='+'){last=s.value;return}s.value=last;catForm({kind},id=>{last=id;fill(id)})});
  return s;
}
/* escolha visual: ícones, cores, bancos, pessoas */
function picker(items,cur,cb,cls){const box=h('div.pick'+(cls||''),{role:'radiogroup'});box.set=v=>{cur=v;[...box.children].forEach((b,i)=>{const on=items[i][0]===v;b.classList.toggle('on',on);b.setAttribute('aria-checked',on)})};
  box.append(...items.map(([v,el,label,txt])=>h('button'+(txt?'.tx':''),{type:'button',role:'radio',title:label,'aria-label':label,onclick:()=>{box.set(v);cb(v)}},el,txt&&label)));box.set(cur);return box}
const avatarPick=(cur,cb)=>picker([['homem',chip('homem',AVA.homem),'Homem',1],['mulher',chip('mulher',AVA.mulher),'Mulher',1],['',chip('user-round','#a9b2bd'),'Neutro',1]],cur||'',cb);
/* receita e transferência não devem cair no cartão só porque ele foi o último usado */
function offCard(sel,kind){if(kind!=='despesa'&&isCard(sel.value)){const o=[...sel.options].find(o=>o.value&&!isCard(o.value));sel.value=o?o.value:''}}
const accOpts=cur=>all('account').filter(a=>!a.arch||a.id===cur).sort(byName).map(a=>[a.id,a.name+(get(a.owner)&&all('profile').length>1?` (${get(a.owner).name})`:'')]);
const profOpts=()=>all('profile').sort(byName).map(p=>[p.id,p.name]);
const meId=()=>viewId()||(get(meta.me)?meta.me:all('profile')[0]?.id);
async function supplierId(name){name=name.trim();if(!name)return null;const f=all('sup').find(s=>norm(s.name)===norm(name));if(f)return f.id;const r={id:uid(),type:'sup',name};await save(r);return r.id}
const supList=()=>h('datalist',{id:'sups'},all('sup').sort(byName).map(s=>h('option',{value:s.name})));

/* ---------- lançamento ---------- */
function txForm(t,preset={}){
  const isNew=!t;t=t||{kind:'despesa',date:month===ym(today())?today():month+'-01',profileId:meId(),...preset};
  let kind=t.kind;const accs=[...accOpts(t.accountId),['','Sem conta']];
  const defAcc=t.accountId||(!isNew?'':accs.some(a=>a[0]===meta.lastAcc)?meta.lastAcc:accs[0][0]);
  const amount=h('input.big',{inputmode:'decimal',placeholder:'0,00',autofocus:true,value:t.amount?plain(t.amount):'','aria-label':'Valor'});
  const desc=h('input',{value:t.desc||'',placeholder:'Opcional'}),date=h('input',{type:'date',value:t.date});
  const dueIn=h('input',{type:'date',value:t.due&&t.due!==t.date?t.due:''}),dueL=fld('Vencimento (se for outro dia)',dueIn);
  const acc=select({},accs,defAcc),to=select({},accOpts(t.toAccountId),t.toAccountId||accs.find(a=>a[0]&&a[0]!==defAcc)?.[0]);
  const sup=h('input',{list:'sups',value:get(t.supplierId)?.name||'',placeholder:'Opcional'}),prof=select({},profOpts(),t.profileId);
  const notes=h('textarea',{rows:2,value:t.notes||''});
  const paid=h('input',{type:'checkbox',checked:isNew?t.date<=today():!!t.paid}),paidL=h('span');let touched=!isNew;
  const rep=select({},[['','Não repete'],['parc','Parcelado'],...Object.entries(FREQ).map(([k,v])=>[k,v[0]])],''),n=h('input',{type:'number',min:2,max:420,value:2}),end=h('input',{type:'date'});
  const auto=h('input',{type:'checkbox'});
  let cat=catSelect(kind,t.catId);const catBox=fld('Categoria',cat);
  const dateL=h('label'),seg=h('div.seg.w',{}),accL=h('label'),toL=fld('Para a conta',to),supL=h('label'),paidBox=h('label.c.w',{},paid,paidL),nL=fld('Número de parcelas',n),endL=fld('Até quando (opcional)',end),autoL=h('label.c.w',{},auto,'Marcar sozinho como pago quando chegar a data'),hint=h('div.sm.mut.w');
  const repL=fld('Repetição',rep);
  const more=h('details.w',{open:!isNew&&!!t.notes},h('summary',{},'Observações'),notes);
  const show=(e,v)=>e.style.display=v?'':'none';
  function draw(){
    seg.replaceChildren(...[['despesa','Despesa'],['receita','Receita'],['transferencia','Transferência']].map(([k,l])=>h('button'+KLOOK[k][2]+(k===kind?'.on':''),{type:'button','aria-pressed':String(k===kind),onclick:()=>{kind=k;offCard(acc,kind);const c=catSelect(kind);cat.replaceWith(c);cat=c;draw()}},ic(KLOOK[k][0]),l)));
    amount.className='big '+KLOOK[kind][3].slice(1);
    const tr=kind==='transferencia',card=isCard(acc.value)&&!tr,fut=date.value>today();
    dateL.replaceChildren(kind==='despesa'?'Previsão de pagamento':'Data',date);show(dueL,kind==='despesa'&&!card);
    accL.replaceChildren(tr?'Da conta':card?'Cartão':'Conta',acc);supL.replaceChildren(kind==='receita'?'Recebido de':'Fornecedor',sup);
    show(toL,tr);show(catBox,!tr);show(supL,!tr);show(paidBox,!card);show(repL,isNew);
    const r=isNew?rep.value:'';show(nL,r==='parc');show(endL,r&&r!=='parc');show(autoL,r&&!card);
    paid.disabled=fut;if(fut)paid.checked=false;else if(!touched)paid.checked=true;
    paidL.textContent=fut?kind==='receita'?'Data futura: vai para “A receber” até você confirmar':tr?'Data futura: fica como prevista até você confirmar':'Data futura: vai para “A pagar” até você confirmar':tr?'Já foi feita':kind==='receita'?'Já recebi':'Já paguei';
    const c=parseMoney(amount.value);
    hint.textContent=r==='parc'&&c&&+n.value>1?`${n.value} parcelas de cerca de ${money(Math.floor(c/n.value))}. O valor acima é o total da compra.`:r==='parc'?'Informe o valor total da compra.':r&&date.value&&date.value<today()?`Os lançamentos desde ${br(date.value)} serão criados.`:!tr&&!acc.value?'Sem conta: entra nos relatórios, mas não muda o saldo de nenhuma conta.':'';show(hint,hint.textContent);
  }
  paid.onchange=()=>touched=true;[acc,date,rep,n,amount].forEach(e=>e.addEventListener('input',draw));
  sup.addEventListener('change',()=>{const s=all('sup').find(x=>norm(x.name)===norm(sup.value));if(s&&!cat.value){const l=txs(today()).find(x=>x.supplierId===s.id&&x.catId&&x.kind===kind);if(l&&get(l.catId))cat.value=l.catId}});
  if(isNew&&!preset.accountId)offCard(acc,kind);
  const fields=[seg,h('div.w',{},amount),dateL,dueL,accL,toL,catBox,fld('Descrição',desc),supL,all('profile').length>1&&fld('De quem',prof),repL,nL,endL,autoL,hint,paidBox,more,supList(),
    t.ruleId&&h('div.sm.mut.w',{},'Faz parte de uma recorrência. A mudança aqui vale só para este mês; para mudar os próximos, use o menu Recorrências.')];
  draw();
  const extra=!isNew&&h('button.btn.bad',{type:'button',onclick:async()=>{if(await delTx(t))d.close()}},ic('trash-2'),'Apagar');
  const d=form(isNew?'Novo lançamento':'Editar lançamento',fields,async()=>{
    const c=parseMoney(amount.value);if(!c||c<0)return'Informe o valor, por exemplo 45,90.';
    if(!okDate(date.value))return'Informe a data.';
    const tr=kind==='transferencia',card=!tr&&isCard(acc.value);
    if(tr&&!acc.value)return'Escolha de qual conta o dinheiro sai.';
    if(tr&&acc.value===to.value)return'Escolha duas contas diferentes para transferir.';
    if(tr&&!to.value)return'Cadastre uma segunda conta para transferir.';
    const r=isNew?rep.value:'';const N=+n.value;
    if(r==='parc'&&!(Number.isInteger(N)&&N>1&&N<=420))return'Informe de 2 a 420 parcelas.';
    if(r&&r!=='parc'&&end.value&&end.value<date.value)return'A data final é anterior à data do lançamento.';
    const due=kind==='despesa'&&!card&&dueIn.value&&dueIn.value!==date.value?dueIn.value:null;
    const base={kind,due,amount:c,desc:desc.value.trim(),accountId:acc.value||null,toAccountId:tr?to.value:null,catId:tr?null:cat.value||null,supplierId:tr?null:await supplierId(sup.value),profileId:prof.value||meId()};
    await setMeta('lastAcc',acc.value);
    const pd=card||paid.checked;
    if(r==='parc'){const g=uid(),q=Math.floor(c/N);await save(Array.from({length:N},(_,i)=>{const dt=addMonths(date.value,i);return{id:g+'-'+i,type:'tx',...base,amount:q+(i===0?c-q*N:0),date:dt,due:due?addMonths(due,i):null,paid:card||(i===0?pd:dt<=today()||auto.checked),notes:notes.value,group:g,i:i+1,n:N}}))}
    else if(r){const R={id:uid(),type:'rule',...base,due:due&&FREQ[r][1]?+due.slice(8):null,pay:due&&FREQ[r][1]?+date.value.slice(8):null,freq:r,start:date.value,end:end.value||null,auto:auto.checked};await save({...occTx(R,{key:date.value,date:date.value,due:due||date.value}),due,paid:pd||auto.checked,notes:notes.value},R)}
    else await save({...strip(t),id:t.id||uid(),type:'tx',...base,date:date.value,paid:pd,notes:notes.value,estimated:!!t.estimated&&!pd&&c===t.amount});
    if(isNew){if(date.value.slice(0,7)!==month&&page==='lanc')month=ym(date.value);toast('Lançamento salvo.')}
  },extra);
  amount.focus();
}
async function delTx(t){
  if(t.group){const next=all('tx').filter(x=>x.group===t.group&&x.i>=t.i);
    if(next.length>1){const c=await ask('Apagar parcela',`Esta é a parcela ${t.i} de ${t.n}.`,[['one','Só esta'],['all','Esta e as próximas','.pri']]);if(!c)return false;await remove(c==='all'?next:[t],c==='all'?'Parcelas apagadas.':'Parcela apagada.');return true}}
  const r=get(t.ruleId);
  if(r&&!r.end){const c=await ask('Apagar lançamento','Este lançamento se repete. O que você quer fazer?',[['one','Apagar só este'],['end','Apagar e parar de repetir','.pri']]);if(!c)return false;
    if(c==='end'){await save({...r,end:addDays(t.date,-1)});const later=all('tx').filter(x=>x.ruleId===r.id&&x.date>t.date&&!isDone(x));await remove([t,...later],'Apagado. Não vai mais se repetir.');return true}}
  await remove([t],'Lançamento apagado.');return true;
}
async function togglePaid(t){
  if(!t.paid&&t.estimated){
    const v=await new Promise(ok=>{let r=null;const inp=h('input.big',{inputmode:'decimal',value:plain(t.amount),'aria-label':'Valor real'}),err=h('div.err');
      const d=dialog('Qual foi o valor de '+title(t)+'?',h('form',{onsubmit:e=>{e.preventDefault();const c=parseMoney(inp.value);if(!c||c<0){err.textContent='Informe o valor, por exemplo 231,40.';return}r=c;d.close()}},h('p.mut',{style:'margin:0 0 10px'},`Valor estimado: ${money(t.amount)}. Troque pelo da conta, se for diferente.`),inp,err,h('div.act',{},h('span.sp'),h('button.btn',{type:'button',onclick:()=>d.close()},'Cancelar'),h('button.btn.pri',{type:'submit'},ic('check'),'Confirmar'))));
      d.addEventListener('close',()=>ok(r));inp.select()});
    if(v===null)return;const old=strip(t);await togglePaid({...t,amount:v,estimated:false,undoTo:old});return;
  }
  if(!t.paid&&!t.accountId&&all('account').some(a=>!a.arch)){
    const rec=t.kind==='receita',p=await new Promise(ok=>{let v=null;const d=dialog(rec?'Em qual conta entrou?':'De qual conta saiu?',h('div',{},all('account').filter(a=>!a.arch&&a.kind!=='cartao').sort(byName).map(a=>h('button.item',{onclick:()=>{v=a.id;d.close()}},accChip(a),a.name)),h('button.item.mut',{onclick:()=>{v='';d.close()}},chip('x','#a9b2bd'),'Não vincular a nenhuma conta')),[h('span.sp'),h('button.btn',{onclick:()=>d.close()},'Cancelar')]);d.addEventListener('close',()=>ok(v))});
    if(p===null)return;const{undoTo,...cur}=strip(t),old=undoTo||cur,x={...cur,accountId:p||null,paid:true};if(t.date>today())x.date=today();
    await save(x);render();return toast(rec?'Marcado como recebido.':'Marcado como pago.',async()=>{await save(old);render()});
  }
  const p=!t.paid,{undoTo,...cur}=strip(t),x={...cur,paid:p};let m='';
  if(p&&t.date>today()){x.date=today();m=' A data passou para hoje.'}
  await save(x);render();toast((p?(t.kind==='receita'?'Marcado como recebido.':'Marcado como pago.'):'Voltou para previsto.')+m,async()=>{await save(undoTo||cur);render()});
}
function txRow(t,showDate){
  const card=t.kind!=='transferencia'&&isCard(t.accountId),many=all('profile').length>1&&!viewId(),K=KLOOK[t.kind],rec=t.kind==='receita';
  const sub=[showDate&&br(t.date),t.kind==='transferencia'?`${get(t.accountId)?.name||'?'} → ${get(t.toAccountId)?.name||'?'}`:catName(t.catId),t.kind!=='transferencia'&&(get(t.accountId)?.name||'sem conta'),t.desc&&get(t.supplierId)?.name,t.due&&t.due!==t.date&&!isDone(t)&&'vence '+br(t.due)].filter(Boolean).join(' · ');
  return h('div.item',{},t.kind==='transferencia'?chip(K[0],K[1]):catChip(t.catId),
    h('button.g',{onclick:()=>txForm(t)},h('div.t',{},title(t)),h('div.mut.sm',{},sub)),
    t.n&&h('span.tag',{},`${t.i}/${t.n}`),t.ruleId&&showDate!=='c'&&h('span.tag',{title:'Recorrente'},ic('repeat'),'repete'),t.estimated&&!t.paid&&h('span.tag',{title:'Valor variável: confirme ao pagar'},'estimado'),isLate(t)&&h('span.tag.late',{},ic('triangle-alert'),'atrasado'),card&&!isDone(t)&&h('span.tag',{},'próxima fatura'),
    many&&showDate!=='c'&&h('span',{title:get(t.profileId)?.name},profChip(t.profileId,'.s')),
    h('b.num'+K[3],{},(rec?'+ ':t.kind==='despesa'?'− ':'')+money(t.amount)),
    card?h('span.tag',{title:'Compra no cartão: é paga pela fatura'},ic('credit-card'),'cartão'):t.paid?h('button.btn.mini.done',{title:'Clique para voltar a previsto','aria-label':'Desfazer pagamento: '+title(t),onclick:()=>togglePaid(t)},ic('check'),rec?'Recebido':t.kind==='despesa'?'Pago':'Feita'):h('button.btn.mini'+K[2],{'aria-label':(rec?'Receber: ':'Pagar: ')+title(t),onclick:()=>togglePaid(t)},rec?'Receber':t.kind==='despesa'?'Pagar':'Confirmar'));
}

/* ---------- cadastros ---------- */
/* reduz a imagem escolhida para caber num ícone */
async function shrink(f){const b=await createImageBitmap(f),c=document.createElement('canvas'),s=Math.min(b.width,b.height);c.width=c.height=112;c.getContext('2d').drawImage(b,(b.width-s)/2,(b.height-s)/2,s,s,0,0,112,112);return c.toDataURL('image/png')}
function accForm(a){
  const isNew=!a;a=a||{kind:'corrente',initial:0,owner:all('profile').length>1?meId():null};
  const name=h('input',{value:a.name||'',placeholder:'Ex.: Nubank, Itaú, Carteira'}),kind=select({},Object.entries(KINDS),a.kind);
  const init=h('input',{inputmode:'decimal',value:a.kind==='cartao'?plain(-a.initial):plain(a.initial)}),owner=select({},[['','Conjunta'],...profOpts()],a.owner);
  const lim=h('input',{inputmode:'decimal',value:a.limit?plain(a.limit):'',placeholder:'Opcional'}),cl=h('input',{type:'number',min:1,max:31,value:a.close||1}),du=h('input',{type:'number',min:1,max:31,value:a.due||10});
  const initL=h('label'),cs=[fld('Limite',lim),fld('Dia em que a fatura fecha',cl),fld('Dia do vencimento',du)];
  let img=a.img||null,bank=a.bank;const bankBox=h('div');
  const file=h('input',{type:'file',accept:'image/*',style:'display:none',onchange:async()=>{const f=file.files[0];if(!f)return;try{img=await shrink(f);bank='';drawBank()}catch{toast('Não consegui abrir essa imagem.')}}});
  const drawBank=()=>{const cur=img?'img':(bank??guessBank(name.value))||'';bankBox.replaceChildren(picker([...Object.entries(BANKS).map(([k,[n,s]])=>[k,h('span.chip',{},h('img',{src:s,alt:''})),n]),['',chip(KICON[kind.value],KCOL[kind.value]),'Sem logotipo'],...(img?[['img',h('span.chip',{},h('img',{src:img,alt:''})),'Sua imagem']]:[])],cur,v=>{if(v!=='img'){img=null;bank=v;drawBank()}}),h('button.link.sm',{type:'button',onclick:()=>file.click()},'Usar outra imagem'),file)};
  name.addEventListener('input',()=>{if(bank===undefined&&!img)drawBank()});
  const draw=()=>{drawBank();const c=kind.value==='cartao';initL.replaceChildren(c?'Quanto já deve no cartão':'Saldo inicial',init);cs.forEach(e=>e.style.display=c?'':'none')};kind.onchange=draw;draw();
  form(isNew?'Nova conta':'Editar conta',[fld('Nome',name,1),fld('Tipo',kind),initL,all('profile').length>1&&fld('De quem é',owner),cs,h('div.w.fl',{},'Banco',bankBox)],async()=>{
    if(!name.value.trim())return'Dê um nome para a conta.';
    const c=kind.value==='cartao',i=init.value.trim()?parseMoney(init.value):0,l=lim.value.trim()?parseMoney(lim.value):null;
    if(i===null)return'O saldo inicial não parece um valor. Exemplo: 1.250,00.';if(lim.value.trim()&&l===null)return'O limite não parece um valor.';
    if(c&&![cl,du].every(e=>+e.value>=1&&+e.value<=31&&Number.isInteger(+e.value)))return'Informe dias entre 1 e 31.';
    await save({...a,id:a.id||uid(),type:'account',name:name.value.trim(),kind:kind.value,initial:c?-i:i,owner:owner.value||null,img,...(bank===undefined?{}:{bank}),...(c?{limit:l,close:+cl.value,due:+du.value}:{})});
  },!isNew&&[h('button.btn',{type:'button',onclick:async e=>{const d=e.target.closest('dialog');await save({...a,arch:!a.arch});d.close();render();toast(a.arch?'Conta reativada.':'Conta arquivada: some das listas, mas o histórico fica.')}},a.arch?'Reativar':'Arquivar'),
    h('button.btn.bad',{type:'button',onclick:async e=>{const d=e.target.closest('dialog');if([...all('tx'),...all('rule')].some(t=>t.accountId===a.id||t.toAccountId===a.id)){d.querySelector('.err').textContent='Esta conta tem lançamentos ou recorrências. Arquive-a para manter o histórico.';return}d.close();await remove([a],'Conta apagada.')}},'Apagar')]);
}
function adjustForm(a){
  const now=balance(a),v=h('input.big',{inputmode:'decimal',value:plain(now),'aria-label':'Saldo real'});
  const how=select({},[['tx','Lançar a diferença hoje (rendimento, taxa, algo que esqueci)'],['ini','Corrigir o saldo inicial (ele estava errado)']],a.kind==='investimento'?'tx':'ini');
  form('Ajustar saldo de '+a.name,[h('div.w.sm.mut',{},`O aplicativo calcula ${money(now)}. Quanto a conta tem de verdade?`),h('div.w',{},v),fld('Como ajustar',how,1)],async()=>{
    const c=parseMoney(v.value);if(c===null)return'Informe o saldo, por exemplo 1.250,00.';const df=c-now;if(!df)return;
    if(how.value==='ini')await save({...a,initial:a.initial+df});
    else{const k=df>0?'receita':'despesa',cat=df>0&&a.kind==='investimento'?'c-r-rendimentos':df>0?'c-r-outros-recebimentos':'c-d-outros';await save({id:uid(),type:'tx',kind:k,amount:Math.abs(df),date:today(),desc:df>0&&a.kind==='investimento'?'Rendimento':'Ajuste de saldo',accountId:a.id,catId:get(cat)?cat:null,profileId:a.owner||meId(),paid:true,notes:''})}
    toast('Saldo ajustado.');
  });
}
function catForm(c,cb){
  const name=h('input',{value:c.name||''}),kids=c.id&&all('cat').some(x=>x.parent===c.id);
  const par=select({},[['','Nenhuma: é uma categoria principal'],...all('cat').filter(x=>x.kind===c.kind&&!x.parent&&x.id!==c.id).sort(byName).map(x=>[x.id,x.name])],c.parent);
  let icon=c.icon||'',color=c.color||'';const look=()=>catLook({id:c.id||'novo',name:name.value,parent:kids?null:par.value||null,icon,color}),prev=h('div.w',{style:'text-align:center'}),icons=h('div'),cols=h('div');
  const names=[...new Set(AUTO.map(a=>a[1]).concat('music','globe','briefcase','piggy-bank','coins','store','tag'))];
  const draw=()=>{const[i,k]=look();prev.replaceChildren(chip(i,k,'.l'));const y=icons.firstChild?.scrollTop||0;icons.replaceChildren(picker(names.map(n=>[n,chip(n,k),'Ícone '+n]),i,v=>{icon=v;draw()},'.sc'));icons.firstChild.scrollTop=y;cols.replaceChildren(picker(COLORS.map((x,j)=>[x,h('span.dot',{style:'background:'+x}),'Cor '+(j+1)]),k,v=>{color=v;draw()}))};
  name.addEventListener('input',draw);par.addEventListener('change',draw);
  setTimeout(draw);
  form(c.id?'Editar categoria':'Nova categoria',[prev,fld('Nome',name,1),!kids&&fld('Dentro de',par,1),h('div.w.fl',{},'Ícone',icons),h('div.w.fl',{},'Cor',cols)],async()=>{
    const v=name.value.trim(),p=kids?null:par.value||null;if(!v)return'Dê um nome para a categoria.';
    if(all('cat').some(x=>x.id!==c.id&&x.kind===c.kind&&(x.parent||null)===p&&norm(x.name)===norm(v)))return'Já existe uma categoria com esse nome.';
    const r={...c,id:c.id||uid(),type:'cat',name:v,parent:p,...(icon?{icon}:{}),...(color?{color}:{})};await save(r);cb&&cb(r.id);
  },c.id&&h('button.btn.bad',{type:'button',onclick:async e=>{const d=e.target.closest('dialog'),l=[c,...all('cat').filter(x=>x.parent===c.id)],ids=l.map(x=>x.id),n=all('tx').filter(t=>ids.includes(t.catId)).length;
    if(n||l.length>1){if(!await ask('Apagar '+c.name+'?',`${l.length>1?`As ${l.length-1} subcategorias também serão apagadas. `:''}${n?`${n} lançamento(s) ficarão sem categoria.`:''}`,[['y','Apagar','.pri']]))return}d.close();await remove(l,'Categoria apagada.')}},'Apagar'));
}
function supForm(s={}){
  const name=h('input',{value:s.name||''}),notes=h('textarea',{rows:2,value:s.notes||'',placeholder:'Telefone, contrato… (opcional)'});
  form(s.id?'Editar fornecedor':'Novo fornecedor',[fld('Nome',name,1),fld('Observações',notes,1)],async()=>{const v=name.value.trim();if(!v)return'Dê um nome para o fornecedor.';if(all('sup').some(x=>x.id!==s.id&&norm(x.name)===norm(v)))return'Já existe um fornecedor com esse nome.';await save({...s,id:s.id||uid(),type:'sup',name:v,notes:notes.value})},
  s.id&&h('button.btn.bad',{type:'button',onclick:async e=>{const d=e.target.closest('dialog');d.close();await remove([s],'Fornecedor apagado. Os lançamentos continuam.')}},'Apagar'));
}
function profForm(p={}){
  const name=h('input',{value:p.name||''});
  let av=p.avatar||'';
  form(p.id?'Editar perfil':'Novo perfil',[fld('Nome',name,1),h('div.w.fl',{},'Ícone',avatarPick(av,v=>av=v))],async()=>{const v=name.value.trim();if(!v)return'Dê um nome para o perfil.';if(all('profile').some(x=>x.id!==p.id&&norm(x.name)===norm(v)))return'Já existe um perfil com esse nome.';await save({...p,id:p.id||uid(),type:'profile',name:v,avatar:av})},
  p.id&&all('profile').length>1&&h('button.btn.bad',{type:'button',onclick:async e=>{const d=e.target.closest('dialog');if([...all('tx'),...all('rule')].some(t=>t.profileId===p.id)||all('account').some(a=>a.owner===p.id)){d.querySelector('.err').textContent='Este perfil tem contas ou lançamentos. Apague-os ou passe para outra pessoa antes.';return}d.close();await remove([p],'Perfil apagado.')}},'Apagar'));
}
function ruleForm(r){
  const isNew=!r;r=r||{kind:'despesa',freq:'mensal',start:today(),profileId:meId(),accountId:meta.lastAcc};
  let kind=r.kind;const A=h('input.big',{inputmode:'decimal',placeholder:'0,00',value:r.amount?plain(r.amount):'','aria-label':'Valor'}),desc=h('input',{value:r.desc||'',placeholder:'Ex.: Aluguel, Salário'}),acc=select({},[...accOpts(r.accountId),['','Sem conta']],r.accountId),to=select({},accOpts(r.toAccountId),r.toAccountId);
  const sup=h('input',{list:'sups',value:get(r.supplierId)?.name||'',placeholder:'Opcional'}),freq=select({},Object.entries(FREQ).map(([k,v])=>[k,v[0]]),r.freq),start=h('input',{type:'date',value:r.start}),end=h('input',{type:'date',value:r.end||''}),prof=select({},profOpts(),r.profileId),auto=h('input',{type:'checkbox',checked:!!r.auto});
  const dayOpts=first=>[['',first],['u','1º dia útil do mês'],...Array.from({length:31},(_,i)=>[String(i+1),'Dia '+(i+1)])];
  const dueS=select({},dayOpts('Mesmo dia do início'),String(r.due||'')),payS=select({},dayOpts('Igual ao vencimento'),String(r.pay||'')),dueL=fld('Vencimento',dueS),payL=fld('Previsão de pagamento',payS),vari=h('input',{type:'checkbox',checked:!!r.variable}),variL=h('label.c.w',{},vari,'Valor variável (o valor acima é uma estimativa; informo o real ao pagar)');
  let cat=catSelect(kind,r.catId);const catL=fld('Categoria',cat),toL=fld('Para a conta',to),supL=fld('Fornecedor',sup),K=select({},[['despesa','Despesa'],['receita','Receita'],['transferencia','Transferência']],kind),hint=h('div.sm.mut.w');
  const draw=()=>{const t=kind==='transferencia';dueL.style.display=payL.style.display=FREQ[freq.value][1]?'':'none';variL.style.display=t?'none':'';toL.style.display=t?'':'none';catL.style.display=supL.style.display=t?'none':'';hint.textContent=!isNew?'O que já passou não muda. As alterações valem daqui para frente.':start.value&&start.value<today()?`Os lançamentos desde ${br(start.value)} serão criados.`:''};
  freq.onchange=()=>draw();K.onchange=()=>{kind=K.value;offCard(acc,kind);const c=catSelect(kind);cat.replaceWith(c);cat=c;draw()};start.oninput=draw;draw();
  form(isNew?'Nova recorrência':'Editar recorrência',[h('div.w',{},A),fld('Tipo',K),fld('Descrição',desc),fld('Conta',acc),toL,catL,supL,fld('Repete',freq),fld('Começa em',start),dueL,payL,variL,fld('Até (opcional)',end),all('profile').length>1&&fld('De quem',prof),h('label.c.w',{},auto,'Marcar sozinho como pago quando chegar a data'),hint,supList()],async()=>{
    const c=parseMoney(A.value);if(!c||c<0)return'Informe o valor, por exemplo 45,90.';if(!okDate(start.value))return'Informe a data de início.';if(end.value&&end.value<start.value)return'A data final é anterior ao início.';
    const t=kind==='transferencia';if(t&&(!acc.value||acc.value===to.value||!to.value))return'Escolha duas contas diferentes para transferir.';
    let from=r.from||null;
    if(!isNew){const paid=all('tx').filter(x=>x.ruleId===r.id&&x.paid).map(x=>x.id.slice(-10)).sort().pop()||'';from=addDays(paid>today()?paid:today(),1)}
    await save({...r,id:r.id||uid(),type:'rule',kind,amount:c,desc:desc.value.trim(),accountId:acc.value||null,toAccountId:t?to.value:null,catId:t?null:cat.value||null,supplierId:t?null:await supplierId(sup.value),freq:freq.value,due:FREQ[freq.value][1]?(dueS.value==='u'?'u':+dueS.value||null):null,pay:FREQ[freq.value][1]?(payS.value==='u'?'u':+payS.value||null):null,variable:!t&&vari.checked,start:start.value,end:end.value||null,from,profileId:prof.value||meId(),auto:auto.checked});
    if(isNew&&!t)toast(auto.checked?'Recorrência criada. Os próximos já aparecem nos lançamentos.':kind==='receita'?'Recorrência criada. Ela já aparece em “A receber”.':'Recorrência criada. Ela já aparece em “A pagar”.');
  },!isNew&&h('button.btn.bad',{type:'button',onclick:async e=>{e.target.closest('dialog').close();await remove([r],'Recorrência apagada. Os lançamentos antigos continuam.')}},'Apagar'));
  A.focus();
}
