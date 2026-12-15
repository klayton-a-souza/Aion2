// Overview uses character attributes and automatic CP targets; legacy plans remain in backups.
function accountCharacterProgress(c){var goal=cpDesiredTarget(c);return {character:c,goal:goal,ilevel:null,combatPower:goal.target===null?null:{target:goal.target}}}
function accountNumber(value){return formatCombatPower(value)}
function accountPortrait(c) {
  const src=characterPortraitSource(c);
  return src ? '<img alt="" src="'+esc(src)+'">' : characterClassIcon(c);
}

function homeProgress({done,total}) {
  if(!total)return '<small>Sem tarefas</small>';
  return '<span class="home-progress"><span class="alt-progress" aria-hidden="true"><i style="width:'+Math.floor(done*100/total)+'%"></i></span>'+done+' / '+total+'</span>';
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
  const daily=individualProgress('daily'),weekly=individualProgress('weekly');
  const rows=characters.map(c=>{
    const goal=cpDesiredTarget(c),main=c.type==='main';
    const percent=goal.target!=null&&c.combatPower!=null ? Math.min(c.combatPower<goal.target?99:100,Math.round(c.combatPower*100/goal.target)) : null;
    return `<tr class="${main?'account-main':'account-alt'}" data-account-character="${esc(c.id)}" data-cp-status="${goal.status}">
      <th scope="row"><a class="account-text-link" href="#characters" data-account-detail="${esc(c.id)}"><span class="alt-avatar" aria-hidden="true">${accountPortrait(c)}</span>
        <div><h3>${esc(c.name)}</h3>${main?'<small class="home-main">Principal</small>':''}</div></a></th>
      <td>${esc(c.className)}</td>
      <td data-account-metric="ilevel"><strong>${accountNumber(c.ilevel)}</strong></td>
      <td data-account-metric="combatPower"><strong>${c.combatPower==null?'—':accountNumber(c.combatPower)}</strong>
        ${percent==null?'':`<div class="account-meter" role="progressbar" aria-label="CP de ${esc(c.name)} em relação ao ideal de ${goal.target}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><span style="width:${percent}%"></span></div>`}</td>
      <td data-account-metric="target">${goal.target??'—'}</td>
      <td><span class="account-state" title="${esc(cpGapText(goal))}">${esc(goal.label)}</span></td>
      <td>${homeProgress(daily.get(c.id))}</td><td>${homeProgress(weekly.get(c.id))}</td></tr>`;
  });
  return `<div class="alt-scroll" tabindex="0" role="region" aria-label="Comparar personagens da conta">
    <table><thead><tr><th>Personagem</th><th>Classe</th>
      <th scope="col"><button type="button" data-secondary-sort="ilevel">iLvl <span aria-hidden="true">↕</span></button></th>
      <th scope="col"><button type="button" data-secondary-sort="combatPower">CP <span aria-hidden="true">↕</span></button></th>
      <th>CP ideal</th><th>Situação</th><th>Diárias</th><th>Semanais</th></tr></thead>
    <tbody>${rows.join('')}</tbody></table></div>`;
}

function renderAccountDashboard(){var root=document.getElementById('account-dashboard');if(!root)return;var focusId=root.contains&&root.contains(document.activeElement)?document.activeElement.id:null;
const chars=AION_STATE.data.characters;
root.innerHTML=`
  <section class="account-panel" id="account-routine-overview" aria-labelledby="account-routine-title"></section>
  <section class="account-panel account-events"><h2>Próximos eventos</h2></section>
  <section><div class="home-heading"><h2>Personagens da conta · ${chars.length}</h2>
    <a class="account-text-link" href="#characters">Gerenciar personagens ↗</a></div>
    ${chars.some(c=>c.type==='main')?'':'<p class="account-empty">Principal não definido</p>'}
    ${chars.length ? compactCharacters(chars) : '<p class="account-empty">Cadastre seu primeiro personagem em Personagens.</p>'}
  </section>`;
mountAccountRoutineOverview(document.getElementById('account-routine-overview'));
bindSecondarySort(root,chars);
root.querySelectorAll('[data-account-detail]').forEach(function(a){a.onclick=function(e){e.preventDefault();document.getElementById('roster-search').value='';rosterSelectedCharacterId=a.dataset.accountDetail;cpSelectedCharacterId=rosterSelectedCharacterId;renderApp();navigateTo('characters');var title=document.getElementById('cp-assessment-title');if(title){title.focus();title.scrollIntoView({block:'start'})}}});
if(focusId){var control=document.getElementById(focusId);if(control)control.focus({preventScroll:true})}
}
A2.extensions.register("account-dashboard","renderDashboard",function(previous){return function(){previous();renderAccountDashboard()};});
A2.lifecycle.register("account-dashboard",function(){
  const page=document.getElementById('dashboard-page');
  const overview=document.createElement('div'),details=document.createElement('details');
  overview.id='account-dashboard';
  details.id='account-checklists';
  details.className='account-checklists';
  details.innerHTML='<summary>Atividades recorrentes</summary>';
  details.appendChild(document.getElementById('activities-summary'));
  page.querySelectorAll('.card-grid,.section-heading,.info-panel').forEach(el=>el.hidden=true);
  page.appendChild(details);
  page.appendChild(overview);
  activityVisibility.dashboard={daily:false,weekly:true};
  const progress=individualProgress('daily');
  const first=AION_STATE.data.characters.find(c=>progress.get(c.id).done<progress.get(c.id).total);
  if(first && first.id!==interfaceCharacter()?.id)initialHomeOwner=first.id;
  renderDashboard();
});
