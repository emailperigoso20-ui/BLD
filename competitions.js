/* Liga e Copa do PvP. As partidas usam o mesmo motor do confronto direto (simulatePvpMatch). */
const COMP_KEY='blueLockDraft.competition';
const comp={tab:'direct',data:null,report:null,source:'board',loaded:false,warned:false};

function compLoad(){
  if(comp.loaded)return;comp.loaded=true;
  try{comp.data=JSON.parse(localStorage.getItem(COMP_KEY)||'null');}catch(e){comp.data=null;}
}
function compSave(){
  try{comp.data?localStorage.setItem(COMP_KEY,JSON.stringify(comp.data)):localStorage.removeItem(COMP_KEY);}
  catch(e){if(!comp.warned){comp.warned=true;toast('O navegador não deixou salvar a campanha. Não feche a página.');}}
}
function compShuffle(list){const a=list.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}

/* ---------- Calendários ---------- */
function roundRobin(ids){ // método do círculo; com número ímpar, um time folga por rodada
  const list=ids.slice();if(list.length%2)list.push(null);
  const n=list.length,rounds=[];
  for(let r=0;r<n-1;r++){
    const games=[];
    for(let i=0;i<n/2;i++){
      const a=list[i],b=list[n-1-i];
      if(a!==null&&b!==null)games.push((i===0?r%2:i%2)?[b,a]:[a,b]);
    }
    rounds.push(games);list.splice(1,0,list.pop());
  }
  return rounds;
}

/* ---------- Times ---------- */
function arrangeSquad(ids,formationCode){
  const keep={selected:state.selected,slots:state.slots,formation:state.formation};
  state.selected=ids.map(playerById).filter(Boolean);state.formation=formationCode;autoArrange();
  const slots=state.slots;Object.assign(state,keep);
  return slots;
}
function bestFlow(slots){return slots.slice(0,11).filter(Boolean).map(playerById).sort((a,b)=>playerEgo(b)-playerEgo(a))[0]?.id||null;}
const OP_OVR=210; // times sorteados têm no máximo um jogador acima disso
function randomSquad(){
  const keeper=compShuffle(players.filter(isKeeper))[0];
  let stars=keeper.ovr>OP_OVR?1:0;
  const pool=compShuffle(players.filter(p=>!isKeeper(p)&&p.ovr>OP_OVR)),common=compShuffle(players.filter(p=>!isKeeper(p)&&p.ovr<=OP_OVR));
  const squad=[keeper];
  if(!stars&&Math.random()<.5)squad.push(pool[0]);
  return [...squad,...common.slice(0,18-squad.length)].map(p=>p.id);
}
// Força do time = soma do OVR dos 11 titulares nas posições em que jogam.
function squadStrength(slots,formationCode){
  const lines=FORMATIONS[formationCode].lines.flat();
  return slots.slice(0,11).reduce((sum,id,i)=>sum+(id?effectivePlayerOvr(playerById(id),slotPositionCode(lines[i]),lines[i].code):0),0);
}
function randomCandidate(){
  const formationCode=compShuffle(Object.keys(FORMATIONS))[0],slots=arrangeSquad(randomSquad(),formationCode);
  return {formationCode,slots,strength:squadStrength(slots,formationCode)};
}
// Cada rival é o mais próximo da força média entre alguns sorteios, para os times ficarem equilibrados.
function cpuTarget(){const s=Array.from({length:40},()=>randomCandidate().strength);return s.reduce((a,b)=>a+b,0)/s.length;}
function cpuTeam(name,target){
  const best=Array.from({length:6},randomCandidate).sort((a,b)=>Math.abs(a.strength-target)-Math.abs(b.strength-target))[0];
  return {name,formationCode:best.formationCode,strategyCode:compShuffle(Object.keys(STRATEGIES))[0],slots:best.slots,flowPlayerId:bestFlow(best.slots),user:false};
}
function importedTeams(raw){
  const used=new Set(),teams=[];
  String(raw||'').split(/[\s,;]+/).filter(Boolean).forEach((id,i)=>{
    try{
      const d=decodeId(id),t={name:(d.teamName||'TIME IMPORTADO').slice(0,36),formationCode:d.formationCode,strategyCode:d.strategyCode,slots:d.slots.slice(),user:false};
      t.flowPlayerId=bestFlow(t.slots);compEngineTeam(t,'A',true);teams.push(t);
    }catch(err){throw new Error(`ID rival ${i+1}: ${err.message}`);}
  });
  teams.forEach(t=>{let n=t.name,k=2;while(used.has(n))n=`${t.name} (${k++})`;used.add(n);t.name=n;});
  return teams;
}
function userTeam(source,raw,name){
  let t;
  if(source==='id'){const d=decodeId(raw);t={name:d.teamName,formationCode:d.formationCode,strategyCode:d.strategyCode,slots:d.slots};}
  else if(source==='saved'){
    let s=null;try{s=JSON.parse(localStorage.getItem('blueLockDraft.lastTeam')||'null');}catch(e){}
    if(!s)throw new Error('Não há elenco salvo neste navegador.');
    t={name:s.teamName,formationCode:s.formation,strategyCode:s.strategy,slots:s.slots};
  }else if(source==='board'){
    if(!state.slots.some(Boolean))throw new Error('Monte um elenco no Draft ou Sandbox, ou escolha outra origem.');
    t={name:state.teamName,formationCode:state.formation,strategyCode:state.strategy,slots:state.slots.slice()};
  }else{const slots=arrangeSquad(randomSquad(),'F01');t={name:'MEU TIME',formationCode:'F01',strategyCode:'T06',slots};}
  t.slots=t.slots.slice();t.name=(name||t.name||'MEU TIME').slice(0,36);t.user=true;t.flowPlayerId=bestFlow(t.slots);
  compEngineTeam(t,'A',true);
  return t;
}
function compEngineTeam(t,side,validate=false){
  const team={name:t.name,side,formationCode:t.formationCode,strategyCode:t.strategyCode,slots:t.slots.slice(),rosterIds:t.slots.filter(Boolean),flowPlayerId:t.flowPlayerId};
  if(validate)validatePvpTeam(team,t.name);
  return team;
}

/* ---------- Criação ---------- */
function createCompetition({type,format,size,source,raw,teamName,rivals,rivalIds}){
  if(type==='cup'&&![16,32].includes(size))throw new Error('A Copa só pode ter 16 ou 32 times.');
  if(type==='league'&&!(Number.isInteger(size)&&size>=2&&size<=100))throw new Error('A Liga aceita de 2 a 100 times.');
  const me=userTeam(source,raw,teamName);
  const names=String(rivals||'').split('\n').map(s=>s.trim().slice(0,36)).filter(Boolean);
  const teams=[me,...importedTeams(rivalIds)];
  if(teams.length>size)throw new Error(`Você colou ${teams.length-1} IDs de rivais, mas há só ${size-1} vagas. Aumente o número de times.`);
  const target=teams.length<size?cpuTarget():0;
  for(let n=1;teams.length<size;n++)teams.push(cpuTeam(names[n-1]||`Time CPU ${String(n).padStart(2,'0')}`,target));
  const ids=compShuffle(teams.map((_,i)=>i));
  const data={type,format,teams,round:0,phase:'table',groups:[],rounds:[],table:teams.map(()=>({p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0,lot:Math.random()})),stats:{},ko:null,koLog:[],last:null,champion:null};
  if(type==='league'){
    const first=roundRobin(ids);
    data.rounds=[...first,...first.map(r=>r.map(([h,a])=>[a,h]))];
  }else if(format==='groups'){
    for(let g=0;g<size/4;g++)data.groups.push(ids.slice(g*4,g*4+4));
    const each=data.groups.map(roundRobin);
    data.rounds=[0,1,2].map(r=>each.flatMap(x=>x[r]));
  }else data.rounds=compShuffle(roundRobin(ids)).slice(0,8); // 8 adversários diferentes por time
  return data;
}

/* ---------- Jogar rodadas ---------- */
function compStandings(d,ids=d.teams.map((_,i)=>i)){
  const T=d.table;
  return ids.slice().sort((a,b)=>T[b].pts-T[a].pts||(T[b].gf-T[b].ga)-(T[a].gf-T[a].ga)||T[b].gf-T[a].gf||T[b].w-T[a].w||T[a].lot-T[b].lot);
}
const compFixtures=d=>d.phase==='table'?d.rounds[d.round]:d.phase==='ko'?d.ko.ties:[];
const koName=(d,n=d.ko.ties.length,playoff=d.ko.playoff)=>playoff?(d.teams.length===32?'Playoff (pré-oitavas)':'Playoff (pré-quartas)'):({8:'Oitavas de final',4:'Quartas de final',2:'Semifinais',1:'Final'})[n];
const compRoundName=d=>d.phase==='ko'?koName(d):d.phase==='done'?'Encerrada':`Rodada ${d.round+1} de ${d.rounds.length}`;

function compRecord(d,h,a,result){
  [[h,result.teamA,result.teamB],[a,result.teamB,result.teamA]].forEach(([ti,mine,opp])=>{
    const lines=FORMATIONS[mine.formationCode].lines.flat(); // escalação final da partida (com mudanças ao vivo)
    const keeper=mine.slots[lines.findIndex(s=>slotPositionCode(s)==='GOL')];
    for(const p of mine.players){
      if(!p.played)continue;
      const s=d.stats[`${ti}:${p.id}`]||(d.stats[`${ti}:${p.id}`]={t:ti,id:p.id,n:0,g:0,a:0,cs:0,sum:0});
      s.n++;s.g+=p.goals;s.a+=p.assists;s.sum+=p.rating;
      if(p.id===keeper&&opp.score===0)s.cs++;
    }
    if(d.phase==='table'){
      const r=d.table[ti];r.p++;r.gf+=mine.score;r.ga+=opp.score;
      if(mine.score>opp.score){r.w++;r.pts+=3;}else if(mine.score<opp.score)r.l++;else{r.d++;r.pts++;}
    }
  });
}
/* Joga a rodada atual. Com watch=true, o jogo do usuário fica "ao vivo" e a rodada só termina quando
   complete(resultado) for chamado; sem watch, tudo é simulado na hora e o resultado do usuário volta pronto. */
function compPlayRound(d,watch=false){
  const fixtures=compFixtures(d),mode=d.phase==='ko'?'cup':'league';
  if(fixtures.some(f=>f.some(i=>d.teams[i].user)))compEngineTeam(d.teams.find(t=>t.user),'A',true); // valida antes de mexer na tabela
  const results=new Array(fixtures.length).fill(null);let pending=null;
  fixtures.forEach(([h,a],idx)=>{
    const A=compEngineTeam(d.teams[h],'A'),B=compEngineTeam(d.teams[a],'B'),user=d.teams[h].user||d.teams[a].user;
    if(user&&watch){
      const live=createLiveMatch(A,B,mode,A.flowPlayerId,B.flowPlayerId),side=d.teams[h].user?'A':'B';
      live.autoSubs[side]=false; // você assume as substituições do seu time (dá para religar no painel)
      pending={idx,live,side};return;
    }
    results[idx]=simulatePvpMatch(A,B,mode,A.flowPlayerId,B.flowPlayerId);
  });
  const complete=userResult=>{
    if(pending)results[pending.idx]=userResult;
    const games=[],winners=[];let mine=null;
    fixtures.forEach(([h,a],idx)=>{
      const result=results[idx];compRecord(d,h,a,result);
      games.push({h,a,hs:result.teamA.score,as:result.teamB.score,pens:result.shootout?[result.shootout.goalsA,result.shootout.goalsB]:null,w:result.winner});
      if(d.phase==='ko')winners.push(result.winner==='A'?h:a);
      if(d.teams[h].user||d.teams[a].user)mine=result;
    });
    d.last={label:compRoundName(d),games};
    if(d.phase==='table'){d.round++;if(d.round>=d.rounds.length)compEndTable(d);}
    else{d.koLog.push(d.last);compAdvanceKo(d,winners);}
    return mine;
  };
  return pending?{pending,complete}:{userResult:complete()};
}
function compEndTable(d){
  const order=compStandings(d),n=d.teams.length;
  if(d.type==='league'){d.phase='done';d.champion=order[0];return;}
  d.phase='ko';
  if(d.format==='groups'){
    const top=d.groups.map(g=>compStandings(d,g)),first=[],second=[];
    for(let g=0;g<top.length;g+=2){first.push([top[g][0],top[g+1][1]]);second.push([top[g+1][0],top[g][1]]);}
    d.ko={ties:[...first,...second],playoff:false};
  }else{ // formato liga: 1/4 direto, metade no playoff, 1/4 eliminado
    const direct=order.slice(0,n/4),play=order.slice(n/4,3*n/4);
    d.ko={playoff:true,direct,ties:Array.from({length:play.length/2},(_,i)=>[play[i],play[play.length-1-i]])};
  }
}
function compAdvanceKo(d,winners){
  if(d.ko.playoff){
    const m=d.ko.direct.length,ties=d.ko.direct.map((seed,i)=>[seed,winners[m-1-i]]);
    const bracket=m===8?[0,7,3,4,1,6,2,5]:[0,3,1,2]; // 1º e 2º só se cruzam na final
    d.ko={playoff:false,ties:bracket.map(i=>ties[i])};
  }else if(winners.length===1){d.phase='done';d.champion=winners[0];}
  else d.ko={playoff:false,ties:Array.from({length:winners.length/2},(_,i)=>[winners[i*2],winners[i*2+1]])};
}
const compUserAlive=d=>{const u=d.teams.findIndex(t=>t.user);return d.phase==='table'||(d.phase==='ko'&&(d.ko.ties.some(t=>t.includes(u))||!!d.ko.direct?.includes(u)));};

/* ---------- Telas ---------- */
function pvpTabs(){
  return `<nav class="comp-tabs" aria-label="Modo do PvP">${[['direct','Confronto direto'],['league','Liga'],['cup','Copa']].map(([k,l])=>`<button class="btn" data-comp="tab" data-value="${k}" aria-pressed="${comp.tab===k}">${l}</button>`).join('')}</nav>`;
}
function compName(d,i){return `<span class="${d.teams[i].user?'comp-me':''}">${escapeHtml(d.teams[i].name)}</span>`;}
function compGame(d,g){return `<li>${compName(d,g.h)}<b>${g.hs} : ${g.as}${g.pens?` <small>(${g.pens[0]}-${g.pens[1]} pên.)</small>`:''}${g.pens&&g.pens[0]===g.pens[1]?` <small>desempate: ${escapeHtml(d.teams[g.w==='A'?g.h:g.a].name)}</small>`:''}</b>${compName(d,g.a)}</li>`;}
function compTable(d,ids,title,zones){
  const rows=compStandings(d,ids).map((i,pos)=>{const r=d.table[i];return `<tr class="${d.teams[i].user?'comp-row-me':''} ${zones?zones(pos):''}"><td>${pos+1}</td><td>${compName(d,i)}</td><td><b>${r.pts}</b></td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.gf}</td><td>${r.ga}</td><td>${r.gf-r.ga}</td></tr>`;}).join('');
  return `<section class="card card-pad"><h3>${title}</h3><div class="table-scroll"><table class="pvp-player-table"><thead><tr><th>#</th><th>Time</th><th>Pts</th><th>J</th><th>V</th><th>E</th><th>D</th><th>GP</th><th>GC</th><th>SG</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
}
function compTables(d){
  if(d.type==='cup'&&d.format==='groups')return `<div class="comp-grid">${d.groups.map((g,i)=>compTable(d,g,`Grupo ${String.fromCharCode(65+i)}`,pos=>pos<2?'zone-direct':'')).join('')}</div>`;
  const n=d.teams.length;
  const zones=d.type==='cup'?pos=>pos<n/4?'zone-direct':pos<3*n/4?'zone-play':'zone-out':null;
  return compTable(d,undefined,'Classificação',zones)+(zones?`<p class="smalltext">Verde: ${n===32?'direto nas oitavas':'direto nas quartas'}. Amarelo: playoff. Vermelho: eliminado.</p>`:'');
}
function compStatLists(d){
  const all=Object.values(d.stats),most=all.reduce((m,s)=>Math.max(m,s.n),0),min=Math.max(1,Math.ceil(most/2));
  const list=(title,items,value)=>{
    const top=items.sort((a,b)=>value(b)-value(a)||a.n-b.n).slice(0,10);
    return `<section class="card card-pad"><h3>${title}</h3>${top.length?`<ol class="comp-stats">${top.map(s=>`<li class="${d.teams[s.t].user?'comp-row-me':''}"><span>${escapeHtml(playerById(s.id)?.name||'Jogador')}<small>${escapeHtml(d.teams[s.t].name)}</small></span><b>${title==='Notas médias'?value(s).toFixed(2):value(s)}</b></li>`).join('')}</ol>`:'<p class="smalltext">Ainda sem números.</p>'}</section>`;
  };
  return `<div class="comp-grid comp-four">${list('Artilharia',all.filter(s=>s.g),s=>s.g)}${list('Assistências',all.filter(s=>s.a),s=>s.a)}${list('Clean sheets',all.filter(s=>s.cs),s=>s.cs)}${list('Notas médias',all.filter(s=>s.n>=min),s=>s.sum/s.n)}</div><p class="smalltext">Nas notas médias entram jogadores com pelo menos ${min} ${min===1?'jogo':'jogos'}.</p>`;
}
function compEditor(d){
  const t=d.teams.find(x=>x.user),squad=t.slots.filter(Boolean).map(playerById),slots=FORMATIONS[t.formationCode].lines.flat();
  const row=(i,label)=>{
    const slot=i<11?slots[i]:null,options=squad.filter(p=>!slot||roleFits(p,slotPositionCode(slot),slot.code)||p.id===t.slots[i]);
    return `<label class="comp-slot"><span>${label}</span><select class="select" data-comp-slot="${i}"><option value="">Vazio</option>${options.map(p=>`<option value="${p.id}" ${p.id===t.slots[i]?'selected':''}>${escapeHtml(p.name)} · ${slot?effectivePlayerOvr(p,slotPositionCode(slot),slot.code):p.ovr}</option>`).join('')}</select></label>`;
  };
  const pick=(key,label,entries,value)=>`<label class="comp-slot"><span>${label}</span><select class="select" data-comp-set="${key}">${entries.map(([v,l])=>`<option value="${v}" ${String(v)===String(value)?'selected':''}>${escapeHtml(l)}</option>`).join('')}</select></label>`;
  return `<details class="card card-pad comp-editor" ${comp.editorOpen?'open':''}><summary>Alterar meu time (escalação, formação e estratégia)</summary>
    <div class="comp-form">${pick('formationCode','Formação',Object.entries(FORMATIONS).map(([k,v])=>[k,v.name]),t.formationCode)}${pick('strategyCode','Estratégia',Object.entries(STRATEGIES).map(([k,v])=>[k,v.name]),t.strategyCode)}${pick('flowPlayerId','Jogador do Fluxo',t.slots.slice(0,18).filter(Boolean).map(id=>[id,playerById(id).name]),t.flowPlayerId)}</div>
    <h3>Titulares</h3><div class="comp-form">${slots.map((s,i)=>row(i,s.code)).join('')}</div>
    <h3>Reservas</h3><div class="comp-form">${[11,12,13,14,15,16,17].map(i=>row(i,`Reserva ${i-10}`)).join('')}</div>
    <h3>Não relacionados</h3><div class="comp-form">${[18,19,20,21,22,23].map(i=>row(i,`Fora ${i-17}`)).join('')}</div></details>`;
}
function compSetup(){
  const cup=comp.tab==='cup';
  return `<section class="card card-pad comp-setup"><h2>${cup?'Nova Copa':'Nova Liga'}</h2><p class="smalltext">${cup?'Mata-mata depois da primeira fase, com prorrogação e pênaltis.':'Todos se enfrentam duas vezes.'} Você controla um time; os rivais podem ser IDs importados ou sorteados pelo jogo, com no máximo um jogador acima de 210 de OVR e força parecida. Um jogador pode aparecer em mais de um time.</p>
  <div class="comp-form">
  ${cup?`<label class="comp-slot"><span>Número de times</span><select class="select" id="comp-size"><option>16</option><option>32</option></select></label><label class="comp-slot"><span>Primeira fase</span><select class="select" id="comp-format"><option value="groups">Grupos (os 2 primeiros passam)</option><option value="swiss">Liga (8 jogos, como na Champions)</option></select></label>`:`<label class="comp-slot"><span>Número de times (2 a 100)</span><input class="field" id="comp-size" type="number" min="2" max="100" value="10"></label>`}
  <label class="comp-slot"><span>Meu elenco</span><select class="select" id="comp-source">${[['board','Time do quadro tático'],['saved','Elenco salvo no navegador'],['id','Colar um ID'],['random','Elenco sorteado']].map(([v,l])=>`<option value="${v}" ${comp.source===v?'selected':''}>${l}</option>`).join('')}</select></label>
  <label class="comp-slot"><span>Nome do meu time (opcional)</span><input class="field" id="comp-name" maxlength="36"></label></div>
  <label class="comp-slot" id="comp-id-box" ${comp.source==='id'?'':'hidden'}><span>ID do meu time</span><textarea class="field" id="comp-raw" rows="3"></textarea></label>
  <label class="comp-slot"><span>IDs de times rivais para importar, um por linha (opcional)</span><textarea class="field" id="comp-rival-ids" rows="3" placeholder="BL3|..."></textarea></label>
  <label class="comp-slot"><span>Nomes dos rivais sorteados, um por linha (opcional)</span><textarea class="field" id="comp-rivals" rows="3"></textarea></label>
  <button class="btn primary" data-comp="create">Começar ${cup?'Copa':'Liga'}</button></section>`;
}
function compScreen(){
  const d=comp.data;
  if(!d||d.type!==comp.tab){
    return (d?`<div class="notice">Há uma ${d.type==='cup'?'Copa':'Liga'} salva. Começar outra aqui vai substituí-la.</div>`:'')+compSetup();
  }
  const u=d.teams.findIndex(t=>t.user),done=d.phase==='done';
  const mine=compFixtures(d).find(f=>f.includes(u));
  let head;
  if(done)head=`<h2>Campeão: ${compName(d,d.champion)}</h2><p class="muted">${d.champion===u?'O título é seu!':'A competição terminou.'}</p>`;
  else{
    const status=mine?`Seu jogo: ${compName(d,mine[0])} x ${compName(d,mine[1])}`:!compUserAlive(d)?'Seu time foi eliminado. Você pode simular o restante.':d.ko?.direct?.includes(u)?'Seu time já está classificado e espera o playoff.':'Seu time folga nesta rodada.';
    head=`<h2>${compRoundName(d)}</h2><p>${status}</p><div class="toolbar">${mine?'<button class="btn primary" data-comp="watch">Assistir em 2D</button><button class="btn" data-comp="play">Resultado direto</button>':'<button class="btn primary" data-comp="play">Simular rodada</button>'}<button class="btn ghost" data-comp="all">Simular até o fim</button></div>`;
  }
  const lastMine=d.last?.games.find(g=>g.h===u||g.a===u);
  return `<section class="card card-pad">${head}</section>
  ${done?'':compEditor(d)}
  ${d.last?`<section class="card card-pad"><h3>Resultados: ${d.last.label}</h3><ul class="comp-games">${(lastMine?[lastMine,...d.last.games.filter(g=>g!==lastMine)]:d.last.games).map(g=>compGame(d,g)).join('')}</ul></section>`:''}
  ${comp.report?`<details class="card card-pad"><summary>Relatório completo do seu último jogo</summary>${renderPvpResult(comp.report)}</details>`:''}
  ${d.phase==='ko'?`<section class="card card-pad"><h3>Confrontos: ${compRoundName(d)}</h3><ul class="comp-games">${d.ko.ties.map(([h,a])=>`<li>${compName(d,h)}<b>x</b>${compName(d,a)}</li>`).join('')}</ul></section>`:''}
  ${d.koLog.length?`<details class="card card-pad"><summary>Histórico do mata-mata</summary>${d.koLog.map(r=>`<h3>${r.label}</h3><ul class="comp-games">${r.games.map(g=>compGame(d,g)).join('')}</ul>`).join('')}</details>`:''}
  ${compTables(d)}
  ${compStatLists(d)}
  <button class="btn danger" data-comp="quit">Encerrar ${d.type==='cup'?'Copa':'Liga'}</button>`;
}
function renderCompetition(){
  compLoad();
  return shell(`<main class="pvp-page comp-page"><h1>${comp.tab==='cup'?'Copa':'Liga'}</h1>${pvpTabs()}${compScreen()}</main>`);
}

/* ---------- Interações ---------- */
function compRender(){const y=window.scrollY;render();window.scrollTo(0,y);}
function attachCompHandlers(){
  const src=document.getElementById('comp-source');
  if(src)src.onchange=()=>{comp.source=src.value;document.getElementById('comp-id-box').hidden=src.value!=='id';};
  const editor=document.querySelector('.comp-editor');if(editor)editor.ontoggle=()=>{comp.editorOpen=editor.open;};
  document.querySelectorAll('[data-comp-set]').forEach(sel=>sel.onchange=()=>{
    const t=comp.data.teams.find(x=>x.user),key=sel.dataset.compSet;
    if(key==='flowPlayerId')t.flowPlayerId=Number(sel.value);else t[key]=sel.value;
    if(key==='formationCode'){t.slots=arrangeSquad(t.slots.filter(Boolean),sel.value);t.flowPlayerId=bestFlow(t.slots);}
    compSave();compRender();
  });
  document.querySelectorAll('[data-comp-slot]').forEach(sel=>sel.onchange=()=>{
    const t=comp.data.teams.find(x=>x.user),i=Number(sel.dataset.compSlot),id=sel.value?Number(sel.value):null;
    const next=t.slots.slice(),from=id===null?-1:next.indexOf(id);
    if(from>=0)next[from]=next[i]; // troca os dois de lugar
    next[i]=id;
    const slots=FORMATIONS[t.formationCode].lines.flat(),moved=from>=0&&from<11?playerById(next[from]):null;
    if(!hasKeeper(next))toast('O time precisa ter pelo menos um goleiro.');
    else if(id===null&&t.slots[i]!==null)toast('Para tirar um jogador, escolha outro no lugar dele.');
    else if(moved&&!roleFits(moved,slotPositionCode(slots[from]),slots[from].code))toast(`${moved.name} não pode jogar nessa posição.`);
    else t.slots=next;
    compSave();compRender();
  });
}
document.addEventListener('click',e=>{
  const btn=e.target.closest('[data-comp]');if(!btn)return;
  const action=btn.dataset.comp;
  try{
    if(action==='tab'){comp.tab=btn.dataset.value;comp.report=null;state.pvp.result=null;state.pvp.error=null;render();return;}
    if(action==='create'){
      if(comp.data&&!window.confirm('Isso apaga a campanha salva. Continuar?'))return;
      const value=id=>document.getElementById(id)?.value||'';
      comp.data=createCompetition({type:comp.tab,format:value('comp-format')||'double',size:Number(value('comp-size')),source:value('comp-source'),raw:value('comp-raw'),teamName:value('comp-name').trim(),rivals:value('comp-rivals'),rivalIds:value('comp-rival-ids')});
      comp.report=null;comp.editorOpen=false;compSave();render();
    }else if(action==='play'||action==='watch'){
      const r=compPlayRound(comp.data,action==='watch');
      if(r.pending){
        state.pvp.replay={live:r.pending.live,controls:[r.pending.side],done:result=>{
          const mine=r.complete(result);comp.report=mine;state.pvp.result=mine;compSave();state.pvp.replay=null;render();
        }};
        render();
      }else{comp.report=r.userResult||null;state.pvp.result=comp.report;compSave();render();}
    }else if(action==='all'){
      if(!window.confirm('Simular todas as rodadas restantes com a sua escalação atual?'))return;
      let mine=null;while(comp.data.phase!=='done')mine=compPlayRound(comp.data).userResult||mine;
      comp.report=mine;state.pvp.result=comp.report;compSave();render();
    }else if(action==='quit'){
      if(!window.confirm('Encerrar e apagar esta campanha?'))return;
      comp.data=null;comp.report=null;compSave();render();
    }
  }catch(err){toast(err.message);}
});
