/* ---------- gráficos ---------- */
const nice=v=>{const p=10**Math.floor(Math.log10(v||1));return[1,2,2.5,5,10].map(x=>x*p).find(x=>x>=v)};
const short=c=>{const v=c/100,a=Math.abs(v),f=(n,s)=>n.toLocaleString('pt-BR',{maximumFractionDigits:1})+s;return(v<0?'−':'')+(a>=1e6?f(a/1e6,' mi'):a>=1e4?f(a/1e3,' mil'):f(a,''))};
function frame(W,H,min,max){
  const step=nice((max-min)/4)||100,lo=Math.floor(min/step)*step,hi=Math.max(lo+step,Math.ceil(max/step)*step),L=62,T=10,B=26,y=v=>T+(H-T-B)*(1-(v-lo)/(hi-lo));
  const g=h('g');for(let v=lo;v<=hi+1;v+=step)g.append(h('line',{x1:L,x2:W,y1:y(v),y2:y(v),stroke:'var(--line)'}),h('text',{x:L-8,y:y(v)+4,'text-anchor':'end'},short(v)));
  return{g,y,L,H,B,base:y(Math.max(lo,0))};
}
/* o gráfico é desenhado depois que se sabe a largura disponível */
function chart(label,draw){const box=h('div',{style:'min-height:220px'});let last=0;new ResizeObserver(()=>{const w=Math.round(box.clientWidth);if(w&&w!==last){last=w;const s=h('svg.ch',{viewBox:`0 0 ${w} 220`,height:220,role:'img','aria-label':label});draw(s,w,220);box.replaceChildren(s)}}).observe(box);return box}
function barsChart(data){
  return[h('div.leg',{},h('span',{},h('i',{style:'background:var(--in)'}),'Receitas'),h('span',{},h('i',{style:'background:var(--out)'}),'Despesas')),
  chart('Receitas e despesas por mês',(s,W,H)=>{
    const f=frame(W,H,0,Math.max(100,...data.flatMap(d=>[d.r,d.d]))),bw=(W-f.L)/data.length,w=Math.min(24,Math.max(2,bw/2-6)),every=Math.ceil(data.length*52/(W-f.L));s.append(f.g);
    data.forEach((d,i)=>{const cx=f.L+bw*(i+.5),bar=(v,x,c)=>{const y=f.y(v),hh=f.base-y,r=Math.min(4,hh,w/2);return v>0&&h('path',{d:`M${x},${f.base}V${y+r}q0,${-r} ${r},${-r}H${x+w-r}q${r},0 ${r},${r}V${f.base}Z`,fill:c})};
      s.append(...[bar(d.r,cx-w-1,'var(--in)'),bar(d.d,cx+1,'var(--out)'),i%every===0&&h('text',{x:cx,y:H-6,'text-anchor':'middle'},monthShort(d.k)),
        h('rect',{x:cx-bw/2,y:0,width:bw,height:H-f.B,fill:'transparent',tabindex:0,'aria-label':`${monthName(d.k)}: receitas ${money(d.r)}, despesas ${money(d.d)}`,...hover(monthName(d.k),[['var(--in)',money(d.r),'receitas'],['var(--out)',money(d.d),'despesas'],[null,money(d.r-d.d),'balanço']])})].filter(Boolean))});
  })];
}
function lineChart(data){
  return chart('Saldo total no fim de cada mês',(s,W,H)=>{
    const v=data.map(d=>d.v),f=frame(W,H,Math.min(0,...v),Math.max(100,...v)),bw=(W-f.L)/data.length,X=i=>f.L+bw*(i+.5),every=Math.ceil(data.length*52/(W-f.L)),p=data.map((d,i)=>`${X(i)},${f.y(d.v)}`).join('L');
    s.append(f.g,h('path',{d:`M${X(0)},${f.base}L${p}L${X(data.length-1)},${f.base}Z`,fill:'var(--in)',opacity:.1}),h('path',{d:'M'+p,fill:'none',stroke:'var(--in)','stroke-width':2,'stroke-linejoin':'round'}));
    data.forEach((d,i)=>{if(i%every===0)s.append(h('text',{x:X(i),y:H-6,'text-anchor':'middle'},monthShort(d.k)));
      s.append(h('circle',{cx:X(i),cy:f.y(d.v),r:4.5,fill:'var(--in)',stroke:'var(--card)','stroke-width':2}),h('rect',{x:X(i)-bw/2,y:0,width:bw,height:H-f.B,fill:'transparent',tabindex:0,'aria-label':`${monthName(d.k)}: ${money(d.v)}`,...hover(monthName(d.k),[['var(--in)',money(d.v),'saldo']])}))});
  });
}
function rank(rows,total,color,click,icon){
  const max=Math.max(1,...rows.map(r=>r[1]));
  return rows.map(([id,v,name])=>h(click?'button.bar':'div.bar',{onclick:click&&(()=>click(id)),title:click&&'Ver detalhes'},icon&&icon(id),h('div.bd',{},h('div.hd',{},h('span',{},name),h('span.num',{},money(v),h('span.mut',{},`  ${Math.round(v/total*100)}%`))),h('div.tr',{},h('div.fi',{style:`width:${Math.max(0,v/max*100)}%;background:${color}`})))));
}
const table=(head,rows)=>h('div.scroll',{},h('table',{},h('tr',{},head.map((x,i)=>h(i?'th.num':'th',{},x))),rows.map(r=>h('tr',{},r.map((x,i)=>h(i?'td.num':'td',{},x))))));
const empty=(t,b,i)=>h('div.empty',{},chip(i||'check','#a9b2bd'),h('div',{},t),b&&h('div',{style:'margin-top:12px'},b));
function monthPick(){
  let y=+month.slice(0,4);const box=h('div'),d=dialog('Escolher o mês',box,[h('button.btn',{onclick:()=>{month=ym(today());d.close();render()}},'Mês atual'),h('span.sp'),h('button.btn',{onclick:()=>d.close()},'Fechar')]);
  const draw=()=>box.replaceChildren(h('div.row',{style:'justify-content:center;margin-bottom:14px'},h('button.btn.ico',{'aria-label':'Ano anterior',onclick:()=>{y--;draw()}},ic('chevron-left')),h('b',{style:'min-width:70px;text-align:center'},y),h('button.btn.ico',{'aria-label':'Próximo ano',onclick:()=>{y++;draw()}},ic('chevron-right'))),h('div.months',{},MES.map((m,i)=>{const k=y+'-'+pad(i+1);return h('button.btn'+(k===month?'.pri':''),{onclick:()=>{month=k;d.close();render()}},m)})));draw();
}
const monthNav=()=>h('div.row',{style:'gap:6px'},h('button.btn.ico',{'aria-label':'Mês anterior',onclick:()=>{month=shiftM(month,-1);render()}},ic('chevron-left')),h('button.btn',{title:'Escolher o mês',style:'min-width:188px;justify-content:center',onclick:monthPick},ic('calendar-days'),h('b',{},monthName(month))),h('button.btn.ico',{'aria-label':'Próximo mês',onclick:()=>{month=shiftM(month,1);render()}},ic('chevron-right')));
const newBtn=()=>['despesa','receita','transferencia'].map(k=>h('button.btn'+KLOOK[k][2],{onclick:()=>txForm(null,{kind:k})},ic(KLOOK[k][0]),{despesa:'Despesa',receita:'Receita',transferencia:'Transferir'}[k]));
const card=(ttl,...k)=>h('section.card',{},ttl&&h('h2',{},Array.isArray(ttl)?[ic(ttl[1]),ttl[0]]:ttl),k);
const go=p=>{page=p;entering=true;render();scrollTo(0,0)};
const openLanc=(t,f)=>{tab=t;fl={q:'',acc:'',cat:'',sup:'',...f};go('lanc')};
const openCat=(id,k)=>openLanc(k==='despesa'?'pagos':'recebidos',{cat:id||'-'});

/* ---------- páginas ---------- */
const V={};
V.inicio=()=>{
  const end=monthEnd(month),list=txs(end).filter(t=>ym(t.date)===month&&inView(t)),T=totals(list),accs=accounts().filter(a=>!a.arch),bal=Object.fromEntries(accs.map(a=>[a.id,balance(a)]));
  const tot=k=>sum(accs.filter(k),a=>bal[a.id]),total=tot(()=>1),inv=tot(a=>a.kind==='investimento'),cards=tot(a=>a.kind==='cartao');
  const horizon=month>ym(today())?end:monthEnd(ym(today()));
  const pend=sum(txs(horizon).filter(t=>!isDone(t)),t=>sum(accs,a=>effect(t,a.id)));
  const top=groupBy(list.filter(t=>t.kind==='despesa'&&isDone(t)),t=>topCat(t.catId)?.id),dt=sum(top,x=>x[1]);
  const soon=txs(addDays(today(),15)).filter(t=>!t.paid&&inView(t)&&!(t.kind!=='transferencia'&&isCard(t.accountId))).reverse();
  const from=shiftM(month,-5),yr=txs(end).filter(t=>inView(t)&&isDone(t)&&ym(t.date)>=from);
  const six=Array.from({length:6},(_,i)=>{const k=shiftM(from,i),o=totals(yr.filter(t=>ym(t.date)===k));return{k,r:o.receita,d:o.despesa}});
  const inv2=accs.filter(a=>a.kind==='cartao').map(a=>[a,cardInfo(a)]).filter(([,c])=>c.closed>0);
  const old=!meta.sample&&!meta.dir&&all('tx').length>5&&(!meta.saved||meta.saved<addDays(today(),-14));
  return[h('div.top',{},h('h1',{},'Início'),monthNav()),h('div.row',{style:'margin-bottom:16px'},newBtn()),
    old&&h('div.note',{},ic('triangle-alert'),h('span.x',{},'Seus dados estão só neste computador e sem cópia recente.'),h('button.btn',{onclick:()=>go('aj')},'Fazer cópia')),
    h('section.card.herob',{},chip('banknote',null,'.l'),h('div',{},h('div.lab',{},'Saldo total hoje'),h('div.hero',{},money(total)),h('div.parts',{},h('span',{},ic('landmark'),`Em contas ${money(total-inv-cards)}`),inv!==0&&h('span',{},ic('trending-up'),`Investido ${money(inv)}`),cards!==0&&h('span',{},ic('credit-card'),`Cartões ${money(cards)}`),pend!==0&&h('span',{},ic('calendar-clock'),`Previsto para o fim de ${MES[+horizon.slice(5,7)-1]}: ${money(total+pend)}`)))),
    h('div.grid',{},[['Receitas do mês',T.receita,T.pr,'a receber','arrow-down-left',GREEN,'.pos'],['Despesas do mês',T.despesa,T.pd,'a pagar','arrow-up-right',RED,'.neg'],['Balanço do mês',T.receita-T.despesa,0,'','scale',null,'']].map(([l,v,p,s,i,c,k],n)=>h('div.card.stat',{},chip(i,c),h('div',{},h('div.lab',{},l),h('div.val'+(n===2?(v<0?'.neg':''):k),{},money(v)),h('div.sm.mut',{},n<2?(p?`mais ${money(p)} ${s}`:`nada previsto ${s}`):T.pr||T.pd?`com os previstos: ${money(v+T.pr-T.pd)}`:v<0?'gastou mais do que recebeu':v>0?'sobrou dinheiro':''))))),
    h('div.two',{},
      card(['Onde você mais gastou','chart-column'],top.length?[rank(top.slice(0,6).map(([id,v])=>[id,v,get(id)?.name||'Sem categoria']),dt,'var(--out)',id=>openCat(id,'despesa'),catChip),h('button.link.sm',{onclick:()=>{rp.p='custom';rp.a=month+'-01';rp.b=end;rp.kind='despesa';go('rel')}},'Ver relatório completo')]:empty('Nenhuma despesa paga neste mês.',null,'receipt-text')),
      card(['A pagar e a receber (próximos 15 dias)','calendar-clock'],inv2.map(([a,c])=>invRow(a,c)),soon.slice(0,8).map(t=>txRow(t,'c')),soon.length>8&&h('div.sm.mut',{},`e mais ${soon.length-8}`),!soon.length&&!inv2.length&&empty('Nada pendente. Tudo em dia.'))),
    card(['Receitas e despesas nos últimos 6 meses','chart-column'],barsChart(six))];
};
const payCard=(a,c)=>txForm(null,{kind:'transferencia',amount:c.closed,toAccountId:a.id,accountId:all('account').find(x=>x.id===meta.lastAcc&&x.kind!=='cartao'&&!x.arch)?.id||all('account').find(x=>x.kind==='corrente'&&!x.arch)?.id,desc:'Fatura '+a.name,date:today()});

const invRow=(a,c)=>h('div.item',{},accChip(a),h('div.g',{},h('div',{},'Fatura '+a.name),h('div.mut.sm',{},'vence em '+br(c.due))),c.due<today()&&h('span.tag.late',{},ic('triangle-alert'),'atrasada'),h('b.num.neg',{},'− '+money(c.closed)),h('button.btn.mini.d',{onclick:()=>payCard(a,c)},'Pagar'));
const TABS=[['todos','Todos','layers',null],['pagar','A pagar','clock',RED],['pagos','Pagos','circle-check',RED],['receber','A receber','clock',GREEN],['recebidos','Recebidos','circle-check',GREEN],['transf','Transferências','arrow-left-right',BLUE]];
const onCard=t=>t.kind!=='transferencia'&&isCard(t.accountId);
const inTab={todos:()=>true,pagar:t=>t.kind==='despesa'&&!t.paid,pagos:t=>t.kind==='despesa'&&isDone(t),receber:t=>t.kind==='receita'&&!isDone(t),recebidos:t=>t.kind==='receita'&&isDone(t),transf:t=>t.kind==='transferencia'};
/* A pagar e A receber também mostram atrasados de outros meses e o mês seguinte, para toda recorrência mensal aparecer */
function tabList(k){
  const now=month===ym(today()),wide=now&&(k==='pagar'||k==='receber'),end=monthEnd(month),to=wide&&addMonths(today(),1)>end?addMonths(today(),1):end;
  return txs(to).filter(t=>(ym(t.date)===month||wide&&(t.date>end||isLate(t)))&&inView(t)&&inTab[k](t));
}
function filtered(l){
  const q=norm(fl.q);
  return l.filter(t=>(!fl.acc||(fl.acc==='-'?!get(t.accountId):t.accountId===fl.acc||t.toAccountId===fl.acc))&&(!fl.sup||t.supplierId===fl.sup)&&
    (!fl.cat||(fl.cat==='-'?!get(t.catId)&&t.kind!=='transferencia':t.catId===fl.cat||topCat(t.catId)?.id===fl.cat))&&
    (!q||norm([title(t),catName(t.catId),get(t.supplierId)?.name,t.notes,plain(t.amount)].join(' ')).includes(q)));
}
V.lanc=()=>{
  const box=h('div'),set=k=>e=>{fl[k]=e.target.value;list()},due=tab==='pagar'||tab==='receber',now=month===ym(today());
  const kindOf={pagar:'despesa',pagos:'despesa',receber:'receita',recebidos:'receita'}[tab],cats=all('cat').filter(c=>!c.parent&&(!kindOf||c.kind===kindOf)).sort(byName);
  const bills=tab==='pagar'&&now?accounts().filter(a=>a.kind==='cartao'&&!a.arch).map(a=>[a,cardInfo(a)]).filter(([,c])=>c.closed>0):[];
  function list(){
    const l=filtered(tabList(tab)),T=totals(l),out=[];let day='';const free=!Object.values(fl).some(Boolean),bl=free?bills:[];
    if(due)l.reverse();
    if(bl.length)out.push(h('div.day',{},ic('credit-card'),'Faturas de cartão'),...bl.map(([a,c])=>invRow(a,c)));
    for(const t of l){const g=due&&t.date<month+'-01'?'Atrasados de meses anteriores':due&&t.date>monthEnd(month)?'Próximos vencimentos, em '+MES[+t.date.slice(5,7)-1]:dayName(t.date);if(g!==day){day=g;out.push(h('div.day',{},ic(due&&g[0]==='A'?'triangle-alert':'calendar-days'),g))}out.push(txRow(t,due&&/^(Atrasados|Próximos)/.test(g)))}
    const S=(n,v,c)=>h('span',{},n+' ',h('b'+c,{},money(v))),R=T.receita+T.pr,D=T.despesa+T.pd+sum(bl,([,c])=>c.closed);
    box.replaceChildren(h('div.row.sm.mut',{style:'gap:20px;margin-bottom:12px'},h('span',{},`${l.length+bl.length} ${l.length+bl.length===1?'item':'itens'}`),tab==='todos'?[S('Receitas',R,'.pos'),S('Despesas',D,'.neg'),S('Balanço',R-D,''),T.pr||T.pd?h('span',{},'(inclui previstos)'):null]:tab==='transf'?S('Total',sum(l,t=>t.amount),'.trf'):S({pagar:'Total a pagar',pagos:'Total pago',receber:'Total a receber',recebidos:'Total recebido'}[tab],kindOf==='receita'?R:D,kindOf==='receita'?'.pos':'.neg')),
      h('div.card',{style:'padding-top:4px'},out.length?out:empty({todos:'Nenhum lançamento neste mês.',pagar:'Nada a pagar. Tudo em dia.',pagos:'Nenhuma despesa paga neste mês.',receber:'Nada a receber.',recebidos:'Nenhuma receita recebida neste mês.',transf:'Nenhuma transferência neste mês.'}[tab],null,due?'check':'receipt-text')));
  }
  list();const any=Object.values(fl).some(Boolean);
  return[h('div.top',{},h('h1',{},'Lançamentos'),monthNav()),h('div.row',{style:'margin-bottom:16px'},newBtn()),
    h('div.tabs',{role:'group','aria-label':'Situação'},TABS.map(([k,l,i,c])=>{const n=tabList(k).length+(k==='pagar'&&now?accounts().filter(a=>a.kind==='cartao'&&!a.arch&&cardInfo(a).closed>0).length:0);return h('button.tab'+(k===tab?'.on':''),{'aria-pressed':String(k===tab),style:c&&'--k:'+c,onclick:()=>{tab=k;fl.cat='';render()}},ic(i),l,h('b',{},n))})),
    h('div.fil',{},ic('search'),h('input',{type:'search',placeholder:'Buscar',value:fl.q,'aria-label':'Buscar',oninput:set('q')}),
      select({'aria-label':'Conta',onchange:set('acc')},[['','Todas as contas'],['-','Sem conta'],...accounts().map(a=>[a.id,a.name])],fl.acc),
      tab!=='transf'&&select({'aria-label':'Categoria',onchange:set('cat')},[['','Todas as categorias'],['-','Sem categoria'],...cats.map(c=>[c.id,c.name+(kindOf?'':c.kind==='receita'?' (receita)':'')])],fl.cat),
      tab!=='transf'&&select({'aria-label':'Fornecedor',onchange:set('sup')},[['','Todos os fornecedores'],...all('sup').sort(byName).map(s=>[s.id,s.name])],fl.sup),
      any&&h('button.link.sm',{onclick:()=>openLanc(tab)},'limpar filtros')),box];
};
V.contas=()=>{
  const l=accounts(),act=l.filter(a=>!a.arch);
  const item=a=>{const b=balance(a),c=a.kind==='cartao'&&cardInfo(a);return h('div.item',{},accChip(a),h('button.g',{onclick:()=>openLanc('todos',{acc:a.id})},h('div.t',{},a.name),h('div.mut.sm',{},[KINDS[a.kind],all('profile').length>1&&(get(a.owner)?.name||'Conjunta'),c&&`fatura aberta ${money(c.open)}, fecha em ${br(c.next)}`,c&&c.free!=null&&`limite livre ${money(c.free)}`].filter(Boolean).join(' · ')),c&&c.closed>0&&h('div.sm',{},`Fatura fechada: ${money(c.closed)}, vence em ${br(c.due)}`)),
    h('b.num'+(b<0?'.neg':''),{},money(b)),c?c.closed>0&&h('button.btn.mini.d',{onclick:()=>payCard(a,c)},'Pagar fatura'):!a.arch&&h('button.btn.mini',{onclick:()=>adjustForm(a)},ic('sliders-horizontal'),'Ajustar saldo'),h('button.btn.mini',{onclick:()=>accForm(a)},ic('pencil'),'Editar'))};
  const grp=[['Contas','landmark',a=>!['investimento','cartao'].includes(a.kind)],['Investimentos','trending-up',a=>a.kind==='investimento'],['Cartões de crédito','credit-card',a=>a.kind==='cartao']];
  return[h('div.top',{},h('h1',{},'Contas e cartões'),h('button.btn.t',{onclick:()=>txForm(null,{kind:'transferencia'})},ic('arrow-left-right'),'Transferir'),h('button.btn.pri',{onclick:()=>accForm()},ic('plus'),'Conta')),
    grp.map(([n,i,f])=>{const x=act.filter(f);return x.length?card('',h('h2.row',{},ic(i),h('span',{style:'flex:1'},n),h('span.num',{},money(sum(x,a=>balance(a))))),x.map(item)):null}),!act.length&&card('',empty('Nenhuma conta ainda.')),
    l.length>act.length&&h('details',{},h('summary',{},'Contas arquivadas'),card('',l.filter(a=>a.arch).map(item)))];
};
V.rec=()=>{
  const l=all('rule').filter(inView),MF={semanal:52/12,quinzenal:26/12,mensal:1,bimestral:1/2,trimestral:1/3,semestral:1/6,anual:1/12},on=l.filter(r=>!r.paused&&(!r.end||r.end>=today()));
  const m=k=>Math.round(sum(on.filter(r=>r.kind===k),r=>r.amount*MF[r.freq]));
  const next=r=>occurrences(r,addMonths(today(),13)).find(o=>o.date>today())?.date;
  return[h('div.top',{},h('h1',{},'Recorrências'),h('button.btn.pri',{onclick:()=>ruleForm()},ic('plus'),'Recorrência')),
    h('div.grid',{},[['Receitas fixas por mês',m('receita'),'arrow-down-left',GREEN],['Despesas fixas por mês',m('despesa'),'arrow-up-right',RED],['Sobra depois das fixas',m('receita')-m('despesa'),'scale']].map(([a,b,i,c])=>h('div.card.stat',{},chip(i,c),h('div',{},h('div.lab',{},a),h('div.val',{},money(b)))))),h('p.mut.sm.row',{style:'margin-top:0'},'Cada recorrência gera os lançamentos sozinha. Veja em',h('button.link',{onclick:()=>openLanc('pagar')},'A pagar'),'e',h('button.link',{onclick:()=>openLanc('receber')},'A receber')),
    card('',l.length?l.sort((a,b)=>b.amount-a.amount).map(r=>{const n=next(r);return h('div.item',{},r.kind==='transferencia'?chip('arrow-left-right',BLUE):catChip(r.catId),h('button.g',{onclick:()=>ruleForm(r)},h('div.t',{},title(r)),h('div.mut.sm',{},[FREQ[r.freq][0],r.kind==='transferencia'?'transferência':catName(r.catId),r.variable&&'valor variável',r.paused?'pausada':n?'próxima em '+br(n):r.end&&r.end<addMonths(today(),13)?'encerrada em '+br(r.end):''].filter(Boolean).join(' · '))),h('b.num'+KLOOK[r.kind][3],{},(r.kind==='receita'?'+ ':r.kind==='despesa'?'− ':'')+money(r.amount)),
      h('button.btn.mini',{onclick:async()=>{await save(r.paused?{...r,paused:false,from:addDays(today(),1)}:{...r,paused:true});render()}},ic(r.paused?'play':'pause'),r.paused?'Retomar':'Pausar'))}):empty('Aluguel, salário, assinaturas: cadastre uma vez e o aplicativo lança sozinho.',null,'repeat'))];
};
V.orc=()=>{
  const list=txs(monthEnd(month)).filter(t=>ym(t.date)===month&&t.kind==='despesa'),sp=Object.fromEntries(groupBy(list,t=>topCat(t.catId)?.id)),bs=Object.fromEntries(all('budget').map(b=>[b.catId,b]));
  const cats=all('cat').filter(c=>c.kind==='despesa'&&!c.parent).sort(byName),w=cats.filter(c=>bs[c.id]),lim=sum(w,c=>bs[c.id].amount),used=sum(w,c=>sp[c.id]||0);
  const edit=c=>{const b=bs[c.id],v=h('input.big',{inputmode:'decimal',value:b?plain(b.amount):'',placeholder:'0,00','aria-label':'Limite por mês'});form('Limite de '+c.name,[h('div.w.sm.mut',{},'Quanto a casa pode gastar por mês. Deixe em branco para tirar o limite.'),h('div.w',{},v)],async()=>{if(!v.value.trim()){if(b)await save({...b,d:1});return}const a=parseMoney(v.value);if(!a||a<0)return'Informe o valor, por exemplo 800,00.';await save({id:'bud-'+c.id,type:'budget',catId:c.id,amount:a})})};
  return[h('div.top',{},h('h1',{},'Orçamento'),monthNav()),h('p.mut.sm',{style:'margin-top:0'},'O orçamento é da casa: soma os gastos de todos os perfis, incluindo os previstos do mês.'),
    w.length>0&&card(['Total','target'],meter('Limites somados',used,lim)),
    card('Por categoria',cats.sort((a,b)=>!!bs[b.id]-!!bs[a.id]).map(c=>bs[c.id]?h('div.row',{style:'flex-wrap:nowrap'},h('div',{style:'flex:1;min-width:0'},meter(c.name,sp[c.id]||0,bs[c.id].amount,catChip(c))),h('button.btn.mini',{onclick:()=>edit(c)},'Mudar')):h('div.item',{},catChip(c),h('div.g',{},h('div',{},c.name),h('div.mut.sm',{},sp[c.id]?`gasto no mês: ${money(sp[c.id])}`:'sem gastos no mês')),h('button.btn.mini',{onclick:()=>edit(c)},'Definir limite'))))];
};
function meter(n,v,max,icon){const p=v/max,o=v>max;return h('div.bar.mt',{},icon,h('div.bd',{},h('div.hd',{},h('span',{},n),h('span.num',{},`${money(v)} de ${money(max)}`)),h('div.tr',{},h('div.fi',{style:`width:${Math.min(100,p*100)}%;background:${o?'#dc3c3d':p>.85?'var(--acc)':'var(--in)'}`})),h('div.sm'+(o?'.neg':'.mut'),{style:'margin-top:4px'},o?`⚠ Passou ${money(v-max)} do limite`:p>.85?`⚠ Perto do limite: restam ${money(max-v)}`:`Restam ${money(max-v)}`)))}

function range(){
  const t=today(),k=ym(t);
  return{mes:[k+'-01',monthEnd(k)],ant:[shiftM(k,-1)+'-01',monthEnd(shiftM(k,-1))],m3:[shiftM(k,-2)+'-01',monthEnd(k)],m6:[shiftM(k,-5)+'-01',monthEnd(k)],m12:[shiftM(k,-11)+'-01',monthEnd(k)],ano:[t.slice(0,4)+'-01-01',t.slice(0,4)+'-12-31'],custom:[rp.a||k+'-01',rp.b||monthEnd(k)]}[rp.p];
}
const daysBetween=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/864e5);
V.rel=()=>{
  const[a,b]=range(),okR=okDate(a)&&okDate(b)&&a<=b;
  const top=[h('div.top',{},h('h1',{},'Relatórios'),h('button.btn',{onclick:()=>print()},ic('printer'),'Imprimir'),h('button.btn',{onclick:exportCsv},ic('download'),'Baixar planilha')),
    h('div.fil',{},select({'aria-label':'Período',onchange:e=>{const r=range();rp.p=e.target.value;if(rp.p==='custom')[rp.a,rp.b]=r;render()}},[['mes','Este mês'],['ant','Mês passado'],['m3','Últimos 3 meses'],['m6','Últimos 6 meses'],['m12','Últimos 12 meses'],['ano','Este ano'],['custom','Escolher datas']],rp.p),
      rp.p==='custom'&&[h('input',{type:'date',value:a,'aria-label':'De',onchange:e=>{rp.a=e.target.value;render()}}),h('input',{type:'date',value:b,'aria-label':'Até',onchange:e=>{rp.b=e.target.value;render()}})],
      h('label.row.sm',{},h('input',{type:'checkbox',checked:rp.prev,onchange:e=>{rp.prev=e.target.checked;render()}}),'Incluir previstos'))];
  if(!okR)return[top,card('',empty('A data final precisa ser depois da inicial.'))];
  const use=t=>inView(t)&&(rp.prev||isDone(t)),pool=txs(b).filter(t=>t.kind!=='transferencia'&&use(t)),cur=pool.filter(t=>t.date>=a);
  // período anterior de mesmo tamanho; meses inteiros comparam com meses inteiros
  const whole=a.endsWith('-01')&&b===monthEnd(ym(b)),nM=(+b.slice(0,4)-+a.slice(0,4))*12+ +b.slice(5,7)-+a.slice(5,7)+1,pa=whole?addMonths(a,-nM):addDays(a,-daysBetween(a,b)-1),pb=addDays(a,-1),prev=pool.filter(t=>t.date>=pa&&t.date<=pb);
  const S=(l,k)=>sum(l.filter(t=>t.kind===k),t=>t.amount),R=S(cur,'receita'),D=S(cur,'despesa'),running=today()>=a&&today()<b;
  const K=rp.kind,mine=cur.filter(t=>t.kind===K),tot=S(cur,K),color=K==='receita'?'var(--in)':'var(--out)';
  const cats=groupBy(mine,t=>topCat(t.catId)?.id),pc=Object.fromEntries(groupBy(prev.filter(t=>t.kind===K),t=>topCat(t.catId)?.id)),subs=groupBy(mine.filter(t=>get(t.catId)?.parent),t=>t.catId),sups=groupBy(mine.filter(t=>get(t.supplierId)),t=>t.supplierId).slice(0,10),ppl=groupBy(mine,t=>t.profileId);
  const name=id=>get(id)?.name||'Sem categoria';
  const last=rp.prev?b:b<today()?b:today(),months=[];for(let k=ym(a);k<=ym(last)&&months.length<240;k=shiftM(k,1)){const l=cur.filter(t=>ym(t.date)===k);months.push({k,r:S(l,'receita'),d:S(l,'despesa')})}
  const accs=accounts().filter(x=>!x.arch),bal=months.filter(m=>m.k<=ym(today())).map(m=>({k:m.k,v:sum(accs,x=>balance(x,monthEnd(m.k)))}));
  const say=[];
  if(D){const c=groupBy(cur.filter(t=>t.kind==='despesa'),t=>topCat(t.catId)?.id)[0];say.push(`O maior gasto foi com ${name(c[0])}: ${money(c[1])}, ou ${Math.round(c[1]/D*100)}% das despesas.`)}
  if(R)say.push(R>=D?`De tudo o que entrou, ${Math.round((R-D)/R*100)}% sobrou.`:`As despesas passaram das receitas em ${money(D-R)}.`);else if(D)say.push('Nenhuma receita no período.');
  const pd=S(prev,'despesa');if(pd&&D&&!running)say.push(D===pd?'As despesas ficaram iguais às do período anterior.':`As despesas ${D>pd?'subiram':'caíram'} ${money(Math.abs(D-pd))} em relação ao período anterior.`);
  if(!running&&pd){const pe=Object.fromEntries(groupBy(prev.filter(t=>t.kind==='despesa'),t=>topCat(t.catId)?.id)),u=groupBy(cur.filter(t=>t.kind==='despesa'),t=>topCat(t.catId)?.id).map(([i,v])=>[i,v-(pe[i]||0)]).sort((x,y)=>y[1]-x[1])[0];if(u&&u[1]>0)say.push(`O que mais aumentou foi ${name(u[0])}: ${money(u[1])} a mais.`)}
  const n=Math.max(1,months.length);
  return[top,
    h('div.grid',{},[['Receitas',R,'arrow-down-left',GREEN],['Despesas',D,'arrow-up-right',RED],['Balanço',R-D,'scale'],['Despesa média por mês',Math.round(D/n),'calendar-days','#56b6f7']].map(([l,v,i,c])=>h('div.card.stat',{},chip(i,c),h('div',{},h('div.lab',{},l),h('div.val'+(v<0?'.neg':''),{},money(v)))))),
    say.length>0&&card('Em resumo',say.map(s=>h('div',{style:'padding:3px 0'},s))),
    h('div.row',{style:'margin:22px 0 12px'},h('div.seg',{},[['despesa','Despesas'],['receita','Receitas']].map(([k,l])=>h('button'+KLOOK[k][2]+(K===k?'.on':''),{'aria-pressed':String(K===k),onclick:()=>{rp.kind=k;render()}},ic(KLOOK[k][0]),l)))),
    h('div.two',{},h('div',{},card('Por categoria',cats.length?[rank(cats.map(([i,v])=>[i,v,name(i)]),tot,color,i=>catDetail(i,mine),catChip),h('div.sm.mut',{},'Clique em uma categoria para ver os detalhes.')]:empty('Nada no período.')),
      all('profile').length>1&&!viewId()&&ppl.length>0&&card('Por pessoa',rank(ppl.map(([i,v])=>[i,v,get(i)?.name||'?']),tot,color,null,profChip))),
      h('div',{},card('Subcategorias que mais pesam',subs.length?rank(subs.slice(0,8).map(([i,v])=>[i,v,catName(i)]),tot,color,null,catChip):empty('Nenhum lançamento com subcategoria.')),
        card(K==='receita'?'De quem você mais recebe':'Fornecedores que mais pesam',sups.length?rank(sups.map(([i,v])=>[i,v,name(i)]),tot,color,null,supChip):empty('Nenhum lançamento com fornecedor.')))),
    cats.length>0&&prev.some(t=>t.kind===K)&&card('Comparação com o período anterior',h('div.sm.mut',{style:'margin-bottom:8px'},`Anterior: ${br(pa)} a ${br(pb)}.${running?' O período atual ainda não terminou.':''}`),table(['Categoria','Anterior','Atual','Diferença'],[...new Set([...cats.map(c=>c[0]),...Object.keys(pc)])].map(i=>{const v=cats.find(c=>c[0]===i)?.[1]||0,p=pc[i]||0;return[name(i),money(p),money(v),(v>p?'+':'')+money(v-p)]}))),
    card('Receitas x despesas por mês',barsChart(months.length?months:[{k:ym(a),r:0,d:0}]),h('details',{},h('summary',{},'Ver em tabela'),table(['Mês','Receitas','Despesas','Balanço'],months.map(m=>[monthName(m.k),money(m.r),money(m.d),money(m.r-m.d)])))),
    bal.length>1&&card('Saldo total no fim de cada mês',lineChart(bal),h('details',{},h('summary',{},'Ver em tabela'),table(['Mês','Saldo'],bal.map(m=>[monthName(m.k),money(m.v)]))))];
};
const supChip=id=>{const n=get(id)?.name||'',a=auto(n);return chip(a?a[1]:'store',COLORS[hash(norm(n))%COLORS.length])};
function catDetail(id,list){
  const l=list.filter(t=>(topCat(t.catId)?.id||'')===id),g=groupBy(l,t=>t.catId===id?'':t.catId);
  dialog(get(id)?.name||'Sem categoria',[h('div.val',{},money(sum(l,t=>t.amount))),id&&rank(g.map(([i,v])=>[i,v,i?get(i)?.name:'Sem subcategoria']),sum(l,t=>t.amount),l[0]?.kind==='receita'?'var(--in)':'var(--out)'),h('h2',{style:'margin-top:18px'},'Maiores lançamentos'),table(['Lançamento','Data','Valor'],[...l].sort((a,b)=>b.amount-a.amount).slice(0,12).map(t=>[title(t),br(t.date),money(t.amount)]))],[h('span.sp'),h('button.btn',{onclick:e=>e.target.closest('dialog').close()},'Fechar')]);
}
function download(name,txt,type){const a=h('a',{href:URL.createObjectURL(new Blob([txt],{type})),download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
function exportCsv(){
  const[a,b]=range(),q=s=>{s=String(s??'');if(/^[=+@\-\t]/.test(s))s="'"+s;return'"'+s.replace(/"/g,'""')+'"'};
  const rows=txs(b).filter(t=>t.date>=a&&inView(t)&&(rp.prev||isDone(t))).reverse().map(t=>[br(t.date),t.kind==='transferencia'?'transferência':t.kind,title(t),topCat(t.catId)?.name,get(get(t.catId)?.parent)?get(t.catId).name:'',get(t.supplierId)?.name,get(t.accountId)?.name,get(t.toAccountId)?.name,get(t.profileId)?.name,isDone(t)?'pago':'previsto',t.due?br(t.due):''].map(q).concat(((t.kind==='despesa'?-1:1)*t.amount/100).toFixed(2).replace('.',',')).join(';'));
  download(`lancamentos-${a}-a-${b}.csv`,'\ufeff'+['Data;Tipo;Descrição;Categoria;Subcategoria;Fornecedor;Conta;Conta de destino;Pessoa;Situação;Vencimento;Valor',...rows].join('\r\n'),'text/csv');
}
V.cat=()=>[h('div.top',{},h('h1',{},'Categorias'),h('div.seg',{},[['despesa','Despesas'],['receita','Receitas']].map(([k,l])=>h('button'+KLOOK[k][2]+(catKind===k?'.on':''),{onclick:()=>{catKind=k;render()}},ic(KLOOK[k][0]),l))),h('button.btn.pri',{onclick:()=>catForm({kind:catKind})},ic('plus'),'Categoria')),
  h('div.two',{},[0,1].map(col=>h('div',{},all('cat').filter(c=>c.kind===catKind&&!c.parent).sort(byName).filter((_,i)=>i%2===col).map(p=>card('',h('div.row',{style:'margin-bottom:8px'},catChip(p),h('button',{style:'flex:1;text-align:left;font-weight:600',onclick:()=>catForm(p)},p.name),h('button.link.sm',{onclick:()=>catForm({kind:p.kind,parent:p.id})},'+ subcategoria')),all('cat').filter(c=>c.parent===p.id).sort(byName).map(c=>h('button.item',{style:'padding:7px 0',onclick:()=>catForm(c)},catChip(c,'.s'),c.name)))))))];
V.forn=()=>{
  const l=all('sup').sort(byName),yr=addMonths(today(),-12),s=Object.fromEntries(groupBy(txs(today()).filter(t=>t.date>yr&&isDone(t)&&inView(t)&&t.kind==='despesa'),t=>t.supplierId));
  return[h('div.top',{},h('h1',{},'Fornecedores'),h('button.btn.pri',{onclick:()=>supForm()},ic('plus'),'Fornecedor')),card('',l.length?l.map(x=>h('div.item',{},supChip(x.id),h('button.g',{onclick:()=>supForm(x)},h('div.t',{},x.name),h('div.sm.mut',{},x.notes||'')),h('span.sm.mut',{},s[x.id]?`${money(s[x.id])} em 12 meses`:'sem gastos em 12 meses'))):empty('Os fornecedores são criados sozinhos quando você digita um nome no lançamento.',null,'store'))];
};
V.perf=()=>[h('div.top',{},h('h1',{},'Perfis'),h('button.btn.pri',{onclick:()=>profForm()},ic('plus'),'Perfil')),h('p.mut.sm',{style:'margin-top:0'},'Cada lançamento pertence a uma pessoa. No menu, no alto, escolha ver tudo junto ou só uma pessoa.'),
  card('',all('profile').sort(byName).map(p=>h('div.item',{},profChip(p.id),h('div.g',{},h('div',{},p.name)),p.id===meta.me?h('span.tag',{},'usa este computador'):h('button.link.sm',{onclick:async()=>{await setMeta('me',p.id);render()}},'é quem usa este computador'),h('button.btn',{onclick:()=>profForm(p)},ic('pencil'),'Editar'))))];
/* arquivo de recorrências: casa tudo pelo nome, para não duplicar o que já foi cadastrado */
async function importPack(j){
  if(meta.sample)return toast('Apague o exemplo primeiro e depois adicione o arquivo.');
  if(!Array.isArray(j.itens)||!j.perfil||!j.conta)return toast('Arquivo incompleto.');
  const add=[],find=(type,f)=>[...all(type),...add.filter(x=>x.type===type)].find(f),put=r=>(add.push(r),r);
  let p=find('profile',x=>norm(x.name)===norm(j.perfil)||norm(x.name).startsWith(norm(j.perfil)+' '))||put({id:'lc-p-'+slug(j.perfil),type:'profile',name:j.perfil,avatar:j.avatar||''});
  const isBank=a=>a.kind!=='cartao'&&!a.arch&&(a.bank||guessBank(a.name))===j.conta.banco;
  const acc=find('account',a=>isBank(a)&&a.owner===p.id)||find('account',a=>isBank(a)&&!a.owner)||put({id:'lc-a-'+j.conta.banco+'-'+slug(j.perfil),type:'account',name:j.conta.nome,kind:'corrente',bank:j.conta.banco,initial:0,owner:p.id});
  const cat=(kind,mae,sub)=>{
    const m=find('cat',c=>c.kind===kind&&!c.parent&&norm(c.name)===norm(mae))||put({id:cid(kind,mae),type:'cat',kind,name:mae,parent:null});
    if(!sub)return m.id;return(find('cat',c=>c.parent===m.id&&norm(c.name)===norm(sub))||put({id:cid(kind,mae,sub),type:'cat',kind,name:sub,parent:m.id})).id};
  let n=0;
  for(const i of j.itens){
    const id='lc-'+i.key;if(recs.has(id))continue;
    const s=find('sup',x=>norm(x.name)===norm(i.fornecedor))||put({id:'lc-s-'+slug(i.fornecedor),type:'sup',name:i.fornecedor});
    const kind=i.tipo==='receita'?'receita':'despesa';put({id,type:'rule',kind,amount:i.valor,desc:i.nome,accountId:i.semConta?null:acc.id,toAccountId:null,catId:cat(kind,...i.categoria),supplierId:s.id,profileId:p.id,freq:'mensal',start:j.inicio+'-01',end:null,due:i.venc,pay:i.previsao,variable:!!i.variavel,auto:false});n++;
  }
  if(!n)return toast('Esses lançamentos já estavam no aplicativo.');
  await save(add);if(!get(meta.me))await setMeta('me',p.id);await setMeta('lastAcc',acc.id);
  toast(`${n} recorrências adicionadas.`);month=j.inicio;tab=j.itens.every(i=>i.tipo==='receita')?'receber':'pagar';page='lanc';entering=true;render();
}
function pickFile(){const i=h('input',{type:'file',accept:'.json,application/json'});i.onchange=async()=>{const f=i.files[0];if(!f)return;let l;try{const j=JSON.parse(await f.text());if(j.app==='meu-financeiro'&&j.pacote)return await importPack(j)}catch{}try{l=readFileData(await f.text())}catch(e){return toast(e instanceof SyntaxError?'Este arquivo não é uma cópia deste aplicativo.':e.message)}
  if(!all('profile').length){await merge(l);return render()}
  const c=await ask('Usar esta cópia',`O arquivo tem ${l.filter(r=>r.type==='tx'&&!r.d).length} lançamentos. Juntar soma as novidades do arquivo ao que você tem. Restaurar volta tudo a como estava na cópia${meta.dir?', nos dois computadores':''}.`,[['m','Juntar'],['r','Restaurar','.pri']]);
  if(c==='m'){const n=await merge(l);queueSync();toast(n?`${n} registros atualizados.`:'Não havia nada novo no arquivo.')}
  if(c==='r'){const ids=new Set(l.map(r=>r.id));await save([...l,...[...recs.values()].filter(r=>!ids.has(r.id)&&!r.d).map(r=>({...r,d:1}))]);toast('Cópia restaurada.')}
  render()};i.click()}
async function backup(){download(`copia-financeiro-${today()}.json`,dump(),'application/json');await setMeta('saved',today());render()}
V.aj=()=>[h('div.top',{},h('h1',{},'Ajustes e cópia')),
  card(['Aparência','moon'],h('div.seg',{},[['dark','Escuro','moon'],['light','Claro','sun']].map(([k,l,i])=>h('button'+((document.documentElement.dataset.theme||'dark')===k?'.on':''),{onclick:()=>{setTheme(k);render()}},ic(i),l)))),
  card(['Juntar os dois computadores','folder-sync'],meta.sample?h('p.mut',{},'Disponível depois que você sair dos dados de exemplo.'):!canFolder()?h('p.mut',{},'Este navegador não permite usar uma pasta. Abra o aplicativo no Microsoft Edge ou no Google Chrome.'):meta.dir?[
      h('p',{style:'margin-top:0'},{ok:'✓ Funcionando',perm:'Pausada: o navegador pede sua permissão de novo',err:'Com problema: '+fs.msg,none:'Abrindo a pasta…'}[fs.status],` · pasta “${meta.dir.name}”`,fs.last&&fs.status==='ok'?` · conferida às ${fs.last.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}`:''),fs.status==='ok'&&fs.msg&&h('p.mut.sm',{},fs.msg),
      h('div.row',{},fs.status==='ok'?h('button.btn',{onclick:async()=>{for(const k in fs.seen)delete fs.seen[k];const n=await syncNow(true);render();toast(n?`${n} novidades recebidas.`:'Tudo em dia.')}},'Conferir agora'):h('button.btn.pri',{onclick:askFolder},'Reconectar'),h('button.btn',{onclick:async()=>{await setMeta('dir',null);fs.status='none';render()}},'Desligar'))]
    :[h('p.mut',{style:'margin-top:0'},'Escolha uma pasta do OneDrive, Google Drive ou Dropbox compartilhada entre vocês. Faça isso nos dois computadores, com a mesma pasta. O que um lançar aparece para o outro em instantes. Quem tem acesso à pasta consegue ler os dados.'),h('button.btn.pri',{onclick:async()=>{await pickFolder();render()}},'Escolher a pasta')]),
  card(['Cópia de segurança','save'],h('p.mut',{style:'margin-top:0'},'Os dados ficam no navegador deste computador. Limpar os dados de navegação pode apagá-los, por isso guarde uma cópia.'+(meta.dir?' Com a pasta ligada, uma cópia por dia já é guardada nela, dentro de “copias”.':'')),h('div.row',{},h('button.btn',{onclick:backup},ic('download'),'Baixar cópia'),h('button.btn',{onclick:pickFile},ic('upload'),'Usar uma cópia ou arquivo')),meta.saved&&h('div.sm.mut',{style:'margin-top:10px'},'Última cópia baixada em '+br(meta.saved)+'.')),
  card(['Começar de novo','rotate-ccw'],h('p.mut',{style:'margin-top:0'},'Apaga tudo deste computador. Não mexe nos arquivos da pasta compartilhada.'),h('button.btn.bad',{onclick:async()=>{if(await ask('Apagar tudo deste computador?','Não dá para desfazer. Baixe uma cópia antes, se quiser guardar.',[['y','Apagar tudo','.bad']]))await wipe()}},'Apagar tudo'))];
async function wipe(){clearTimeout(fs.timer);await(fs.busy||0);const t=db.transaction(['recs','meta'],'readwrite');t.objectStore('recs').clear();t.objectStore('meta').clear();await done(t);chan&&chan.postMessage('x');location.reload()}

const setTheme=k=>{document.documentElement.dataset.theme=k;try{localStorage.setItem('mf-tema',k)}catch{}};

/* ---------- primeira abertura ---------- */
function startView(){
  const ps=all('profile');
  if(ps.length)return h('div.start',{},h('h1',{},'Quem usa este computador?'),h('p.mut',{},'Os lançamentos feitos aqui já virão com este nome.'),h('div.card',{},ps.sort(byName).map(p=>h('button.item',{onclick:async()=>{await setMeta('me',p.id);render()}},profChip(p.id),p.name)),h('button.item.mut',{onclick:()=>profForm()},chip('plus','#a9b2bd'),'Outra pessoa')));
  const n=h('input',{placeholder:'Seu nome',autocomplete:'off'}),n2=h('input',{placeholder:'Opcional'}),ac=h('input',{value:'Conta corrente'}),i=h('input',{inputmode:'decimal',placeholder:'0,00'}),err=h('div.err',{role:'alert'});let a1='',a2='';
  return h('div.start',{},h('div.row',{},chip('coins',null,'.l'),h('h1',{},'Meu Financeiro')),h('p.mut',{},'Três informações e você já pode lançar. Tudo pode ser mudado depois.'),
    h('form.card',{novalidate:true,onsubmit:async e=>{e.preventDefault();const a=n.value.trim(),b=n2.value.trim(),c=i.value.trim()?parseMoney(i.value):0;if(!a)return err.textContent='Informe seu nome.';if(norm(a)===norm(b))return err.textContent='Os dois nomes estão iguais.';if(c===null)return err.textContent='O saldo não parece um valor. Exemplo: 1.250,00.';
      const p={id:uid(),type:'profile',name:a,avatar:a1};await save([p,...(b?[{id:uid(),type:'profile',name:b,avatar:a2}]:[]),{id:uid(),type:'account',name:ac.value.trim()||'Conta corrente',kind:'corrente',initial:c,owner:b?p.id:null}]);await setMeta('me',p.id);render()}},
      h('div.f',{},fld('Seu nome',n),fld('Quem mais vai usar',n2),avatarPick('',x=>a1=x),avatarPick('',x=>a2=x),fld('Sua primeira conta',ac),fld('Saldo dela hoje',i)),err,h('div.act',{},h('span.sp'),h('button.btn.pri',{type:'submit'},'Começar'))),
    h('div.card',{},canFolder()&&h('button.item',{onclick:async()=>{if(await pickFolder()&&!all('profile').length)toast('A pasta está ligada, mas ainda não há dados nela. Ligue primeiro o outro computador ou comece por aqui.');render()}},chip('folder-sync'),'Já usamos em outro computador: ligar a pasta compartilhada'),h('button.item',{onclick:pickFile},chip('upload','#56b6f7'),'Tenho um arquivo (cópia ou lançamentos)'),h('button.item',{onclick:sample},chip('sparkles','#b98cff'),'Só quero ver com dados de exemplo')));
}
async function sample(){
  await setMeta('sample',true);const l=[],A='ex-a',B='ex-b',k0=ym(today()),add=(o)=>l.push({id:uid(),type:'tx',profileId:A,accountId:'ex-cc',paid:o.date<=today(),notes:'',desc:'',...o});
  l.push({id:A,type:'profile',name:'Pessoa 1',avatar:'homem'},{id:B,type:'profile',name:'Pessoa 2',avatar:'mulher'},{id:'ex-cc',type:'account',name:'Nubank',kind:'corrente',initial:320000,owner:A},{id:'ex-cj',type:'account',name:'Banco do Brasil',kind:'corrente',initial:150000,owner:null},{id:'ex-in',type:'account',name:'Caixa reserva',kind:'investimento',initial:1200000,owner:null},{id:'ex-ct',type:'account',name:'Cartão Nubank',kind:'cartao',initial:0,owner:A,limit:600000,close:25,due:5});
  const S={};for(const n of['Mercado do Bairro','Posto Avenida','Farmácia Central','Restaurante Bom Prato','Imobiliária'])l.push({id:S[n]='ex-s-'+slug(n),type:'sup',name:n});
  const c=(p,s)=>cid('despesa',p,s),s0=shiftM(k0,-5);
  const R=(o)=>l.push({id:uid(),type:'rule',freq:'mensal',auto:true,...o});
  R({kind:'receita',amount:620000,desc:'Salário',accountId:'ex-cc',catId:'c-r-salario',profileId:A,start:s0+'-05'});R({kind:'receita',amount:540000,desc:'Salário',accountId:'ex-cj',catId:'c-r-salario',profileId:B,start:s0+'-05'});
  R({kind:'despesa',amount:230000,desc:'Aluguel',accountId:'ex-cj',catId:c('Moradia','Aluguel ou financiamento'),supplierId:S['Imobiliária'],profileId:B,start:s0+'-10',auto:false});R({kind:'despesa',amount:11990,desc:'Internet e celular',accountId:'ex-cj',catId:c('Moradia','Internet e telefone'),profileId:B,start:s0+'-15'});R({kind:'transferencia',amount:80000,desc:'Guardar para a reserva',accountId:'ex-cc',toAccountId:'ex-in',profileId:A,start:s0+'-06'});
  for(let m=0;m<6;m++){const k=shiftM(s0,m),d=n=>k+'-'+pad(n),w=[0,3,1,5,2,4][m];
    for(const[n,v,a,p]of[[3,41250,'ex-ct',A],[12,38730,'ex-cj',B],[21,45110,'ex-ct',A]])add({kind:'despesa',date:d(n),amount:v+w*2310,catId:c('Alimentação','Supermercado'),supplierId:S['Mercado do Bairro'],accountId:a,profileId:p});
    add({kind:'despesa',date:d(8),amount:22000+w*900,catId:c('Transporte','Combustível'),supplierId:S['Posto Avenida'],accountId:'ex-ct'});add({kind:'despesa',date:d(14),amount:12890+w*3100,catId:c('Alimentação','Restaurantes'),supplierId:S['Restaurante Bom Prato'],accountId:'ex-ct',profileId:m%2?A:B});
    add({kind:'despesa',date:d(17),amount:6480+w*1500,catId:c('Saúde','Farmácia'),supplierId:S['Farmácia Central'],profileId:B,accountId:'ex-cj'});add({kind:'despesa',date:d(19),amount:15900+w*6400,catId:c('Lazer','Passeios')});
    if(m>0)add({kind:'transferencia',date:d(5),amount:135000,accountId:'ex-cc',toAccountId:'ex-ct',desc:'Fatura do cartão'})}
  l.push({id:'bud-'+cid('despesa','Alimentação'),type:'budget',catId:cid('despesa','Alimentação'),amount:160000},{id:'bud-'+cid('despesa','Lazer'),type:'budget',catId:cid('despesa','Lazer'),amount:50000});
  await save(l);const old=all('tx').filter(t=>t.ruleId&&!t.paid&&t.date<k0+'-01');await save(old.map(t=>({...t,paid:true})));await setMeta('me',A);render();
}

/* ---------- desenho geral ---------- */
function render(){
  untip();const root=$('#root');
  if(!get(meta.me))return root.replaceChildren(startView());
  const y=scrollY,ps=all('profile').sort(byName);
  const who=(id,label,el)=>h('button'+((viewId()||'')===id?'.on':''),{'aria-pressed':String((viewId()||'')===id),title:'Ver '+label,onclick:async()=>{await setMeta('view',id||null);render()}},el,h('span',{},label));
  root.replaceChildren(h('div.app',{},h('nav',{},h('div.brand',{},chip('coins'),'Meu Financeiro'),ps.length>1&&h('div.who',{role:'group','aria-label':'Vendo'},who('','Todos',chip('users','#ffc233')),ps.map(p=>who(p.id,p.name,profChip(p.id)))),
      PAGES.map(p=>p?h('button.nav'+(p[0]===page?'.on':''),{'aria-current':p[0]===page?'page':null,onclick:()=>go(p[0])},ic(p[2]),p[1]):h('div.sep',{},'Cadastros'))),
    h('main'+(entering?'.enter':''),{},meta.sample&&h('div.note',{},ic('sparkles'),h('span.x',{},'Você está vendo dados de exemplo.'),h('button.btn',{onclick:wipe},'Apagar o exemplo e começar')),
      meta.dir&&(fs.status==='perm'||fs.status==='err')&&h('div.note',{},ic('folder-sync'),h('span.x',{},fs.status==='perm'?'A pasta compartilhada está pausada. O navegador pede sua permissão ao abrir.':'Não consegui usar a pasta compartilhada. Seus dados continuam salvos aqui.'),h('button.btn.pri',{onclick:askFolder},'Reconectar')),
      V[page]())));
  entering=false;
  scrollTo(0,y);
}
/* redesenha quando chegam novidades, sem atrapalhar quem está digitando na busca */
function softRender(){const a=document.activeElement;if(a&&a.closest?.('main')&&/^(INPUT|SELECT)$/.test(a.tagName))return;render()}
/* ondinha ao clicar nos botões */
addEventListener('pointerdown',e=>{const b=e.target.closest?.('.btn');if(!b)return;const r=b.getBoundingClientRect(),s=Math.max(r.width,r.height),x=h('span.rip',{style:`width:${s}px;height:${s}px;left:${e.clientX-r.left-s/2}px;top:${e.clientY-r.top-s/2}px`});b.append(x);setTimeout(()=>x.remove(),520)});
addEventListener('keydown',e=>{if(e.key.toLowerCase()==='n'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&get(meta.me)&&!document.querySelector('dialog[open]')&&!/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName)){e.preventDefault();txForm()}});
(async()=>{
  try{
    await openDb();await loadAll();if(!meta.device)await setMeta('device',uid().slice(-6));await seed();await materialize();navigator.storage?.persist?.();render();
    if(chan)chan.onmessage=async()=>{await loadAll();softRender()};
    let day=today();const tick=async()=>{if(document.hidden)return;if(today()!==day){day=today();await materialize();softRender()}if(meta.dir)await syncNow()};
    if(meta.dir)syncNow(true);setInterval(tick,20000);addEventListener('focus',tick);
  }catch(e){$('#root').replaceChildren(h('div.start',{},h('h1',{},'Não foi possível abrir'),h('p',{},'O navegador não deixou guardar os dados neste computador. Abra no Edge ou no Chrome, fora da janela anônima.'),h('p.mut.sm',{},String(e?.message||e))))}
})();
