const activityMatrixView = {mode:'daily', status:'all', owner:null};
let activityMatrixMounted = false;

function matrixMatches(activity) {
  return activityMatrixView.status === 'all' || activityDone(activity) === (activityMatrixView.status === 'done');
}

function matrixEntries(activities) {
  const groups = new Map();
  for (const activity of activities) {
    const key = activityRoutineKey(activity);
    if (!groups.has(key)) groups.set(key, {name:activity.name, owners:new Map(), matches:false});
    const row = groups.get(key);
    if (!row.owners.has(activity.characterId)) row.owners.set(activity.characterId, []);
    row.owners.get(activity.characterId).push(activity);
    if (matrixMatches(activity)) row.matches = true;
  }
  return Array.from(groups.values()).filter(row => row.matches);
}

function matrixTable(activities, characters) {
  const rows = matrixEntries(activities);
  if (!rows.length) return '<p class="account-empty">Nenhuma atividade de personagem para esta seleção.</p>';
  function cell(entries) {
    if (!entries) return '<td class="matrix-empty">Sem vínculo</td>';
    const matches = entries.filter(matrixMatches);
    return matches.length ? '<td>' + matches.map(a => activityProgressControl(a,'matrix')).join('') + '</td>'
      : '<td class="matrix-empty">Fora do filtro</td>';
  }
  const headers = characters.map(c => `<th scope="col">${esc(c.name)}</th>`).join('');
  const body = rows.map(row => `<tr><th scope="row">${esc(row.name)}</th>${characters.map(c => cell(row.owners.get(c.id))).join('')}</tr>`).join('');
  return `<div class="matrix-scroll" role="region" tabindex="0" aria-label="Matriz de atividades por personagem">
    <table aria-label="Progresso por personagem"><thead><tr><th scope="col">Atividade</th>${headers}</tr></thead>
    <tbody>${body}</tbody></table></div>`;
}

function matrixActivities() {
  return currentActivities(activityMatrixView.mode);
}
function matrixMinutes(activities) {
  return activities.filter(a => a.tracking === 'minutes').reduce((sum,a) => sum + activityValue(a),0);
}
function matrixOwners(characters) {
  const stats = individualProgress(activityMatrixView.mode);
  const button = (id, name, label) => `<button type="button" class="button button-ghost" id="matrix-owner-${esc(id)}"
    data-matrix-owner="${esc(id)}" aria-pressed="${activityMatrixView.owner === (id || null)}">
    <strong>${esc(name)}</strong><small>${label}</small></button>`;
  return '<div class="matrix-owners" role="group" aria-label="Filtrar por personagem">' +
    button('', 'Todos', 'Ver matriz') + characters.map(c => {
      const {done,total} = stats.get(c.id);
      return button(c.id,c.name,total ? done+' / '+total+' · '+Math.floor(done*100/total)+'%' : 'Sem atividades');
    }).join('') + '</div>';
}

function activityMatrixHtml() {
  const characters = AION_STATE.data.characters;
  const activities = matrixActivities();
  const individual = activities.filter(a => a.scope === 'character');
  const selected = characters.find(c => c.id === activityMatrixView.owner);
  if (!selected) activityMatrixView.owner = null;
  const visible = individual.filter(matrixMatches);
  const ids = new Set(visible.map(a => a.characterId));
  const columns = activityMatrixView.status !== 'pending' ? characters : characters.filter(c => ids.has(c.id));
  const personal = selected && visible.filter(a => a.characterId === selected.id);
  const shared = activities.filter(a => a.scope === 'account' && matrixMatches(a));
  const done = activities.filter(activityDone).length;
  const sharedRows = shared.map(a => `<li><strong>${esc(a.name)}</strong>${activityProgressControl(a,'matrix')}</li>`).join('');
  return `<section class="plan-panel matrix-panel" aria-labelledby="matrix-heading">
    <header class="matrix-heading"><div><p class="eyebrow">PROGRESSO DA CONTA</p>
      <h2 id="matrix-heading">Atividades ${activityMatrixView.mode === 'daily' ? 'diárias' : 'semanais'}</h2></div>
      <label>Estado<select id="matrix-status"><option value="all">Todas</option><option value="pending">Pendentes</option><option value="done">Concluídas</option></select></label></header>
    <p class="matrix-stats"><strong>${done} de ${activities.length}</strong> concluídas · ${activities.length-done} pendentes · <span id="matrix-minutes">${matrixMinutes(activities)}</span> min registrados</p>
    <h3>${selected ? esc(selected.name) : "Por personagem"}</h3>${matrixOwners(characters)}
    ${!selected ? matrixTable(individual,columns) : personal.length
      ? '<ul class="matrix-shared">'+personal.map(a => '<li><strong>'+esc(a.name)+'</strong>'+activityProgressControl(a,'matrix')+'</li>').join('')+'</ul>'
      : '<p class="account-empty">Nenhuma atividade para este personagem e filtro.</p>'}
    </section><section class="plan-panel matrix-panel"><h3>Conta compartilhada</h3>
    ${shared.length ? '<ul class="matrix-shared">'+sharedRows+'</ul>' : '<p class="account-empty">Nenhuma atividade da conta para esta seleção.</p>'}</section>`;
}

A2.extensions.register('activity-matrix','renderActivities',renderManagement => function() {
  if (!activityMatrixMounted) return renderManagement();
  const page = document.getElementById('activities-page');
  const focus = panelFocusToken(page);
  const ownerScroll = page.querySelector('.matrix-owners')?.scrollTop || 0;
  const scroll = page.querySelector('.matrix-scroll')?.scrollLeft || 0;
  if (activityMatrixView.mode === 'manage') {
    renderManagement();
  } else {
    page.innerHTML = activityMatrixHtml();
    const filter = page.querySelector('#matrix-status');
    filter.value = activityMatrixView.status;
    filter.onchange = () => { activityMatrixView.status = filter.value; renderActivities(); };
    page.querySelectorAll('[data-matrix-owner]').forEach(button => {
      button.onclick = () => {
        activityMatrixView.owner = button.dataset.matrixOwner || null;
        renderActivities();
      };
    });
    page.querySelector('.matrix-owners').scrollTop = ownerScroll;
    bindActivityProgress(page);
    const scroller = page.querySelector('.matrix-scroll');
    if (scroller) scroller.scrollLeft = scroll;
  }
  const modes = [['daily','Diárias'],['weekly','Semanais'],['manage','Gerenciar']];
  const buttons = modes.map(([key,label]) =>
    `<button type="button" class="button button-ghost" id="activity-mode-${key}" data-activity-mode="${key}" aria-pressed="${activityMatrixView.mode === key}">${label}</button>`
  ).join('');
  page.insertAdjacentHTML('afterbegin', `<div class="activity-modes" role="group" aria-label="Visualização das atividades">${buttons}</div>`);
  page.querySelectorAll('[data-activity-mode]').forEach(button => {
    button.onclick = () => {
      activityMatrixView.mode = button.dataset.activityMode;
      renderActivities();
      document.getElementById(button.id).focus({preventScroll:true});
    };
  });
  if (focus?.id && !document.getElementById(focus.id) && activityMatrixView.mode !== 'manage') {
    page.querySelector('#matrix-status').focus({preventScroll:true});
  } else {
    restorePanelFocus(page,focus);
  }
});

A2.lifecycle.register('activity-matrix', () => {
  activityMatrixMounted = true;
  renderActivities();
});
