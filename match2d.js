/* Simulação 2D ("botãozinho") ao vivo: o jogo avança minuto a minuto e você pode mexer no time a qualquer momento. */
function renderMatch2d(){
  const {live,controls}=state.pvp.replay;
  return shell(`<main class="match2d">
    <div class="match2d-board card"><b class="blue">${escapeHtml(live.A.name)}</b><div><strong id="m2-score">0 : 0</strong><span id="m2-clock">0'</span></div><b class="red">${escapeHtml(live.B.name)}</b></div>
    <div class="match2d-field"><canvas id="m2-canvas" role="img" aria-label="Campo visto de cima com os jogadores como botões"></canvas></div>
    <p class="match2d-event" id="m2-event" role="status">Bola rolando!</p>
    <div class="toolbar match2d-controls"><button class="btn" id="m2-pause">Pausar</button>${[1,2,4].map(v=>`<button class="btn" data-speed="${v}" aria-pressed="${v===1}">${v}x</button>`).join('')}${controls.length?'<button class="btn gold" id="m2-edit">Alterar time</button>':''}<button class="btn primary" id="m2-end">Pular para o fim</button></div>
    <section class="card card-pad match2d-panel" id="m2-panel" hidden></section>
  </main>`);
}

function startMatch2d(){
  const canvas=document.getElementById('m2-canvas');if(!canvas)return;
  const rep=state.pvp.replay,live=rep.live,controls=rep.controls;
  const ctx=canvas.getContext('2d'),sides=['A','B'];
  const shortName=id=>playerById(id)?.name.split(' ').pop()||'';
  const other=side=>side==='A'?'B':'A';

  const teams={};
  function build(side,prev=[]){
    const t=live[side],lines=FORMATIONS[t.formationCode].lines;let index=0;const dots=[];
    lines.forEach((line,li)=>line.forEach((slot,i)=>{
      const depth=(lines.length-1-li)/(lines.length-1),id=t.slots[index];
      const bx=.05+depth*.38,by=(i+1)/(line.length+1);
      const home={x:side==='A'?bx:1-bx,y:side==='A'?by:1-by},old=prev.find(d=>d.id===id);
      dots.push({side,index:index++,id,code:slot.code,keeper:li===lines.length-1,home,x:old?old.x:home.x,y:old?old.y:home.y,phase:old?old.phase:Math.random()*7});
    }));
    return dots;
  }
  for(const side of sides)teams[side]=build(side);
  const all=()=>[...teams.A,...teams.B];
  const find=(side,id)=>teams[side].find(d=>d.id===id);
  const pick=side=>{const list=teams[side].filter(d=>d.id&&!d.keeper);return list[Math.floor(Math.random()*list.length)];};
  const goalX=side=>side==='A'?.995:.005;

  const queue=[],pens={A:[],B:[]};
  let next=0,minute=0,speed=1,paused=false,last=null,time=0,play=null,finished=false,ended=false,passWait=0,halfDone=false,result=null;
  const score={A:0,B:0},shootout={A:0,B:0};
  let owner=pick('A');const ball={x:.5,y:.5};
  const text=document.getElementById('m2-event'),panel=document.getElementById('m2-panel');
  let panelSide=controls[0];

  function pull(){
    for(const e of live.drain()){
      if(e.kind==='penalty')pens[e.side].push({...e,minute:Math.floor(minute)});else queue.push(e);
    }
  }
  function flushPens(){for(let i=0;i<Math.max(pens.A.length,pens.B.length);i++)for(const s of sides)if(pens[s][i])queue.push(pens[s][i]);pens.A=[];pens.B=[];}
  function board(){
    document.getElementById('m2-score').textContent=`${score.A} : ${score.B}`+(shootout.A||shootout.B?` (${shootout.A}-${shootout.B} pên.)`:'');
    document.getElementById('m2-clock').textContent=`${Math.floor(minute)}'`;
  }
  function apply(e){
    if(e.kind==='goal')score[e.side]++;
    if(e.kind==='penalty'&&e.scorerId)shootout[e.side]++;
    if(e.kind==='sub'){const d=find(e.side,e.outId);if(d)d.id=e.inId;}
  }
  function startPlay(e){
    text.textContent=`${e.minute}' ${e.description}`;text.className=`match2d-event ${e.kind}`;
    if(['sub','flow','tactic','insight'].includes(e.kind)){apply(e);play={e,t:0,dur:e.kind==='tactic'||e.kind==='insight'?.7:1.3,shot:false};return;}
    let shooter,target;
    if(e.kind==='save'||e.kind==='miss')shooter=find(e.side,e.shooterId);
    else shooter=find(e.side,e.scorerId)||find(other(e.side),e.scorerId);
    shooter=shooter||pick(e.side);
    const gx=goalX(e.side);
    if(e.kind==='save'){const k=find(other(e.side),e.keeperId);target={x:k?k.x:gx,y:k?k.y:.5};}
    else if(e.kind==='miss'||(e.kind==='penalty'&&!e.scorerId))target={x:gx,y:Math.random()<.5?.28:.72};
    else target={x:gx,y:.45+Math.random()*.1};
    const from=e.kind==='penalty'?{x:e.side==='A'?.88:.12,y:.5}:{x:e.side==='A'?.8:.2,y:.25+Math.random()*.5};
    play={e,t:0,dur:2.4,shot:true,shooter,target,from,assist:e.assistId?find(e.side,e.assistId):null};
  }
  function moveBall(to,dt,rate){const k=Math.min(1,dt*rate);ball.x+=(to.x-ball.x)*k;ball.y+=(to.y-ball.y)*k;}
  function update(dt){
    time+=dt;
    if(play){
      play.t+=dt;
      if(play.shot){
        const p=play.t/play.dur,s=play.shooter;
        if(p<.45){owner=play.assist||s;moveBall(owner,dt,9);}
        else if(p<.65){owner=s;moveBall(s,dt,9);}
        else{owner=null;moveBall(play.target,dt,9);}
      }
      if(play.t>=play.dur){
        if(play.shot){
          apply(play.e);
          const def=other(play.e.side);
          if(play.e.kind==='goal'){ball.x=ball.y=.5;owner=pick(def);}
          else owner=teams[def].find(d=>d.keeper&&d.id)||pick(def);
        }
        play=null;
      }
    }else if(next<queue.length&&queue[next].minute<=minute){startPlay(queue[next++]);}
    else if(minute<live.limit){
      minute=Math.min(live.limit,minute+dt); // 1x = 1 minuto de jogo por segundo
      if(!halfDone&&minute>=45&&controls.length){minute=45;halfDone=true;paused=true;document.getElementById('m2-pause').textContent='Continuar';text.textContent='Intervalo! Ajuste seu time antes do segundo tempo.';text.className='match2d-event goal';openPanel();}
      while(live.minute<Math.floor(minute)&&live.minute<live.limit)live.step();
      pull();
      passWait-=dt;
      if(passWait<=0){owner=pick(Math.random()*100<live.A.possession?'A':'B');passWait=.5+Math.random()*.6;}
      if(owner)moveBall(owner,dt,6);
    }else if(!ended){
      while(live.minute<live.limit)live.step();
      result=live.finish();ended=true;pull();flushPens();
    }else if(next>=queue.length&&!finished){finish();}
    for(const d of all()){
      let tx=d.home.x,ty=d.home.y;
      if(!d.keeper){tx+=(ball.x-.5)*.55;ty+=(ball.y-d.home.y)*.22;tx+=Math.sin(time*1.3+d.phase)*.012;ty+=Math.cos(time*1.1+d.phase)*.02;}
      else ty+=(ball.y-.5)*.25;
      if(play?.shot&&d===play.shooter){tx=play.from.x;ty=play.from.y;}
      if(play?.shot&&play.e.kind==='penalty'&&d!==play.shooter&&!d.keeper){tx=.5+(d.home.x-.5)*.25;ty=d.home.y;}
      tx=clamp(tx,.02,.98);ty=clamp(ty,.05,.95);
      const k=Math.min(1,dt*3.5);d.x+=(tx-d.x)*k;d.y+=(ty-d.y)*k;
    }
    board();
  }
  function finish(){
    finished=true;play=null;
    text.textContent=`Fim de jogo: ${result.status}.`;text.className='match2d-event goal';
    document.getElementById('m2-pause').disabled=true;
    const edit=document.getElementById('m2-edit');if(edit)edit.disabled=true;
    panel.hidden=true;
    document.getElementById('m2-end').textContent='Ver relatório completo';
    board();
  }
  function skipToEnd(){
    if(play?.shot)apply(play.e);
    play=null;
    while(live.minute<live.limit)live.step();
    result=live.finish();ended=true;minute=live.limit;pull();flushPens();
    while(next<queue.length)apply(queue[next++]);
    finish();
  }

  /* ---- Painel de alterações ---- */
  function sync(side){teams[side]=build(side,teams[side]);}
  function openPanel(){panel.hidden=false;paused=true;document.getElementById('m2-pause').textContent='Continuar';renderPanel();}
  function closePanel(){panel.hidden=true;paused=false;document.getElementById('m2-pause').textContent='Pausar';}
  function renderPanel(){
    if(!controls.length||ended)return;
    const t=live[panelSide],fs=FORMATIONS[t.formationCode].lines.flat();
    const bench=live.availableBench(panelSide).map(playerById),starters=t.slots.slice(0,11).map(playerById);
    const rows=fs.map((slot,i)=>{
      const cur=starters[i],role=slotPositionCode(slot);
      const opts=[...starters,...bench].filter(p=>p&&(p.id===cur?.id||roleFits(p,role,slot.code)));
      return `<label class="comp-slot"><span>${escapeHtml(slot.code)}</span><select class="select" data-m2-slot="${i}">${opts.map(p=>{const isBench=bench.includes(p);return `<option value="${p.id}" ${p.id===cur?.id?'selected':''} ${isBench&&live.subsLeft(panelSide)<=0?'disabled':''}>${isBench?'⇄ ':''}${escapeHtml(p.name)} · ${effectivePlayerOvr(p,role,slot.code)}</option>`;}).join('')}</select></label>`;
    }).join('');
    const pick=(key,label,entries,value)=>`<label class="comp-slot"><span>${label}</span><select class="select" data-m2-set="${key}">${entries.map(([v,l])=>`<option value="${v}" ${String(v)===String(value)?'selected':''}>${escapeHtml(l)}</option>`).join('')}</select></label>`;
    panel.innerHTML=`<div class="section-head"><h3>${escapeHtml(t.name)} · ${Math.floor(minute)}'</h3><span class="pill">Substituições: ${t.subs}/5</span></div>
      ${controls.length>1?`<div class="comp-tabs">${controls.map(s=>`<button class="btn" data-m2-side="${s}" aria-pressed="${s===panelSide}">${escapeHtml(live[s].name)}</button>`).join('')}</div>`:''}
      <div class="comp-form">${pick('formation','Formação',Object.entries(FORMATIONS).map(([k,v])=>[k,v.name]),t.formationCode)}${pick('strategy','Estratégia',Object.entries(STRATEGIES).map(([k,v])=>[k,v.name]),t.strategyCode)}${pick('flow','Jogador do Fluxo',t.slots.slice(0,11).filter(Boolean).map(id=>[id,playerById(id).name]),t.flowId)}</div>
      <label class="comp-check"><input type="checkbox" id="m2-auto" ${live.autoSubs[panelSide]?'checked':''}> Substituições automáticas</label>
      <p class="smalltext">Titulares: escolha outro titular para trocar de posição ou um reserva (⇄) para substituir. Reservas disponíveis: ${bench.map(p=>escapeHtml(p.name)).join(' · ')||'nenhum'}. As mudanças valem só para esta partida.</p>
      <div class="comp-form">${rows}</div>
      <button class="btn primary" id="m2-close">Fechar e continuar</button>`;
    document.getElementById('m2-close').onclick=closePanel;
    document.getElementById('m2-auto').onchange=e=>{live.autoSubs[panelSide]=e.target.checked;};
    panel.querySelectorAll('[data-m2-side]').forEach(b=>b.onclick=()=>{panelSide=b.dataset.m2Side;renderPanel();});
    panel.querySelectorAll('[data-m2-slot]').forEach(sel=>sel.onchange=()=>{
      const i=Number(sel.dataset.m2Slot),id=Number(sel.value),j=t.slots.slice(0,11).indexOf(id);
      act(j>=0?live.swap(panelSide,i,j):live.substitute(panelSide,i,id));
    });
    panel.querySelectorAll('[data-m2-set]').forEach(sel=>sel.onchange=()=>{
      const key=sel.dataset.m2Set;
      act(key==='formation'?live.setFormation(panelSide,sel.value):key==='strategy'?live.setStrategy(panelSide,sel.value):live.setFlow(panelSide,Number(sel.value)));
    });
  }
  function act(r){
    if(!r.ok)toast(r.msg);
    pull();sync(panelSide);renderPanel();
  }

  function draw(){
    const w=canvas.clientWidth,h=canvas.clientHeight,dpr=window.devicePixelRatio||1;
    if(canvas.width!==Math.round(w*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
    ctx.setTransform(dpr,0,0,dpr,0,0);
    for(let i=0;i<10;i++){ctx.fillStyle=i%2?'#166044':'#1a6b4b';ctx.fillRect(i*w/10,0,w/10+1,h);}
    const pad=8;ctx.strokeStyle='#d5f3df99';ctx.lineWidth=1.5;
    ctx.strokeRect(pad,pad,w-pad*2,h-pad*2);
    ctx.beginPath();ctx.moveTo(w/2,pad);ctx.lineTo(w/2,h-pad);ctx.stroke();
    ctx.beginPath();ctx.arc(w/2,h/2,h*.15,0,7);ctx.stroke();
    for(const left of [true,false]){
      ctx.strokeRect(left?pad:w-pad-w*.14,h*.22,w*.14,h*.56);
      ctx.fillStyle='#ffffffcc';ctx.fillRect(left?0:w-pad,h*.39,pad,h*.22);
    }
    const r=clamp(w/55,7,15),names=w>560;
    ctx.textAlign='center';
    for(const d of all()){
      if(!d.id)continue;
      const x=d.x*w,y=d.y*h,active=d===owner;
      ctx.beginPath();ctx.ellipse(x,y+3,r,r,0,0,7);ctx.fillStyle='#0006';ctx.fill();
      ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fillStyle=d.keeper?'#f3c76c':d.side==='A'?'#3f8ef5':'#e5545f';ctx.fill();
      ctx.lineWidth=active?3:1.5;ctx.strokeStyle=active?'#fff':d.side==='A'?'#0b2b5c':'#5c1119';ctx.stroke();
      ctx.fillStyle='#061326';ctx.font=`800 ${r*.72}px sans-serif`;ctx.fillText(d.code.replace('ALA ','A'),x,y+r*.26);
      if(names||active){ctx.fillStyle='#fff';ctx.font=`700 ${names?11:10}px sans-serif`;ctx.fillText(shortName(d.id),x,y+r+12);}
    }
    ctx.beginPath();ctx.arc(ball.x*w,ball.y*h,Math.max(4,r*.45),0,7);ctx.fillStyle='#fff';ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle='#111';ctx.stroke();
  }
  function frame(now){
    if(!canvas.isConnected)return; // saiu da tela: encerra a animação
    const dt=last===null?0:Math.min(.05,(now-last)/1000);last=now;
    if(!paused&&!finished)update(dt*speed);
    draw();requestAnimationFrame(frame);
  }
  document.getElementById('m2-pause').onclick=()=>{paused=!paused;document.getElementById('m2-pause').textContent=paused?'Continuar':'Pausar';};
  document.querySelectorAll('[data-speed]').forEach(b=>b.onclick=()=>{speed=Number(b.dataset.speed);document.querySelectorAll('[data-speed]').forEach(o=>o.setAttribute('aria-pressed',o===b));});
  const edit=document.getElementById('m2-edit');if(edit)edit.onclick=()=>panel.hidden?openPanel():closePanel();
  document.getElementById('m2-end').onclick=()=>{
    if(!finished){skipToEnd();return;}
    rep.done(result);window.scrollTo(0,0);
  };
  board();requestAnimationFrame(frame);
}
