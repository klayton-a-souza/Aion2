// Presentation order only: retain the saved order inside each scope.
function characterActivitiesFirst(items){return items.filter(function(a){return a.scope==='character'}).concat(items.filter(function(a){return a.scope==='account'}))}
var activityVisibility={dashboard:{daily:true,weekly:true},management:{daily:true,weekly:true}};
function activityVisibilityButton(context,frequency){var collapsed=activityVisibility[context][frequency],id=context+'-activity-list-'+frequency;return '<button type="button" class="button button-ghost" id="'+context+'-activity-toggle-'+frequency+'" aria-controls="'+id+'" aria-expanded="'+(!collapsed)+'">'+(collapsed?'Exibir atividades':'Ocultar atividades')+'</button>'}
function bindActivityVisibility(context){['daily','weekly'].forEach(function(f){var button=document.getElementById(context+'-activity-toggle-'+f);if(button)button.onclick=function(){activityVisibility[context][f]=!activityVisibility[context][f];if(context==='dashboard')renderDashboard();else renderActivities()}})}
function routineOwners(){
  var owners=AION_STATE.data.characters.slice();
  AION_STATE.data.activities.forEach(function(a){
    if(a.scope==='character'&&!owners.some(function(c){return c.id===a.characterId}))owners.push({id:a.characterId,name:activityOwner(a),removed:true});
  });
  return owners;
}
function routineName(){var c=routineOwners().find(function(c){return c.id===activityFilters.character});return c?c.name:'conta compartilhada'}
function routineAddLabel(){return activityFilters.character?'Adicionar a '+routineName():'Adicionar à conta compartilhada'}
function routineMatches(a){return activityFilters.character?a.scope==='character'&&a.characterId===activityFilters.character:a.scope==='account'}
var activityFilters={character:"",status:"all",frequency:"all"};
A2.extensions.register("activities","showPage",function(previousShowPage){return function(progress){previousShowPage(progress);var page=document.getElementById("activities-page");if(page)page.hidden=true;var nav=document.getElementById("nav-activities");if(nav)nav.classList.remove("is-active")};});
function showActivities(){showPage(false);document.getElementById("dashboard-page").hidden=true;document.getElementById("activities-page").hidden=false;document.getElementById("nav-home").classList.remove("is-active");document.getElementById("nav-activities").classList.add("is-active");document.querySelector(".topbar h1").textContent="Atividades";renderActivities()}
function activityMutation(fn, render) {
  const result = A2.store.transact(fn,{before:syncActivityCycles,after:syncActivityCycles,render});
  if (!result.ok) { showToast(result.error.message,true); return false; }
  if (!render || !result.saved) showToast(result.saved ? 'Atividades atualizadas.' : 'Alteração nesta sessão. Exporte um backup antes de fechar.',!result.saved);
  return true;
}
function activityOwner(a){if(a.scope==="account")return "Conta";var c=AION_STATE.data.characters.find(function(x){return x.id===a.characterId});return c?c.name:(a.characterName||"Personagem")+" (excluído)"}
function activityButton(action,label,id){var names={up:'Mover atividade para cima',down:'Mover atividade para baixo'};return '<button type="button" data-activity-action="'+action+'" data-id="'+esc(id||"")+'"'+(names[action]?' aria-label="'+names[action]+'"':'')+'>'+label+'</button>'}
function activitySubcategory(activity){
  var model=typeof catalogModel==='function'&&catalogModel(activity.catalogId);
  var category=[activity.category,model&&model.category].filter(Boolean).join(' ');
  if(activity.catalogId==='supply-requests'||/\babismo\b/i.test(category))return 'Abismo';
  if(/\bcompras?\b/i.test(category+' '+(model&&model.kind||'')))return 'Compras';
  return 'Outras atividades';
}
function groupRoutineActivities(items){
  return ['Compras','Abismo','Outras atividades'].flatMap(function(group){
    return items.filter(function(a){return activitySubcategory(a)===group});
  });
}
function renderActivities(){var page=document.getElementById("activities-page");if(!page)return;var focus=panelFocusToken(page);
var chars=routineOwners();if(!chars.some(function(c){return c.id===activityFilters.character}))activityFilters.character="";var config=AION_STATE.data.resetSettings;var html='<div class="section-heading"><div><p class="eyebrow">ROTINA E RECOMPENSAS</p><h2>Atividades diárias e semanais</h2></div><div class="plan-toolbar">'+activityButton("new","+ Nova atividade")+activityButton("catalog",esc(routineAddLabel()))+activityButton("settings","Configurar ciclos")+'</div></div><p class="plan-meta">Fuso: '+esc(config.timezone)+' · Diário: '+config.dailyTime+' · Semanal: '+['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'][config.weeklyDay]+' '+config.weeklyTime+' — horários configuráveis, não oficiais.</p><div class="activity-filters"><label>Rotina de<select id="activity-character"><option value="">Conta compartilhada</option>'+chars.map(function(c){return '<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>'}).join('')+'</select></label><label>Estado<select id="activity-status"><option value="all">Todas (inclui inativas)</option><option value="pending">Pendentes</option><option value="done">Concluídas</option></select></label><label>Frequência<select id="activity-frequency"><option value="all">Diárias e semanais</option><option value="daily">Diárias</option><option value="weekly">Semanais</option></select></label></div>';
['daily','weekly'].forEach(function(f){if(activityFilters.frequency!=="all"&&activityFilters.frequency!==f)return;var members=AION_STATE.data.activities.filter(function(a){return a.active&&a.frequency===f&&routineMatches(a)}),done=members.filter(activityDone).length,stats={total:members.length,done:done,pending:members.length-done,percent:members.length?Math.round(done*100/members.length):0},items=AION_STATE.data.activities.filter(function(a){return a.frequency===f&&routineMatches(a)&&(activityFilters.status==="all"||a.active&&(activityFilters.status==="done"?activityDone(a):!activityDone(a)))});items=groupRoutineActivities(items);html+='<section class="plan-panel activity-cycle"><div class="activity-cycle-heading"><h3>'+(f==="daily"?"Diárias":"Semanais")+'</h3>'+activityVisibilityButton('management',f)+'</div>'+progressBar(stats,'atividades')+(stats.total&&stats.pending===0?'<p>Todas as atividades ativas deste ciclo foram concluídas.</p>':'');html+='<div class="activity-list" id="management-activity-list-'+f+'"'+(activityVisibility.management[f]?' hidden':'')+'>';if(!items.length)html+='<p>'+(AION_STATE.data.activities.some(routineMatches)?'Nenhuma atividade para este ciclo e filtro.':'Esta rotina está vazia. Use o catálogo para adicionar atividades.')+'</p>';items.forEach(function(a,index){var group=activitySubcategory(a);if(index===0||activitySubcategory(items[index-1])!==group)html+='<h4 class="activity-scope-heading">'+group+'</h4>';html+='<div class="objective '+(activityDone(a)?'activity-complete':'')+'">'+activityEntryHtml(a,'manage')+'<div class="plan-toolbar">'+activityButton("links","Gerenciar vínculos",a.id)+activityButton("info","Informações",a.id)+activityButton("edit","Editar",a.id)+activityButton("toggle",a.active?"Desativar":"Reativar",a.id)+activityButton("up","↑",a.id)+activityButton("down","↓",a.id)+activityButton("delete","Remover "+(a.scope==="account"?"da conta compartilhada":"de "+esc(activityOwner(a))),a.id)+'</div></div>'});html+='</div></section>'});
page.innerHTML=html;
if(chars.some(function(c){return c.removed&&c.id===activityFilters.character})&&page.querySelectorAll)page.querySelectorAll('[data-activity-action=new],[data-activity-action=catalog]').forEach(function(button){button.disabled=true});
bindActivityVisibility('management');
bindActivityProgress(page);
[['character','activity-character'],['status','activity-status'],['frequency','activity-frequency']].forEach(function(pair){var select=document.getElementById(pair[1]);if(pair[0]==="character"&&activityFilters.character&&!chars.some(function(c){return c.id===activityFilters.character}))activityFilters.character="";select.value=activityFilters[pair[0]];select.onchange=function(){activityFilters[pair[0]]=select.value;if(pair[0]==='character'){activityVisibility.management.daily=false;activityVisibility.management.weekly=false}renderActivities()}});page.querySelectorAll('[data-activity-action]').forEach(function(b){b.onclick=function(){activityAction(b.dataset.activityAction,b.dataset.id)}});page.querySelectorAll('[data-activity-check]').forEach(function(b){b.onchange=function(){activityMutation(function(){toggleActivity(b.dataset.activityCheck,b.checked)})}});restorePanelFocus(page,focus)
}
function activityDialog(activity) {
  const region = document.getElementById('activity-dialog');
  const characters = AION_STATE.data.characters;
  const options = characters.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`);
  if (activity?.characterId && !characters.some(c => c.id === activity.characterId)) {
    options.push(`<option value="${esc(activity.characterId)}">${esc(activityOwner(activity))}</option>`);
  }
  const peers = activity ? AION_STATE.data.activities.filter(a => a.id !== activity.id && sameRoutine(a,activity)) : [];
  region.innerHTML = `<form class="modal plan-editor" role="dialog" aria-modal="true" aria-labelledby="act-title">
    <h2 id="act-title">${activity ? 'Editar' : 'Nova'} atividade</h2>
    <label>Nome<input id="act-name" required maxlength="150" value="${esc(activity?.name)}"></label>
    <label>Descrição<textarea id="act-description" maxlength="2000">${esc(activity?.description)}</textarea></label>
    <div class="form-grid">
      <label>Frequência<select id="act-frequency"><option value="daily">Diária</option><option value="weekly">Semanal</option></select></label>
      <label>Controle de progresso<select id="act-tracking"><option value="check">Conclusão simples</option><option value="count">Contador de execuções</option><option value="minutes">Minutos</option></select></label>
      <label id="act-goal-field"><span id="act-goal-label">Meta</span><input type="number" id="act-goal" min="1" max="${MAX_ACTIVITY_GOAL}" step="1" required></label>
      <label>Escopo<select id="act-scope"><option value="account">Conta compartilhada</option><option value="character">Personagem</option></select></label>
      <label id="act-character-field">Personagem<select id="act-character"><option value="">Selecione</option>${options.join('')}</select></label>
      <label>Categoria opcional<input id="act-category" maxlength="80" value="${esc(activity?.category)}"></label>
    </div>
    ${!activity ? `<fieldset id="act-links" class="routine-link-options"><legend>Personagens vinculados</legend>${characters.map(c =>
      `<label class="checkbox-label"><input type="checkbox" name="act-owner" value="${esc(c.id)}"${c.id === activityFilters.character ? ' checked' : ''}> ${esc(c.name)}</label>`
    ).join('') || '<p>Cadastre um personagem para vincular uma atividade individual.</p>'}</fieldset>` : ''}
    ${peers.length ? '<label class="checkbox-label"><input id="act-apply-links" type="checkbox"> Aplicar frequência, controle e meta também aos demais vínculos desta atividade</label>' : ''}
    <p id="act-context-note" class="plan-meta" hidden></p>
    <p id="act-error" role="alert" class="form-error"></p>
    <div class="modal-actions"><button class="button button-ghost" id="act-cancel" type="button">Cancelar</button><button class="button button-primary">Salvar</button></div>
  </form>`;
  region.hidden = false;
  const field = id => document.getElementById('act-' + id);
  field('frequency').value = activity?.frequency || 'daily';
  field('tracking').value = activity ? trackingType(activity) : 'check';
  field('goal').value = activity ? activityGoal(activity) : 1;
  field('scope').value = activity?.scope || (activityFilters.character ? 'character' : 'account');
  field('character').value = activity ? activity.characterId || '' : activityFilters.character;
  function updateFields() {
    const trial = isAscensionTrial({catalogId:activity?.catalogId, name:field('name').value, frequency:field('frequency').value});
    field('scope').disabled = trial;
    if (trial) field('scope').value = 'account';
    const type = field('tracking').value;
    const shared = field('scope').value === 'account';
    field('character-field').hidden = field('character').disabled = !activity || shared;
    field('character').required = !!activity && !shared;
    if (!activity) field('links').hidden = field('links').disabled = shared;
    field('goal-field').hidden = field('goal').disabled = type === 'check';
    field('goal-label').textContent = type === 'minutes' ? 'Meta em minutos' : 'Meta de execuções';
    const targets = peers.length && field('apply-links').checked ? peers.concat(activity) : [activity];
    const newContext = activity && (field('scope').value !== activity.scope || !shared && field('character').value !== activity.characterId ||
      targets.some(a => field('frequency').value !== a.frequency || type !== trackingType(a)));
    const note = field('context-note');
    note.hidden = !newContext;
    note.textContent = newContext ? 'Os vínculos que mudarem de frequência, controle ou responsável começarão o novo registro em zero.' : '';
  }
  region.querySelector('form').onchange = updateFields;
  field('name').oninput = updateFields;
  updateFields();
  field('name').focus();
  field('cancel').onclick = () => { region.hidden = true; };
  region.querySelector('form').onsubmit = event => {
    event.preventDefault();
    const settings = {frequency:field('frequency').value, tracking:field('tracking').value, goal:Number(field('goal').value)};
    const input = {...settings, name:field('name').value, description:field('description').value,
      scope:field('scope').value, characterId:field('character').value, category:field('category').value};
    const owners = !activity && input.scope === 'character'
      ? Array.from(region.querySelectorAll('[name="act-owner"]:checked'), box => box.value) : [input.characterId];
    if (!input.name.trim() || input.scope === 'character' && (!owners.length || !owners[0])) {
      field('error').textContent = 'Informe nome e personagem quando aplicável.';
      return;
    }
    if (activityMutation(() => {
      const records = owners.map(characterId => saveActivity({...input, characterId}, activity?.id));
      if (records.length > 1) records.forEach(record => { record.routineGroup = records[0].id; });
      if (peers.length && field('apply-links').checked) {
        peers.forEach(peer => saveActivity({...peer, ...settings}, peer.id));
      }
    })) region.hidden = true;
  };
}
function resetDialog(){var c=AION_STATE.data.resetSettings,r=document.getElementById('activity-dialog');r.innerHTML='<form class="modal plan-editor" role="dialog" aria-modal="true" aria-label="Configurar ciclos"><h2>Configurar ciclos</h2><p>Padrões técnicos configuráveis. Consulte os horários de seu servidor e ajuste o fuso.</p><label>Fuso IANA<input id="reset-zone" required value="'+esc(c.timezone)+'"></label><label>Reset diário<input id="reset-daily" type="time" required value="'+c.dailyTime+'"></label><label>Dia semanal<select id="reset-day">'+['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'].map(function(d,i){return '<option value="'+i+'">'+d+'</option>'}).join('')+'</select></label><label>Reset semanal<input id="reset-weekly" type="time" required value="'+c.weeklyTime+'"></label><p id="reset-error" class="form-error" role="alert"></p><div class="modal-actions"><button type="button" class="button button-ghost" id="reset-cancel">Cancelar</button><button class="button button-primary">Salvar configuração</button></div></form>';r.hidden=false;document.getElementById('reset-day').value=c.weeklyDay;document.getElementById('reset-cancel').onclick=function(){r.hidden=true};r.querySelector('form').onsubmit=function(e){e.preventDefault();var config={timezone:document.getElementById('reset-zone').value.trim(),dailyTime:document.getElementById('reset-daily').value,weeklyDay:Number(document.getElementById('reset-day').value),weeklyTime:document.getElementById('reset-weekly').value};try{validateResets(config)}catch(error){document.getElementById('reset-error').textContent=error.message;return}if(JSON.stringify(config)!==JSON.stringify(c)&&!window.confirm('Alterar os resets pode encerrar o ciclo atual e mudar suas pendências. Preservar os registros anteriores e aplicar?'))return;if(activityMutation(function(){AION_STATE.data.resetSettings=config}))r.hidden=true}}
function activityAction(action,id){var a=AION_STATE.data.activities.find(function(x){return x.id===id});if(action==='new')return activityDialog();if(action==='links'&&a)return openRoutineLinks(a);if(action==='settings')return resetDialog();if(!a)return;if(action==='edit')return activityDialog(a);if(action==='delete'&&!window.confirm('Remover “'+a.name+'” da rotina de '+activityOwner(a)+'?'))return;activityMutation(function(){var list=AION_STATE.data.activities,index=list.indexOf(a);if(action==='delete')list.splice(index,1);else if(action==='toggle'){a.active=!a.active;a.updatedAt=new Date().toISOString()}else{var peers=list.filter(function(item){return item.frequency===a.frequency&&item.characterId===a.characterId&&activitySubcategory(item)===activitySubcategory(a)});var neighbor=peers[peers.indexOf(a)+(action==='up'?-1:1)];if(neighbor){var destination=list.indexOf(neighbor);list[index]=neighbor;list[destination]=a}}renumber(list)})}
A2.extensions.register("activities","renderApp",function(activitiesPreviousRender){return function(){if(AION_STATE.data&&syncActivityCycles())saveState();activitiesPreviousRender();renderActivities()};});
A2.lifecycle.register("activities",function(){var main=document.querySelector('.main-content'),page=document.createElement('section');page.id='activities-page';page.hidden=true;main.insertBefore(page,document.querySelector('.page-footer'));document.querySelectorAll('#dashboard-page .feature-card')[1].id='activities-summary';var nav=document.querySelectorAll('.nav-item')[3];nav.id='nav-activities';nav.disabled=false;nav.innerHTML='◷ <span>Atividades</span>';nav.onclick=showActivities;var dialog=document.createElement('div');dialog.id='activity-dialog';dialog.className='modal-backdrop';dialog.hidden=true;document.body.appendChild(dialog);renderApp();function check(){if(syncActivityCycles()){saveState();renderApp()}}setInterval(check,30000);document.addEventListener('visibilitychange',function(){if(!document.hidden)check()});window.addEventListener('focus',check);document.addEventListener('keydown',function(e){if(e.key==='Escape')dialog.hidden=true})});
