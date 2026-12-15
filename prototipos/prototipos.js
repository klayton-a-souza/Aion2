// Demonstração isolada. Os dados só existem enquanto a página estiver aberta.
const themes = {'dark-fantasy':'Dark Fantasy','modern-dashboard':'Modern Dashboard','obsidian-gold':'Obsidian Gold'};
const pages = ['Visão geral','Personagens','Atividades','Eventos'];
const characters = [
  ['L0rdFuria','Assassino',2768,188.50,190,'assassin','l0rdfuria'],
  ['WarriorL0rd','Templário',2219,114.60,140,'templar','warriorl0rd'],
  ['LadyFuria','Clériga',2540,120.53,170,'cleric','ladyfuria'],
  ['MästerFuria','Feiticeiro',2533,120.87,170,'sorcerer','masterfuria'],
  ['LadyKan','Espiritualista',1717,83.65,95,'spiritmaster'],
  ['LadyYelan','Arqueira',298,22.49,null,'ranger'],
  ['LadyErza','Gladiador',11,6.69,null,'gladiator'],
  ['LadyMaki','Encantador',3,6.15,null,'chanter']
].map(([name,job,level,cp,goal,icon,photo],id)=>({name,job,level,cp,goal,icon,id,
  src:photo ? '../assets/images/'+photo+'.png' : '../assets/icons/classes/'+icon+'.svg',photo}));
initializeAnalysis(characters);
const events = [['18:00','Festival de Shugo','18:20'],['19:30','Abismo','20:00'],['21:00','Arena','21:30']];
const routines = [
  [['Expedição',0,1,2,3,4],['Missão diária',0,1,2,4],['Abismo',0],['Recompensa de presença',8]],
  [['Raide do Santuário',0,1,2,3],['Arena',0,1,4],['Recompensa semanal',8]]
];
const done = new Set(['0-0-0','0-0-1','0-0-3','0-1-0','0-1-2','0-2-0','1-0-0','1-1-1','1-2-8']);
const periods = ['Diárias','Semanais'];
const paths = [
'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
'M15 21v-2a6 6 0 0 0-12 0v2 M9 10a4 4 0 1 0 0-8 4 4 0 1 0 0 8 M16 4q6 3 0 6 M17 14q5 1 5 7',
'M3 6l2 2 4-5 M12 6h9 M3 16l2 2 4-5 M12 16h9',
'M3 5h18v16H3z M3 10h18 M8 3v4 M16 3v4 M8 15h2 M14 15h2'];
const icon = i=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[i]}"/></svg>`;
const avatar = c=>`<img alt="" class="avatar ${c.photo?'':'symbol'}" src="${c.src}">`;
const fmt = n=>n.toLocaleString('pt-BR');
const decimal = n=>n==null?'—':n.toLocaleString('pt-BR',{minimumFractionDigits:2});
const bar = pct=>`<span class="bar"><i style="width:${pct}%"></i></span>`;
let theme=document.body.dataset.theme, page=0, selected=0, period=0, owner=-1, pending=false, sort='', direction=-1, search='';
const app=document.getElementById('app');
const demo=window.routineDemo;
function stats(f,id=-1){
  const keys=routines[f].flatMap((row,r)=>row.slice(1).filter(x=>id<0||id===x).map(x=>[f,r,x].join('-')));
  const total=keys.length, count=keys.filter(k=>done.has(k)).length;
  return {total,count,pct:total?Math.round(count*100/total):0};
}
function progress(f,id){
  const {total,count,pct}=stats(f,id);
  return total?`<span class="progress ${count===total?'complete':''}">${bar(pct)}${count} / ${total}</span>`:'<small>Sem tarefas</small>';
}
function hero(c){
  const pct=c.goal && c.cp!=null ? Math.min(100,Math.floor(c.cp*100/c.goal)) : null;
  return `<section class="hero panel ${c.photo?'':'emblem'}">
    <img alt="" src="${c.src}">
    <div><small class="tag">${c.id?'Secundário':'Principal'} · ${c.job}</small>
    <h2>${c.name}</h2>
    <div class="metrics"><div><small>iLvl</small><strong>${fmt(c.level)}</strong></div>
    <div><small>Poder de combate</small><strong>${decimal(c.cp)}</strong></div></div>
    ${pct!==null?bar(pct)+`<small>${pct}% do CP ideal · Meta ${c.goal}</small>`:c.goal?'<small>Informe o CP · Meta '+c.goal+'</small>':'<small>Sem meta de CP</small>'}
    ${page===0?`<button class="link" data-char="${c.id}">Ver ficha →</button>`:'<div class="analysis-actions"><button class="link" id="jump-analysis">Ver análise ↓</button><button class="link" id="edit-attributes">Editar iLvl e CP</button></div>'}</div></section>`;
}
function routine(f){
  const {total,count,pct}=stats(f);
  return `<button class="panel cycle" data-cycle="${f}"><span class="ring" style="--pct:${pct}%"><b>${pct}%</b></span>
    <span><small>${periods[f]}</small><strong>${count} <small>/ ${total}</small></strong></span><span class="arrow">↗</span></button>`;
}
function agenda(){
  return `<section class="panel agenda"><div class="row"><h2>${page===3?'Agenda de hoje':'Próximos eventos'}</h2>
    ${page===3?'': '<button class="link" data-page="3">Ver todos →</button>'}</div>
    ${events.map(([time,name,end])=>`<div class="event"><time>${time}</time><b>${name}</b>${page===3?'<small>Até '+end+'</small>':''}</div>`).join('')}</section>`;
}
function table(modern){
  const header=(key,title)=>`<th ${sort===key?'aria-sort="'+(direction<0?'descending':'ascending')+'"':''}><button data-sort="${key}">${title} ${sort===key?(direction<0?'↓':'↑'):'↕'}</button></th>`;
  const list=characters.slice(modern?0:1);
  if(sort)list.sort((a,b)=>a[sort]==null||b[sort]==null ? Number(a[sort]==null)-Number(b[sort]==null) : direction*(a[sort]-b[sort]));
  return `<section class="panel roster"><div class="row"><h2>${modern?'Personagens':'Personagens secundários'} <small>· ${list.length}</small></h2><button class="link" data-page="1">Ver elenco →</button></div>
    <div class="scroll"><table><thead><tr><th>Personagem</th><th>Classe</th>${header('level','iLvl')}${header('cp','CP')}<th>CP ideal</th><th>Diárias</th>${modern?'<th>Semanais</th>':''}</tr></thead>
    <tbody>${list.map(c=>`<tr><th><button data-char="${c.id}">${avatar(c)}${c.name}${c.id?'':demo?'<small class="main-label">Principal</small>':' ✦'}</button></th>
    <td>${c.job}</td><td>${fmt(c.level)}</td><td>${decimal(c.cp)}</td><td>${c.goal||'—'}</td>
    <td>${progress(0,c.id)}</td>${modern?'<td>'+progress(1,c.id)+'</td>':''}</tr>`).join('')}</tbody></table></div></section>`;
}
function home(){
  if(demo)return demo.home();
  const cycles=routine(0)+routine(1);
  if(theme==='modern-dashboard')return `<div class="kpis"><button class="panel metric" data-page="1">${icon(1)}<span><small>Personagens</small><strong>8</strong></span></button>${cycles}<button class="panel metric" data-page="3">${icon(3)}<span><small>Festival de Shugo</small><strong>18:00</strong></span></button></div>${table(true)}${agenda()}`;
  if(theme==='dark-fantasy')return hero(characters[0])+'<div class="fantasyRow"><div class="cycles">'+cycles+'</div>'+agenda()+'</div>'+table(false);
  return '<div class="overview">'+hero(characters[0])+'<div class="side"><div class="cycles">'+cycles+'</div>'+agenda()+'</div></div>'+table(false);
}
function detail(){
  const c=characters[selected];
  return `<div class="detail"><section class="panel list"><input type="search" aria-label="Buscar personagem" placeholder="Buscar nome ou classe">
    <div class="choices">${characters.map(x=>`<button data-char="${x.id}" aria-pressed="${x===c}">${avatar(x)}<span>${x.name}<small>${x.job}</small></span></button>`).join('')}<p hidden>Sem resultados</p></div></section>
    <div class="side">${hero(c)}<section class="panel personal"><h2>Rotina de ${c.name}</h2>
    ${periods.map((name,f)=>`<button class="row" data-cycle="${f}" data-for="${selected}">${name}${progress(f,c.id)} →</button>`).join('')}</section></div></div><section id="cp-assessment" aria-labelledby="cp-assessment-title"></section>`;
}
function activities(){
  const rows=routines[period];
  const matches=(r,id)=>rows[r].includes(id)&&(!pending||!done.has([period,r,id].join('-')));
  const cols=characters.filter(c=>owner>=0?owner===c.id:rows.some((_,r)=>matches(r,c.id)));
  function check(r,id){
    const k=[period,r,id].join('-');
    return matches(r,id)?`<button class="check" data-task="${k}" aria-pressed="${done.has(k)}" aria-label="${rows[r][0]} · ${characters[id]?.name||'Conta'}">${done.has(k)?'✓':'○'}</button>`:'—';
  }
  const body=rows.map(([name],r)=>cols.some(c=>matches(r,c.id))?`<tr><th>${name}</th>${cols.map(c=>'<td>'+check(r,c.id)+'</td>').join('')}</tr>`:'').join('');
  const shared=rows.map(([name],r)=>matches(r,8)?`<div class="row">${name}${check(r,8)}</div>`:'').join('');
  return `<div class="row filters"><div>${periods.map((n,f)=>`<button data-period="${f}" aria-pressed="${period===f}">${n}</button>`).join('')}</div>
    <label><input type="checkbox" id="pending" ${pending?'checked':''}> Só pendentes</label></div>
    <section class="panel personal"><div class="row"><h2>Progresso da conta</h2>${progress(period,-1)}</div>
    <div class="owners">${[{id:-1,name:'Todos'},...characters].map(c=>`<button data-owner="${c.id}" aria-pressed="${owner===c.id}">${c.name}</button>`).join('')}</div>
    ${body?`<div class="scroll matrix"><table><thead><tr><th>Atividade</th>${cols.map(c=>'<th>'+c.name+'</th>').join('')}</tr></thead><tbody>${body}</tbody></table></div>`:'<p>Nenhuma tarefa individual para esta seleção.</p>'}</section>
    <section class="panel personal"><h2>Conta compartilhada</h2>${shared||'<p>Tarefas compartilhadas concluídas.</p>'}</section>`;
}
function filterList(){
  const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const input=app.querySelector('input[type=search]');
  input.value=search;
  const update=()=>{
    search=input.value;
    let matches=0;
    app.querySelectorAll('.choices button').forEach(b=>{
      const c=characters[b.dataset.char];
      b.hidden=!normalize(c.name+' '+c.job).includes(normalize(search.trim()));
      if(!b.hidden) matches++;
    });
    app.querySelector('.choices p').hidden=matches>0;
  };
  input.oninput=update;
  update();
}
function render(){
  rememberSectionExpansion("cp-assessment",document.getElementById("cp-assessment"));
  document.body.dataset.theme=theme;
  document.title=(demo?'Rotinas da conta':themes[theme])+' · '+pages[page];
  app.innerHTML=`<header><span>PROTÓTIPOS <small>· Dados de exemplo</small></span>
    <div>${demo?demo.options():Object.entries(themes).map(([k,n])=>`<button data-theme="${k}" aria-pressed="${theme===k}">${n}</button>`).join('')}</div>
    <button data-reset>Reiniciar</button></header>
    <div class="shell"><aside><div class="brand"><svg viewBox="0 0 44 44" aria-hidden="true"><path d="M22 2L40 33 22 26 4 33Z M22 2v24 M14 32l8 9 8-9 M3 17l5 2 M41 17l-5 2"/></svg>AION <b>2</b></div>
    <nav>${pages.map((p,i)=>`<button data-page="${i}" ${i===page?'aria-current="page"':''}>${icon(i)}${p}</button>`).join('')}</nav>
    <button class="profile" data-char="0">${avatar(characters[0])}<span>L0rdFuria<small>Principal</small></span></button></aside>
    <main><div class="row title"><h1>${page===0&&demo?'Atividades recorrentes':pages[page]}</h1>${page===0?demo?demo.filters():'<button class="primary" data-cycle="0">Abrir diárias →</button>':'<button class="link" data-page="0">← Visão geral</button>'}</div>
    ${[home,detail,activities,agenda][page]()}</main></div>`;
  if(page===1){filterList();mountAnalysis(selected);}
}
app.onclick=e=>{
  const button=e.target.closest('button');
  if(!button||button.closest('#cp-assessment,.analysis-actions'))return;
  const d=button.dataset, old=page;
  const scrolls=Array.from(app.querySelectorAll('.scroll'),area=>area.scrollLeft);
  if('reset' in d)return location.reload();
  if(d.theme)theme=d.theme;
  if(demo)demo.handle(d);
  if('page' in d){
    page=+d.page;
    if(page===2&&old!==2){owner=-1;pending=false;}
    if(page===1&&old!==1)search='';
  }
  if('char' in d){page=1;selected=+d.char;if(old!==1||button.matches('.profile'))search='';}
  if('cycle' in d){page=2;period=+d.cycle;owner=+(d.for??-1);pending=false;}
  if('period' in d)period=+d.period;
  if('owner' in d)owner=+d.owner;
  if(d.task)done.has(d.task)?done.delete(d.task):done.add(d.task);
  if(d.sort){direction=sort===d.sort?-direction:-1;sort=d.sort;}
  render();
  if(page!==old||d.theme||d.layout)window.scrollTo(0,0);
  if(page===old){
    if(!d.theme&&!d.layout)app.querySelectorAll('.scroll').forEach((area,i)=>area.scrollLeft=scrolls[i]||0);
    const key=Object.keys(d)[0];
    const target=app.querySelector((key==='char'?'.choices ':'')+'button[data-'+key+'="'+d[key]+'"]')||app.querySelector('#pending');
    if(key==='char')target?.scrollIntoView({block:'nearest',inline:'nearest'});
    target?.focus({preventScroll:true});
  }
};
app.onchange=e=>{
  if(e.target.id==='pending'){pending=e.target.checked;render();app.querySelector('#pending').focus({preventScroll:true});}
};
render();
