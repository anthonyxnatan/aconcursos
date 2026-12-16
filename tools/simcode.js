const simKey=cid=>SIMX[cid]?cid:SIMX[baseId(cid)]?baseId(cid):keyOf(concOf({conc:cid}));
const simCfg=cid=>SIMX[simKey(cid)];
const qFmtOk=(q,f)=>f==='ce'?isCE(q):!isCE(q);
const hsh=s=>{let h=0;for(const ch of String(s))h=(h*31+ch.charCodeAt(0))>>>0;return h};
// Quantas questões do banco cabem em cada parte da prova (sem repetir questão entre as partes)
function simCover(x){
  const used=new Set();
  return x.p.map(p=>{let k=0;const pools=p[2].map(d=>QB.filter(q=>q.d===d&&qFmtOk(q,x.f)&&!used.has(q.id)));
    for(let r=0;k<p[1];r++){let any=false;pools.forEach(pl=>{if(k<p[1]&&pl[r]){used.add(pl[r].id);k++;any=true}});if(!any)break}
    return k});
}
const simSizes=x=>{const cov=simCover(x).reduce((a,v)=>a+v,0),full=x.p.reduce((a,p)=>a+(p[2].length?p[1]:0),0);return {cov,full,opts:[['full','Prova completa',cov],['half','Meia prova',Math.round(cov/2)],['quick','Treino rápido',Math.min(cov,x.f==='ce'?20:10)]].filter((o,i,a)=>o[2]>0&&(i===0||o[2]<a[0][2]))}};
const simMin=(x,n)=>{const cov=simSizes(x).cov||1,base=(x.dur-(x.red?60:0))*(n/x.n);return Math.max(5,Math.round(base/5)*5)};
function simPick(cid,size){
  const x=simCfg(cid),c=concOf({conc:cid}),b=CBANCA[c.id],cov=simCover(x),tot=cov.reduce((a,v)=>a+v,0);
  const target=(simSizes(x).opts.find(o=>o[0]===size)||simSizes(x).opts[0])[2];
  // divide o total entre as partes na proporção da prova
  let al=cov.map(v=>Math.floor(v*target/tot));
  const rest=cov.map((v,i)=>[v*target/tot-al[i],i]).sort((p,q)=>q[0]-p[0]);
  for(let k2=0;al.reduce((a,v)=>a+v,0)<target&&k2<rest.length;k2++)if(al[rest[k2][1]]<cov[rest[k2][1]])al[rest[k2][1]]++;
  const used=new Set(),qs=[],pt=[];
  x.p.forEach((p,pi)=>{
    const pools=p[2].map(d=>QB.filter(q=>q.d===d&&qFmtOk(q,x.f)&&!used.has(q.id)).map(q=>({q,sc:(q.b===b?2:0)+(QS.r[q.id]?0:1.5)+Math.random()})).sort((a2,b2)=>b2.sc-a2.sc).map(o=>o.q));
    let k=0;for(let r=0;k<al[pi];r++){let any=false;pools.forEach(pl=>{if(k<al[pi]&&pl[r]&&!used.has(pl[r].id)){used.add(pl[r].id);qs.push(pl[r].id);pt.push(pi);k++;any=true}});if(!any)break}
  });
  // 4 alternativas: tira uma das erradas, sempre a mesma para cada questão
  const map={};if(x.f==='me4')qs.forEach(id=>{const q=QB.find(o=>o.id===id),wr=q.o.map((o,i)=>i).filter(i=>i!==q.c),drop=wr[hsh(id)%wr.length];map[id]=q.o.map((o,i)=>i).filter(i=>i!==drop)});
  return {qs,pt,map,n:target,lim:simMin(x,target)*60000};
}
const simQ=id=>{const q=QB.find(o=>o.id===id),m=sim&&sim.map&&sim.map[id];return m?Object.assign({},q,{o:m.map(i=>q.o[i]),c:m.indexOf(q.c)}):q};
const hm=min=>{const h=Math.floor(min/60),m=min%60;return h?(h+'h'+(m?String(m).padStart(2,'0'):'')):m+' min'};
function simHTML(){
  const opts=[...new Set((prof?Object.keys(PLANS):[]).concat(CONC.filter(c=>!planFor(c.id)).map(c=>keyOf(c))))];
  if(!sim||sim.setup){
    const cid=(sim&&sim.conc)||(prof?prof.conc:'ufba~assist'),x=simCfg(cid),sz=simSizes(x),cov=simCover(x);
    const size=(sim&&sim.size&&sz.opts.some(o=>o[0]===sim.size))?sim.size:'full',n=(sz.opts.find(o=>o[0]===size)||[0,0,0])[2];
    const last=QS.sims.slice(-1)[0];
    return '<div class="qhead"><div><h1 class="hd">Simulado</h1><p class="lead">Uma prova no formato do edital: mesmo tipo de questão, mesma divisão de conteúdo e o mesmo tempo por questão da prova real. No fim, você vê a nota, o desempenho por parte da prova e o gabarito comentado.</p></div></div>'
      +'<div class="simset"><label class="sel"><span>Concurso</span><select id="sC">'+opts.map(id=>{const c=concOf({conc:id});return '<option value="'+id+'"'+(id===cid?' selected':'')+'>'+esc(c.o+' · '+cargoTxt(id))+(PLANS[id]?' (seu plano)':'')+'</option>'}).join('')+'</select></label></div>'
      +'<section class="pinfo"><div class="pih"><div><p>Como é a prova</p><b>'+esc(concOf({conc:cid}).o+' · '+cargoTxt(cid))+'</b></div>'+(x.est?'<span class="pest" title="O edital ainda não detalhou a prova">Estrutura estimada</span>':'')+'</div>'
      +'<div class="pchips"><span><i>Banca</i>'+esc(x.b)+'</span><span><i>Formato</i>'+esc(FMTN[x.f])+'</span><span><i>Prova objetiva</i>'+x.n+' questões</span><span><i>Duração</i>'+hm(x.dur)+(x.durEst?' (estimada)':'')+(x.red?' com redação':'')+'</span></div>'
      +'<div class="ptab" role="table"><div class="ptr pth" role="row"><span role="columnheader">Parte da prova</span><span role="columnheader">Na prova</span><span role="columnheader">No simulado</span></div>'
      +x.p.map((p,i)=>'<div class="ptr'+(cov[i]?'':' off')+'" role="row"><span role="cell">'+esc(p[0])+'</span><span role="cell">'+p[1]+'</span><span role="cell">'+(cov[i]?cov[i]+(cov[i]<p[1]&&p[2].length?' <small>de '+p[1]+'</small>':''):'<small>sem aulas no site ainda</small>')+'</span></div>').join('')+'</div>'
      +'<p class="psrc">Fonte: '+esc(x.src)+'.'+(x.nt?' '+esc(x.nt):'')+(x.red?' A redação não entra no simulado: treine na aba de aulas de Redação.':'')+'</p></section>'
      +'<div class="sel ssz"><span>Tamanho</span><div class="szs">'+sz.opts.map(o=>'<button type="button" data-ssz="'+o[0]+'" aria-pressed="'+(o[0]===size)+'"><b>'+o[1]+'</b><span>'+o[2]+' questões · '+hm(simMin(x,o[2]))+'</span></button>').join('')+'</div></div>'
      +'<div class="siminfo"><ul><li>Tempo proporcional ao da prova real'+(x.red?', já descontando cerca de 1 hora para a redação':'')+'. Quando o tempo acaba, a prova é entregue.</li>'+(x.f==='ce'?'<li>Itens de certo ou errado, como na '+esc(x.b.split(' (')[0])+'.'+(x.pen?' Cada item errado anula um certo, então deixar em branco pode valer a pena.':' Item errado não desconta ponto.')+'</li>':x.f==='me4'?'<li>Questões com 4 alternativas, como na prova.</li>':'<li>Questões de múltipla escolha com 5 alternativas.</li>')+'<li>Prioriza questões que você ainda não respondeu e o estilo da banca.</li><li>Todas as questões são inéditas, escritas pelo Aconcursos no estilo das bancas. Não são questões de provas anteriores nem uma previsão garantida da prova.</li></ul></div>'
      +'<button class="btn pri big" type="button" id="sGo"'+(n?'':' disabled')+'>Começar simulado</button>'
      +(last?'<p class="lastsim">Último simulado: '+esc((CONC.find(c=>c.id===baseId(last.c))||{}).o||'')+' · '+last.ok+' de '+last.n+' ('+Math.round(last.ok/last.n*100)+'%) em '+dName(local(last.t))+'</p>':'');
  }
  if(!sim.done){
    const c=concOf({conc:sim.conc});
    return '<div class="simtop"><div><b>Simulado · '+esc(c.o)+'</b><span id="sCnt">'+Object.keys(sim.ans).length+' de '+sim.qs.length+' respondidas</span></div><span class="tmr" id="sTm" title="Tempo restante">'+fmtT(Math.max(0,sim.lim-(Date.now()-sim.start)))+'</span><button class="btn pri" type="button" id="sEnd">Finalizar</button></div>'
      +sim.qs.map((id,i)=>(i===0||sim.pt[i]!==sim.pt[i-1]?'<h2 class="spart">'+esc(sim.x.p[sim.pt[i]][0])+'</h2>':'')+qCard(simQ(id),{name:id,chosen:sim.ans[id],rev:false,idx:(sim.x.f==='ce'?'Item ':'Questão ')+(i+1)})).join('')
      +'<div class="qact"><button class="btn" type="button" id="sQuit">Sair sem salvar</button><button class="btn pri" type="button" id="sEnd2">Finalizar simulado</button></div>';
  }
  const r=sim.res,c=concOf({conc:sim.conc}),pc=Math.round(Math.max(0,r.sc)/r.n*100);
  return '<div class="simres"><div class="srt"><div><p>Resultado · '+esc(c.o+' · '+cargoTxt(sim.conc))+'</p><b>'+r.ok+' de '+r.n+' '+(sim.x.f==='ce'?'itens':'questões')+' certas</b><span>'+(r.out?'Tempo esgotado · ':'Tempo: '+fmtT(r.dur)+' de '+fmtT(sim.lim)+' · ')+(r.n-r.ok-r.blank)+' erradas'+(r.blank?' · '+r.blank+' em branco':'')+(sim.x.pen?' · Nota líquida: '+r.sc+' (certos menos errados)':'')+'</span></div><em class="'+(pc>=70?'g':pc>=50?'m':'b')+'">'+pc+'%</em></div>'
    +'<div class="pm">'+r.parts.map(x2=>{const q2=Math.round(x2[1]/x2[2]*100);return '<div class="pmr" style="--c:var(--acc)"><span class="pn"><i></i>'+esc(x2[0])+'</span><span class="pc">'+x2[1]+' de '+x2[2]+'</span><span class="pb"><i style="width:'+q2+'%"></i></span><span class="pq">'+q2+'%</span></div>'}).join('')+'</div><div class="qact"><button class="btn" type="button" id="sNew">Fazer outro simulado</button><a class="btn pri" href="#desempenho">Ver meu desempenho</a></div></div><h2 class="rvh">Gabarito comentado</h2>'
    +sim.qs.map((id,i)=>qCard(simQ(id),{name:id,chosen:sim.ans[id],rev:true,idx:(sim.x.f==='ce'?'Item ':'Questão ')+(i+1)})).join('');
}
const fmtT=ms=>{const s=Math.floor(ms/1000),h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0')};
function bindSim(){
  clearInterval(simT);
  const sc=$('sC');if(sc)sc.onchange=()=>{sim={setup:1,conc:sc.value,size:(sim&&sim.size)||'full'};renderQ()};
  document.querySelectorAll('[data-ssz]').forEach(b=>b.onclick=()=>{sim=Object.assign(sim||{setup:1,conc:$('sC').value},{size:b.dataset.ssz});renderQ()});
  const go=$('sGo');if(go)go.onclick=()=>{const cid=$('sC').value,size=(sim&&sim.size)||'full',p=simPick(cid,size);sim=Object.assign({conc:cid,size,x:simCfg(cid),ans:{},start:Date.now(),done:false},p);renderQ();window.scrollTo({top:0})};
  const end=()=>{const left=sim.qs.length-Object.keys(sim.ans).length;if(left&&!confirmEnd){confirmEnd=true;toast('Faltam '+left+' questões. Toque de novo em Finalizar para entregar.');return}confirmEnd=false;finishSim()};
  ['sEnd','sEnd2'].forEach(i=>{const b=$(i);if(b)b.onclick=end});
  const qt=$('sQuit');if(qt)qt.onclick=()=>{sim={setup:1,conc:sim.conc,size:sim.size};renderQ()};
  const nw=$('sNew');if(nw)nw.onclick=()=>{sim={setup:1,conc:sim.conc,size:sim.size};renderQ();window.scrollTo({top:0})};
  if(sim&&!sim.setup&&!sim.done)simT=setInterval(()=>{if(!sim||sim.done){clearInterval(simT);return}const left=sim.lim-(Date.now()-sim.start);if(left<=0){clearInterval(simT);toast('Tempo esgotado. A prova foi entregue.');finishSim(true);return}const t=$('sTm');if(t){t.textContent=fmtT(left);t.classList.toggle('low',left<300000)}},1000);
}
let confirmEnd=false;
function finishSim(out){
  const por={},parts=sim.x.p.map(p=>[p[0],0,0]);let ok=0,blank=0;
  sim.qs.forEach((id,i)=>{const q=QB.find(o=>o.id===id),a=sim.ans[id],m=sim.map&&sim.map[id];por[q.d]=por[q.d]||[0,0];por[q.d][1]++;parts[sim.pt[i]][2]++;if(a==null){blank++;return}if(qRecord(q,m?m[a]:a)){ok++;por[q.d][0]++;parts[sim.pt[i]][1]++}});
  const n=sim.qs.length,sc=sim.x.pen?ok-(n-ok-blank):ok;
  sim.done=true;sim.res={ok,n,dur:Math.min(Date.now()-sim.start,sim.lim),por,blank,sc,out:!!out,parts:parts.filter(p=>p[2])};
  QS.sims.push({t:isoL(today),c:sim.conc,n,ok,dur:sim.res.dur,por,f:sim.x.f,sc});
  if(QS.sims.length>50)QS.sims=QS.sims.slice(-50);
  saveProg();clearInterval(simT);renderQ();window.scrollTo({top:0});
}
