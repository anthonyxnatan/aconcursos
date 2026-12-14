/* ---------- questões: praticar, simulado e desempenho ---------- */
const BANCAS={cebraspe:'Cebraspe',fgv:'FGV',avalia:'Instituto Avalia',aocp:'Instituto AOCP',quadrix:'Quadrix',idib:'IDIB',cesgranrio:'Cesgranrio'};
const CBANCA={ufba:'avalia',ifg:'aocp',angra:'idib',confef:'quadrix',cgu:'cebraspe',rfb:'fgv',bacen:'fgv',petro:'cesgranrio'};
const LET='ABCDE';
// embaralha as alternativas de forma fixa por questão (o gabarito não fica sempre na mesma letra)
QB.forEach(q=>{if(q.o===CE)return;let h=0;for(const ch of q.id+'aconcursos')h=(h*31+ch.charCodeAt(0))>>>0;const idx=q.o.map((_,i)=>i);for(let i=idx.length-1;i>0;i--){h=(h*1103515245+12345)>>>0;const j=h%(i+1);[idx[i],idx[j]]=[idx[j],idx[i]]}const right=q.o[q.c];q.o=idx.map(i=>q.o[i]);q.c=q.o.indexOf(right)});
let qTab='pr',qf={d:'',b:'',m:'all',meu:true},qList=null,qi=0,qSel=null,qRev=false,sim=null,simT=0,zArm=false;
const isCE=q=>q.o===CE;
function qSug(q){return q.s.map(x=>Array.isArray(x)?{d:x[0],i:x[1]}:{d:q.d,i:x}).filter(x=>disc(x.d)&&disc(x.d).a[x.i])}
function qAss(q){const s=qSug(q)[0];return s?disc(s.d).a[s.i][0]:''}
function qRecord(q,a){const ok=a===q.c,r=QS.r[q.id]||{n:0,k:0};r.a=a;r.ok=ok?1:0;r.t=isoL(today);r.n=(r.n||0)+1;r.k=(r.k||0)+(ok?1:0);QS.r[q.id]=r;saveProg();return ok}
function qCard(q,o){
  // o: {name, chosen, rev, idx}
  const d=disc(q.d),ch=o.chosen,rev=o.rev,nm=o.name||'q';
  const opts=q.o.map((t,i)=>{const cls=rev?(i===q.c?' right':i===ch?' wrong':''):(i===ch?' sel':'');return '<button type="button" class="qop'+cls+'" data-qo="'+i+'" data-qn="'+nm+'"'+(rev?' disabled':'')+' aria-pressed="'+(i===ch)+'"><span class="ql">'+(isCE(q)?(i?'E':'C'):LET[i])+'</span><span>'+esc(t)+'</span></button>'}).join('');
  let fb='';
  if(rev){const ok=ch===q.c;fb='<div class="qfb '+(ok?'ok':'bad')+'"><b>'+(ch==null?'Sem resposta. ':ok?'Você acertou! ':'Você errou. ')+'Gabarito: '+(isCE(q)?q.o[q.c]:LET[q.c])+'</b><p>'+esc(q.e)+'</p><div class="qsug"><span>Aulas sugeridas</span>'+qSug(q).map(x=>'<button type="button" class="chip" data-ql="'+x.d+':'+x.i+'" style="--c:'+disc(x.d).c+'"><i></i>'+esc(disc(x.d).a[x.i][0])+'</button>').join('')+'</div></div>'}
  return '<article class="qc" style="--c:'+d.c+'">'+(o.idx?'<p class="qn">'+o.idx+'</p>':'')+'<div class="qtags"><span class="qd"><i></i>'+esc(d.n)+'</span><span>'+esc(qAss(q))+'</span><span class="qo2" title="Questão escrita pelo Aconcursos no estilo dessa banca">Inédita · estilo '+esc(BANCAS[q.b])+'</span><span>'+(isCE(q)?'Certo ou errado':'Múltipla escolha')+'</span></div><p class="qe">'+esc(q.q)+'</p><div class="qops'+(isCE(q)?' ce':'')+'">'+opts+'</div>'+fb+'</article>';
}
function qFilter(){const ms=prof?concOf(prof).m:null;return QB.filter(q=>(!qf.d||q.d===qf.d)&&(!qf.b||q.b===qf.b)&&(!qf.meu||!ms||ms.includes(q.d))&&(qf.m==='all'||(qf.m==='new'&&!QS.r[q.id])||(qf.m==='wrong'&&QS.r[q.id]&&!QS.r[q.id].ok))).map(q=>q.id)}
function qTabs(){return '<div class="qtabs" role="tablist"><a href="#questoes" role="tab" aria-selected="'+(qTab==='pr')+'">Praticar</a><a href="#simulado" role="tab" aria-selected="'+(qTab==='si')+'">Simulado</a><a href="#desempenho" role="tab" aria-selected="'+(qTab==='de')+'">Desempenho</a></div>'}
function renderQ(){
  const el=$('qv');if(!el)return;
  if(qTab==='si'){el.innerHTML=qTabs()+simHTML();bindSim();return}
  if(qTab==='de'){el.innerHTML=qTabs()+statsHTML();return}
  if(!qList){qList=qFilter();qi=0;qSel=null;qRev=false}
  const ms=prof?concOf(prof).m:null;
  let h=qTabs()+'<div class="qhead"><div><h1 class="hd">Questões</h1><p class="lead">Resolva, veja o gabarito comentado e vá direto para a aula do assunto.</p></div></div>';
  h+='<div class="sels qsels"><label class="sel"><span>Matéria</span><select id="qD"><option value="">Todas</option>'+D.filter(d=>QB.some(q=>q.d===d.id)).map(d=>'<option value="'+d.id+'"'+(qf.d===d.id?' selected':'')+'>'+esc(d.n)+' ('+QB.filter(q=>q.d===d.id).length+')</option>').join('')+'</select></label><label class="sel"><span>Estilo da banca</span><select id="qB"><option value="">Todas</option>'+Object.keys(BANCAS).filter(b=>QB.some(q=>q.b===b)).map(b=>'<option value="'+b+'"'+(qf.b===b?' selected':'')+'>'+BANCAS[b]+'</option>').join('')+'</select></label><label class="sel"><span>Mostrar</span><select id="qM"><option value="all"'+(qf.m==='all'?' selected':'')+'>Todas</option><option value="new"'+(qf.m==='new'?' selected':'')+'>Não respondidas</option><option value="wrong"'+(qf.m==='wrong'?' selected':'')+'>Que eu errei</option></select></label>'+(ms?'<label class="ck"><input type="checkbox" id="qMeu"'+(qf.meu?' checked':'')+'> Só matérias de '+esc(concOf(prof).sg)+'</label>':'')+'</div>';
  if(!qList.length){h+='<div class="qempty"><b>'+(qf.m==='wrong'?'Nenhuma questão errada com esses filtros.':qf.m==='new'?'Você já respondeu todas as questões desses filtros.':'Nenhuma questão com esses filtros.')+'</b><p>Mude os filtros ou volte depois: o banco cresce com o tempo.</p></div>';el.innerHTML=h;bindQ();return}
  const q=QB.find(x=>x.id===qList[qi]),prev=QS.r[q.id];
  h+='<div class="qbar"><span>Questão '+(qi+1)+' de '+qList.length+'</span>'+(prev&&!qRev?'<em class="'+(prev.ok?'y':'n')+'">Você '+(prev.ok?'acertou':'errou')+' da última vez</em>':'')+'<span class="qpb"><i style="width:'+Math.round((qi+1)/qList.length*100)+'%"></i></span></div>';
  h+=qCard(q,{chosen:qSel,rev:qRev});
  h+='<div class="qact"><button class="btn" type="button" id="qPrev"'+(qi?'':' disabled')+'>Anterior</button>'+(qRev?'<button class="btn pri" type="button" id="qNext">'+(qi<qList.length-1?'Próxima questão':'Recomeçar')+'</button>':'<button class="btn pri" type="button" id="qGo"'+(qSel==null?' disabled':'')+'>Responder</button>')+'</div>';
  el.innerHTML=h;bindQ();
}
function bindQ(){
  const re=()=>{qList=null;renderQ()};
  const a=$('qD'),b=$('qB'),c=$('qM'),m=$('qMeu');
  if(a)a.onchange=()=>{qf.d=a.value;re()};if(b)b.onchange=()=>{qf.b=b.value;re()};if(c)c.onchange=()=>{qf.m=c.value;re()};if(m)m.onchange=()=>{qf.meu=m.checked;re()};
  const go=$('qGo');if(go)go.onclick=()=>{const q=QB.find(x=>x.id===qList[qi]);const ok=qRecord(q,qSel);qRev=true;renderQ();toast(ok?'Resposta certa':'Resposta errada');const f=document.querySelector('#qv .qfb');if(f)f.scrollIntoView({behavior:RM.matches?'auto':'smooth',block:'nearest'})};
  const nx=$('qNext');if(nx)nx.onclick=()=>{qi=qi<qList.length-1?qi+1:0;qSel=null;qRev=false;renderQ();$('qv').scrollIntoView({block:'start'})};
  const pv=$('qPrev');if(pv)pv.onclick=()=>{if(qi){qi--;qSel=null;qRev=false;renderQ()}};
}
document.addEventListener('click',e=>{
  const op=e.target.closest('[data-qo]');
  if(op&&!op.disabled){const i=+op.dataset.qo,n=op.dataset.qn;
    if(n==='q'){qSel=i;op.parentElement.querySelectorAll('.qop').forEach(x=>{const on=x===op;x.classList.toggle('sel',on);x.setAttribute('aria-pressed',on)});const g=$('qGo');if(g)g.disabled=false;return}
    if(sim&&!sim.done){sim.ans[n]=i;op.parentElement.querySelectorAll('.qop').forEach(x=>{const on=x===op;x.classList.toggle('sel',on);x.setAttribute('aria-pressed',on)});const c=$('sCnt');if(c)c.textContent=Object.keys(sim.ans).length+' de '+sim.qs.length+' respondidas';return}
  }
  const ql=e.target.closest('[data-ql]');if(ql){const [d,i]=ql.dataset.ql.split(':');openLesson(d,+i);return}
  const tr=e.target.closest('[data-qtrain]');if(tr){qf.d=tr.dataset.qtrain;qf.m='all';qList=null;location.hash='#questoes';return}
  if(e.target.closest('#dWrong')){qf={d:'',b:'',m:'wrong',meu:false};qList=null;location.hash='#questoes';return}
  if(e.target.closest('#dZero')){if(!zArm){zArm=true;e.target.closest('#dZero').textContent='Toque de novo para zerar';return}QS={r:{},sims:[]};zArm=false;saveProg();renderQ();toast('Estatísticas zeradas');return}
});
// ---------- simulado ----------
function simPick(cid,n){
  const c=CONC.find(x=>x.id===cid)||CONC[0],b=CBANCA[c.id];
  const ms=c.m.filter(d=>QB.some(q=>q.d===d));
  const w=ms.map(d=>Q[d]||4),tw=w.reduce((a,x)=>a+x,0);
  let al=ms.map((d,i)=>Math.floor(n*w[i]/tw));
  const rest=ms.map((d,i)=>[n*w[i]/tw-al[i],i]).sort((x,y)=>y[0]-x[0]);
  for(let k2=0;al.reduce((a,x)=>a+x,0)<n&&k2<rest.length;k2++)al[rest[k2][1]]++;
  const out=[];
  ms.forEach((d,i)=>{
    const pool=QB.filter(q=>q.d===d).map(q=>({q,sc:(q.b===b?2:0)+(QS.r[q.id]?0:1)+Math.random()})).sort((x,y)=>y.sc-x.sc);
    pool.slice(0,al[i]).forEach(x=>out.push(x.q.id));
  });
  if(out.length<n){QB.filter(q=>ms.includes(q.d)&&!out.includes(q.id)).slice(0,n-out.length).forEach(q=>out.push(q.id))}
  return out;
}
function simHTML(){
  const opts=[...new Set((prof?Object.keys(PLANS):[]).concat(CONC.map(c=>c.id)))];
  if(!sim||sim.setup){
    const cid=(sim&&sim.conc)||(prof?prof.conc:'ufba'),c=CONC.find(x=>x.id===cid),b=CBANCA[cid],n=(sim&&sim.n)||10;
    const ms=c.m.filter(d=>QB.some(q=>q.d===d)),avail=QB.filter(q=>ms.includes(q.d)).length;
    const last=QS.sims.slice(-1)[0];
    return '<div class="qhead"><div><h1 class="hd">Simulado</h1><p class="lead">Uma prova cronometrada no formato do seu concurso. No fim, você vê a nota, o desempenho por matéria e o gabarito comentado.</p></div></div>'
      +'<div class="simset"><label class="sel"><span>Concurso</span><select id="sC">'+opts.map(id=>{const x=CONC.find(y=>y.id===id);return '<option value="'+id+'"'+(id===cid?' selected':'')+'>'+esc(x.o+' · '+x.c)+(PLANS[id]?' (seu plano)':'')+'</option>'}).join('')+'</select></label><div class="sel"><span>Número de questões</span><div class="qk">'+[10,20,30].map(v=>'<button type="button" data-sn="'+v+'" aria-pressed="'+(v===n)+'"'+(v>avail?' disabled':'')+'>'+v+'</button>').join('')+'</div></div></div>'
      +'<div class="siminfo"><p><b>Como este simulado é montado</b></p><ul><li>Matérias na proporção do peso que elas têm no conteúdo do concurso: '+ms.map(d=>esc(disc(d).n)).join(', ')+'.</li><li>'+(b?'Prioriza questões no estilo da banca <b>'+esc(BANCAS[b])+'</b>'+(b==='cebraspe'?' (certo ou errado)':'')+'.':'A banca ainda não foi definida, então entram questões de várias bancas.')+'</li><li>Prioriza questões que você ainda não respondeu.</li><li>Todas as questões são inéditas, escritas pelo Aconcursos no estilo das bancas. Não são questões de provas anteriores nem uma previsão garantida da prova.</li></ul><p class="avail">'+avail+' questões disponíveis para este concurso.</p></div>'
      +'<button class="btn pri big" type="button" id="sGo"'+(avail?'':' disabled')+'>Começar simulado</button>'
      +(last?'<p class="lastsim">Último simulado: '+esc((CONC.find(x=>x.id===last.c)||{}).o||'')+' · '+last.ok+' de '+last.n+' ('+Math.round(last.ok/last.n*100)+'%) em '+dName(local(last.t))+'</p>':'');
  }
  if(!sim.done){
    const c=CONC.find(x=>x.id===sim.conc);
    return '<div class="simtop"><div><b>Simulado · '+esc(c.o)+'</b><span id="sCnt">'+Object.keys(sim.ans).length+' de '+sim.qs.length+' respondidas</span></div><span class="tmr" id="sTm">'+fmtT(Date.now()-sim.start)+'</span><button class="btn pri" type="button" id="sEnd">Finalizar</button></div>'
      +sim.qs.map((id,i)=>qCard(QB.find(q=>q.id===id),{name:id,chosen:sim.ans[id],rev:false,idx:'Questão '+(i+1)})).join('')
      +'<div class="qact"><button class="btn" type="button" id="sQuit">Sair sem salvar</button><button class="btn pri" type="button" id="sEnd2">Finalizar simulado</button></div>';
  }
  const r=sim.res,c=CONC.find(x=>x.id===sim.conc),pc=Math.round(r.ok/r.n*100);
  return '<div class="simres"><div class="srt"><div><p>Resultado · '+esc(c.o)+'</p><b>'+r.ok+' de '+r.n+' questões certas</b><span>Tempo: '+fmtT(r.dur)+(r.blank?' · '+r.blank+' em branco':'')+'</span></div><em class="'+(pc>=70?'g':pc>=50?'m':'b')+'">'+pc+'%</em></div><div class="pm">'+Object.keys(r.por).map(d=>{const x=r.por[d],q2=Math.round(x[0]/x[1]*100);return '<div class="pmr" style="--c:'+disc(d).c+'"><span class="pn"><i></i>'+esc(disc(d).n)+'</span><span class="pc">'+x[0]+' de '+x[1]+'</span><span class="pb"><i style="width:'+q2+'%"></i></span><span class="pq">'+q2+'%</span></div>'}).join('')+'</div><div class="qact"><button class="btn" type="button" id="sNew">Fazer outro simulado</button><a class="btn pri" href="#desempenho">Ver meu desempenho</a></div></div><h2 class="rvh">Gabarito comentado</h2>'
    +sim.qs.map((id,i)=>qCard(QB.find(q=>q.id===id),{name:id,chosen:sim.ans[id],rev:true,idx:'Questão '+(i+1)})).join('');
}
const fmtT=ms=>{const s=Math.floor(ms/1000),h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0')};
function bindSim(){
  clearInterval(simT);
  const sc=$('sC');if(sc)sc.onchange=()=>{sim={setup:1,conc:sc.value,n:(sim&&sim.n)||10};renderQ()};
  document.querySelectorAll('[data-sn]').forEach(b=>b.onclick=()=>{sim=Object.assign(sim||{setup:1,conc:$('sC').value},{n:+b.dataset.sn});renderQ()});
  const go=$('sGo');if(go)go.onclick=()=>{const cid=$('sC').value,n=(sim&&sim.n)||10;sim={conc:cid,n,qs:simPick(cid,n),ans:{},start:Date.now(),done:false};renderQ();window.scrollTo({top:0})};
  const end=()=>{const left=sim.qs.length-Object.keys(sim.ans).length;if(left&&!confirmEnd){confirmEnd=true;toast('Faltam '+left+' questões. Toque de novo em Finalizar para entregar.');return}confirmEnd=false;finishSim()};
  ['sEnd','sEnd2'].forEach(i=>{const b=$(i);if(b)b.onclick=end});
  const qt=$('sQuit');if(qt)qt.onclick=()=>{sim={setup:1,conc:sim.conc,n:sim.n};renderQ()};
  const nw=$('sNew');if(nw)nw.onclick=()=>{sim={setup:1,conc:sim.conc,n:sim.n};renderQ();window.scrollTo({top:0})};
  if(sim&&!sim.setup&&!sim.done)simT=setInterval(()=>{const t=$('sTm');if(!t){clearInterval(simT);return}t.textContent=fmtT(Date.now()-sim.start)},1000);
}
let confirmEnd=false;
function finishSim(){
  const por={};let ok=0,blank=0;
  sim.qs.forEach(id=>{const q=QB.find(x=>x.id===id),a=sim.ans[id];por[q.d]=por[q.d]||[0,0];por[q.d][1]++;if(a==null){blank++;return}if(qRecord(q,a)){ok++;por[q.d][0]++}});
  sim.done=true;sim.res={ok,n:sim.qs.length,dur:Date.now()-sim.start,por,blank};
  QS.sims.push({t:isoL(today),c:sim.conc,n:sim.qs.length,ok,dur:sim.res.dur,por});
  if(QS.sims.length>50)QS.sims=QS.sims.slice(-50);
  saveProg();clearInterval(simT);renderQ();window.scrollTo({top:0});
}
// ---------- desempenho ----------
function statsHTML(){
  const R=QS.r,ids=Object.keys(R).filter(id=>QB.some(q=>q.id===id)),n=ids.length,ok=ids.filter(id=>R[id].ok).length,pc=n?Math.round(ok/n*100):0;
  const tent=ids.reduce((a,id)=>a+(R[id].n||1),0),hoje=ids.filter(id=>R[id].t===isoL(today)).length;
  let h='<div class="qhead"><div><h1 class="hd">Seu desempenho</h1><p class="lead">Contamos a sua última resposta em cada questão. Refazer uma questão atualiza o resultado.</p></div></div>';
  if(!n)return h+'<div class="qempty"><b>Você ainda não respondeu nenhuma questão.</b><p>Comece pela aba Praticar ou faça um simulado.</p><a class="btn pri" href="#questoes">Praticar agora</a></div>';
  h+='<div class="prog"><div class="pt"><div><b>'+ok+' de '+n+' questões certas</b><span>'+(QB.length-n)+' questões do banco ainda não respondidas</span></div><em>'+pc+'%</em></div><div class="pbig"><i style="width:'+pc+'%"></i></div></div>';
  h+='<div class="stats s4"><div><b>'+n+'</b><span>questões respondidas</span></div><div><b>'+(n-ok)+'</b><span>questões erradas</span></div><div><b>'+hoje+'</b><span>respondidas hoje</span></div><div><b>'+QS.sims.length+'</b><span>simulados feitos</span></div></div>';
  const byD=D.map(d=>{const x=ids.filter(id=>QB.find(q=>q.id===id).d===d.id);return {d,n:x.length,ok:x.filter(id=>R[id].ok).length,tot:QB.filter(q=>q.d===d.id).length}}).filter(x=>x.tot);
  h+='<details class="pmat" open><summary>Por matéria</summary><div class="pm">'+byD.map(x=>{const q2=x.n?Math.round(x.ok/x.n*100):0;return '<button type="button" class="pmr" data-qtrain="'+x.d.id+'" style="--c:'+x.d.c+'"><span class="pn"><i></i>'+esc(x.d.n)+'</span><span class="pc">'+(x.n?x.ok+' de '+x.n+' certas':'não começou')+' · '+x.n+'/'+x.tot+' feitas</span><span class="pb"><i style="width:'+q2+'%"></i></span><span class="pq">'+(x.n?q2+'%':'—')+'</span></button>'}).join('')+'</div></details>';
  const weak=byD.filter(x=>x.n>=2).sort((a,b)=>a.ok/a.n-b.ok/b.n).slice(0,3).filter(x=>x.ok/x.n<.7);
  if(weak.length)h+='<div class="weak"><b>Onde reforçar</b>'+weak.map(x=>{const wr=ids.filter(id=>{const q=QB.find(y=>y.id===id);return q.d===x.d.id&&!R[id].ok}).map(id=>qSug(QB.find(y=>y.id===id))[0]).filter(Boolean);const s=wr[0]||{d:x.d.id,i:0};return '<div class="wk" style="--c:'+x.d.c+'"><span><i></i><b>'+esc(x.d.n)+'</b> · '+Math.round(x.ok/x.n*100)+'% de acerto</span><span class="wa"><button type="button" class="lk" data-ql="'+s.d+':'+s.i+'">Rever aula: '+esc(disc(s.d).a[s.i][0])+'</button><button type="button" class="lk" data-qtrain="'+x.d.id+'">Treinar</button></span></div>'}).join('')+'</div>';
  const byB=Object.keys(BANCAS).map(b=>{const x=ids.filter(id=>QB.find(q=>q.id===id).b===b);return {b,n:x.length,ok:x.filter(id=>R[id].ok).length}}).filter(x=>x.n);
  h+='<details class="pmat"><summary>Por estilo de banca</summary><div class="pm">'+byB.map(x=>{const q2=Math.round(x.ok/x.n*100);return '<div class="pmr" style="--c:var(--acc)"><span class="pn"><i></i>'+esc(BANCAS[x.b])+'</span><span class="pc">'+x.ok+' de '+x.n+'</span><span class="pb"><i style="width:'+q2+'%"></i></span><span class="pq">'+q2+'%</span></div>'}).join('')+'</div></details>';
  if(QS.sims.length)h+='<details class="pmat"><summary>Simulados</summary><div class="pm">'+QS.sims.slice().reverse().map(s=>{const c=CONC.find(x=>x.id===s.c)||{o:''},q2=Math.round(s.ok/s.n*100);return '<div class="pmr" style="--c:var(--acc)"><span class="pn"><i></i>'+esc(c.o)+'</span><span class="pc">'+dName(local(s.t))+' · '+s.ok+' de '+s.n+' · '+fmtT(s.dur)+'</span><span class="pb"><i style="width:'+q2+'%"></i></span><span class="pq">'+q2+'%</span></div>'}).join('')+'</div></details>';
  h+='<div class="qact"><button class="btn" type="button" id="dZero">Zerar estatísticas</button>'+(n-ok?'<button class="btn pri" type="button" id="dWrong">Refazer as '+(n-ok)+' que errei</button>':'')+'</div>';
  return h;
}
