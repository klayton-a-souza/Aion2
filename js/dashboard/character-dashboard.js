function renderCharacterDashboard(){var root=document.getElementById('character-summary');if(root)root.hidden=true;}
let initialHomeOwner=null;
function homeCharacter(){
  return AION_STATE.data.characters.find(c=>c.id===initialHomeOwner)||interfaceCharacter();
}
let homePendingOnly=false;
let homeFrequency='daily';

function homeActivityList(c,f){
  const relevant=currentActivities(f).filter(a=>a.scope==='account'||a.characterId===c?.id);
  const ordered=groupRoutineActivities(relevant);
  function entries(scope){
    const groups=new Map();
    for(const a of ordered){
      if(a.scope!==scope)continue;
      const group=activitySubcategory(a);
      if(!groups.has(group))groups.set(group,[]);
      groups.get(group).push(a);
    }
    return Array.from(groups,([group,items])=>{
      const pending=items.filter(a=>!activityDone(a));
      const shown=homePendingOnly?pending:items;
      if(!shown.length)return '';
      const key=['home',f,scope,scope==='character'?c.id:'',group].join(':');
      return `<details class="home-category" data-expansion-id="${esc(key)}">
        <summary><strong>${esc(group)}</strong>
          <span>${items.length-pending.length} / ${items.length}<span class="visually-hidden"> concluídas</span></span>
        </summary>
        ${shown.map(a=>activityEntryHtml(a,'home')).join('')}
      </details>`;
    }).join('');
  }
  const personal=entries('character'),shared=entries('account');
  const empty=homePendingOnly&&relevant.some(a=>a.scope==='character')?'Nenhuma pendência individual.':'Sem atividades individuais nesta frequência.';
  return `<div id="dashboard-activity-list-${f}"${activityVisibility.dashboard[f]?' hidden':''}>
    ${c?personal||'<p class="home-empty">'+empty+'</p>':''}
    ${shared?'<h4 class="home-shared">Conta compartilhada</h4>'+shared:''}
    ${!c&&!shared?'<p class="home-empty">Nenhuma tarefa para esta seleção.</p>':''}
  </div>`;
}

function dashboardActivityHtml(c){
  const chars=AION_STATE.data.characters;
  const progress=individualProgress(homeFrequency);
  const current=chars.indexOf(c);
  const next=chars.slice(current+1).concat(chars.slice(0,current)).find(x=>{
    const s=progress.get(x.id);
    return s.done<s.total;
  });
  const choices=chars.map(x=>{
    const {done,total}=progress.get(x.id);
    return `<button type="button" class="home-choice" id="home-pick-${esc(x.id)}" data-home-pick="${esc(x.id)}" aria-pressed="${x===c}">
      <span class="alt-avatar" aria-hidden="true">${accountPortrait(x)}</span>
      <span>${esc(x.name)}<small>${total?done+' / '+total+(done===total?' ✓':''):'Sem tarefas'}</small></span>
    </button>`;
  }).join('');
  const frequencies=['daily','weekly'];
  const tabs=frequencies.map(f=>`<button type="button" class="button button-ghost" id="dashboard-activity-toggle-${f}"
      aria-controls="dashboard-activity-list-${f}" aria-expanded="${!activityVisibility.dashboard[f]}">${f==='daily'?'Diárias':'Semanais'} <small>· ${activityStats(f).percent}% da conta</small></button>`).join('');
  return `<div class="home-tools">
    <div class="home-periods">${tabs}</div>
    <label><input id="home-pending" type="checkbox" ${homePendingOnly?'checked':''}> Só pendentes</label>
    <button type="button" class="button button-ghost" id="account-show-routine">Ver progresso da conta</button>
  </div>
  <div class="home-workspace">
    <div class="home-choices" role="group" aria-label="Selecionar personagem">${choices||'<a class="account-text-link" href="#characters">Cadastrar personagem ↗</a>'}</div>
    <div class="home-tasks">
      <div class="home-selected"><h3>${c?esc(c.name):'Atividades da conta'}</h3>${c?homeProgress(progress.get(c.id)):''}</div>
      ${frequencies.map(f=>homeActivityList(c,f)).join('')}
      ${next?`<button id="home-next" type="button" class="home-next" data-home-pick="${esc(next.id)}">Próximo com pendências · ${esc(next.name)} →</button>`:''}
    </div>
  </div>
  <div class="plan-toolbar"><button type="button" id="dashboard-open-activities">Acessar Atividades</button><button type="button" id="dashboard-open-catalog">Adicionar do catálogo</button></div>`;
}

function bindHomeTasks(root){
  root.querySelectorAll('[data-home-pick]').forEach(button=>{
    button.onclick=()=>{initialHomeOwner=null;selectInterfaceCharacter(button.dataset.homePick)};
  });
  const pending=document.getElementById('home-pending');
  pending.onchange=()=>{homePendingOnly=pending.checked;renderDashboard()};
  document.getElementById('account-show-routine').onclick=()=>{
    document.getElementById('account-routine-title').focus({preventScroll:true});
    document.getElementById('account-routine-overview').scrollIntoView({block:'start'});
  };
  for(const f of ['daily','weekly']){
    document.getElementById('dashboard-activity-toggle-'+f).onclick=()=>{
      if(homeFrequency===f&&!activityVisibility.dashboard[f])return;
      homeFrequency=f;
      activityVisibility.dashboard={daily:f!=='daily',weekly:f!=='weekly'};
      renderDashboard();
    };
  }
}
// These regions are replaced on updates. Restore the same logical control so
// keyboard users can continue through the checklist after changing an item.
function rememberDashboardFocus(){
  var focused=document.activeElement;
  if(!focused||!focused.closest||!focused.closest('#character-summary,#progress-summary,#activities-summary'))return null;
  if(focused.id)return {id:focused.id};
  if(focused.tagName==='SUMMARY'&&focused.parentElement.dataset.expansionId)return {attribute:'data-expansion-id',value:focused.parentElement.dataset.expansionId,summary:true};
  if(focused.dataset.dashboardObjective)return {attribute:'data-dashboard-objective',value:focused.dataset.dashboardObjective};
  if(focused.dataset.dashboardActivity)return {attribute:'data-dashboard-activity',value:focused.dataset.dashboardActivity};
  return null;
}
function restoreDashboardFocus(target){
  if(!target)return;
  // A newly opened dialog owns focus until it closes.
  if(document.querySelector('.modal-backdrop:not([hidden])'))return;
  var control=target.id?document.getElementById(target.id):Array.from(document.querySelectorAll('['+target.attribute+']')).find(function(input){return input.getAttribute(target.attribute)===target.value});
  if(!control&&target.id==='dashboard-next-objective')control=document.getElementById('dashboard-next-status');
  if(control&&target.summary)control=control.querySelector('summary');
  if(control&&!control.disabled&&control.getClientRects().length)control.focus({preventScroll:true});
}
function renderDashboard(){
 var root=document.getElementById('activities-summary');if(!root)return;
 var focus=rememberDashboardFocus(),c=homeCharacter();renderCharacterDashboard();
 var legacy=document.getElementById('progress-summary');if(legacy){legacy.hidden=true;legacy.innerHTML=""}
 const pickerScroll=root.querySelector?.('.home-choices')?.scrollTop||0;
 rememberSectionExpansion('home-tasks',root);
 root.innerHTML=dashboardActivityHtml(c);
 restoreSectionExpansion('home-tasks',root);
 const picker=root.querySelector?.('.home-choices');
 if(picker){
   picker.scrollTop=pickerScroll;
   const active=picker.querySelector('[aria-pressed=true]');
   if(active && (active.offsetTop<picker.scrollTop || active.offsetTop+active.offsetHeight>picker.scrollTop+picker.clientHeight))
     picker.scrollTop=active.offsetTop;
 }
 var activities=document.getElementById('dashboard-open-activities');if(activities)activities.onclick=function(){activityFilters.character=c?.id||'';activityMatrixView.owner=c?.id||null;activityMatrixView.mode=homeFrequency;showActivities();renderActivities()};
 var catalog=document.getElementById('dashboard-open-catalog');if(catalog)catalog.onclick=()=>openCatalog(c?.id||'');
 bindActivityProgress(root);
 bindHomeTasks(root);root.querySelectorAll('[data-dashboard-activity]').forEach(function(input){input.onchange=function(){activityMutation(function(){toggleActivity(input.dataset.dashboardActivity,input.checked)})}});restoreDashboardFocus(focus);
}
A2.extensions.register("dashboard","renderApp",function(dashboardPreviousRender){return function(){var focus=rememberDashboardFocus();rememberSectionExpansion('character-dashboard',document.getElementById('character-summary'));if(AION_STATE.data&&syncActiveCharacter())saveState();dashboardPreviousRender();renderDashboard();restoreDashboardFocus(focus)};});
A2.lifecycle.register("dashboard",renderDashboard);
