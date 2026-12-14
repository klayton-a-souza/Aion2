// Overview uses character attributes and automatic CP targets; legacy plans remain in backups.
function accountCharacterProgress(c){var goal=cpDesiredTarget(c);return {character:c,goal:goal,ilevel:null,combatPower:goal.target===null?null:{target:goal.target}}}
function accountNumber(value){return formatCombatPower(value)}
function accountMetric(v,key,label){var actual=v.character[key],objective=v[key],target=objective?objective.target:null,percent=actual!=null&&target!=null?Math.max(0,Math.min(actual<target?99:100,target===0?100:Math.round(actual/target*100))):null;
  return '<div class="account-metric" data-account-metric="'+key+'"><div class="account-metric-label"><span>'+label+'</span><span>'+(target===null?(key==='ilevel'?'Atributo atual':'Referência indisponível'):'Ideal '+accountNumber(target))+'</span></div><strong>'+accountNumber(actual)+'</strong>'+(percent===null?'<p class="account-no-target">'+(actual==null?'Preencha em Personagens.':'Acompanhe a evolução em Personagens.')+'</p>':'<div class="account-meter" role="progressbar" aria-label="'+esc(label+' de '+v.character.name+' em relação à meta')+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+percent+'" aria-valuetext="'+esc(accountNumber(actual)+' de '+accountNumber(target))+'"><span style="width:'+percent+'%"></span></div><small>'+percent+'% da meta'+(actual>=target?' · Valor atingido':'')+'</small>')+'</div>';
}

function accountPortrait(c) {
  const src=characterPortraitSource(c);
  return src ? '<img alt="" src="'+esc(src)+'">' : characterClassIcon(c);
}

function accountCharacterCard(v) {
  const c=v.character;
  return `<article data-cp-status="${v.goal.status}" class="account-character account-main" data-account-character="${esc(c.id)}">
    <div class="hero-art${c.portraitData?' hero-portrait':''}" aria-hidden="true">${accountPortrait(c)}</div>
    <div class="hero-info">
      <header><div><p class="eyebrow">PERSONAGEM PRINCIPAL · ${esc(c.className)}</p>
        <h3>${esc(c.name)}</h3></div><span class="account-state">${esc(v.goal.label)}</span></header>
      <div class="account-metrics">${accountMetric(v,'ilevel','iLvl')}${accountMetric(v,'combatPower','Poder de Combate')}</div>
      <p class="account-cp-note">${cpGapText(v.goal)}</p>
      <footer><a class="button button-ghost" href="#characters" data-account-detail="${esc(c.id)}">Analisar personagem<span class="visually-hidden"> ${esc(c.name)}</span></a></footer>
    </div>
  </article>`;
}
const accountRoutineView = {frequency: 'daily', pendingOnly: false};

function accountRoutineRows(frequency, pendingOnly) {
  const groups = new Map();
  for (const activity of currentActivities(frequency)) {
    // Linked copies can be renamed individually. Keep each saved label visible.
    const key = activityRoutineKey(activity);
    if (!groups.has(key)) groups.set(key, {name: activity.name, pending: [], done: []});
    const group = groups.get(key);
    const owners = activityDone(activity) ? group.done : group.pending;
    let owner = activityOwner(activity);
    if (trackingType(activity) !== 'check') {
      owner += ` (${activityValue(activity)}/${activity.goal} ${activity.tracking === 'minutes' ? 'min' : 'exec.'})`;
    }
    owners.push(owner);
  }
  return Array.from(groups.values()).filter(group => !pendingOnly || group.pending.length);
}

function accountRoutineRow(group) {
  const total = group.done.length + group.pending.length;
  const pending = group.pending.length
    ? `<span><b class="routine-pending"><span aria-hidden="true">◷</span> Pendente</b> · ${esc(group.pending.join(', '))}</span>` : '';
  const done = group.done.length && !accountRoutineView.pendingOnly
    ? `<span><b class="routine-done"><span aria-hidden="true">✓</span> Concluído</b> · ${esc(group.done.join(', '))}</span>` : '';
  return `<li>
    <div class="routine-row-heading"><strong>${esc(group.name)}</strong><span class="routine-count">${group.done.length}/${total}<span class="visually-hidden"> concluídas</span></span></div>
    <div class="routine-owners">${pending}${done}</div>
  </li>`;
}

function renderAccountRoutineList(panel, stats) {
  const {frequency, pendingOnly} = accountRoutineView;
  const rows = accountRoutineRows(frequency, pendingOnly);
  const empty = stats[frequency].total ? 'Todas as atividades deste ciclo foram concluídas.' : 'Nenhuma atividade ativa nesta frequência.';
  panel.querySelectorAll('[data-routine-frequency]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.routineFrequency === frequency));
  });
  panel.querySelector('h3').textContent = frequency === 'daily' ? 'Atividades diárias' : 'Atividades semanais';
  panel.querySelector('#account-routine-results').innerHTML = rows.length
    ? `<ul>${rows.map(accountRoutineRow).join('')}</ul>` : `<p class="account-empty">${empty}</p>`;
}

function mountAccountRoutineOverview(panel) {
  const stats = {daily: activityStats('daily'), weekly: activityStats('weekly')};
  const completed = stats.daily.done + stats.weekly.done;
  const total = stats.daily.total + stats.weekly.total;
  const characters = AION_STATE.data.characters.length;
  const choices = Object.entries(stats).map(([frequency, cycle]) => {
    const daily = frequency === 'daily';
    return `<button type="button" class="routine-cycle" id="account-routine-${frequency}" data-routine-frequency="${frequency}" aria-controls="account-routine-results">
      <span class="cycle-ring" style="--completed:${cycle.percent}%" aria-hidden="true"><b>${cycle.percent}%</b></span>
      <span class="routine-cycle-name"><span aria-hidden="true">${daily ? '☼' : '▦'}</span> ${daily ? 'Diárias' : 'Semanais'}</span>
      <span class="routine-cycle-count"><strong>${cycle.done}</strong> de ${cycle.total} concluídas</span>
      <span class="account-meter" aria-hidden="true"><span style="width:${cycle.percent}%"></span></span>
    </button>`;
  }).join('');
  panel.innerHTML = `
      <p class="eyebrow">ATIVIDADES RECORRENTES</p>
      <h2 id="account-routine-title" tabindex="-1">Visão geral da conta</h2>
      <p class="routine-totals"><strong>${completed} de ${total}</strong> concluídas nos ciclos atuais · ${characters} ${characters === 1 ? 'personagem' : 'personagens'}</p>
      <div class="routine-cycles" role="group" aria-label="Escolher frequência">${choices}</div>
      <div class="routine-toolbar"><h3></h3><label><input type="checkbox" id="account-routine-pending" ${accountRoutineView.pendingOnly ? 'checked' : ''}> Só pendentes</label></div>
      <div id="account-routine-results" aria-live="polite"></div>`;
  panel.querySelectorAll('[data-routine-frequency]').forEach(button => {
    button.onclick = () => {
      accountRoutineView.frequency = button.dataset.routineFrequency;
      renderAccountRoutineList(panel, stats);
    };
  });
  panel.querySelector('input').onchange = event => {
    accountRoutineView.pendingOnly = event.target.checked;
    renderAccountRoutineList(panel, stats);
  };
  renderAccountRoutineList(panel, stats);
}

const secondarySort = {key:null, ascending:false};

function bindSecondarySort(root, characters) {
  const buttons = root.querySelectorAll('[data-secondary-sort]');
  if (!buttons.length) return;
  const body = root.querySelector('.alt-scroll tbody');
  const rows = new Map(Array.from(body.rows, row => [row.dataset.accountCharacter,row]));
  function applySort() {
    const {key,ascending} = secondarySort;
    buttons.forEach(button => {
      const active = button.dataset.secondarySort === key;
      if (active) button.parentElement.setAttribute('aria-sort', ascending ? 'ascending' : 'descending');
      else button.parentElement.removeAttribute('aria-sort');
      button.querySelector('span').textContent = active ? (ascending ? '↑' : '↓') : '↕';
    });
    const ordered = characters.slice().sort((a,b) => {
      if (a[key] == null || b[key] == null) return Number(a[key] == null) - Number(b[key] == null);
      return ascending ? a[key] - b[key] : b[key] - a[key];
    });
    for (const c of ordered) body.append(rows.get(c.id));
  }
  buttons.forEach(button => {
    button.onclick = () => {
      const key = button.dataset.secondarySort;
      secondarySort.ascending = secondarySort.key === key && !secondarySort.ascending;
      secondarySort.key = key;
      applySort();
    };
  });
  if (secondarySort.key) applySort();
}

function compactCharacters(characters) {
  const daily = individualProgress('daily');
  const rows = characters.map(c => {
    const {done,total} = daily.get(c.id);
    const goal = cpDesiredTarget(c);
    return `<tr class="account-alt" data-account-character="${esc(c.id)}">
      <th scope="row"><a class="account-text-link" href="#characters" data-account-detail="${esc(c.id)}"><span class="alt-avatar" aria-hidden="true">${accountPortrait(c)}</span>${esc(c.name)}</a></th>
      <td>${esc(c.className)}</td>
      <td data-account-metric="ilevel"><strong>${accountNumber(c.ilevel)}</strong></td>
      <td data-account-metric="combatPower"><strong>${c.combatPower == null ? '—' : accountNumber(c.combatPower)}</strong></td>
      <td>${goal.target == null ? '—' : accountNumber(goal.target)}</td>
      <td>${total ? '<span class="alt-progress" aria-hidden="true"><i style="width:'+Math.floor(done*100/total)+'%"></i></span>'+done+' / '+total : 'Sem diárias'}</td></tr>`;
  });
  return `<div class="alt-scroll" tabindex="0" role="region" aria-label="Comparar personagens secundários">
    <table><thead><tr><th>Personagem</th><th>Classe</th>
      <th scope="col"><button type="button" data-secondary-sort="ilevel">iLvl <span aria-hidden="true">↕</span></button></th>
      <th scope="col"><button type="button" data-secondary-sort="combatPower">CP <span aria-hidden="true">↕</span></button></th>
      <th>CP ideal</th><th>Diárias</th></tr></thead>
    <tbody>${rows.join('')}</tbody></table></div>`;
}

function renderAccountDashboard(){var root=document.getElementById('account-dashboard');if(!root)return;var focusId=root.contains&&root.contains(document.activeElement)?document.activeElement.id:null;
var chars=AION_STATE.data.characters,main=chars.find(c=>c.type==='main'),alts=chars.filter(c=>c!==main),active=interfaceCharacter();
root.innerHTML=`
  <div class="account-summary">
    <div class="account-routine-shortcuts">
      <button type="button" class="button button-primary" id="account-quick-activities">Abrir atividades diárias</button>
      <button type="button" class="button button-ghost" id="account-show-routine">Ver progresso da conta</button>
    </div>
    <a class="account-text-link" href="#characters">Gerenciar personagens (${chars.length}) ↗</a>
  </div>
  ${main ? accountCharacterCard(accountCharacterProgress(main)) :
    '<section class="account-panel"><h2>Principal não definido</h2><p>Cadastre um personagem ou defina o principal em Personagens.</p></section>'}
  <div class="account-overview-grid">
    <section class="account-panel" id="account-routine-overview" aria-labelledby="account-routine-title"></section>
    <section class="account-panel account-events"><h2>Próximos eventos</h2></section>
  </div>
  <section><h2 class="account-section-title">Personagens secundários</h2>
    ${alts.length ? compactCharacters(alts) : '<p class="account-empty">Nenhum personagem secundário cadastrado.</p>'}
  </section>
  <section class="account-context">
    <label for="account-character">Personagem ativo das atividades</label>
    <select id="account-character" ${chars.length?'':'disabled'}>
      ${chars.length ? chars.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join('') : '<option>Nenhum personagem cadastrado</option>'}
    </select>
    <button type="button" class="button button-ghost" id="account-open-checklists">Abrir atividades</button>
  </section>`;
mountAccountRoutineOverview(document.getElementById('account-routine-overview'));
bindSecondarySort(root,alts);
const routineShortcut = document.getElementById('account-show-routine');
routineShortcut.onclick = () => {
  document.getElementById('account-routine-title').focus({preventScroll:true});
  document.getElementById('account-routine-overview').scrollIntoView({block:'start'});
};
if(active)document.getElementById('account-character').value=active.id;
document.getElementById('account-character').onchange=function(e){selectInterfaceCharacter(e.target.value)};
root.querySelectorAll('[data-account-detail]').forEach(function(a){a.onclick=function(e){e.preventDefault();document.getElementById('roster-search').value='';rosterSelectedCharacterId=a.dataset.accountDetail;cpSelectedCharacterId=rosterSelectedCharacterId;renderApp();navigateTo('characters');var title=document.getElementById('cp-assessment-title');if(title){title.focus();title.scrollIntoView({block:'start'})}}});
document.getElementById('account-open-checklists').onclick=function(){activityVisibility.dashboard.daily=false;renderDashboard();var panel=document.getElementById('account-checklists');panel.open=true;panel.querySelector('summary').focus();panel.scrollIntoView({block:'start'})};var quick=document.getElementById('account-quick-activities');if(quick)quick.onclick=document.getElementById('account-open-checklists').onclick;if(focusId){var control=document.getElementById(focusId);if(control)control.focus({preventScroll:true})}
}
A2.extensions.register("account-dashboard","renderDashboard",function(previous){return function(){previous();renderAccountDashboard()};});
A2.lifecycle.register("account-dashboard",function(){var page=document.getElementById('dashboard-page'),overview=document.createElement('div'),details=document.createElement('details');overview.id='account-dashboard';details.id='account-checklists';details.className='account-checklists';var summary=document.createElement('summary');summary.textContent='Atividades do personagem ativo';details.appendChild(summary);while(page.firstChild)details.appendChild(page.firstChild);page.appendChild(overview);page.appendChild(details);renderAccountDashboard()});
