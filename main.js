const app = document.querySelector('#app');
const TOTAL_PLAYERS = 107;
// Managers são apenas enfeite: não alteram OVR, química, ID ou partidas.
const MANAGERS = [
  {name:'Ego Jinpachi',image:'egojinpachi.jpg'},
  {name:'Anri Teieri',image:'anriteieri.jpg'},
  {name:'Buratsuta',image:'buratsuta.jpg',focus:'60% center'},
  {name:'Fox',image:'fox.jpg'},
  {name:'Gambari',image:'gambari.jpg'},
  {name:'Rodin',image:'rodin.jpg'}
];
const managerImg = m => `./assets/managers/${m.image}`;
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const normalize = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const img = player => `./assets/imagens/${encodeURIComponent(player.image)}`;

const FORMATIONS = {
  F01: { name: '4-3-3', lines: [
    [{code:'PE',name:'Ponta esquerda',group:'ATA'},{code:'CA',name:'Centroavante',group:'ATA'},{code:'PD',name:'Ponta direita',group:'ATA'}],
    [{code:'MC',name:'Meio-campista',group:'MEI'},{code:'MC',name:'Meio-campista',group:'MEI'},{code:'MC',name:'Meio-campista',group:'MEI'}],
    [{code:'LE',name:'Lateral esquerdo',group:'DEF'},{code:'ZAG',name:'Zagueiro',group:'DEF'},{code:'ZAG',name:'Zagueiro',group:'DEF'},{code:'LD',name:'Lateral direito',group:'DEF'}],
    [{code:'GOL',name:'Goleiro',group:'GOL'}]
  ]},
  F02: { name: '4-4-2', lines: [
    [{code:'ATA',name:'Atacante',group:'ATA'},{code:'ATA',name:'Atacante',group:'ATA'}],
    [{code:'MC',name:'Meio-campista',group:'MEI'},{code:'MC',name:'Meio-campista',group:'MEI'},{code:'MC',name:'Meio-campista',group:'MEI'},{code:'MC',name:'Meio-campista',group:'MEI'}],
    [{code:'LE',name:'Lateral esquerdo',group:'DEF'},{code:'ZAG',name:'Zagueiro',group:'DEF'},{code:'ZAG',name:'Zagueiro',group:'DEF'},{code:'LD',name:'Lateral direito',group:'DEF'}],
    [{code:'GOL',name:'Goleiro',group:'GOL'}]
  ]},
  F03: { name: '4-2-3-1', lines: [
    [{code:'CA',name:'Centroavante',group:'ATA'}],
    [{code:'PE',name:'Ponta esquerda',group:'ATA'},{code:'MAT',name:'Meia ofensivo',group:'MEI'},{code:'PD',name:'Ponta direita',group:'ATA'},{code:'VOL',name:'Volante',group:'MEI'},{code:'VOL',name:'Volante',group:'MEI'}],
    [{code:'LE',name:'Lateral esquerdo',group:'DEF'},{code:'ZAG',name:'Zagueiro',group:'DEF'},{code:'ZAG',name:'Zagueiro',group:'DEF'},{code:'LD',name:'Lateral direito',group:'DEF'}],
    [{code:'GOL',name:'Goleiro',group:'GOL'}]
  ]},
  F04: { name: '3-5-2', lines: [
    [{code:'ATA',name:'Atacante',group:'ATA'},{code:'ATA',name:'Atacante',group:'ATA'}],
    [{code:'ALA E',name:'Ala esquerdo',group:'LADO'},{code:'MC',name:'Meio-campista',group:'MEI'},{code:'MAT',name:'Meia ofensivo',group:'MEI'},{code:'MC',name:'Meio-campista',group:'MEI'},{code:'ALA D',name:'Ala direito',group:'LADO'}],
    [{code:'ZAG',name:'Zagueiro',group:'DEF'},{code:'ZAG',name:'Zagueiro',group:'DEF'},{code:'ZAG',name:'Zagueiro',group:'DEF'}],
    [{code:'GOL',name:'Goleiro',group:'GOL'}]
  ]},
  F05: { name: '3-4-3', lines: [
    [{code:'PE',name:'Ponta esquerda',group:'ATA'},{code:'CA',name:'Centroavante',group:'ATA'},{code:'PD',name:'Ponta direita',group:'ATA'}],
    [{code:'ALA E',name:'Ala esquerdo',group:'LADO'},{code:'MC',name:'Meio-campista',group:'MEI'},{code:'MC',name:'Meio-campista',group:'MEI'},{code:'ALA D',name:'Ala direito',group:'LADO'}],
    [{code:'ZAG',name:'Zagueiro',group:'DEF'},{code:'ZAG',name:'Zagueiro',group:'DEF'},{code:'ZAG',name:'Zagueiro',group:'DEF'}],
    [{code:'GOL',name:'Goleiro',group:'GOL'}]
  ]},
  F06: { name: '5-3-2', lines: [
    [{code:'ATA',name:'Atacante',group:'ATA'},{code:'ATA',name:'Atacante',group:'ATA'}],
    [{code:'MC',name:'Meio-campista',group:'MEI'},{code:'MC',name:'Meio-campista',group:'MEI'},{code:'MAT',name:'Meia ofensivo',group:'MEI'}],
    [{code:'LE',name:'Lateral esquerdo',group:'DEF'},{code:'ZAG',name:'Zagueiro',group:'DEF'},{code:'ZAG',name:'Zagueiro',group:'DEF'},{code:'ZAG',name:'Zagueiro',group:'DEF'},{code:'LD',name:'Lateral direito',group:'DEF'}],
    [{code:'GOL',name:'Goleiro',group:'GOL'}]
  ]}
};
const STRATEGIES = {
  T01:{name:'Tiki-Taka',desc:'Posse de bola; o time se desgasta pouco; bola de pé em pé; um erro é fatal; suscetível a contra-ataques.',possession:9,attack:0,defense:1,fatigue:0.82,attackRate:1.0,errorRisk:1.16},
  T02:{name:'Gegenpressing',desc:'Pressão constante; linha alta que facilita impedimentos rivais, mas deixa espaços; ataque brutal e defesa exposta; o time cansa.',possession:3,attack:10,defense:-7,fatigue:1.18,attackRate:1.18,errorRisk:1.15},
  T03:{name:'Retranca',desc:'Jogo extremamente defensivo; o time se desgasta pouco; abre mão da posse; um erro pode ser fatal.',possession:-12,attack:-10,defense:13,fatigue:0.84,attackRate:0.58,errorRisk:1.15},
  T04:{name:'Esticada',desc:'Bolas longas; contra-ataque rápido; exige fôlego.',possession:-4,attack:7,defense:0,fatigue:1.12,attackRate:1.12,errorRisk:1.0},
  T05:{name:'Chuveirinho',desc:'Cruzamentos na área; posse de bola; jogo aéreo forte; pouca criatividade.',possession:3,attack:3,defense:0,fatigue:1.02,attackRate:1.0,errorRisk:1.0},
  T06:{name:'Equilibrado',desc:'Sem nenhuma característica especial.',possession:0,attack:0,defense:0,fatigue:1.0,attackRate:1.0,errorRisk:1.0}
};

const CLASS_INFO = [
  ['^','Ofensivo','+1 em atributos de ataque.'],
  ['<','Defensivo','+1 em atributos de defesa.'],
  ['—','Neutro','Sem símbolo; modificador +0.'],
  ['$','Coringa','Pode atuar em todas as posições; +5 em todos os atributos, Acrobático e +10 em Posicionamento.'],
  ['%','Cerebral','Constrói o jogo; +15 em Visão de Jogo (+25 em New Gens) e Metavisão, exceto para Gênios.'],
  ['@','Marionete','Fortalece o time; +3 em todos os atributos, -10 em visão, +10 nos atributos da posição, Tiki-Taka Gold, ego e faro de gol zerados; evolui pouco.'],
  ['!','Herói','+8 Físico, +3 Finalização, +3 Passe e Semi-ambidestro; tende a estagnar.'],
  ['&','Bobo','+20 Drible e Playstyles Gold de drible.'],
  ['~','Afiado','+30 em velocidade.'],
  ['*','Destinado','+5 OVR, +15 Visão, ego 0, -10 Finalização e +10 Passe; pode estagnar.'],
  ['§','Cão','Stamina infinita, 99 de Combatividade e -20 Visão; somente defensores.'],
  ['¢','Lua','+5 Passe, Tiki-Taka Gold e +5 Visão de Jogo; só pode existir em um jogador.'],
  ['#','Destruidor','+5 em todos os atributos; atacantes recebem Visão de Predador e Instinto Destrutivo; defensores recebem +10 Posicionamento e Devorador de Ás.'],
  ['?','Desconhecida','Classe ainda não revelada.']
];
const MANUAL_SECTIONS = [
  {id:'overview',title:'Visão geral',html:`<h2>Bem-vindo ao BLD</h2><p>Monte seu elenco com ${TOTAL_PLAYERS} jogadores inspirados no universo Blue Lock. Escolha entre Draft, Sandbox e Biblioteca (no PvP, jogue Confronto direto, Liga ou Copa, com partidas em 2D ou resultado direto); depois organize os atletas no quadro tático com 11 titulares, 7 reservas e 6 não relacionados.</p><div class="notice"><b>Identidade-base:</b> Feyenoord (Holanda), técnico Ego Jinpachi e formação 4-3-3, com estratégia escolhida separadamente.</div><p>O Draft oferece três escolhas por rodada e até 3 SKIPs; o Sandbox permite seleção livre e ilimitada de SKIPs (não aplicável). O catálogo usa os 14 atributos atualizados e calcula o OVR por posição. O PvP permite carregar dois IDs, revisar escalações e simular Liga ou Copa automaticamente.</p>`},
  {id:'modes',title:'Modos de jogo',html:`<h2>Draft</h2><p>O sistema sorteia até três opções por rodada. Você escolhe uma; o jogador selecionado deixa de aparecer e entra no elenco. Não há orçamento ou valores. Ao finalizar, você pode escolher um Manager, apenas como enfeite, sem efeito nos resultados. O time precisa de pelo menos um goleiro: se faltar na última rodada, as três opções serão goleiros. No Sandbox, só é possível finalizar com um goleiro no elenco. Cada rodada apresenta três jogadores; escolha um ou use até 3 SKIPs durante todo o Draft. As opções da rodada são descartadas e não voltam ao sorteio.</p><h3>Sandbox</h3><p>Escolha livremente entre os ${TOTAL_PLAYERS} jogadores, sem rodadas, preços ou orçamento. O elenco aceita até 24 atletas.</p><h3>Biblioteca</h3><p>Catálogo de consulta dos ${TOTAL_PLAYERS} atletas. A Biblioteca não altera o elenco.</p>`},
  {id:'squad',title:'Elenco e tática',html:`<h2>Distribuição do elenco</h2><ul><li>Até 24 jogadores.</li><li>11 titulares.</li><li>7 reservas.</li><li>6 não relacionados.</li></ul><p>O quadro tático permite escolher uma formação e atribuir os jogadores manualmente às posições. Um mesmo jogador não pode ocupar dois espaços ao mesmo tempo. O OVR é recalculado conforme a função usando os 14 atributos atualizados.</p><h3>Formações disponíveis</h3><p>Formações numéricas: 4-3-3, 4-4-2, 4-2-3-1, 3-5-2, 3-4-3 e 5-3-2. Estratégias: Tiki-Taka, Gegenpressing, Retranca, Esticada, Chuveirinho e Equilibrado.</p><p>Compatibilidade: ATA pode atuar em ATA/PE/PD; pontas PE/PD e laterais LE/LD podem atuar nas duas alas. VOL só atua como VOL; MAT só como MAT; MC permanece MC, salvo alternativa cadastrada. ZAG e GOL mantêm suas funções. Polivalentes e Coringas podem atuar em qualquer posição de linha, nunca no gol. Goleiros não podem atuar na linha.</p><p>Quem estiver fora da função recebe −5 OVR individual e gera −3 pontos de química para o time. Alas usam os pesos de OVR de ponta.</p>`},
  {id:'heritage',title:'Heranças',html:`<h2>Heranças</h2><table><tr><th>Sigla</th><th>Nome</th><th>Regra descrita no documento</th></tr><tr><td><b>N</b></td><td>Normal</td><td>+0 OVR.</td></tr><tr><td><b>G</b></td><td>Gênio</td><td>+5 OVR; evolui mais rápido, mas é mais suscetível a falhas, lesões, fases ruins e queda de OVR. Estagna mais cedo.</td></tr><tr><td><b>A</b></td><td>Aprendiz Talentoso</td><td>+1 OVR; pode aumentar, mas não diminuir. Evolução exponencial e mais constante, embora inicialmente mais lenta que a dos Gênios.</td></tr><tr><td><b>MESTRE</b></td><td>Especialista mundial</td><td>Designação especial usada para profissionais que dominam um atributo específico.</td></tr></table><p>Herança no universo do jogo não é o mesmo conceito que herança de classes em programação.</p>`},
  {id:'classes',title:'Classes',html:`<h2>Classes e símbolos</h2><p>O jogador pode possuir mais de uma classe. Os símbolos abaixo são os usados no documento de especificação.</p><table><tr><th>Símbolo</th><th>Classe</th><th>Efeito resumido</th></tr>${CLASS_INFO.map(c=>`<tr><td><b>${escapeHtml(c[0])}</b></td><td><b>${escapeHtml(c[1])}</b></td><td>${escapeHtml(c[2])}</td></tr>`).join('')}</table>`},
  {id:'mechanics',title:'Mecânicas',html:`<h2>Side B</h2><p>Jogadores Side B evoluem duas vezes mais rápido, podem atuar em qualquer posição e recebem uma roleta especial com seis possibilidades:</p><ol><li>+5 OVR.</li><li>Evolução de Playstyle para Gold.</li><li>Buffs de Wild Card.</li><li>+15 no principal atributo.</li><li>Ambidestro.</li><li>Metavisão ou Visão de Predador.</li></ol><h2>MESTREs</h2><table><tr><th>Jogador</th><th>Especialidade</th></tr><tr><td>Noël Noa</td><td>Ataque</td></tr><tr><td>Julian Loki</td><td>Velocidade</td></tr><tr><td>Chris Prince</td><td>Físico</td></tr><tr><td>Marc Snuffy</td><td>Inteligência</td></tr><tr><td>Lavinho</td><td>Drible</td></tr></table><h2>Química</h2><p>A proposta é calcular compatibilidade do elenco cruzando nacionalidades, posições de origem e sinergia entre classes. A química da simulação usa uma escala estimada de encaixe posicional, nacionalidades e sinergia de classes; ela influencia o rendimento coletivo.</p>`},
  {id:'glossary',title:'Siglas e ID',html:`<h2>Siglas e termos</h2><table><tr><th>Termo</th><th>Significado</th></tr><tr><td><b>OVR</b></td><td>Overall: nota geral do jogador.</td></tr><tr><td><b>GK</b></td><td>Goalkeeper: goleiro.</td></tr><tr><td><b>MC</b></td><td>Meio-campista.</td></tr><tr><td><b>CB / ZAG</b></td><td>Zagueiro.</td></tr><tr><td><b>LB / RB</b></td><td>Lateral esquerdo / direito.</td></tr><tr><td><b>ST / CA</b></td><td>Atacante central.</td></tr><tr><td><b>LW / RW</b></td><td>Ponta esquerda / direita.</td></tr><tr><td><b>Playstyle</b></td><td>Estilo de jogo ou característica técnica especial.</td></tr><tr><td><b>Gold</b></td><td>Nível Gold de um Playstyle.</td></tr><tr><td><b>Wild Card</b></td><td>Mecânica especial de buffs prevista para Side B.</td></tr><tr><td><b>Side B</b></td><td>Categoria especial com evolução acelerada, polivalência e roleta.</td></tr><tr><td><b>MESTRE</b></td><td>Especialista mundial em um atributo; não é uma sigla expandida no documento.</td></tr></table><h2>Formato do ID</h2><div class="notice"><code>BL3|payload-base64url|checksum</code></div><ul><li><b>BL3:</b> payload com checksum, versão da estrutura e versão do banco; BL1 e BL2 antigos continuam aceitos.</li><li><b>Formação e estratégia:</b> são armazenadas separadamente no payload.</li><li><b>24 números:</b> 11 titulares, 7 reservas e 6 não relacionados.</li><li><b>000:</b> espaço vazio.</li><li><b>001 a ${TOTAL_PLAYERS}:</b> número permanente do jogador, em ordem alfabética.</li></ul><h2>Atributos e overall</h2><p>O banco usa VEL, ACE, STA, FIN, PAS, DRI, DEF, FOR, SAT, CAB, INT, ELA, REF e DEG. O OVR é calculado pela média ponderada da função escolhida; pontas usam normalização pelo total dos pesos da coluna.</p><p>O Draft e o Sandbox geram IDs de elenco com formação e estratégia incluídas. O PvP importa os dois elencos por ID e executa uma partida automática com estatísticas individuais e coletivas.</p>`}
];

let players = [];
let state = {
  view:'home', difficulty:null, selected:[], spent:0, draftOptions:[], availableIds:[], round:1, skipCount:0,
  slots:Array(24).fill(null), formation:'F01', strategy:'T06', teamName:'MEU TIME', canGenerateId:false,
  librarySearch:'', libraryCategory:'Todas', libraryPosition:'Todas', librarySort:'id', libraryAsc:true, pvpPreview:null,
  pvp:{mode:'league',rawA:'',rawB:'',a:null,b:null,error:null,result:null,showHistory:false},
  listSearch:'', listNationality:'Todas', libraryNationality:'Todas', manager:null, listCategory:'Todas', listPosition:'Todas', selectedDetail:null, manualSection:'overview', toastTimer:null
};

function toast(message){
  document.querySelector('.toast')?.remove();
  const el=document.createElement('div');el.className='toast';el.textContent=message;document.body.appendChild(el);
  clearTimeout(state.toastTimer);state.toastTimer=setTimeout(()=>el.remove(),2800);
}
function shell(content, active=''){
  return `<div class="shell"><header class="topbar"><button class="brand" data-action="home" aria-label="Voltar ao início"><span class="brand-mark">BLD</span><span><span class="brand-name">BLD</span><span class="brand-sub">EGOIST DEVELOPMENT PROJECT</span></span></button><div class="nav-actions"><button class="btn ghost small" data-action="modes">MODOS</button><button class="btn ghost small" data-action="library">BIBLIOTECA</button><button class="btn ghost small" data-action="manual">MANUAL</button></div></header>${content}<footer class="footer-note"><span>BLD · BLUE LOCK DRAFT</span><span>${TOTAL_PLAYERS} ATLETAS · 24 ESPAÇOS · EGO JINPACHI</span></footer><div class="watermark" aria-label="Código desenvolvido com auxílio do ChatGPT">CÓDIGO DESENVOLVIDO COM AUXÍLIO DO CHATGPT</div></div>`;
}
function playerCard(p, actionText='VER FICHA', action='player-detail', extra=''){
  const disabled = extra === 'disabled';
  return `<article class="player-card"><img class="player-image" loading="lazy" src="${img(p)}" alt="${escapeHtml(p.name)}" onerror="this.src='./assets/fallback.svg'"><div class="player-card-content"><div class="player-card-top"><span class="player-id">#${String(p.id).padStart(3,'0')} · ${escapeHtml(p.category)}</span><span class="ovr-badge">${p.ovr}</span></div><h3>${escapeHtml(p.name)}</h3><div class="player-meta">${escapeHtml(p.position)} · ${escapeHtml(p.nationality)}<br>${escapeHtml(p.classes)} · Herança ${escapeHtml(p.inheritance)}</div><div class="player-card-actions"><button class="btn small block ${extra}" data-action="${action}" data-id="${p.id}" ${disabled ? 'disabled' : ''}>${actionText}</button></div></div></article>`;
}
function metric(label,value){return `<div class="metric"><span>${label}</span><strong>${value}</strong></div>`;}
function render(){
  const views={home:renderHome,modes:renderModes,draft:renderDraft,list:renderList,library:renderLibrary,board:renderBoard,manager:renderManager,manual:renderManual,pvp:renderPvp};
  app.innerHTML=(views[state.view]||renderHome)();
  window.scrollTo({top:0,behavior:'instant'});
  attachInputHandlers();
}
function renderHome(){
  return shell(`<main class="hero"><section class="hero-copy"><div class="eyebrow">PROJECT BLUE LOCK · FEYENOORD</div><div class="display">MONTE SEU<br><span class="accent">ELENCO.</span><br>DESPERTE<br>SEU EGO.</div><p class="hero-lead">Escolha seus jogadores, construa sua equipe e organize cada detalhe no quadro tático. Entre no universo BLD.</p><div class="hero-buttons"><button class="btn primary" data-action="modes">JOGAR AGORA <span>→</span></button><button class="btn" data-action="manual">CONSULTAR MANUAL</button></div><div class="hero-stats"><div class="hero-stat"><strong>${TOTAL_PLAYERS}</strong><span>JOGADORES</span></div><div class="hero-stat"><strong>24</strong><span>VAGAS NO ELENCO</span></div><div class="hero-stat"><strong>6</strong><span>FORMAÇÕES</span></div></div></section><section class="hero-visual" aria-hidden="true"><div class="hero-orbit"></div><div class="hero-monogram">BL<span>/</span></div></section></main>`);
}
function renderModes(){
  return shell(`<main><div class="eyebrow">SEU CAMINHO COMEÇA AQUI</div><h1>ESCOLHA SEU MODO</h1><p class="muted">Duas maneiras de construir seu elenco. Sem preços, orçamento ou moedas.</p><div class="mode-grid">
    <article class="card mode-card"><span class="mode-number">01</span><div class="mode-icon">⚡</div><h3>DRAFT</h3><p>Receba três jogadores aleatórios por rodada, escolha um ou use até 3 SKIPs. Complete até 24 vagas.</p><button class="btn primary" data-action="start-draft">JOGAR DRAFT →</button></article>
    <article class="card mode-card"><span class="mode-number">02</span><div class="mode-icon">▤</div><h3>SANDBOX</h3><p>Escolha livremente qualquer jogador do catálogo e monte seu elenco sem rodadas ou restrições financeiras.</p><button class="btn primary" data-action="start-sandbox">ABRIR SANDBOX →</button></article>
    <article class="card mode-card"><span class="mode-number">03</span><div class="mode-icon">⌕</div><h3>BIBLIOTECA</h3><p>Consulte os ${TOTAL_PLAYERS} jogadores, seus atributos, posições e OVR.</p><button class="btn" data-action="library">CONSULTAR →</button></article>
    <article class="card mode-card"><span class="mode-number">04</span><div class="mode-icon">⚔</div><h3>PvP</h3><p>Carregue dois IDs, ajuste as escalações e dispute partidas automáticas de Liga ou Copa.</p><button class="btn primary" data-action="pvp">ABRIR PvP →</button></article>
  </div><div style="margin-top:20px"><button class="btn ghost" data-action="home">← VOLTAR AO INÍCIO</button></div></main>`,'modes');
}
const isKeeper = p => !!p?.positionCodes?.includes('GOL');
const hasKeeper = ids => ids.some(id=>id!=null&&isKeeper(playerById(id)));
const teamHasKeeper = () => state.selected.some(isKeeper);
const needsKeeperRound = () => !teamHasKeeper()&&(state.finalRound||state.selected.length>=23);
function eligiblePlayers(){return players.filter(p=>!state.selected.some(s=>s.id===p.id));}
function nationalityOptions(selected){
  const list=[...new Set(players.map(p=>p.nationality))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
  return `<option value="Todas">Todas as nacionalidades</option>`+list.map(n=>`<option value="${escapeHtml(n)}" ${selected===n?'selected':''}>${escapeHtml(n)}</option>`).join('');
}
function applyPlayerFilters(source,search,category,position,nationality='Todas'){
  const q=normalize(search);
  return source.filter(p=>{
    const matchesQ=!q||normalize([p.name,p.nationality,p.position,p.category,p.classes,p.inheritance,p.id].join(' ')).includes(q);
    const matchesC=category==='Todas'||p.category===category;
    const posCodes=p.positionCodes||[];
    const matchesP=position==='Todas'||(position==='Goleiro'&&posCodes.includes('GOL'))||(position==='Atacante'&&(posCodes.some(c=>['CA','PE','PD'].includes(c))))||(position==='Meio-campista'&&(posCodes.some(c=>['MC','MAT','VOL'].includes(c))))||(position==='Defensor'&&(posCodes.some(c=>['ZAG','LE','LD'].includes(c))))||(position==='Polivalente'&&p.anyPosition)||(position==='Não informada'&&p.anyPosition);
    return matchesQ&&matchesC&&matchesP&&(nationality==='Todas'||p.nationality===nationality);
  });
}
function renderPlayerShelf(items,actionText,action,disableCheck=null){
  if(!items.length)return `<div class="card empty-state">Nenhum jogador encontrado com esses filtros.</div>`;
  return `<div class="player-grid">${items.map(p=>playerCard(p,disableCheck&&!disableCheck(p)?'INDISPONÍVEL':actionText,action,disableCheck&&!disableCheck(p)?'disabled':'')).join('')}</div>`;
}
function renderList(){
  const filtered=applyPlayerFilters(players,state.listSearch,state.listCategory,state.listPosition,state.listNationality);
  return shell(`<main><div class="section-head"><div><div class="eyebrow">MODO LISTA · ${'SANDBOX'}</div><h1>ESCOLHA SEUS JOGADORES</h1><p class="muted">Selecione até 24 atletas. Você pode pesquisar, filtrar e remover escolhas.</p></div><button class="btn ghost" data-action="modes">VOLTAR AOS MODOS</button></div>
  <div class="budget-strip">${metric('JOGADORES',`${state.selected.length}/24`)}${metric('MODO','SANDBOX')}${metric('REGRAS','LIVRE')}</div>
  <div class="detail-layout" style="margin-top:18px"><section><div class="filter-row"><input id="list-search" class="field search" placeholder="Pesquisar nome, país, classe ou ID..." value="${escapeHtml(state.listSearch)}"><select id="list-nationality" class="select" aria-label="Nacionalidade">${nationalityOptions(state.listNationality)}</select><select id="list-category" class="select"><option>Todas</option>${['Sub-20','New Gens','Profissionais','Side B'].map(c=>`<option ${state.listCategory===c?'selected':''}>${c}</option>`).join('')}</select><select id="list-position" class="select"><option>Todas</option>${['Goleiro','Atacante','Meio-campista','Defensor','Polivalente','Não informada'].map(c=>`<option ${state.listPosition===c?'selected':''}>${c}</option>`).join('')}</select><span class="pill" id="list-count">${filtered.length} RESULTADOS</span></div><div id="list-shelf">${renderPlayerShelf(filtered,'ADICIONAR','add-list-player',p=>state.selected.length<24&&!state.selected.some(s=>s.id===p.id))}</div></section>
  <aside class="card card-pad detail-panel"><div class="section-head" style="margin:0 0 12px"><div><div class="eyebrow">SEU TIME</div><h2>ELENCO</h2></div><span class="pill">${state.selected.length}/24</span></div><div class="roster-list">${state.selected.length?state.selected.map(p=>`<div class="roster-item"><img src="${img(p)}" alt="" onerror="this.src='./assets/fallback.svg'"><div style="flex:1;min-width:0"><strong>${escapeHtml(p.name)}</strong><span>OVR ${p.ovr}</span></div><button class="btn danger small" data-action="remove-list-player" data-id="${p.id}" aria-label="Remover ${escapeHtml(p.name)}">×</button></div>`).join(''):'<p class="smalltext">Nenhum atleta selecionado.</p>'}</div><div style="border-top:1px solid var(--line);margin-top:16px;padding-top:14px"><div class="smalltext">Sandbox livre: sem preços, dinheiro ou orçamento.</div><button class="btn primary block" style="margin-top:13px" data-action="finish-selection" ${teamHasKeeper()?'':'disabled'}>FINALIZAR E ORGANIZAR →</button>${teamHasKeeper()?'':`<p class="smalltext" role="status">${state.selected.length>=24?'Falta um goleiro: remova um jogador e adicione um goleiro.':'Adicione pelo menos um goleiro para finalizar.'}</p>`}<button class="btn ghost block" style="margin-top:8px" data-action="modes">SAIR DA LISTA</button></div></aside></div></main>`);
}
function openDraft(){
  state.difficulty='draft';state.finalRound=false;state.manager=null;state.selected=[];state.round=1;state.skipCount=0;state.canGenerateId=true;state.availableIds=players.map(p=>p.id);state.draftOptions=[];prepareDraftRound();state.view='draft';render();
}
function prepareDraftRound(){
  state.draftOptions=[];
  // Última rodada sem goleiro: sorteia entre todos os goleiros, inclusive os já descartados (são só 6).
  const pool=needsKeeperRound()?players.filter(isKeeper):state.availableIds.map(playerById).filter(Boolean);
  for(let i=0;i<Math.min(3,pool.length);i++){const ix=Math.floor(Math.random()*pool.length);const p=pool.splice(ix,1)[0];state.draftOptions.push(p);}
}
function discardDraftOptions(){const shown=new Set(state.draftOptions.map(p=>p.id));state.availableIds=state.availableIds.filter(id=>!shown.has(id));}
function renderDraft(){
  const done=state.selected.length>=24||state.draftOptions.length===0;
  const opts=state.draftOptions;
  return shell(`<main><div class="section-head"><div><div class="eyebrow">DRAFT · RODADA ${state.round}</div><h1>ESCOLHA UM ATLETA</h1><p class="muted">${needsKeeperRound()?'Última rodada: seu time ainda não tem goleiro. Escolha um para continuar.':'Escolha um dos três jogadores ou use SKIP (máximo de 3 vezes). As opções desta rodada não voltam ao sorteio.'}</p></div><button class="btn ghost" data-action="modes">SAIR DO DRAFT</button></div>
  <div class="budget-strip">${metric('RODADA',state.round)}${metric('ESCOLHIDOS',`${state.selected.length}/24`)}${metric('DISPONÍVEIS',state.availableIds.length)}${metric('SKIPS',`${state.skipCount}/3`)}</div>
  <div class="draft-layout" style="margin-top:18px"><section><div class="draft-options">${opts.length?opts.map(p=>`<div class="draft-card">${playerCard(p,'ESCOLHER JOGADOR','pick-draft-player')}</div>`).join(''):'<div class="card empty-state" style="grid-column:1/-1">Não há mais jogadores disponíveis.</div>'}</div><div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap"><button class="btn" data-action="skip-draft" ${(done||state.skipCount>=3)?'disabled':''}>⏭ SKIP (${3-state.skipCount} restantes)</button><button class="btn primary" data-action="finish-draft" ${needsKeeperRound()?'disabled':''}>${done?'IR PARA O QUADRO TÁTICO':'FINALIZAR DRAFT'}</button></div></section><aside class="card card-pad draft-side"><div class="section-head" style="margin:0 0 10px"><div><div class="eyebrow">ESCOLHIDOS</div><h2>SEU ELENCO</h2></div><span class="pill">${state.selected.length}/24</span></div><div class="roster-list">${state.selected.length?state.selected.map(p=>`<div class="roster-item"><img src="${img(p)}" alt="" onerror="this.src='./assets/fallback.svg'"><div><strong>${escapeHtml(p.name)}</strong><span>OVR ${p.ovr}</span></div></div>`).join(''):'<p class="smalltext">Faça sua primeira escolha.</p>'}</div><div class="smalltext" style="margin-top:12px">SKIP passa a rodada sem adicionar jogador. Limite: 3 por Draft (${state.skipCount} utilizados).</div></aside></div></main>`);
}
function isFlexiblePlayer(player){
  return !!player && !!player.anyPosition;
}
function isShidou(player){
  return !!player && normalize(player.name).includes('shidou');
}
function isForwardSlot(role,slotCode=''){
  const code=String(slotCode||'').toUpperCase();
  return ['CA','ATA','PE','PD'].includes(code)||['CA','ATA','PE','PD'].includes(String(role||'').toUpperCase());
}
function roleFits(player,role,slotCode=''){
  if(!player)return false;
  const code=String(slotCode||'').toUpperCase();
  const codes=player.positionCodes||[];
  // Regra especial: Shidou só pode atuar na linha de ataque, mesmo se tiver classe Coringa.
  if(isShidou(player))return isForwardSlot(role,code);
  if(codes.includes('GOL'))return role==='GOL';
  if(player.anyPosition||normalize(player.classes).includes('coringa'))return role!=='GOL';
  if(code==='GOL')return codes.includes('GOL');
  if(code==='ZAG')return codes.includes('ZAG');
  if(code==='LE'||code==='LD')return codes.includes('LE')||codes.includes('LD');
  if(code==='ALA E'||code==='ALA D')return codes.some(c=>['LE','LD','PE','PD'].includes(c));
  if(code==='VOL')return codes.includes('VOL');
  if(code==='PE'||code==='PD')return codes.some(c=>['PE','PD','CA'].includes(c));
  if(code==='CA'||code==='ATA')return codes.includes('CA');
  if(code==='MC')return codes.includes('MC');
  if(code==='MAT')return codes.includes('MAT');
  if(code==='ME'||code==='MD')return codes.includes('MC');
  return codes.includes(role);
}
function effectivePlayerOvr(player,role,slotCode=''){
  return Math.max(0,playerOvrForRole(player,role)-(roleFits(player,role,slotCode)?0:5));
}
function countOutOfPosition(team){
  const slots=FORMATIONS[team.formationCode||team.formation]?.lines.flat()||[];
  return team.slots.slice(0,11).reduce((n,id,i)=>{
    const player=id?playerById(id):null;
    return n+(player&&!roleFits(player,slotPositionCode(slots[i]),slots[i]?.code)?1:0);
  },0);
}
function autoArrange(){
  const slots=Array(24).fill(null);
  const remaining=[...state.selected].sort((a,b)=>b.ovr-a.ovr||a.id-b.id);
  const formationSlots=FORMATIONS[state.formation].lines.flat();
  formationSlots.forEach((slot,index)=>{
    let found=remaining.findIndex(player=>roleFits(player,slotPositionCode(slot),slot.code));
    if(found<0&&remaining.length){
      if(slotPositionCode(slot)==='GOL')found=remaining.findIndex(player=>player.positionCodes?.includes('GOL'));
      else found=remaining.findIndex(player=>!player.positionCodes?.includes('GOL')&&(!isShidou(player)||isForwardSlot(slotPositionCode(slot),slot.code)));
    }
    if(found>=0)slots[index]=remaining.splice(found,1)[0].id;
  });
  for(let i=11;i<24&&remaining.length;i++)slots[i]=remaining.shift().id;
  state.slots=slots;
}
function enterBoard(){
  if(!state.selected.length){toast('Selecione pelo menos um jogador primeiro.');return;}
  state.formation='F01';state.teamName=state.teamName||'MEU TIME';autoArrange();state.view='board';render();
}
function playerById(id){return players.find(p=>p.id===Number(id));}
function slotSelect(index){
  const current=state.slots[index];
  const slot=index<11?FORMATIONS[state.formation].lines.flat()[index]:null;
  const candidates=state.selected.filter(p=>!slot||roleFits(p,slotPositionCode(slot),slot.code));
  return `<select data-slot="${index}" aria-label="Jogador do espaço ${index+1}"><option value="">— VAZIO —</option>${candidates.map(p=>`<option value="${p.id}" ${Number(current)===p.id?'selected':''}>${escapeHtml(p.name)} · ${p.ovr}</option>`).join('')}</select>`;
}
function fieldSlot(index,slot){
  const p=playerById(state.slots[index]);
  const adapted=p&&!roleFits(p,slotPositionCode(slot),slot.code);
  return `<div class="slot ${p?'':'empty'}">${p?`<img src="${img(p)}" alt="${escapeHtml(p.name)}" onerror="this.src='./assets/fallback.svg'"><button class="slot-name slot-player-button" data-action="player-detail" data-id="${p.id}">${escapeHtml(p.name)}</button><div class="slot-role ${adapted?'adapted':''}">${escapeHtml(slot.code)} · ${adapted?'FORA DE POSIÇÃO · ':''}${effectivePlayerOvr(p,slotPositionCode(slot),slot.code)} OVR</div>`:`<div class="slot-role">${escapeHtml(slot.code)}</div><span style="font-size:9px">ESPAÇO VAZIO</span>`}<div class="slot-description">${escapeHtml(slot.name)}</div>${slotSelect(index)}</div>`;
}
function listBenchSlot(index,role){
  const p=playerById(state.slots[index]);
  return `<div class="bench-slot">${p?`<img src="${img(p)}" alt="" onerror="this.src='./assets/fallback.svg'">`:'<div class="slot-empty-label">VAGA VAZIA</div>'}<div><label>${role} · ${index<18?'RESERVA':'NÃO RELACIONADO'}</label>${slotSelect(index)}</div></div>`;
}
function checksum(text){
  let h=2166136261;
  for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619);}
  return (h>>>0).toString(36).toUpperCase().padStart(7,'0');
}
function getIdString(){
  const payload={schema:3,rosterVersion:window.BLUE_LOCK_ROSTER_VERSION||'unknown',teamName:state.teamName||'MEU TIME',formation:state.formation,strategy:state.strategy,slots:state.slots.map(id=>id==null?0:Number(id))};
  const encoded=btoa(unescape(encodeURIComponent(JSON.stringify(payload)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  return `BL3|${encoded}|${checksum(encoded)}`;
}
function validateSlots(){
  const filled=state.slots.filter(x=>x!==null);
  if(filled.length!==new Set(filled).size)return 'Há jogadores duplicados nos espaços táticos.';
  const formationSlots=FORMATIONS[state.formation].lines.flat();
  for(let i=0;i<11;i++){const p=state.slots[i]?playerById(state.slots[i]):null;if(p&&isShidou(p)&&!isForwardSlot(slotPositionCode(formationSlots[i]),formationSlots[i].code))return 'Shidou Ryusei só pode jogar como Forward (CA, PE ou PD).';}
  return null;
}
function renderBoard(){
  const form=FORMATIONS[state.formation];
  let fieldIndex=0;
  const field= form.lines.map(line=>`<div class="pitch-row">${line.map(slot=>fieldSlot(fieldIndex++,slot)).join('')}</div>`).join('');
  const starters=state.slots.slice(0,11).filter(Boolean).length;
  const bench=state.slots.slice(11,18).filter(Boolean).length;
  const non=state.slots.slice(18,24).filter(Boolean).length;
  return shell(`<main><div class="board-top"><div><div class="eyebrow">ORGANIZAÇÃO DO TIME</div><h1>QUADRO TÁTICO</h1><p class="muted">Mova os jogadores entre titulares, reservas e não relacionados. Cada atleta só pode ocupar um espaço. ATA pode atuar em PE/PD; pontas e laterais podem atuar como alas. VOL e MAT não são intercambiáveis. Fora de posição: −5 OVR individual e −3 de química por titular.</p></div><div class="toolbar"><button class="btn" data-action="auto-arrange">ORGANIZAR AUTOMATICAMENTE</button><button class="btn ghost" data-action="modes">VOLTAR AOS MODOS</button></div></div>
  <div class="budget-strip" style="margin-top:14px">${metric('TITULARES',`${starters}/11`)}${metric('RESERVAS',`${bench}/7`)}${metric('NÃO RELACIONADOS',`${non}/6`)}${metric('ELENCO',`${state.selected.length}/24`)}${metric('FORA DE POSIÇÃO',countOutOfPosition({formationCode:state.formation,slots:state.slots}))}${metric('PENALIDADE',`−${countOutOfPosition({formationCode:state.formation,slots:state.slots})*3} QI`)}</div>
  <div class="board-layout"><section class="pitch"><div class="pitch-lines"></div><div class="pitch-circle"></div><div class="pitch-area top"></div><div class="pitch-area bottom"></div><div class="pitch-rows">${field}</div></section><aside class="board-side"><section class="card group-panel"><label class="board-team-name"><span>NOME DO TIME</span><input id="team-name" class="field" value="${escapeHtml(state.teamName)}" maxlength="36"></label><div class="group-title"><h3>FORMAÇÃO</h3><span class="pill">${form.name}</span></div><select id="formation-select" class="select" style="width:100%">${Object.entries(FORMATIONS).map(([code,f])=>`<option value="${code}" ${state.formation===code?'selected':''}>${f.name}</option>`).join('')}</select><p class="smalltext" style="margin:10px 0 0">Ao trocar a formação, os titulares são redistribuídos automaticamente por compatibilidade e OVR. Depois, você pode personalizar cada espaço.</p></section>
  <section class="card group-panel"><div class="group-title"><h3>ESTRATÉGIA DE JOGO</h3><span class="pill">${STRATEGIES[state.strategy].name}</span></div><select id="strategy-select" class="select" style="width:100%">${Object.entries(STRATEGIES).map(([code,t])=>`<option value="${code}" ${state.strategy===code?'selected':''}>${t.name}</option>`).join('')}</select><p class="smalltext" style="margin:10px 0 0">${STRATEGIES[state.strategy].desc}</p></section>
  <section class="card group-panel"><div class="group-title"><h3>RESERVAS</h3><span class="pill">${bench}/7</span></div><div class="bench-grid">${Array.from({length:7},(_,i)=>listBenchSlot(11+i,`BANCO ${i+1}`)).join('')}</div></section>
  <section class="card group-panel"><div class="group-title"><h3>NÃO RELACIONADOS</h3><span class="pill">${non}/6</span></div><div class="bench-grid">${Array.from({length:6},(_,i)=>listBenchSlot(18+i,`FORA ${i+1}`)).join('')}</div></section>
  ${renderManagerBadge()}
  <section class="card group-panel"><button class="btn primary block" data-action="save-team">SALVAR ELENCO NESTE NAVEGADOR</button><p class="smalltext" style="margin:9px 0 0">A gravação fica neste navegador. O ID pode ser copiado e compartilhado à parte.</p></section>
  ${state.canGenerateId?`<section class="id-panel"><div class="group-title"><h3>ID DO TIME</h3><span class="pill green">DISPONÍVEL</span></div><textarea id="team-id" class="id-output" readonly>${getIdString()}</textarea><button class="btn primary block" style="margin-top:9px" data-action="copy-id">COPIAR ID COMPLETO</button><button class="btn block" style="margin-top:8px" data-action="copy-team-text">COPIAR ESCALAÇÃO EM TEXTO</button></section>`:`<section class="card group-panel"><h3>ID DO TIME</h3><p class="smalltext">ID disponível para Draft e Sandbox. Ele inclui os 24 espaços, formação, estratégia e versão do banco.</p></section>`}
  </aside></div></main>`);
}
function renderLibrary(){
  let filtered=applyPlayerFilters(players,state.librarySearch,state.libraryCategory,state.libraryPosition,state.libraryNationality);
  const sorters={id:(a,b)=>a.id-b.id,name:(a,b)=>a.name.localeCompare(b.name,'pt-BR'),ovr:(a,b)=>a.ovr-b.ovr};
  filtered.sort(sorters[state.librarySort]||sorters.id);if(!state.libraryAsc)filtered.reverse();
  return shell(`<main><div class="section-head"><div><div class="eyebrow">ENCICLOPÉDIA OFICIAL</div><h1>BIBLIOTECA DE JOGADORES</h1><p class="muted">Consulte os dados cadastrados dos ${TOTAL_PLAYERS} jogadores.</p></div><span class="pill green" id="library-count">${filtered.length} / ${TOTAL_PLAYERS} ATLETAS</span></div><div class="filter-row"><input id="library-search" class="field search" value="${escapeHtml(state.librarySearch)}" placeholder="Buscar por nome, país, classe, herança ou ID..."><select id="library-nationality" class="select" aria-label="Nacionalidade">${nationalityOptions(state.libraryNationality)}</select><select id="library-category" class="select"><option>Todas</option>${['Sub-20','New Gens','Profissionais','Side B'].map(c=>`<option ${state.libraryCategory===c?'selected':''}>${c}</option>`).join('')}</select><select id="library-position" class="select"><option>Todas</option>${['Goleiro','Atacante','Meio-campista','Defensor','Polivalente','Não informada'].map(c=>`<option ${state.libraryPosition===c?'selected':''}>${c}</option>`).join('')}</select><select id="library-sort" class="select"><option value="id" ${state.librarySort==='id'?'selected':''}>Ordem do ID</option><option value="name" ${state.librarySort==='name'?'selected':''}>Nome</option><option value="ovr" ${state.librarySort==='ovr'?'selected':''}>OVR</option></select><button class="btn" data-action="reset-library">LIMPAR FILTROS</button></div><div class="detail-layout"><section id="library-results"><div class="player-grid">${filtered.map(p=>playerCard(p,'VER FICHA','player-detail')).join('')}</div></section><aside class="card card-pad detail-panel" id="player-detail-panel">${renderPlayerDetail(state.selectedDetail)}</aside></div></main>`);
}
function renderPlayerDetail(id){
  const p=players.find(x=>x.id===Number(id));
  if(!p)return `<div class="empty-state"><div style="font-size:35px">⌕</div><h3>FICHA DO JOGADOR</h3><p class="smalltext">Selecione um atleta na Biblioteca para consultar os detalhes.</p></div>`;
  const attrOrder=window.BLUE_LOCK_ATTRIBUTE_ORDER||[];
  const attrs=attrOrder.map(k=>`<div class="attribute-cell"><span>${k}</span><b>${p.attributes?.[k]??'—'}</b></div>`).join('');
  const altOvr=Object.entries(p.ovrByPosition||{}).map(([role,val])=>`<span class="pill">${role} · ${val}</span>`).join(' ');
  return `<img class="detail-hero" src="${img(p)}" alt="${escapeHtml(p.name)}" onerror="this.src='./assets/fallback.svg'"><div class="eyebrow" style="margin-top:15px">ID PERMANENTE #${String(p.id).padStart(3,'0')}</div><h2 class="detail-name">${escapeHtml(p.name)}</h2><span class="pill">${escapeHtml(p.category)}</span><div class="data-list">${[['POSIÇÕES',p.position],['NACIONALIDADE',p.nationality],['OVR NA POSIÇÃO PRINCIPAL',p.ovr],['HERANÇA',p.inheritance],['CLASSE',p.classes]].map(([k,v])=>`<div class="data-item"><span>${k}</span><strong>${escapeHtml(v)}</strong></div>`).join('')}</div><div class="attribute-panel"><div class="eyebrow">ATRIBUTOS ATUALIZADOS</div><div class="attribute-grid">${attrs}</div></div><div class="attribute-panel"><div class="eyebrow">OVR POR POSIÇÃO</div><div class="position-ovrs">${altOvr}</div><p class="smalltext">OVR calculado pela média ponderada dos atributos na função. Para pontas, os pesos somam 105 e são normalizados pelo total.</p></div>`;
}
function renderManual(){
  const sec=MANUAL_SECTIONS.find(x=>x.id===state.manualSection)||MANUAL_SECTIONS[0];
  return shell(`<main><div class="eyebrow">GUIA DO JOGADOR</div><h1>MANUAL DO JOGO</h1><p class="muted">Mecânicas, regras, classes, heranças, siglas e IDs.</p><div class="manual-grid"><nav class="manual-nav">${MANUAL_SECTIONS.map(s=>`<button class="btn ${s.id===sec.id?'primary':'ghost'}" data-action="manual-section" data-section="${s.id}">${s.title}</button>`).join('')}</nav><article class="card manual-content">${sec.html}</article></div></main>`);
}
function slotPositionCode(slot){
  const c=String(slot?.code||'').toUpperCase();
  if(c==='GOL')return 'GOL';
  if(c==='ZAG')return 'ZAG';
  if(['LE','LD'].includes(c))return 'LAT';
  if(['ALA E','ALA D','PE','PD'].includes(c))return 'PON';
  if(c==='VOL')return 'VOL';
  if(['MC','MAT','MEI','ME','MD'].includes(c))return 'MEI';
  if(['PE','PD'].includes(c))return 'PON';
  if(['CA','ATA'].includes(c))return 'CA';
  return 'MEI';
}
function playerOvrForRole(player,role){
  if(!player?.attributes)return 0;
  if(player.ovrByPosition?.[role]!=null)return player.ovrByPosition[role];
  const keys=window.BLUE_LOCK_ATTRIBUTE_ORDER||[];
  const w=window.BLUE_LOCK_POSITION_WEIGHTS?.[role];
  if(!w)return player.ovr||0;
  const den=w.reduce((a,b)=>a+b,0)||100;
  return Math.round(keys.reduce((sum,k,i)=>sum+(Number(player.attributes[k])||0)*(w[i]||0),0)/den);
}
function playerEgo(player){
  const a=player?.attributes||{};
  return (Number(a.FIN||0)*.42+Number(a.DRI||0)*.24+Number(a.INT||0)*.19+Number(a.VEL||0)*.15);
}
function teamRosterIds(team){return [...new Set((team.slots||[]).filter(Boolean))];}
function makePvpTeam(decoded,side){
  const t={...decoded,side,name:decoded.teamName&&decoded.teamName!=='TIME IMPORTADO'?decoded.teamName:(side==='A'?'TIME AZUL':'TIME VERMELHO'),rosterIds:teamRosterIds(decoded),flowPlayerId:null};
  const candidates=t.slots.slice(0,18).filter(Boolean).map(playerById).filter(Boolean).sort((a,b)=>playerEgo(b)-playerEgo(a));
  t.flowPlayerId=candidates[0]?.id||null;
  return t;
}
function decodeId(raw){
  const parts=String(raw||'').trim().split('|');
  let formationCode,strategyCode='T06',numbers,teamName='TIME IMPORTADO',rosterVersion='legacy',version='';
  if(parts.length===3&&parts[0]==='BL1'){version='BL1';formationCode=parts[1];numbers=parts[2];}
  else if(parts.length===4&&parts[0]==='BL2'){version='BL2';formationCode=parts[1];strategyCode=parts[2];numbers=parts[3];if(!STRATEGIES[strategyCode])throw new Error('Estratégia tática desconhecida no ID.');}
  else if(parts.length===3&&parts[0]==='BL3'){
    version='BL3';const encoded=parts[1];
    if(checksum(encoded)!==parts[2])throw new Error('Checksum inválido: o ID pode ter sido alterado ou copiado incompleto.');
    try{const json=decodeURIComponent(escape(atob(encoded.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-encoded.length%4)%4))));const payload=JSON.parse(json);
      if(payload.schema!==3)throw new Error('Versão de estrutura do ID não suportada.');
      formationCode=payload.formation;strategyCode=payload.strategy;teamName=String(payload.teamName||teamName).slice(0,36);rosterVersion=payload.rosterVersion||'unknown';
      if(!STRATEGIES[strategyCode])throw new Error('Estratégia tática desconhecida no ID.');
      if(!Array.isArray(payload.slots)||payload.slots.length!==24)throw new Error('O ID precisa conter 24 posições.');
      numbers=payload.slots.map(v=>Number(v)===0?'000':String(v).padStart(3,'0')).join('-');
    }catch(err){throw new Error(err.message||'Não foi possível decodificar o ID BL3.');}
  } else throw new Error('Formato inválido. Use um ID BL3 atual ou BL1/BL2 antigo.');
  const formation=FORMATIONS[formationCode];if(!formation)throw new Error('Código de formação desconhecido.');
  const nums=numbers.split('-');if(nums.length!==24)throw new Error(`O ID precisa conter 24 números; recebeu ${nums.length}.`);
  const used=new Set();
  const slots=nums.map((n,i)=>{if(!/^\d{3}$/.test(n))throw new Error(`Número inválido na posição ${i+1}.`);const v=Number(n);if(v<0||v>Math.max(...players.map(p=>p.id)))throw new Error('Identificador de jogador fora do intervalo do banco atualizado.');if(v!==0&&used.has(v))throw new Error(`Jogador ${n} repetido no ID.`);if(v!==0)used.add(v);if(v!==0&&!playerById(v))throw new Error(`Jogador ${n} não existe no banco atualizado.`);return v===0?null:v;});
  return {version,rosterVersion,teamName,formation:formation.name,formationCode,strategyCode,slots,starters:slots.slice(0,11),bench:slots.slice(11,18),notCalled:slots.slice(18,24),rosterIds:slots.filter(Boolean)};
}
function validatePvpTeam(team,label){
  if(!team)throw new Error(`Carregue o ${label}.`);
  const starters=team.slots.slice(0,11);
  if(starters.some(x=>!x))throw new Error(`${team.name}: complete os 11 titulares antes da partida.`);
  if(new Set(team.slots.filter(Boolean)).size!==team.slots.filter(Boolean).length)throw new Error(`${team.name}: há jogador duplicado no ID/escalação.`);
  const formationSlots=FORMATIONS[team.formationCode].lines.flat();
  for(let i=0;i<11;i++){const p=team.slots[i]?playerById(team.slots[i]):null;if(p&&isShidou(p)&&!isForwardSlot(slotPositionCode(formationSlots[i]),formationSlots[i].code))throw new Error(`${team.name}: Shidou Ryusei só pode jogar como Forward (CA, PE ou PD).`);}
  const goalieIndex=formationSlots.findIndex(s=>slotPositionCode(s)==='GOL');
  const keeper=playerById(starters[goalieIndex]);
  if(!keeper||!roleFits(keeper,'GOL'))throw new Error(`${team.name}: coloque um goleiro na posição GOL.`);
}
function teamStrength(team){
  const formationSlots=FORMATIONS[team.formationCode].lines.flat();
  const lineup=team.slots.slice(0,11).map((id,i)=>({player:playerById(id),role:slotPositionCode(formationSlots[i]),slot:formationSlots[i],index:i})).filter(x=>x.player);
  const avg=(items,fn)=>items.length?items.reduce((s,x)=>s+fn(x),0)/items.length:0;
  const outfield=lineup.filter(x=>x.role!=='GOL');
  const attack=avg(outfield,x=>{const a=x.player.attributes;return a.FIN*.28+a.DRI*.18+a.VEL*.14+a.ACE*.10+a.PAS*.13+a.INT*.10+a.STA*.07;});
  const midfield=avg(outfield,x=>{const a=x.player.attributes;return a.PAS*.30+a.INT*.25+a.STA*.16+a.DRI*.12+a.VEL*.09+a.ACE*.08;});
  const defense=avg(outfield,x=>{const a=x.player.attributes;return a.DEF*.34+a.FOR*.16+a.SAT*.09+a.CAB*.08+a.INT*.14+a.STA*.11+a.VEL*.08;});
  const keeper=lineup.find(x=>x.role==='GOL')?.player;
  const goalkeeper=keeper?keeper.attributes.DEG*.42+keeper.attributes.REF*.25+keeper.attributes.ELA*.18+keeper.attributes.SAT*.08+keeper.attributes.INT*.07:0;
  const positionOvr=avg(lineup,x=>effectivePlayerOvr(x.player,x.role,x.slot.code));
  const positionFit=avg(lineup,x=>roleFits(x.player,x.role,x.slot.code)?1:0);
  const nat=lineup.map(x=>x.player.nationality||'');
  let natPairs=0,totalPairs=0;
  for(let i=0;i<nat.length;i++)for(let j=i+1;j<nat.length;j++){totalPairs++;if(nat[i]&&nat[i]===nat[j])natPairs++;}
  const nationalityLink=totalPairs?natPairs/totalPairs:0;
  const classSets=lineup.map(x=>String(x.player.classes||'').split(/[+;]/).map(s=>normalize(s)).filter(Boolean));
  let classPairs=0;
  for(let i=0;i<classSets.length;i++)for(let j=i+1;j<classSets.length;j++)if(classSets[i].some(c=>classSets[j].includes(c)))classPairs++;
  const classLink=totalPairs?classPairs/totalPairs:0;
  const outOfPosition=lineup.filter(x=>!roleFits(x.player,x.role,x.slot.code)).length;
  const chemistry=Math.round(Math.max(0,Math.min(100,70+nationalityLink*15+classLink*15-outOfPosition*3)));
  const overall=attack*.26+midfield*.18+defense*.20+goalkeeper*.18+positionOvr*.18+(chemistry-70)*.10;
  const tactic=STRATEGIES[team.strategyCode||'T06']||STRATEGIES.T06;
  return {attack:attack+tactic.attack,midfield,defense:Math.max(1,defense+tactic.defense),goalkeeper,positionOvr,chemistry,overall:overall+tactic.attack*.26+tactic.defense*.20,positionFit,outOfPosition,keeperId:keeper?.id||null,tactic};
}
function pickWeighted(items,weightFn,rng){
  if(!items.length)return null;
  const weights=items.map(x=>Math.max(.01,weightFn(x)));const total=weights.reduce((a,b)=>a+b,0);let r=rng()*total;
  for(let i=0;i<items.length;i++){r-=weights[i];if(r<=0)return items[i];}
  return items[items.length-1];
}
function clamp(n,min,max){return Math.max(min,Math.min(max,n));}
function createRng(seed){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
function matchPlayerStats(){return {goals:0,assists:0,shots:0,onTarget:0,missed:0,saves:0,ownGoals:0,subbedIn:0,subbedOut:0,rating:6.0,notes:[]};}
// Partida resumível: step() joga um minuto; finish() fecha o jogo (pênaltis e relatório).
function createLiveMatch(teamA,teamB,mode,flowA,flowB,seed=Math.floor(Math.random()*4294967296)){
  const playerById=matchPlayerById,playerEgo=matchEgo; // dentro da partida valem os atributos com classes e limite de rendimento
  validatePvpTeam(teamA,'time A');validatePvpTeam(teamB,'time B');
  const rng=createRng(seed);
  const makeRuntime=(t,flowId)=>({name:t.name,side:t.side,formationCode:t.formationCode,strategyCode:t.strategyCode||'T06',slots:t.slots.slice(),rosterIds:t.rosterIds.slice(),playedIds:new Set(t.slots.slice(0,11).filter(Boolean)),flowId,flowBar:0,flowActive:false,flowBoost:0,usedBench:new Set(),benchPool:new Set(t.slots.slice(11,18).filter(Boolean)),subs:0,score:0,shots:0,onTarget:0,missed:0,keeperSaves:0,attacks:0,stats:new Map(),events:[],metrics:teamStrength(t),possession:50});
  const A=makeRuntime(teamA,flowA),B=makeRuntime(teamB,flowB);
  const allTeams=[A,B];
  for(const t of allTeams)for(const id of t.rosterIds)t.stats.set(id,matchPlayerStats());
  const possessionA=clamp(Math.round(50+(A.metrics.midfield-B.metrics.midfield)*.16+(A.metrics.chemistry-B.metrics.chemistry)*.08+(A.metrics.tactic.possession-B.metrics.tactic.possession)*.55+(rng()-.5)*9),25,75);A.possession=possessionA;B.possession=100-possessionA;
  const events=[];const autoSubs={A:true,B:true};let drained=0;
  const eventAdd=(minute,kind,description,extra={})=>events.push({minute,kind,description,...extra});
  const realism=createRealism(A,B,rng,eventAdd,mode);
  const getLineup=(t)=>{const slots=FORMATIONS[t.formationCode].lines.flat();return t.slots.slice(0,11).map((id,i)=>({player:playerById(id),role:slotPositionCode(slots[i]),slotCode:slots[i]?.code,index:i})).filter(x=>x.player);};
  const getKeeper=(t)=>{const lineup=getLineup(t);return lineup.find(x=>x.role==='GOL')?.player||lineup[10]?.player;};
  const pickScorer=(t)=>pickWeighted(getLineup(t).filter(x=>x.role!=='GOL'),x=>{
    const a=x.player.attributes;const ego=playerEgo(x.player);const posBoost=['CA','PON'].includes(x.role)?1.25:['MEI'].includes(x.role)?1.05:.75;
    const tacticalBoost=(t.strategyCode==='T05'?a.CAB*.20:t.strategyCode==='T04'?a.VEL*.12:0);return (a.FIN*.60+a.DRI*.20+a.VEL*.10+a.INT*.10+tacticalBoost)*posBoost*(1+ego/900);
  },rng);
  const pickAssister=(t,scorer)=>pickWeighted(getLineup(t).filter(x=>x.role!=='GOL'&&x.player.id!==scorer.player.id),x=>{
    const a=x.player.attributes;const egoGap=playerEgo(scorer.player)-playerEgo(x.player);
    return (a.PAS*.68+a.INT*.24+a.DRI*.08)*(egoGap>0?1.18:1);
  },rng);
  const flowTick=(t,minute,increment)=>{
    t.flowBar=clamp(t.flowBar+increment,0,100);
    if(!t.flowActive&&t.flowBar>=60&&t.flowId&&t.slots.slice(0,11).includes(t.flowId)){
      t.flowActive=true;t.flowBoost=.075;const p=playerById(t.flowId);
      eventAdd(minute,'flow',`${t.name}: ${p?.name||'jogador escolhido'} entrou em FLUXO!`,{side:t.side,playerId:t.flowId});
      p&&t.stats.get(p.id)?.notes.push('Ativou o Fluxo');
    }
  };
  const tryChance=(t,opponent,minute)=>{
    const lineup=getLineup(t), scorer=realism.maybeForce(t,pickScorer(t),minute,lineup);if(!scorer)return;
    const a=scorer.player.attributes;const keeper=getKeeper(opponent);const ka=keeper?.attributes||{DEG:60,REF:60,ELA:60};
    const kinds=[['foot',.60],['header',.12],['corner',.11],['free',.08],['penalty',.035],['own',.015]];
    const roll=rng();let sum=0,kind='foot';for(const [k,w] of kinds){sum+=w;if(roll<=sum){kind=k;break;}}
    if(kind==='own'){
      const defenders=getLineup(opponent).filter(x=>x.role==='ZAG'||x.role==='LAT');const own=pickWeighted(defenders,x=>x.player.attributes.DEF+x.player.attributes.CAB,rng);
      if(own&&rng()<.13){t.score++;const os=opponent.stats.get(own.player.id);if(os){os.ownGoals++;os.rating-=.45;os.notes.push('Gol contra');}t.attacks++;eventAdd(minute,'goal',`GOL CONTRA! ${own.player.name} desviou para a própria rede.`,{side:t.side,scorerId:own.player.id,goalType:'Gol contra'});flowTick(t,minute,12);flowTick(opponent,minute,1);return;}
    }
    const shotAttribute=kind==='header'?a.CAB:kind==='free'||kind==='penalty'?a.FIN:a.FIN*.82+a.DRI*.18;
    const teamDiff=(t.metrics.attack-opponent.metrics.defense)/420;
    const keeperValue=ka.DEG*.43+ka.REF*.32+ka.ELA*.25;
    const flowBonus=t.flowActive&&t.flowId===scorer.player.id?t.flowBoost:0;
    const chemBonus=(t.metrics.chemistry-realism.loss(t)-70)*.0035;
    const chance=clamp(.285+(shotAttribute-80)/850-(keeperValue-80)/1000+teamDiff+chemBonus+flowBonus+realism.chanceMod(t,opponent,scorer,kind,minute,keeper),.08,.62);
    const stats=t.stats.get(scorer.player.id);stats.shots++;t.shots++;
    const goal=rng()<chance;
    if(goal){
      t.score++;stats.goals++;stats.onTarget++;t.onTarget++;
      const assister=kind==='penalty'||kind==='free'?null:(rng()<realism.assistProb(t)?pickAssister(t,scorer):null);
      if(assister){const ast=t.stats.get(assister.player.id);ast.assists++;ast.notes.push('Assistência');}
      stats.notes.push(`Gol aos ${minute}'`);
      const labels={foot:'com o pé',header:'de cabeça',corner:'após escanteio',free:'em cobrança de falta',penalty:'em cobrança de pênalti'};
      const text=kind==='penalty'?`PÊNALTI CONVERTIDO! ${scorer.player.name} marca.`:`GOL! ${scorer.player.name} ${labels[kind]||'finaliza'}${assister?` após passe de ${assister.player.name}`:''}.`;
      eventAdd(minute,'goal',text,{side:t.side,scorerId:scorer.player.id,assistId:assister?.player.id||null,goalType:kind});
      flowTick(t,minute,18);flowTick(opponent,minute,2);
    }else{
      if(rng()<clamp(.24+(keeperValue-70)/450,.16,.62)){
        t.onTarget++;t.stats.get(scorer.player.id).onTarget++;const ks=opponent.stats.get(keeper.id);if(ks){ks.saves++;ks.notes.push(`Defesa aos ${minute}'`);}opponent.keeperSaves++;
        eventAdd(minute,'save',`Defesa de ${keeper.name} na finalização de ${scorer.player.name}.`,{side:t.side,shooterId:scorer.player.id,keeperId:keeper.id});
      }else{
        t.missed++;stats.missed++;eventAdd(minute,'miss',`${scorer.player.name} finalizou para fora.`,{side:t.side,shooterId:scorer.player.id});
      }
      flowTick(t,minute,7);flowTick(opponent,minute,4);
    }
  };
  const doSubstitutions=(t,minute)=>{
    if(t.subs>=5)return;
    const candidates=[];const fslots=FORMATIONS[t.formationCode].lines.flat();
    for(let i=0;i<11;i++){
      const id=t.slots[i];if(!id)continue;const role=slotPositionCode(fslots[i]);if(role==='GOL')continue;
      const p=playerById(id);const ps=t.stats.get(id)||matchPlayerStats();const fatigue=minute*(1-(p.attributes.STA/600));
      candidates.push({i,id,p,role,score:ps.rating-fatigue/100});
    }
    candidates.sort((x,y)=>x.score-y.score);const out=candidates[0];if(!out)return;
    const bench=[];for(let j=11;j<18;j++){const id=t.slots[j];if(id&&t.benchPool.has(id)&&!t.usedBench.has(id)){const p=playerById(id);if(p&&roleFits(p,out.role,fslots[out.i]?.code))bench.push({j,id,p,score:effectivePlayerOvr(p,out.role,fslots[out.i]?.code)});}}
    bench.sort((x,y)=>y.score-x.score);const incoming=bench[0];if(!incoming)return;
    const old=t.slots[out.i];t.slots[out.i]=incoming.id;t.slots[incoming.j]=old;t.usedBench.add(incoming.id);t.playedIds.add(incoming.id);t.subs++;t.metrics=teamStrength({...t,slots:t.slots});
    const outgoingStats=t.stats.get(old),incomingStats=t.stats.get(incoming.id);if(outgoingStats){outgoingStats.subbedOut++;outgoingStats.notes.push(`Substituído aos ${minute}'`);}if(incomingStats){incomingStats.subbedIn++;incomingStats.notes.push(`Entrou aos ${minute}'`);}
    eventAdd(minute,'sub',`${t.name}: ${incoming.p.name} entrou no lugar de ${out.p.name}.`,{side:t.side,inId:incoming.id,outId:old});
  };
  const playMinute=minute=>{
    realism.minute(minute);
    if(minute%5===0){flowTick(A,minute,1.25+(A.possession/100));flowTick(B,minute,1.25+(B.possession/100));}
    const fatigueA=clamp(1-(minute/180)*.17*A.metrics.tactic.fatigue,0.70,1);const fatigueB=clamp(1-(minute/180)*.17*B.metrics.tactic.fatigue,0.70,1);
    const rateA=clamp((.047+(A.metrics.attack-B.metrics.defense)/1800)*A.metrics.tactic.attackRate*B.metrics.tactic.errorRisk,.018,.09)*fatigueA;
    const rateB=clamp((.047+(B.metrics.attack-A.metrics.defense)/1800)*B.metrics.tactic.attackRate*A.metrics.tactic.errorRisk,.018,.09)*fatigueB;
    if(rng()<rateA)tryChance(A,B,minute);
    if(rng()<rateB)tryChance(B,A,minute);
    const subMarks=mode==='cup'?[45,75,105,135,165]:[45,60,75,85];
    if(subMarks.includes(minute)){if(autoSubs.A)doSubstitutions(A,minute);if(autoSubs.B)doSubstitutions(B,minute);}
  };
  realism.start();
  let minuteNow=0,limit=90,finalResult=null;
  const finish=()=>{
  const playedDuration=limit;
  let shootout=null,winner=null;
  if(mode==='cup'){
    // O formato de copa pode chegar a 180 minutos; empate ao fim leva a exatamente cinco cobranças por lado.
    if(A.score===B.score){
      const kicks=(t,opp)=>{
        const shooters=getLineup(t).filter(x=>x.role!=='GOL').sort((x,y)=>(y.player.attributes.FIN+y.player.attributes.INT)-(x.player.attributes.FIN+x.player.attributes.INT)).slice(0,5);
        const results=[];for(let i=0;i<5;i++){
          const shooter=shooters[i%Math.max(1,shooters.length)];const keeper=getKeeper(opp);const keeperScore=keeper?keeper.attributes.DEG*.5+keeper.attributes.REF*.5:70;
          const prob=clamp(.62+(shooter.player.attributes.FIN-100)/800-(keeperScore-100)/1000,.35,.82);const scored=rng()<prob;
          results.push({number:i+1,player:shooter.player.name,scored});
          const st=t.stats.get(shooter.player.id);st.shots++;if(scored){st.onTarget++;}else{t.missed++;}
          if(!scored&&keeper){const ks=opp.stats.get(keeper.id);if(ks)ks.saves++;opp.keeperSaves++;}
          eventAdd(180,'penalty',`${t.name} · cobrança ${i+1}: ${shooter.player.name} ${scored?'converteu':'não converteu'}.`,{side:t.side,scorerId:scored?shooter.player.id:null});
        }return results;
      };
      const pa=kicks(A,B),pb=kicks(B,A);
      let goalsA=pa.filter(x=>x.scored).length,goalsB=pb.filter(x=>x.scored).length;
      if(goalsA===goalsB){const techA=A.metrics.overall+A.metrics.chemistry*.08+(rng()-.5)*5;const techB=B.metrics.overall+B.metrics.chemistry*.08+(rng()-.5)*5;winner=techA>=techB?'A':'B';}
      else winner=goalsA>goalsB?'A':'B';
      shootout={a:pa,b:pb,goalsA,goalsB,technical:goalsA===goalsB};
    }
    winner=winner||(A.score>B.score?'A':B.score>A.score?'B':null);
  }else winner=A.score>B.score?'A':B.score>A.score?'B':'D';
  for(const t of allTeams){
    for(const [id,s] of t.stats){s.rating=clamp(6+s.goals*.8+s.assists*.45+s.saves*.18+s.onTarget*.04-s.ownGoals*.8-(s.notes.some(n=>n.startsWith('Substituído'))?.08:0),4.5,10);}
  }
  const played=allTeams.flatMap(t=>[...t.stats.entries()].filter(([id])=>t.playedIds.has(id)).map(([id,s])=>({team:t.name,id,player:playerById(id)?.name,contrib:s.goals+s.assists,rating:s.rating,goals:s.goals,assists:s.assists})));
  const topContrib=played.slice().sort((x,y)=>y.contrib-x.contrib||y.rating-x.rating)[0];
  const mom=topContrib&&topContrib.contrib>0?topContrib:played.slice().sort((x,y)=>y.rating-x.rating)[0];
  const statPack=t=>({name:t.name,side:t.side,formationCode:t.formationCode,slots:t.slots.slice(),strategyCode:t.strategyCode,strategy:STRATEGIES[t.strategyCode||'T06'].name,score:t.score,shots:t.shots,onTarget:t.onTarget,missed:t.missed,saves:t.keeperSaves,possession:t.possession,chemistry:t.metrics.chemistry,overall:Math.round(t.metrics.overall),attack:Math.round(t.metrics.attack),defense:Math.round(t.metrics.defense),subs:t.subs,flowBar:Math.round(t.flowBar),flowActive:t.flowActive,players:[...t.stats.entries()].map(([id,s])=>({id,name:playerById(id)?.name||'Jogador',played:t.playedIds.has(id),...s})).sort((x,y)=>y.goals+y.assists-(x.goals+x.assists)||y.rating-x.rating)});
  const status=mode==='cup'?(winner==='A'?`${A.name} venceu`:winner==='B'?`${B.name} venceu`:'Empate'):(winner==='D'?'Empate':winner==='A'?`${A.name} venceu`:`${B.name} venceu`);
  return {mode,duration:playedDuration,teamA:statPack(A),teamB:statPack(B),events:events.slice().sort((x,y)=>x.minute-y.minute),winner,status,manOfMatch:mom,shootout,createdAt:new Date().toISOString(),rulesNote:'Simulação baseada nos 14 atributos, OVR ponderado por posição, química estimada, ego derivado dos atributos ofensivos, desgaste, substituições e Fluxo.'};
  };
  // ---- Controle ao vivo: mudanças valem só para esta partida ----
  const sideTeam=s=>s==='A'?A:B;
  const fail=msg=>({ok:false,msg});
  const valid=(t,formationCode,slots)=>{try{validatePvpTeam({name:t.name,formationCode,slots},'time');return null;}catch(err){return err.message;}};
  const refresh=t=>{t.metrics=teamStrength({formationCode:t.formationCode,strategyCode:t.strategyCode,slots:t.slots});};
  const clock=()=>Math.max(minuteNow,1);
  const live={A,B,mode,autoSubs,
    get minute(){return minuteNow;},get limit(){return limit;},
    step(){
      if(minuteNow>=limit)return;
      playMinute(++minuteNow);
      if(minuteNow===limit&&mode==='cup'&&A.score===B.score&&limit<180)limit=limit===90?120:180;
    },
    drain(){const out=events.slice(drained);drained=events.length;return out;},
    finish(){return finalResult||(finalResult=finish());},
    subsLeft(side){return 5-sideTeam(side).subs;},
    availableBench(side){const t=sideTeam(side);return t.slots.slice(11,18).filter(id=>id&&t.benchPool.has(id)&&!t.usedBench.has(id));},
    substitute(side,slotIndex,inId){
      const t=sideTeam(side),fs=FORMATIONS[t.formationCode].lines.flat();
      if(t.subs>=5)return fail('Limite de 5 substituições atingido.');
      const j=t.slots.indexOf(inId),p=playerById(inId),outId=t.slots[slotIndex];
      if(j<11||j>17||!t.benchPool.has(inId)||t.usedBench.has(inId)||!p)return fail('Esse jogador não está disponível no banco.');
      if(!roleFits(p,slotPositionCode(fs[slotIndex]),fs[slotIndex].code))return fail(`${p.name} não pode jogar nessa posição.`);
      const slots=t.slots.slice();slots[slotIndex]=inId;slots[j]=outId;
      const err=valid(t,t.formationCode,slots);if(err)return fail(err);
      t.slots=slots;t.usedBench.add(inId);t.playedIds.add(inId);t.subs++;refresh(t);
      const out=playerById(outId),os=t.stats.get(outId),is=t.stats.get(inId);
      if(os){os.subbedOut++;os.notes.push(`Substituído aos ${clock()}'`);}if(is){is.subbedIn++;is.notes.push(`Entrou aos ${clock()}'`);}
      eventAdd(clock(),'sub',`${t.name}: ${p.name} entrou no lugar de ${out?.name||'titular'}.`,{side:t.side,inId,outId});
      return {ok:true};
    },
    swap(side,i,j){
      const t=sideTeam(side),fs=FORMATIONS[t.formationCode].lines.flat();
      if(i===j||i>10||j>10)return fail('Troque dois titulares.');
      const a=playerById(t.slots[i]),b=playerById(t.slots[j]);
      if(!a||!b)return fail('Posição vazia.');
      if(!roleFits(b,slotPositionCode(fs[i]),fs[i].code)||!roleFits(a,slotPositionCode(fs[j]),fs[j].code))return fail('Um dos jogadores não pode jogar na posição trocada.');
      const slots=t.slots.slice();[slots[i],slots[j]]=[slots[j],slots[i]];
      const err=valid(t,t.formationCode,slots);if(err)return fail(err);
      t.slots=slots;refresh(t);
      eventAdd(clock(),'tactic',`${t.name}: ${a.name} e ${b.name} trocaram de posição.`,{side:t.side});
      return {ok:true};
    },
    setFormation(side,code){
      const t=sideTeam(side);if(!FORMATIONS[code]||code===t.formationCode)return fail('Formação inalterada.');
      const arranged=arrangeSquad(t.slots.slice(0,11).filter(Boolean),code);
      const slots=[...arranged.slice(0,11),...t.slots.slice(11)];
      const err=valid(t,code,slots);if(err)return fail(`Não dá para usar essa formação: ${err}`);
      t.formationCode=code;t.slots=slots;refresh(t);
      eventAdd(clock(),'tactic',`${t.name} mudou a formação para ${FORMATIONS[code].name}.`,{side:t.side});
      return {ok:true};
    },
    setStrategy(side,code){
      const t=sideTeam(side);if(!STRATEGIES[code]||code===t.strategyCode)return fail('Estratégia inalterada.');
      t.strategyCode=code;refresh(t);
      eventAdd(clock(),'tactic',`${t.name} adotou a estratégia ${STRATEGIES[code].name}.`,{side:t.side});
      return {ok:true};
    },
    setFlow(side,id){
      const t=sideTeam(side);if(t.flowActive)return fail('O Fluxo já foi ativado.');
      if(!t.slots.slice(0,11).includes(id))return fail('O jogador do Fluxo precisa estar em campo.');
      t.flowId=id;return {ok:true};
    }
  };
  return live;
}
function simulatePvpMatch(teamA,teamB,mode,flowA,flowB,seed){
  const live=createLiveMatch(teamA,teamB,mode,flowA,flowB,seed);
  while(live.minute<live.limit)live.step();
  return live.finish();
}
function renderPvpMiniPitch(team){
  if(!team)return '';
  const lines=FORMATIONS[team.formationCode].lines;
  let index=0;
  return `<div class="pvp-mini-pitch">${lines.map(line=>`<div class="pvp-mini-pitch-row">${line.map(slot=>{
    const i=index++,p=playerById(team.slots[i]),role=slotPositionCode(slot),fits=p?roleFits(p,role,slot.code):true;
    return `<button class="pvp-mini-player ${p&&!fits?'out':''}" data-action="player-detail" data-id="${p?.id||''}"><b>${escapeHtml(slot.code)}</b>${p?escapeHtml(p.name):'—'}<small>${p?`${effectivePlayerOvr(p,role,slot.code)} OVR${fits?'':' · −5'}`:'VAGO'}</small></button>`;
  }).join('')}</div>`).join('')}</div>`;
}
function renderTeamPvpSetup(team){
  if(!team)return `<div class="card card-pad pvp-empty"><h3>AGUARDANDO ID</h3><p class="smalltext">Carregue o ID deste lado para montar a escalação.</p></div>`;
  const side=team.side,slots=FORMATIONS[team.formationCode].lines.flat();
  const options=team.rosterIds.map(id=>playerById(id)).filter(Boolean).map(p=>`<option value="${p.id}">${escapeHtml(p.name)} · OVR ${p.ovr}</option>`).join('');
  const lineup=slots.map((slot,i)=>{const p=playerById(team.slots[i]);const role=slotPositionCode(slot);const fits=p?roleFits(p,role,slot.code):true;const ovr=p?effectivePlayerOvr(p,role,slot.code):'—';return `<div class="pvp-lineup-row ${p&&!fits?'out-of-position':''}"><label><b>${String(i+1).padStart(2,'0')}</b><span>${escapeHtml(slot.code)} · ${escapeHtml(slot.name)}${p&&!fits?' · FORA DE POSIÇÃO −5':''}</span></label><select class="select" data-pvp-side="${side}" data-pvp-slot="${i}"><option value="">— VAZIO —</option>${team.rosterIds.map(id=>playerById(id)).filter(pl=>pl&&roleFits(pl,role,slot.code)).map(pl=>`<option value="${pl.id}" ${Number(team.slots[i])===pl.id?'selected':''}>${escapeHtml(pl.name)} · ${effectivePlayerOvr(pl,role,slot.code)}</option>`).join('')}</select><strong>${ovr}</strong></div>`;}).join('');
  const bench=team.slots.slice(11,18).filter(Boolean).map(id=>playerById(id)).filter(Boolean);
  const inactive=team.slots.slice(18,24).filter(Boolean).map(id=>playerById(id)).filter(Boolean);
  const flowOptions=team.slots.slice(0,18).filter(Boolean).map(id=>playerById(id)).filter(Boolean).map(p=>`<option value="${p.id}" ${Number(team.flowPlayerId)===p.id?'selected':''}>${escapeHtml(p.name)}</option>`).join('');
  return `<section class="card pvp-team"><div class="pvp-team-head"><div><span class="pill">${side==='A'?'TIME AZUL':'TIME VERMELHO'} · ${escapeHtml(team.formation)} · ${escapeHtml(STRATEGIES[team.strategyCode||'T06'].name)}</span><input class="field pvp-team-name" data-pvp-name="${side}" value="${escapeHtml(team.name)}" aria-label="Nome do ${side==='A'?'time azul':'time vermelho'}"></div><div class="pvp-team-rating"><b>${Math.round(teamStrength(team).overall)}</b><span>FORÇA ESTIMADA · QI ${teamStrength(team).chemistry} · −${teamStrength(team).outOfPosition*3} QI</span></div></div>${renderPvpMiniPitch(team)}<div class="pvp-lineup"><div class="pvp-lineup-header"><span>ESCALAÇÃO TITULAR — AJUSTE OS 11</span><span>OVR NA FUNÇÃO</span></div>${lineup}</div><div class="pvp-bench"><div><b>RESERVAS (${bench.length}/7)</b><span>${bench.map(p=>escapeHtml(p.name)).join(' · ')||'Nenhum'}</span></div><div><b>NÃO RELACIONADOS (${inactive.length}/6)</b><span>${inactive.map(p=>escapeHtml(p.name)).join(' · ')||'Nenhum'}</span></div></div><label class="flow-picker"><span>JOGADOR ESCOLHIDO PARA ATIVAR O FLUXO</span><select class="select" id="pvp-flow-${side}">${flowOptions}</select></label></section>`;
}
function renderPvpResult(result){
  if(!result)return '';
  const a=result.teamA,b=result.teamB;
  const statRow=(label,x,y)=>`<div class="pvp-stat-row"><span>${escapeHtml(label)}</span><b>${x}</b><div class="pvp-stat-track"><i style="width:${clamp(x/(Number(x)+Number(y)||1)*100,0,100)}%"></i></div><b>${y}</b></div>`;
  const teamTable=(team)=>`<section class="card card-pad"><h3>${escapeHtml(team.name)} · NOTAS DOS JOGADORES</h3><div class="table-scroll"><table class="pvp-player-table"><thead><tr><th>JOGADOR</th><th>G</th><th>A</th><th>DEF.</th><th>FIN.</th><th>FORA</th><th>NOTA</th></tr></thead><tbody>${team.players.filter(p=>p.played).map(p=>`<tr><td>${escapeHtml(p.name)}${p.subbedIn?' <small>(RESERVA)</small>':''}</td><td>${p.goals}</td><td>${p.assists}</td><td>${p.saves}</td><td>${p.shots}</td><td>${p.missed}</td><td>${p.rating.toFixed(1)}</td></tr>`).join('')||'<tr><td colspan="7">Nenhum jogador participou.</td></tr>'}</tbody></table></div></section>`;
  const events=result.events.map(e=>`<div class="match-event ${e.kind}"><time>${e.minute}'</time><span class="event-dot"></span><div><b>${escapeHtml(e.description)}</b><small>${e.kind==='goal'?'GOL':e.kind==='save'?'DEFESA':e.kind==='sub'?'SUBSTITUIÇÃO':e.kind==='flow'?'FLUXO':e.kind==='tactic'?'TÁTICA':e.kind==='insight'?'ANÁLISE':e.kind==='penalty'?'PÊNALTIS':e.kind==='miss'?'FINALIZAÇÃO':'EVENTO'}</small></div></div>`).join('');
  const shootout=result.shootout?`<section class="card card-pad"><h3>DISPUTA DE PÊNALTIS — 5 COBRANÇAS POR TIME</h3><div class="shootout-grid"><div><b>${escapeHtml(a.name)} · ${result.shootout.goalsA}</b><p>${result.shootout.a.map(k=>k.scored?'●':'○').join(' ')}</p></div><div><b>${escapeHtml(b.name)} · ${result.shootout.goalsB}</b><p>${result.shootout.b.map(k=>k.scored?'●':'○').join(' ')}</p></div></div>${result.shootout.technical?'<p class="smalltext">As cinco cobranças terminaram empatadas; desempate técnico sem cobranças extras, respeitando o limite de cinco por equipe.</p>':''}</section>`:'';
  return `<section class="pvp-result"><div class="scoreboard card"><div class="score-team"><span>TIME AZUL</span><b>${escapeHtml(a.name)}</b></div><div class="score-main"><div><strong>${a.score}</strong><i>:</i><strong>${b.score}</strong></div><span>${escapeHtml(result.status)} · ${result.duration} MIN</span></div><div class="score-team right"><span>TIME VERMELHO</span><b>${escapeHtml(b.name)}</b></div></div><div class="pvp-winner-line"><span class="pill green">RESULTADO FINAL</span><b>${escapeHtml(result.status)}</b><span>${result.mode==='cup'?'COPA':'LIGA'}${result.shootout?' · DECIDIDO NOS PÊNALTIS':''}</span></div><div class="pvp-teams-grid pvp-result-pitches"><section class="card card-pad"><h3>${escapeHtml(a.name)} · QUADRO TÁTICO</h3>${renderPvpMiniPitch(a)}</section><section class="card card-pad"><h3>${escapeHtml(b.name)} · QUADRO TÁTICO</h3>${renderPvpMiniPitch(b)}</section></div><div class="pvp-highlights"><div class="card card-pad"><span>MAN OF THE MATCH</span><b>${escapeHtml(result.manOfMatch.player||'—')}</b><small>${escapeHtml(result.manOfMatch.team||'')} · ${result.manOfMatch.goals} G / ${result.manOfMatch.assists} A · Nota ${result.manOfMatch.rating.toFixed(1)}</small></div><div class="card card-pad"><span>POSSE DE BOLA</span><b>${a.possession}% — ${b.possession}%</b><small>${escapeHtml(a.name)} — ${escapeHtml(b.name)}</small></div><div class="card card-pad"><span>QUÍMICA</span><b>${a.chemistry} — ${b.chemistry}</b><small>Escala estimada a partir de encaixe, nacionalidades e classes.</small></div></div><section class="card card-pad"><h3>ESTATÍSTICAS DA PARTIDA</h3>${statRow('Finalizações',a.shots,b.shots)}${statRow('No alvo',a.onTarget,b.onTarget)}${statRow('Finalizações para fora',a.missed,b.missed)}${statRow('Defesas dos goleiros',a.saves,b.saves)}${statRow('Substituições',a.subs,b.subs)}${statRow('Força estimada',a.overall,b.overall)}</section>${shootout}<div class="pvp-result-columns">${teamTable(a)}${teamTable(b)}</div><div class="pvp-result-columns"><section class="card card-pad"><h3>LINHA DO TEMPO</h3><div class="match-timeline">${events||'<p class="smalltext">Nenhum evento relevante.</p>'}</div></section><section class="card card-pad"><h3>FLUXO E SUBSTITUIÇÕES</h3><div class="flow-summary"><b>${escapeHtml(a.name)}</b><span>Barra ${a.flowBar}% · ${a.flowActive?'Fluxo ativado':'Fluxo não ativado'}</span><b>${escapeHtml(b.name)}</b><span>Barra ${b.flowBar}% · ${b.flowActive?'Fluxo ativado':'Fluxo não ativado'}</span></div><p class="smalltext" style="margin-top:12px">A partida é totalmente automática. Substituições são feitas pelo sistema com base no desgaste e no OVR por função.</p></section></div><p class="smalltext">${escapeHtml(result.rulesNote)}</p><div class="toolbar"><button class="btn primary" data-action="new-pvp-match">NOVA PARTIDA</button><button class="btn" data-action="save-pvp-result">SALVAR RESULTADO</button><button class="btn ghost" data-action="modes">VOLTAR AOS MODOS</button></div></section>`;
}
function readPvpHistory(){
  try{const data=JSON.parse(localStorage.getItem('blueLockDraft.pvpHistory')||'[]');return Array.isArray(data)?data:[];}catch(e){return [];}
}
function renderPvpHistory(){
  const history=readPvpHistory();
  if(!history.length)return `<section class="card card-pad pvp-history"><div class="section-head" style="margin:0 0 12px"><div><div class="eyebrow">ARQUIVO DE PARTIDAS</div><h2>HISTÓRICO PvP</h2></div><button class="btn ghost small" data-action="show-pvp-history">FECHAR</button></div><p class="smalltext">Nenhuma partida salva neste navegador ainda.</p></section>`;
  const items=history.map((r,i)=>{const date=r.createdAt?new Date(r.createdAt).toLocaleString('pt-BR'):'Data indisponível';const a=r.teamA||{},b=r.teamB||{};return `<article class="card pvp-history-item"><div class="pvp-history-meta"><span>${r.mode==='cup'?'COPA':'LIGA'} · ${r.duration||90} MIN</span><time>${escapeHtml(date)}</time></div><div class="pvp-history-score"><b>${escapeHtml(a.name||'TIME AZUL')}</b><strong>${Number(a.score)||0} : ${Number(b.score)||0}</strong><b>${escapeHtml(b.name||'TIME VERMELHO')}</b></div><div class="pvp-history-foot"><span>${escapeHtml(r.status||'Partida concluída')} · MVP: ${escapeHtml(r.manOfMatch?.player||'—')}</span><button class="btn small" data-action="open-pvp-history" data-index="${i}">VER RELATÓRIO</button></div></article>`;}).join('');
  return `<section class="card card-pad pvp-history"><div class="section-head" style="margin:0 0 12px"><div><div class="eyebrow">ARQUIVO DE PARTIDAS</div><h2>HISTÓRICO PvP</h2><p class="smalltext">Até 10 resultados salvos neste navegador.</p></div><button class="btn ghost small" data-action="show-pvp-history">FECHAR</button></div><div class="pvp-history-list">${items}</div></section>`;
}
function renderPvp(){
  if(state.pvp.replay)return renderMatch2d();
  if(comp.tab!=='direct')return renderCompetition();
  const pvp=state.pvp,historyCount=readPvpHistory().length;
  return shell(`<main class="pvp-page"><div class="eyebrow">MODO COMPETITIVO · SIMULAÇÃO AUTOMÁTICA</div><h1>BLUE LOCK PvP</h1><p class="muted">Cole os dois IDs, ajuste as escalações e escolha o modo. A partida é simulada localmente com os atributos atualizados.</p>${pvpTabs()}<section class="card card-pad pvp-import"><div class="pvp-import-head"><div><span class="pill gold">IDs BL3 / BL2 / BL1 · 24 ESPAÇOS</span><h2>CARREGAR ELENCOS</h2></div><label class="pvp-mode-picker"><span>MODO DE PARTIDA</span><select id="pvp-mode" class="select"><option value="league" ${pvp.mode==='league'?'selected':''}>Liga · 90 minutos</option><option value="cup" ${pvp.mode==='cup'?'selected':''}>Copa · até 180 minutos + pênaltis</option></select></label></div><div class="pvp-id-grid"><label><span>ID DO TIME AZUL</span><textarea id="pvp-id-a" class="field" rows="4" placeholder="BL3|payload|checksum">${escapeHtml(pvp.rawA||'')}</textarea></label><label><span>ID DO TIME VERMELHO</span><textarea id="pvp-id-b" class="field" rows="4" placeholder="BL3|payload|checksum">${escapeHtml(pvp.rawB||'')}</textarea></label></div><div class="toolbar"><button class="btn primary" data-action="load-pvp-teams">VALIDAR E CARREGAR OS DOIS TIMES</button><button class="btn ghost" data-action="show-pvp-history">HISTÓRICO (${historyCount})</button><button class="btn ghost" data-action="modes">VOLTAR</button></div>${pvp.error?`<div class="notice pvp-error">${escapeHtml(pvp.error)}</div>`:''}<p class="smalltext" style="margin:12px 0 0">Os dois times podem ser carregados no mesmo navegador. Isso é PvP por compartilhamento de ID e simulação, não uma sala online em tempo real.</p></section>${pvp.a&&pvp.b?`<div class="pvp-pre-match"><div class="section-head"><div><div class="eyebrow">ANTES DO APITO</div><h2>ESCALAÇÕES E ESTRATÉGIA</h2><p class="muted">Você pode trocar titulares e reservas; o jogador removido volta ao espaço de onde veio.</p></div><span class="pill green">${pvp.a.rosterIds.length} vs ${pvp.b.rosterIds.length} JOGADORES</span></div><div class="pvp-teams-grid">${renderTeamPvpSetup(pvp.a)}${renderTeamPvpSetup(pvp.b)}</div><div class="toolbar pvp-start-row"><button class="btn primary" data-action="watch-pvp">ASSISTIR EM 2D</button><button class="btn" data-action="start-pvp">RESULTADO DIRETO</button><button class="btn ghost" data-action="reload-pvp">RECARREGAR IDs ORIGINAIS</button></div></div>`:''}${pvp.result?renderPvpResult(pvp.result):''}${pvp.showHistory?renderPvpHistory():''}</main>`);
}

function updateShelf(containerId,items,actionText,action,disableCheck){const count=document.getElementById('list-count');if(count)count.textContent=`${items.length} RESULTADOS`;const el=document.getElementById(containerId);if(el)el.innerHTML=renderPlayerShelf(items,actionText,action,disableCheck);}
function attachInputHandlers(){
 startMatch2d();
 attachCompHandlers();
 const ls=document.getElementById('list-search');if(ls)ls.addEventListener('input',()=>{state.listSearch=ls.value;const filtered=applyPlayerFilters(players,state.listSearch,state.listCategory,state.listPosition,state.listNationality);updateShelf('list-shelf',filtered,'ADICIONAR','add-list-player',p=>state.selected.length<24&&!state.selected.some(s=>s.id===p.id));});
 const lc=document.getElementById('list-category');if(lc)lc.addEventListener('change',()=>{state.listCategory=lc.value;const filtered=applyPlayerFilters(players,state.listSearch,state.listCategory,state.listPosition,state.listNationality);updateShelf('list-shelf',filtered,'ADICIONAR','add-list-player',p=>state.selected.length<24&&!state.selected.some(s=>s.id===p.id));});
 const lp=document.getElementById('list-position');if(lp)lp.addEventListener('change',()=>{state.listPosition=lp.value;const filtered=applyPlayerFilters(players,state.listSearch,state.listCategory,state.listPosition,state.listNationality);updateShelf('list-shelf',filtered,'ADICIONAR','add-list-player',p=>state.selected.length<24&&!state.selected.some(s=>s.id===p.id));});
 const ln=document.getElementById('list-nationality');if(ln)ln.addEventListener('change',()=>{state.listNationality=ln.value;const filtered=applyPlayerFilters(players,state.listSearch,state.listCategory,state.listPosition,state.listNationality);updateShelf('list-shelf',filtered,'ADICIONAR','add-list-player',p=>state.selected.length<24&&!state.selected.some(s=>s.id===p.id));});
 const bn=document.getElementById('library-nationality');if(bn)bn.addEventListener('change',()=>{state.libraryNationality=bn.value;refreshLibrary();});
 const bs=document.getElementById('library-search');if(bs)bs.addEventListener('input',()=>{state.librarySearch=bs.value;refreshLibrary();});
 const bc=document.getElementById('library-category');if(bc)bc.addEventListener('change',()=>{state.libraryCategory=bc.value;refreshLibrary();});
 const bp=document.getElementById('library-position');if(bp)bp.addEventListener('change',()=>{state.libraryPosition=bp.value;refreshLibrary();});
 const fs=document.getElementById('formation-select');if(fs)fs.addEventListener('change',()=>{if(window.confirm('Trocar a formação vai reorganizar automaticamente titulares, reservas e não relacionados. Deseja continuar?')){state.formation=fs.value;autoArrange();}render();});
 const ts=document.getElementById('strategy-select');if(ts)ts.addEventListener('change',()=>{state.strategy=ts.value;render();});
 const tn=document.getElementById('team-name');if(tn)tn.addEventListener('input',()=>{state.teamName=tn.value.slice(0,36);const id=document.getElementById('team-id');if(id)id.value=getIdString();});
 app.querySelectorAll('[data-slot]').forEach(sel=>sel.addEventListener('change',()=>{const index=Number(sel.dataset.slot);const newId=sel.value?Number(sel.value):null;const slot=index<11?FORMATIONS[state.formation].lines.flat()[index]:null;const chosen=newId?playerById(newId):null;if(chosen&&slot&&!roleFits(chosen,slotPositionCode(slot),slot.code)){toast(isShidou(chosen)?'Shidou só pode atuar como Forward.':'Jogador incompatível com esta posição.');render();return;}const next=state.slots.map((id,i)=>i===index?newId:(newId!==null&&id===newId?null:id));if(!hasKeeper(next)){toast('O time precisa ter pelo menos um goleiro.');render();return;}state.slots=next;render();}));
 const mode=document.getElementById('pvp-mode');if(mode)mode.addEventListener('change',()=>{state.pvp.mode=mode.value;});
 app.querySelectorAll('[data-pvp-name]').forEach(input=>input.addEventListener('input',()=>{const team=state.pvp[input.dataset.pvpName.toLowerCase()];if(team)team.name=input.value;}));
 app.querySelectorAll('[data-pvp-side][data-pvp-slot]').forEach(sel=>sel.addEventListener('change',()=>{const team=state.pvp[sel.dataset.pvpSide.toLowerCase()];const index=Number(sel.dataset.pvpSlot);const next=sel.value?Number(sel.value):null;const formationSlots=FORMATIONS[team.formationCode].lines.flat();const chosen=next?playerById(next):null;const slot=formationSlots[index];if(chosen&&slot&&!roleFits(chosen,slotPositionCode(slot),slot.code)){toast(isShidou(chosen)?'Shidou só pode atuar como Forward.':'Jogador incompatível com esta posição.');render();return;}const previous=team.slots[index];if(next!==null){const other=team.slots.indexOf(next);if(other>=0&&other!==index)team.slots[other]=previous;}team.slots[index]=next;state.pvp.result=null;render();}));
 const flowA=document.getElementById('pvp-flow-A');if(flowA)flowA.addEventListener('change',()=>{state.pvp.a.flowPlayerId=Number(flowA.value)||null;});
 const flowB=document.getElementById('pvp-flow-B');if(flowB)flowB.addEventListener('change',()=>{state.pvp.b.flowPlayerId=Number(flowB.value)||null;});
}
function refreshLibrary(){
 const el=document.getElementById('library-results');if(!el)return;
 let filtered=applyPlayerFilters(players,state.librarySearch,state.libraryCategory,state.libraryPosition,state.libraryNationality);
 const sorts={id:(a,b)=>a.id-b.id,name:(a,b)=>a.name.localeCompare(b.name,'pt-BR'),ovr:(a,b)=>a.ovr-b.ovr};filtered.sort(sorts[state.librarySort]);if(!state.libraryAsc)filtered.reverse();
 const count=document.getElementById('library-count');if(count)count.textContent=`${filtered.length} / ${TOTAL_PLAYERS} ATLETAS`;
 el.innerHTML=`<div class="player-grid">${filtered.map(p=>playerCard(p,'VER FICHA','player-detail')).join('')}</div>`;
}
function startList(difficulty='sandbox'){state.difficulty='sandbox';state.selected=[];state.canGenerateId=true;state.listSearch='';state.listCategory='Todas';state.listPosition='Todas';state.listNationality='Todas';state.manager=null;state.view='list';render();}
function addListPlayer(id){const p=playerById(id);if(!p)return;if(state.selected.some(x=>x.id===p.id)){toast('Esse jogador já foi selecionado.');return;}if(state.selected.length>=24){toast('O elenco atingiu o limite de 24 jogadores.');return;}state.selected.push(p);render();}
function removeListPlayer(id){state.selected=state.selected.filter(p=>p.id!==Number(id));render();}
function finishDraft(){
  if(!state.selected.length){toast('Selecione pelo menos um jogador primeiro.');return;}
  if(!teamHasKeeper()){state.finalRound=true;prepareDraftRound();render();toast('Falta um goleiro: escolha um na última rodada.');return;}
  state.canGenerateId=true;state.view='manager';render();
}
function chooseManager(index){state.manager=MANAGERS[index]?.name||null;enterBoard();}
function renderManager(){
  return shell(`<main><div class="section-head"><div><h1>ESCOLHA SEU MANAGER</h1><p class="muted">Só pela graça: o Manager não muda nada no time nem nas partidas.</p></div><button class="btn ghost" data-action="choose-manager" data-id="-1">SEGUIR SEM MANAGER</button></div>
  <div class="manager-grid">${MANAGERS.map((m,i)=>`<button class="manager-card" data-action="choose-manager" data-id="${i}"><img src="${managerImg(m)}" alt="" style="object-position:${m.focus||'center top'}"><strong>${escapeHtml(m.name)}</strong></button>`).join('')}</div></main>`);
}
function renderManagerBadge(){
  const m=MANAGERS.find(x=>x.name===state.manager);
  return m?`<section class="card group-panel manager-badge"><img src="${managerImg(m)}" alt="" style="object-position:${m.focus||'center top'}"><div><span class="smalltext">Manager</span><h3>${escapeHtml(m.name)}</h3></div></section>`:'';
}
function finishSelection(){
  if(!teamHasKeeper()){toast('Escolha pelo menos um goleiro para finalizar.');return;}
  enterBoard();
}
function saveTeam(){
 const payload={schema:3,rosterVersion:window.BLUE_LOCK_ROSTER_VERSION||'unknown',savedAt:new Date().toISOString(),teamName:state.teamName,manager:state.manager,formation:state.formation,strategy:state.strategy,slots:state.slots,selectedIds:state.selected.map(p=>p.id)};
 try{localStorage.setItem('blueLockDraft.lastTeam',JSON.stringify(payload));toast('Elenco salvo neste navegador.');}catch(e){toast('Não foi possível salvar neste navegador.');}
}
async function copyTeamText(){
  const slots=FORMATIONS[state.formation].lines.flat();
  const names=state.slots.map((id,i)=>id?`${String(i+1).padStart(2,'0')}. ${slots[i]?slots[i].code:(i<11?'TITULAR':i<18?'RESERVA':'NÃO RELACIONADO')} — ${playerById(id)?.name||'Jogador'}${i<11&&!roleFits(playerById(id),slotPositionCode(slots[i]),slots[i]?.code)?' [FORA DE POSIÇÃO −5 OVR / −3 QI]':''}`:`${String(i+1).padStart(2,'0')}. VAGA VAZIA`);
  const text=`${state.teamName||'MEU TIME'}${state.manager?`\nManager: ${state.manager}`:''}\nFormação: ${FORMATIONS[state.formation].name}\nEstratégia: ${STRATEGIES[state.strategy].name}\n\n${names.slice(0,11).join('\n')}\n\nRESERVAS\n${names.slice(11,18).join('\n')}\n\nNÃO RELACIONADOS\n${names.slice(18,24).join('\n')}\n\nID: ${getIdString()}`;
  try{await navigator.clipboard.writeText(text);toast('Escalação completa copiada em texto.');}
  catch(e){toast('A cópia automática foi bloqueada pelo navegador. Copie o ID no campo acima.');}
}
async function copyId(){
 const error=validateSlots();if(error){toast(error);return;}
 const text=getIdString();
 try{await navigator.clipboard.writeText(text);toast('ID copiado! Compartilhe com seu adversário.');}
 catch(e){const area=document.getElementById('team-id');if(area){area.focus();area.select();toast('Cópia automática bloqueada pelo navegador. Use Ctrl+C.');}}
}
function openPlayerDetail(id){
  state.selectedDetail=Number(id);
  const panel=document.getElementById('player-detail-panel');
  if(panel){panel.innerHTML=renderPlayerDetail(id);return;}
  document.querySelector('.player-modal')?.remove();
  const modal=document.createElement('div');modal.className='modal-backdrop player-modal';
  modal.innerHTML=`<article class="card modal"><div class="modal-header"><span class="eyebrow">FICHA DO JOGADOR</span><button class="modal-close" data-action="close-player-modal" aria-label="Fechar">×</button></div>${renderPlayerDetail(id)}</article>`;
  app.appendChild(modal);
}

app.addEventListener('click',e=>{
 const btn=e.target.closest('[data-action]');if(!btn)return;const action=btn.dataset.action;const id=Number(btn.dataset.id);
 if(action==='home'){state.view='home';render();}
 else if(action==='modes'){state.view='modes';render();}
 else if(action==='manual'){state.view='manual';state.manualSection='overview';render();}
 else if(action==='manual-section'){state.view='manual';state.manualSection=btn.dataset.section||'glossary';render();}
 else if(action==='library'){state.view='library';state.librarySearch='';state.libraryCategory='Todas';state.libraryPosition='Todas';state.libraryNationality='Todas';state.selectedDetail=null;render();}
 else if(action==='choose-difficulty'){state.view='modes';render();}
 else if(action==='start-sandbox'){startList('sandbox');}
 else if(action==='start-draft'){openDraft();}
 else if(action==='start-list'){startList(btn.dataset.difficulty);}
 else if(action==='add-list-player'){addListPlayer(id);}
 else if(action==='remove-list-player'){removeListPlayer(id);}
 else if(action==='pick-draft-player'){
   const p=state.draftOptions.find(x=>x.id===id);if(!p)return;
   if(state.selected.length>=24){toast('O elenco atingiu 24 jogadores.');return;}
   discardDraftOptions();state.selected.push(p);state.round++;
   if(state.finalRound&&teamHasKeeper()){finishDraft();return;}
   prepareDraftRound();render();
 }
 else if(action==='skip-draft'){if(state.skipCount>=3){toast('Você já utilizou os 3 SKIPs deste Draft.');return;}state.skipCount++;discardDraftOptions();state.round++;prepareDraftRound();render();}
 else if(action==='finish-draft'){finishDraft();}
 else if(action==='choose-manager'){chooseManager(id);}
 else if(action==='finish-selection'){finishSelection();}
 else if(action==='auto-arrange'){autoArrange();render();toast('Elenco reorganizado automaticamente por OVR.');}
 else if(action==='copy-id'){copyId();}
 else if(action==='copy-team-text'){copyTeamText();}
 else if(action==='close-player-modal'){document.querySelector('.player-modal')?.remove();}
 else if(action==='save-team'){saveTeam();}
 else if(action==='player-detail'){openPlayerDetail(id);}
 else if(action==='reset-library'){state.libraryNationality='Todas';state.librarySearch='';state.libraryCategory='Todas';state.libraryPosition='Todas';render();}
 else if(action==='pvp'){state.pvp.replay=null;state.pvp.error=null;state.pvp.result=null;state.view='pvp';render();}
 else if(action==='load-pvp-teams'){
   try {
     state.pvp.rawA=document.getElementById('pvp-id-a')?.value?.trim()||'';
     state.pvp.rawB=document.getElementById('pvp-id-b')?.value?.trim()||'';
     state.pvp.a=null;state.pvp.b=null;state.pvp.result=null;
     if(!state.pvp.rawA||!state.pvp.rawB) throw new Error('Cole os dois IDs para carregar os elencos.');
     const decodedA=decodeId(state.pvp.rawA),decodedB=decodeId(state.pvp.rawB);
     const teamA=makePvpTeam(decodedA,'A'),teamB=makePvpTeam(decodedB,'B');
     state.pvp.a=teamA;state.pvp.b=teamB;
     state.pvp.error=null;render();toast('Elencos carregados. Ajuste as escalações e inicie a partida.');
   } catch(err) { state.pvp.error=err.message;render(); }
 }
 else if(action==='start-pvp'||action==='watch-pvp'){
   try {state.pvp.a.name=document.getElementById('pvp-name-A')?.value?.trim()||state.pvp.a.name;state.pvp.b.name=document.getElementById('pvp-name-B')?.value?.trim()||state.pvp.b.name;state.pvp.mode=document.getElementById('pvp-mode')?.value||state.pvp.mode;state.pvp.a.flowPlayerId=Number(document.getElementById('pvp-flow-A')?.value)||state.pvp.a.flowPlayerId;state.pvp.b.flowPlayerId=Number(document.getElementById('pvp-flow-B')?.value)||state.pvp.b.flowPlayerId;state.pvp.error=null;
     if(action==='watch-pvp'){
       const live=createLiveMatch(state.pvp.a,state.pvp.b,state.pvp.mode,state.pvp.a.flowPlayerId,state.pvp.b.flowPlayerId);
       state.pvp.replay={live,controls:['A','B'],done:result=>{state.pvp.result=result;state.pvp.replay=null;render();toast('Partida finalizada! Confira o relatório completo.');}};render();window.scrollTo(0,0);
     }else{state.pvp.result=simulatePvpMatch(state.pvp.a,state.pvp.b,state.pvp.mode,state.pvp.a.flowPlayerId,state.pvp.b.flowPlayerId);state.pvp.replay=null;render();toast('Partida finalizada! Confira o relatório completo.');}}
   catch(err){state.pvp.error=err.message;render();}
 }
 else if(action==='reload-pvp'){try{state.pvp.a=makePvpTeam(decodeId(state.pvp.rawA),'A');state.pvp.b=makePvpTeam(decodeId(state.pvp.rawB),'B');state.pvp.result=null;state.pvp.error=null;render();}catch(err){state.pvp.error=err.message;render();}}
 else if(action==='new-pvp-match'){state.pvp.result=null;state.pvp.error=null;render();}
 else if(action==='save-pvp-result'){
   try{if(!state.pvp.result)throw new Error('Nenhum resultado para salvar.');const old=readPvpHistory();if(!old.some(x=>x.createdAt===state.pvp.result.createdAt))old.unshift(state.pvp.result);localStorage.setItem('blueLockDraft.pvpHistory',JSON.stringify(old.slice(0,10)));state.pvp.showHistory=true;render();toast('Resultado salvo no histórico deste navegador.');}catch(e){toast('Não foi possível salvar o resultado neste navegador.');}
 }
 else if(action==='show-pvp-history'){state.pvp.showHistory=!state.pvp.showHistory;render();}
 else if(action==='open-pvp-history'){
   try{const history=readPvpHistory();const saved=history[Number(btn.dataset.index)];if(!saved)throw new Error('Essa partida não está mais no histórico.');state.pvp.result=saved;state.pvp.showHistory=false;render();}catch(e){toast(e.message);}
 }
});

function boot(){
 try{
  players=Array.isArray(window.BLUE_LOCK_PLAYERS)?window.BLUE_LOCK_PLAYERS:[];
  if(players.length!==TOTAL_PLAYERS)throw new Error(`Banco incompleto: esperado ${TOTAL_PLAYERS} jogadores, encontrado ${players.length}.`);
  const ids=new Set(players.map(p=>p.id));if(ids.size!==TOTAL_PLAYERS||!players.every(p=>p.id>=1&&p.id<=TOTAL_PLAYERS))throw new Error('A numeração fixa dos jogadores contém conflito.');
  if(!players.every(p=>p.attributes&&Object.keys(p.attributes).length===14))throw new Error('A base de atributos atualizados não foi carregada.');
  players.sort((a,b)=>a.id-b.id);
  state.view='home';render();
 }catch(err){app.innerHTML=`<main class="shell"><div class="card card-pad"><h1>ERRO AO CARREGAR O BLD</h1><p class="muted">${escapeHtml(err.message)}</p><p class="smalltext">Confira se o arquivo <code>src/players-data.js</code> foi mantido ao extrair o projeto.</p></div></main>`;console.error(err);}
}
boot();
