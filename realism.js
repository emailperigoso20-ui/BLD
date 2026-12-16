/* Realismo da partida: o OVR é só o teto técnico. Química, esquema, EGO, arquétipos e exceções decidem o resto.
   Tudo aqui vale só dentro da simulação (os números das fichas e do banco não mudam). */
const SOFT_EXP=.65;                                  // acima de 100 os atributos rendem cada vez menos
const softCap=v=>v<=100?v:100+Math.pow(v-100,SOFT_EXP);
const HIGH_EGO=93;                                   // ego "de protagonista"
const MATCH_CACHE=new Map();

const classKeys=p=>String(p?.classes||'').split(/[+;]/).map(s=>normalize(s.trim())).filter(Boolean);
const hasClass=(p,c)=>classKeys(p).includes(c);

// Efeitos das classes e heranças do Manual, aplicados só aos atributos usados na partida.
function buildMatchPlayer(p){
  const a={...p.attributes},add=(keys,v)=>keys.forEach(k=>{if(k in a)a[k]+=v;}),all=v=>add(Object.keys(a),v);
  const cls=new Set(classKeys(p)),genius=p.inheritance==='G';
  if(cls.has('defensivo'))add(['DEF','FOR'],1);
  if(cls.has('ofensivo'))add(['FIN','DRI'],1);
  if(cls.has('marionete')){all(3);add(['INT'],-10);}
  if(cls.has('cerebral')&&!genius)add(['INT'],p.category==='New Gens'?25:15);
  if(cls.has('destinado')){all(5);add(['INT'],15);add(['FIN'],-10);add(['PAS'],10);}
  if(cls.has('destruidor'))all(5);
  if(cls.has('coringa'))all(5);
  if(cls.has('bobo'))add(['DRI'],20);
  if(cls.has('heroi')){add(['FOR','STA','SAT'],8);add(['FIN','PAS'],3);}
  if(cls.has('afiado'))add(['VEL'],30);
  if(cls.has('lua')){add(['PAS','INT'],5);}
  if(cls.has('cao')){add(['STA'],99);add(['INT'],-20);}
  if(genius)all(5);else if(p.inheritance==='A')all(1);
  for(const k in a)a[k]=softCap(a[k]);
  const egoZero=cls.has('marionete')||cls.has('destinado');
  return {...p,attributes:a,egoZero,src:p};
}
function matchPlayerById(id){
  const p=playerById(id);if(!p)return p;
  let m=MATCH_CACHE.get(p.id);if(!m||m.src!==p){m=buildMatchPlayer(p);MATCH_CACHE.set(p.id,m);}
  return m;
}
function matchEgo(p){
  if(!p||p.egoZero)return 0;
  const a=p.attributes||{};
  return (a.FIN||0)*.42+(a.DRI||0)*.24+(a.INT||0)*.19+(a.VEL||0)*.15;
}
const isMediator=p=>hasClass(p,'marionete')||hasClass(p,'lua')||hasClass(p,'destinado');

// Arquétipos simples, lidos dos atributos.
function archetypeTags(m,role){
  const a=m.attributes,t=new Set(),def=['ZAG','LAT','VOL'].includes(role);
  if((a.PAS+a.INT)/2>=84)t.add('creator');
  if(a.DRI>=86)t.add('dribbler');
  if(a.FIN>=86)t.add('finisher');
  if((a.VEL+a.ACE)/2>=86)t.add('runner');
  if(def&&(a.DEF+a.FOR)/2>=80)t.add('destroyer');
  if(def&&a.PAS>=78)t.add('builder');
  return t;
}
// Que atributos cada esquema exige de cada função.
const STRATEGY_NEEDS={
  T01:()=>({PAS:.4,INT:.3,DRI:.3}),
  T02:()=>({STA:.35,VEL:.25,ACE:.2,FOR:.2}),
  T03:r=>['ZAG','LAT','VOL'].includes(r)?{DEF:.4,FOR:.2,INT:.2,CAB:.2}:{STA:.5,FOR:.5},
  T04:r=>['CA','PON'].includes(r)?{VEL:.4,ACE:.3,FIN:.3}:{PAS:.4,INT:.3,STA:.3},
  T05:r=>['CA','MEI'].includes(r)?{CAB:.35,SAT:.3,FOR:.2,FIN:.15}:{PAS:.5,STA:.3,INT:.2}
};
function strategyFit(code,m,role){
  const needs=STRATEGY_NEEDS[code]?.(role);if(!needs)return 1;
  const a=m.attributes;let s=0;for(const k in needs)s+=a[k]*needs[k];
  return clamp(s/85,.55,1.2);
}

function teamStrength(team){
  const formation=FORMATIONS[team.formationCode||team.formation],slots=formation.lines.flat();
  const lineup=team.slots.slice(0,11).map((id,i)=>({player:matchPlayerById(id),role:slotPositionCode(slots[i]),slot:slots[i],index:i})).filter(x=>x.player);
  const avg=(items,fn)=>items.length?items.reduce((s,x)=>s+fn(x),0)/items.length:0;
  const outfield=lineup.filter(x=>x.role!=='GOL');
  const attack=avg(outfield,x=>{const a=x.player.attributes;return a.FIN*.28+a.DRI*.18+a.VEL*.14+a.ACE*.10+a.PAS*.13+a.INT*.10+a.STA*.07;});
  const midfield=avg(outfield,x=>{const a=x.player.attributes;return a.PAS*.30+a.INT*.25+a.STA*.16+a.DRI*.12+a.VEL*.09+a.ACE*.08;});
  const defense=avg(outfield,x=>{const a=x.player.attributes;return a.DEF*.34+a.FOR*.16+a.SAT*.09+a.CAB*.08+a.INT*.14+a.STA*.11+a.VEL*.08;});
  const keeper=lineup.find(x=>x.role==='GOL')?.player;
  const goalkeeper=keeper?keeper.attributes.DEG*.42+keeper.attributes.REF*.25+keeper.attributes.ELA*.18+keeper.attributes.SAT*.08+keeper.attributes.INT*.07:0;
  const positionOvr=avg(lineup,x=>softCap(effectivePlayerOvr(x.player,x.role,x.slot.code)));
  const positionFit=avg(lineup,x=>roleFits(x.player,x.role,x.slot.code)?1:0);
  const outOfPosition=lineup.filter(x=>!roleFits(x.player,x.role,x.slot.code)).length;

  // Química coletiva (nacionalidade e classe) + química de dupla entre vizinhos de campo.
  const tags=lineup.map(x=>archetypeTags(x.player,x.role));
  const egos=lineup.map(x=>matchEgo(x.player));
  const nat=lineup.map(x=>x.player.nationality||'');
  const classSets=lineup.map(x=>classKeys(x.player).filter(c=>!['neutro','desconhecida'].includes(c)));
  let natPairs=0,classPairs=0,totalPairs=0;
  for(let i=0;i<lineup.length;i++)for(let j=i+1;j<lineup.length;j++){totalPairs++;if(nat[i]&&nat[i]===nat[j])natPairs++;if(classSets[i].some(c=>classSets[j].includes(c)))classPairs++;}
  const nationalityLink=totalPairs?natPairs/totalPairs:0,classLink=totalPairs?classPairs/totalPairs:0;
  const pos=[];let offset=0;
  formation.lines.forEach((line,li)=>{line.forEach((s,k)=>pos.push({line:li,x:(k+1)/(line.length+1),i:offset+k}));offset+=line.length;});
  const pairs=[];
  pos.forEach(a=>pos.forEach(b=>{
    if(a.i>=b.i)return;
    const sameLine=a.line===b.line&&Math.abs(a.x-b.x)<=1/(formation.lines[a.line].length+1)+.01;
    const nextLine=b.line===a.line+1&&!pos.some(c=>c.line===b.line&&Math.abs(c.x-a.x)<Math.abs(b.x-a.x)-.001);
    if(sameLine||nextLine)pairs.push([a.i,b.i]);
  }));
  const pairScore=([i,j])=>{
    if(!lineup[i]||!lineup[j])return 0;
    let s=0;
    if(nat[i]&&nat[i]===nat[j])s+=1;
    if(classSets[i].some(c=>classSets[j].includes(c)))s+=1;
    const ti=tags[i],tj=tags[j],has=(t,x)=>t.has(x);
    if((has(ti,'creator')&&has(tj,'runner'))||(has(tj,'creator')&&has(ti,'runner'))||(has(ti,'destroyer')&&has(tj,'builder'))||(has(tj,'destroyer')&&has(ti,'builder')))s+=1;
    if(egos[i]>=HIGH_EGO&&egos[j]>=HIGH_EGO)s-=1.5;
    return s;
  };
  const pairBonus=pairs.length?clamp(pairs.reduce((s,p)=>s+pairScore(p),0)/pairs.length*8,-12,12):0;
  const chemistry=Math.round(clamp(70+nationalityLink*15+classLink*15+pairBonus-outOfPosition*3,0,100));

  // EGO: protagonistas demais sem mediador (Marionete, Lua, Destinado; Cerebral ajuda pela metade).
  const highEgo=lineup.filter((x,i)=>egos[i]>=HIGH_EGO&&x.role!=='GOL');
  const mediators=lineup.reduce((s,x)=>s+(isMediator(x.player)?1:hasClass(x.player,'cerebral')?.5:0),0);
  const egoClash=Math.max(0,Math.round(highEgo.length-1-mediators));

  // Arquétipos: um time precisa de criador, de quem ataque a profundidade e de quem proteja.
  const idx=x=>lineup.indexOf(x);
  const attackers=lineup.filter(x=>['CA','PON','MEI'].includes(x.role));
  const creators=lineup.filter(x=>x.role!=='GOL'&&tags[idx(x)].has('creator')).length;
  const runners=attackers.filter(x=>tags[idx(x)].has('runner')).length;
  const destroyers=lineup.filter(x=>tags[idx(x)].has('destroyer')).length;
  const hogs=attackers.filter(x=>tags[idx(x)].has('dribbler')||tags[idx(x)].has('finisher')).length;
  const balance=clamp((creators>=1?.03:-.05)+(runners>=1?.03:-.02)+(destroyers>=1?.02:-.03)-.035*Math.max(0,hogs-2),-.12,.08);

  // Encaixe no esquema escolhido.
  const code=team.strategyCode||'T06',tactic=STRATEGIES[code]||STRATEGIES.T06;
  const fits=outfield.map(x=>({x,f:strategyFit(code,x.player,x.role)}));
  const fit=fits.length?fits.reduce((s,y)=>s+y.f,0)/fits.length:1;
  let fitEffect=code==='T06'?0:clamp((fit-.93)*.5,-.10,.08);
  const slowBack=(code==='T02'||code==='T04')?lineup.filter(x=>x.role==='ZAG'&&x.player.attributes.VEL<75).length:0;
  const worst=fits.slice().sort((a,b)=>a.f-b.f)[0];

  const sAtt=clamp((chemistry-70)*.003+balance+fitEffect-egoClash*.035,-.22,.14);
  const sDef=clamp((chemistry-70)*.0025+fitEffect*.8-slowBack*.03-egoClash*.01,-.18,.10);
  const overall=attack*.26+midfield*.18+defense*.20+goalkeeper*.18+positionOvr*.18+(chemistry-70)*.10;

  const insights=[];
  const nameOf=x=>x.player.name;
  if(egoClash>0)insights.push(`${team.name||'O time'}: choque de egos (${highEgo.slice(0,3).map(nameOf).join(', ')}) sem mediador suficiente. Marionete, Lua ou Destinado ajudam.`);
  if(creators<1)insights.push(`${team.name||'O time'}: não há um criador de jogo em campo.`);
  if(attackers.length&&runners<1)insights.push(`${team.name||'O time'}: ninguém ataca a profundidade sem a bola.`);
  if(hogs>2)insights.push(`${team.name||'O time'}: muitos atacantes dependem da bola no pé.`);
  if(slowBack>0)insights.push(`${team.name||'O time'}: zagueiro lento em linha alta, exposto a bolas nas costas.`);
  if(code!=='T06'&&fitEffect<-.015&&worst)insights.push(`${nameOf(worst.x)} rende pouco no esquema ${tactic.name}.`);
  if(chemistry<62)insights.push(`${team.name||'O time'}: química baixa, com mais erros de passe e menos compactação.`);
  return {attack:(attack+tactic.attack)*(1+sAtt),midfield,defense:Math.max(1,(defense+tactic.defense)*(1+sDef)),goalkeeper,positionOvr,chemistry,overall:overall+tactic.attack*.26+tactic.defense*.20+(sAtt+sDef)*60,positionFit,outOfPosition,keeperId:keeper?.id||null,tactic,egoClash,mediators,balance,fit,insights};
}

// Ganchos usados por createLiveMatch: variância do dia, confrontos diretos, ego e coesão.
function createRealism(A,B,rng,eventAdd,mode){
  const form=new Map(),forced={A:false,B:false},told={A:0,B:0};
  const formOf=m=>{
    const inh=m.inheritance;
    return inh==='G'?(rng()-.5)*.20:inh==='A'?.01+rng()*.03:inh==='MESTRE'?(rng()-.3)*.05:(rng()+rng()-1)*.05;
  };
  for(const t of [A,B])for(const id of t.rosterIds){const m=matchPlayerById(id);if(m)form.set(id,formOf(m));}
  const sideOf=t=>t===A?'A':'B';
  const back=t=>{ // médias da linha defensiva rival
    const fs=FORMATIONS[t.formationCode].lines.flat();
    const list=t.slots.slice(0,11).map((id,i)=>({m:matchPlayerById(id),r:slotPositionCode(fs[i])})).filter(x=>x.m&&['ZAG','LAT'].includes(x.r));
    const mean=k=>list.length?list.reduce((s,x)=>s+x.m.attributes[k],0)/list.length:80;
    return {DEF:mean('DEF'),VEL:mean('VEL'),CAB:mean('CAB'),SAT:mean('SAT')};
  };
  const tell=(t,text)=>{if(told[sideOf(t)]>=4)return;told[sideOf(t)]++;eventAdd(Math.max(1,t.lastMinute||1),'insight',text,{side:t.side});};
  const api={
    start(){
      for(const t of [A,B]){
        t.cohesionLoss=0;
        for(const text of t.metrics.insights.slice(0,3))tell(t,text);
        const ids=t.slots.slice(0,11).filter(Boolean).sort((x,y)=>form.get(y)-form.get(x));
        const best=ids[0],worst=ids[ids.length-1];
        if(best&&form.get(best)>.065)tell(t,`${playerById(best).name} está num dia inspirado.`);
        if(worst&&form.get(worst)<-.065)tell(t,`${playerById(worst).name} está num dia apático.`);
      }
    },
    minute(m){
      for(const t of [A,B]){
        t.lastMinute=m;
        const clash=t.metrics.egoClash;
        if(clash>0&&m%10===0){
          t.cohesionLoss=Math.min(25,(t.cohesionLoss||0)+clash*1.6);
          if(t.cohesionLoss>=6&&!t.toldCohesion){t.toldCohesion=true;tell(t,`${t.name}: a coesão cai com a disputa de protagonismo.`);}
        }
      }
    },
    loss:t=>t.cohesionLoss||0,
    assistProb:t=>clamp(.68-t.metrics.egoClash*.06+(t.metrics.mediators>=1?.03:0),.35,.74),
    maybeForce(t,scorer,minute,lineup){
      if(!scorer||t.metrics.egoClash<=0||rng()>=t.metrics.egoClash*.05)return scorer;
      const star=lineup.filter(x=>x.role!=='GOL').sort((x,y)=>matchEgo(y.player)-matchEgo(x.player))[0];
      if(!star||star.player.id===scorer.player.id)return scorer;
      forced[sideOf(t)]=true;
      tell(t,`${star.player.name} forçou a finalização com ${scorer.player.name} livre: choque de egos.`);
      return star;
    },
    chanceMod(t,opp,scorer,kind,minute,keeper){
      const side=sideOf(t),a=scorer.player.attributes;let mod=form.get(scorer.player.id)||0;
      if(keeper)mod-=(form.get(keeper.id)||0)*.5;
      const d=back(opp);
      if(kind==='header'||kind==='corner')mod+=clamp(((a.CAB+a.SAT)/2-(d.CAB+d.SAT)/2)*.0012,-.06,.06);
      else if(kind==='foot'){
        let pace=((a.VEL+a.ACE)/2-d.VEL)*.0010;
        if(pace>0&&(opp.strategyCode==='T02'||opp.strategyCode==='T04'))pace*=2; // linha alta sofre com a velocidade
        mod+=clamp(pace,-.05,.07)+clamp((a.DRI-d.DEF)*.0006,-.04,.04);
      }
      if(minute>=70&&matchEgo(scorer.player)>=HIGH_EGO&&(t.score<=opp.score||mode==='cup'))mod+=.03; // decisivo sob pressão
      if(scorer.player.inheritance==='G'&&minute>60)mod-=(minute-60)/30*.03;                       // Gênio oscila com o desgaste
      if(forced[side]){mod-=.07;forced[side]=false;}
      return clamp(mod,-.18,.18);
    }
  };
  return api;
}
