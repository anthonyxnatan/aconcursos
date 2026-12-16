/* ---------- Treinador: dicas personalizadas a partir da atividade ---------- */
const DIC_K='aconcursos-dicas';
let DIC={};try{DIC=JSON.parse(localStorage.getItem(DIC_K)||'{}')||{}}catch(e){DIC={}}
const dicSave=()=>{try{localStorage.setItem(DIC_K,JSON.stringify(DIC))}catch(e){}};
const dAgo=t=>Math.round((today-local(t))/864e5);
// Registro diário: aulas concluídas, questões respondidas e acertos (últimos 90 dias)
function logAct(kind,v){
  const t=isoL(today);QS.log=QS.log||{};const L=QS.log[t]=QS.log[t]||{a:0,q:0,k:0};
  const first=!actDays().has(t);
  if(kind==='a')L.a=Math.max(0,L.a+v);else{L.q++;if(v)L.k++}
  const ks=Object.keys(QS.log).sort();if(ks.length>90)ks.slice(0,ks.length-90).forEach(x=>delete QS.log[x]);
  return first;
}
function actDays(){
  const S=new Set(),add=t=>{if(t)S.add(t)};
  Object.values(PROG).concat([st]).forEach(p=>{if(p&&p.done)Object.values(p.done).forEach(add)});
  Object.values(QS.r).forEach(r=>add(r.t));QS.sims.forEach(s=>add(s.t));
  Object.keys(QS.log||{}).forEach(t=>{const L=QS.log[t];if(L.a>0||L.q)add(t)});
  return S;
}
function streakOf(S){const t=isoL(today);let d=S.has(t)?new Date(today):addD(today,-1),n=0;while(S.has(isoL(d))){n++;d=addD(d,-1)}return n}
// Atividade por dia (aulas e questões) usando o registro e, para dias antigos sem registro, as datas guardadas
function dayAct(t){
  const L=(QS.log||{})[t];if(L)return {a:L.a,q:L.q,k:L.k,log:1};
  let a=0;Object.values(PROG).concat([st]).forEach(p=>{if(p&&p.done)Object.keys(p.done).forEach(key=>{if(p.done[key]===t&&/:\d+$/.test(key))a++})});
  const rs=Object.values(QS.r).filter(r=>r.t===t);return {a,q:rs.length,k:rs.filter(r=>r.ok).length};
}
function nextLesson(){
  const p=plan();if(p)for(const d of p.days)for(const b of d.b)if(!b.x&&typeof b.i==='number'&&!st.done[k(b.d,b.i)])return b;
  const MS=prof?matsOf(prof):D;for(const d of MS){const i=d.a.findIndex((_,x)=>!st.done[k(d.id,x)]);if(i>=0)return {d:d.id,i,t:d.a[i][0]}}
  return null;
}
const MOTIV=['Constância vence intensidade: um pouco todo dia rende mais que uma maratona no fim de semana.','Errar uma questão hoje é ótimo: é um erro a menos no dia da prova.','Quem é aprovado não estudou tudo. Estudou o que cai, do jeito que cai, muitas vezes.','Dia ruim também conta. Meia hora de estudo mantém o ritmo vivo.','Revisar é tão importante quanto aprender. A memória agradece.','Compare você com você mesmo de ontem, não com os outros candidatos.','Cada aula concluída é uma questão a mais que você sabe responder.','Descansar faz parte do plano. Cabeça cansada não guarda conteúdo.','A vaga é de quem chega no dia da prova preparado e tranquilo. Um passo por vez.','Não precisa de motivação para começar. Comece, e a motivação aparece.'];
function coachData(){
  const S=actDays(),t=isoL(today),streak=streakOf(S),sorted=[...S].sort(),lastT=sorted[sorted.length-1]||null,gap=lastT?dAgo(lastT):null;
  const wk=[...Array(7)].map((_,i)=>{const dt=addD(today,i-6),x=dayAct(isoL(dt));return Object.assign({dt},x)});
  const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);
  const prev=[...Array(7)].map((_,i)=>dayAct(isoL(addD(today,i-13))));
  const wq=sum(wk,x=>x.q),wkk=sum(wk,x=>x.k),pq=sum(prev,x=>x.q),pk=sum(prev,x=>x.k);
  const R=QS.r,ids=Object.keys(R).filter(id=>QB.some(q=>q.id===id)),ans=ids.length,okN=ids.filter(id=>R[id].ok).length;
  const byD={};ids.forEach(id=>{const q=QB.find(x=>x.id===id);const o=byD[q.d]=byD[q.d]||{n:0,ok:0,wrong:[]};o.n++;if(R[id].ok)o.ok++;else o.wrong.push(q)});
  const MS=prof?matsOf(prof):D,done=[];MS.forEach(d=>d.a.forEach((a,i)=>{const v=st.done[k(d.id,i)];if(v)done.push({d:d.id,i,t:a[0],dt:v})}));
  done.sort((a,b)=>a.dt<b.dt?1:-1);
  const tot=MS.reduce((a,d)=>a+d.a.length,0);
  return {S,t,streak,lastT,gap,wk,wq,wkk,pq,pk,ids,ans,okN,byD,MS,done,tot,today:!!S.has(t),days:prof?Math.round((local(prof.prova)-today)/864e5):null};
}
function coachTips(c){
  const T=[],add=(o)=>{if(!(DIC[o.id]&&DIC[o.id]>=c.t))T.push(o)};
  const nl=nextLesson(),dn=id=>disc(id).n,lt=(d,i)=>disc(d).a[i][0];
  const nlTxt=nl?'"'+lt(nl.d,nl.i)+'", de '+dn(nl.d):'';
  // fase da prova
  if(c.days!=null&&c.days>=1&&c.days<=7)add({id:'reta',pr:99,k:'alerta',t:c.days===1?'A prova é amanhã: hoje é dia de revisão leve':'Reta final: revise, não comece assunto novo',x:'Faltam '+c.days+(c.days===1?' dia':' dias')+'. Foque nos resumos, nas questões que você errou e em dormir bem. Na véspera, descanse e separe documento e caneta.',a:[['Refazer as que errei','wrong'],['Ver resumos em texto','txt']]});
  if(!c.lastT){
    if(prof&&nl)add({id:'start',pr:95,k:'dica',t:'Comece pela primeira aula do seu plano',x:'A primeira tarefa é '+nlTxt+'. Leva menos de uma hora e já tira o plano do papel.',a:[['Começar agora','les:'+nl.d+':'+nl.i]]});
    return T;
  }
  if(c.gap>=2)add({id:'volta',pr:100,k:'alerta',t:'Volte com uma sessão curta hoje',x:'Seu último estudo foi há '+c.gap+' dias. Sem culpa: faça só uma tarefa hoje'+(nl?', como '+nlTxt:'')+'. Retomar rápido é o que mantém o plano de pé.',a:nl?[['Fazer agora','les:'+nl.d+':'+nl.i]]:[['Ir para as aulas','aulas']]});
  else if(!c.today&&c.streak>=2&&nl)add({id:'seq',pr:88,k:'dica',t:'Mantenha sua sequência de '+c.streak+' dias',x:'Falta só estudar hoje. Uma tarefa já conta: '+nlTxt+'.',a:[['Estudar agora','les:'+nl.d+':'+nl.i]]});
  // ritmo do cronograma
  if(prof){
    const p=plan(),fim=fimCurso(c.MS),falta=c.tot-c.done.length;
    if(falta&&p&&(p.left.length||!fim||fim>p.end))add({id:'ritmo',pr:90,k:'alerta',t:'Seu ritmo não fecha o conteúdo até a prova',x:'Faltam '+falta+' aulas e '+(p.left.length?p.left.length+' delas não cabem':'elas não cabem')+' nas horas que você informou. Aumente o tempo em alguns dias ou marque como concluído o que você já domina.',a:[['Ajustar horas','hours']]});
    else if(falta&&fim&&Math.round((p.end-fim)/864e5)>=14&&c.done.length>=3)add({id:'adiant',pr:30,k:'elogio',t:'Você está adiantado',x:'Nesse ritmo, você termina as aulas em '+dLong(fim)+', '+Math.round((p.end-fim)/864e5)+' dias antes da prova. Use a folga para simulados e revisão.',a:[['Fazer um simulado','sim']]});
    if(prof.mq!=='aq'&&c.done.length>=3&&c.ans<15)add({id:'mq',pr:55,k:'dica',t:'Inclua questões no seu cronograma',x:'Seu plano hoje tem só aulas. Com "Aulas + questões", cada aula vem com 4 a 5 questões no mesmo dia, e é resolvendo que o conteúdo fixa.',a:[['Ativar aulas + questões','mq']]});
    const zero=c.MS.filter(d=>d.id!=='red'&&!d.a.some((_,i)=>st.done[k(d.id,i)]));
    if(c.done.length>=8&&zero.length){const d=zero[0];add({id:'zero:'+d.id,pr:40,k:'dica',t:'Você ainda não começou '+d.n,x:'Já são '+c.done.length+' aulas concluídas, mas nenhuma de '+d.n+'. Começar cedo evita acumular essa matéria perto da prova.',a:[['Abrir a primeira aula','les:'+d.id+':0']]})}
  }else add({id:'plano',pr:70,k:'dica',t:'Monte um cronograma para você',x:'Você já está estudando. Com um cronograma, o Aconcursos divide as aulas até a data da prova e mostra o que fazer a cada dia.',a:[['Montar cronograma','plan']]});
  // matéria fraca e matéria forte
  const mats=Object.keys(c.byD).map(d=>Object.assign({d},c.byD[d])).filter(x=>disc(x.d));
  const weak=mats.filter(x=>x.n>=4&&x.ok/x.n<.6).sort((a,b)=>a.ok/a.n-b.ok/b.n)[0];
  if(weak){const cnt={};weak.wrong.forEach(q=>{const s=qSug(q)[0];if(s){const key=s.d+':'+s.i;cnt[key]=(cnt[key]||0)+1}});const top=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0],[sd,si]=(top||weak.d+':0').split(':');
    add({id:'fraca:'+weak.d,pr:80,k:'alerta',t:'Reforce '+dn(weak.d),x:'Você acertou '+weak.ok+' de '+weak.n+' questões de '+dn(weak.d)+' ('+Math.round(weak.ok/weak.n*100)+'%). O assunto que mais derrubou você foi "'+lt(sd,+si)+'". Reveja a aula e treine de novo.',a:[['Rever a aula','les:'+sd+':'+si],['Treinar '+dn(weak.d),'train:'+weak.d]]})}
  const strong=mats.filter(x=>x.n>=6&&x.ok/x.n>=.85).sort((a,b)=>b.ok/b.n-a.ok/a.n)[0];
  if(strong)add({id:'forte:'+strong.d,pr:25,k:'elogio',t:'Você está mandando bem em '+dn(strong.d),x:Math.round(strong.ok/strong.n*100)+'% de acerto em '+strong.n+' questões.'+(prof?' Se quiser, diminua o peso dela em "Ajustar matérias" e dê mais tempo às mais fracas.':''),a:prof?[['Ajustar matérias','af']]:[]});
  // evolução do acerto na semana
  if(c.wq>=8&&c.pq>=8){const a=Math.round(c.wkk/c.wq*100),b=Math.round(c.pk/c.pq*100);if(a-b>=8)add({id:'sobe:'+c.t,pr:34,k:'elogio',t:'Seu acerto subiu '+(a-b)+' pontos',x:'Nos últimos 7 dias você acertou '+a+'% das questões. Na semana anterior, '+b+'%. O treino está funcionando.',a:[]});else if(b-a>=10)add({id:'cai:'+c.t,pr:62,k:'alerta',t:'Seu acerto caiu nesta semana',x:'Foram '+a+'% de acerto nos últimos 7 dias, contra '+b+'% na semana anterior. Pode ser assunto novo, o que é normal. Antes de seguir, refaça as que errou.',a:[['Refazer as que errei','wrong']]})}
  // aulas sem prática
  const semQ=c.done.filter(x=>dAgo(x.dt)<=14&&QB.some(q=>qSug(q).some(s=>s.d===x.d&&s.i===x.i))&&!QB.some(q=>QS.r[q.id]&&qSug(q).some(s=>s.d===x.d&&s.i===x.i)));
  if(semQ.length>=2)add({id:'semq',pr:70,k:'dica',t:'Pratique o que você estudou',x:'Você viu '+semQ.length+' aulas nas últimas duas semanas sem resolver questões delas, como "'+semQ[0].t+'". Fazer questões logo depois da aula ajuda a lembrar.',a:[['Questões dessa aula','q:'+semQ[0].d+':'+semQ[0].i]]});
  // questões erradas acumuladas
  const wrongN=c.ids.filter(id=>!QS.r[id].ok).length;
  if(wrongN>=5)add({id:'erros',pr:60,k:'dica',t:'Refaça as '+wrongN+' questões que você errou',x:'Refazer o que errou, lendo o comentário de cada uma, é o jeito mais rápido de subir a nota.',a:[['Refazer agora','wrong']]});
  // revisão espaçada (7 e 30 dias)
  const rev=c.done.find(x=>{const g=dAgo(x.dt);return (g>=6&&g<=8||g>=28&&g<=32)&&TX[x.d+':'+x.i]});
  if(rev)add({id:'rev:'+rev.d+':'+rev.i,pr:50,k:'dica',t:'Hora de revisar "'+rev.t+'"',x:'Você estudou essa aula há '+dAgo(rev.dt)+' dias. Ler o resumo em texto agora leva uns 5 minutos e faz o conteúdo durar muito mais.',a:[['Ler o resumo','txt:'+rev.d+':'+rev.i]]});
  // simulados
  const sims=QS.sims,ls=sims[sims.length-1];
  if(!sims.length&&(c.done.length>=10||c.ans>=30||(c.days!=null&&c.days<=45)))add({id:'sim1',pr:65,k:'dica',t:'Faça seu primeiro simulado',x:'Ele segue o formato da prova'+(prof?' de '+concOf(prof).o:'')+': tipo de questão, divisão do conteúdo e tempo. Comece pelo treino rápido.',a:[['Abrir simulado','sim']]});
  else if(ls&&dAgo(ls.t)>=10&&(c.days==null||c.days<=90))add({id:'simn',pr:45,k:'dica',t:'Faça um novo simulado',x:'O último foi há '+dAgo(ls.t)+' dias, com '+Math.round(ls.ok/ls.n*100)+'% de acerto. Medir a evolução ajuda a decidir o que revisar.',a:[['Abrir simulado','sim']]});
  if(ls&&ls.f==='ce'&&dAgo(ls.t)<=14){const er=ls.n-ls.ok-(ls.n-ls.ok-(ls.ok-ls.sc));if(ls.ok-ls.sc>=Math.max(3,ls.ok*.4))add({id:'chute:'+ls.t,pr:58,k:'alerta',t:'Cuidado com o chute nos itens de certo ou errado',x:'No seu último simulado, '+(ls.ok-ls.sc)+' erros anularam a mesma quantidade de acertos. Na dúvida real, deixar o item em branco pode render mais pontos.',a:[]})}
  // marcos
  const MQ=[300,200,100,50,25,10].find(m=>c.ans>=m),ML=[150,100,50,25,10].find(m=>c.done.length>=m);
  if(ML)add({id:'mla:'+ML,pr:33,k:'elogio',t:ML+' aulas concluídas',x:'Você já passou de '+ML+' aulas'+(c.tot?', '+Math.round(c.done.length/c.tot*100)+'% do conteúdo do seu plano':'')+'. Isso é constância de verdade.',a:[]});
  if(MQ)add({id:'mlq:'+MQ,pr:32,k:'elogio',t:MQ+' questões respondidas',x:'Com '+c.ans+' questões feitas e '+Math.round(c.okN/c.ans*100)+'% de acerto, você já treinou o jeito que as bancas cobram.',a:[]});
  if(c.streak>=3&&c.today)add({id:'fogo:'+c.t,pr:36,k:'elogio',t:c.streak+' dias seguidos de estudo',x:'Constância é o que mais aprova. Amanhã, uma tarefa já mantém a sequência.',a:[]});
  return T.sort((a,b)=>b.pr-a.pr);
}
function coachHead(c){
  if(!c.lastT)return 'Todo aprovado começou pela primeira aula. Hoje é um ótimo dia para a sua.';
  const L=dayAct(c.t);
  if(c.today)return 'Hoje você já fez '+[L.a?L.a+(L.a===1?' aula':' aulas'):'',L.q?L.q+(L.q===1?' questão':' questões'):''].filter(Boolean).join(' e ')+(L.a||L.q?'. ':'')+(c.streak>=2?'São '+c.streak+' dias seguidos. ':'')+'Cada tarefa soma.';
  if(c.gap===1)return c.streak>=2?'Sua sequência está em '+c.streak+' dias. Estude hoje para manter.':'Ontem você estudou. Que tal repetir hoje?';
  return 'Faz '+c.gap+' dias que você não estuda. O importante é retomar, e uma tarefa curta já basta.';
}
const CKI={alerta:'<path d="M12 8v5M12 16.5v.01"/><circle cx="12" cy="12" r="9"/>',dica:'<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',elogio:'<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>'};
let coachAll=false;
function coachHTML(c,max,compact){
  const tips=coachTips(c),show=coachAll||compact?tips.slice(0,max):tips.slice(0,max);
  if(compact)return show.length?'<div class="coach cmp"><p class="ckh">Dicas para você</p>'+show.map(tipHTML).join('')+'</div>':'';
  const mx=Math.max(1,...c.wk.map(x=>x.a+x.q)),acc=c.wq?Math.round(c.wkk/c.wq*100):null;
  const wa=c.wk.reduce((s,x)=>s+x.a,0);
  return '<div class="coach"><div class="ckt"><div><p class="ckh">Seu treinador</p><h2>'+esc(coachHead(c))+'</h2><p class="ckm">'+esc(MOTIV[Math.floor(today/864e5)%MOTIV.length])+'</p></div>'
    +'<div class="ckw" aria-label="Atividade dos últimos 7 dias">'+c.wk.map((x,i)=>{const v=x.a+x.q;return '<span title="'+esc(dName(x.dt))+': '+x.a+' aulas, '+x.q+' questões"><i style="height:'+(v?Math.max(14,Math.round(v/mx*100)):6)+'%"'+(v?' class="on"':'')+'></i><b>'+(i===6?'hoje':DOWS[x.dt.getDay()].slice(0,3))+'</b></span>'}).join('')+'</div></div>'
    +'<div class="ckn"><span><b>'+c.streak+'</b>'+(c.streak===1?'dia seguido':'dias seguidos')+'</span><span><b>'+wa+'</b>'+(wa===1?'aula':'aulas')+' em 7 dias</span><span><b>'+c.wq+'</b>'+(c.wq===1?'questão':'questões')+' em 7 dias</span><span><b>'+(acc==null?'—':acc+'%')+'</b>de acerto em 7 dias</span></div>'
    +(show.length?'<div class="ckl">'+show.map(tipHTML).join('')+'</div>':'<p class="cke">Nenhuma dica nova agora. Siga o cronograma de hoje.</p>')
    +(tips.length>max&&!coachAll?'<button class="lk ckmore" type="button" data-cmore>Ver mais '+(tips.length-max)+(tips.length-max===1?' dica':' dicas')+'</button>':'')+'</div>';
}
function tipHTML(o){return '<article class="tip '+o.k+'"><span class="tic"><svg viewBox="0 0 24 24">'+CKI[o.k]+'</svg></span><div><b>'+esc(o.t)+'</b><p>'+esc(o.x)+'</p>'+(o.a.length?'<div class="tia">'+o.a.map((b,i)=>'<button type="button" class="'+(i?'lk':'btn sm')+'" data-ca="'+esc(b[1])+'">'+esc(b[0])+'</button>').join('')+'</div>':'')+'</div><button type="button" class="tix" data-cx="'+esc(o.id)+'" aria-label="Dispensar esta dica por 3 dias"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></article>'}
function renderCoach(){
  const el=$('hCoach');if(!el)return;
  const c=coachData();
  if(!prof&&!c.lastT){el.hidden=true;return}
  el.hidden=false;el.innerHTML=coachHTML(c,coachAll?99:3);
}
const goHash=h=>{if(location.hash===h)route();else location.hash=h};
function coachAct(a){
  const [kind,x,y]=a.split(':');
  if(kind==='les'){openLesson(x,+y);return}
  if(kind==='q'){openLessonQ(x,+y);return}
  if(kind==='txt'){setVM('t');if(x)openLesson(x,+y);else{const n=nextLesson();goHash('#aulas')}return}
  if(kind==='train'){qf={d:x,b:'',m:'all',c:''};qList=null;qTab='pr';goHash('#questoes');return}
  if(kind==='wrong'){qf={d:'',b:'',m:'wrong',c:''};qList=null;qTab='pr';goHash('#questoes');return}
  if(kind==='sim'){sim=null;goHash('#simulado');return}
  if(kind==='aulas'){goHash('#aulas');return}
  if(kind==='hours'){openModal('edit',1);return}
  if(kind==='af'){openModal('edit',2);return}
  if(kind==='plan'){startPlan();return}
  if(kind==='mq'&&prof){prof.mq='aq';saveProf();renderAll();toast('Pronto: seu cronograma agora tem questões depois de cada aula.');return}
}
document.addEventListener('click',e=>{
  const ca=e.target.closest('[data-ca]');if(ca){coachAct(ca.dataset.ca);return}
  const cx=e.target.closest('[data-cx]');if(cx){DIC[cx.dataset.cx]=isoL(addD(today,3));Object.keys(DIC).forEach(k2=>{if(DIC[k2]<isoL(today))delete DIC[k2]});dicSave();const art=cx.closest('.tip');if(art)art.remove();renderCoach();if(QSUB[location.hash.slice(1)]==='de')renderQ();toast('Dica escondida por 3 dias');return}
  if(e.target.closest('[data-cmore]')){coachAll=true;renderCoach()}
});
// Mensagens de incentivo na hora em que a pessoa estuda
function cheer(first,kind){
  const c=coachData();let m='';
  if(kind==='a'){const n=c.done.length,pc=c.tot?Math.round(n/c.tot*100):0,prevPc=c.tot?Math.round((n-1)/c.tot*100):0;
    if([1,5,10,25,50,100,150,200].includes(n))m=n===1?'Primeira aula concluída. O começo é a parte mais difícil, e você já passou dela.':n+' aulas concluídas. Que constância!';
    else if([25,50,75,100].find(p=>pc>=p&&prevPc<p))m=(pc>=100?'Você concluiu todo o conteúdo do plano! Agora é revisar e fazer questões.':'Você chegou a '+[25,50,75].filter(p=>pc>=p).pop()+'% do conteúdo do plano.')}
  if(kind==='q'&&[10,50,100,200,300].includes(c.ans))m=c.ans+' questões respondidas, com '+Math.round(c.okN/c.ans*100)+'% de acerto. Continue!';
  if(!m&&first&&c.streak>=2)m=c.streak+' dias seguidos de estudo. Continue assim!';
  if(m)setTimeout(()=>toast(m),350);
}
