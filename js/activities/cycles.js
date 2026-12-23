var DEFAULT_RESETS={timezone:"America/Sao_Paulo",dailyTime:"00:00",weeklyDay:1,weeklyTime:"00:00"};
function validateResets(c){if(!c||typeof c.timezone!=="string"||!c.timezone.trim()||!/^([01]\d|2[0-3]):[0-5]\d$/.test(c.dailyTime)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(c.weeklyTime)||!Number.isInteger(c.weeklyDay)||c.weeklyDay<0||c.weeklyDay>6)throw new Error("Configuração de reset inválida.");try{new Intl.DateTimeFormat("en",{timeZone:c.timezone}).format(new Date())}catch(e){throw new Error("Fuso horário inválido. Use um identificador como America/Sao_Paulo.")}}
function cycleId(frequency,config,now){validateResets(config);var parts=new Intl.DateTimeFormat("en-GB",{timeZone:config.timezone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(now||new Date()),p={};parts.forEach(function(x){p[x.type]=x.value});var civil=Date.UTC(+p.year,+p.month-1,+p.day),clock=p.hour+":"+p.minute,time=frequency==="daily"?config.dailyTime:config.weeklyTime;
  if(frequency==="daily"){if(clock<time)civil-=86400000}else{var distance=(new Date(civil).getUTCDay()-config.weeklyDay+7)%7;if(distance===0&&clock<time)distance=7;civil-=distance*86400000}
  return frequency+"|"+config.timezone+"|"+time+"|"+(frequency==="weekly"?config.weeklyDay+"|":"")+new Date(civil).toISOString().slice(0,10);
}
const MAX_ACTIVITY_GOAL = 9999;

function trackingType(activity) {
  return activity.tracking === undefined ? 'check' : activity.tracking;
}
function activityGoal(activity) {
  return trackingType(activity) === 'check' ? 1 : activity.goal;
}
function validateActivityTracking(activity) {
  const type = trackingType(activity);
  if (!['check', 'count', 'minutes'].includes(type) ||
      (type === 'check' ? activity.goal !== undefined && activity.goal !== 1 :
        !Number.isInteger(activity.goal) || activity.goal < 1 || activity.goal > MAX_ACTIVITY_GOAL)) {
    throw Error('Selecione o controle e uma meta inteira entre 1 e 9999.');
  }
}
function validateTrackedSnapshot(item) {
  validateActivityTracking(item);
  if (trackingType(item) === 'check' && item.value === undefined) return;
  const goal = activityGoal(item);
  if (!Number.isInteger(item.value) || item.value < 0 || item.value > goal || item.done !== (item.value === goal)) {
    throw Error('Progresso de atividade inválido.');
  }
}
function activitySnapshot(a, previous, now) {
  const item = {activityId:a.id, name:a.name, description:a.description, category:a.category,
    scope:a.scope, characterId:a.characterId, characterName:a.characterName, revision:a.revision,
    active:a.active, done:!!previous?.done, completedAt:previous?.completedAt || null};
  if (trackingType(a) !== 'check') {
    item.tracking = a.tracking;
    item.goal = a.goal;
    item.value = Math.min(previous?.value ?? 0, a.goal);
    item.done = item.value === item.goal;
    item.completedAt = item.done ? item.completedAt || (now || new Date()).toISOString() : null;
  }
  return item;
}
function syncActivityCycles(now){var data=AION_STATE.data,changed=false;["daily","weekly"].forEach(function(f){var key=cycleId(f,data.resetSettings,now),current=data.activityCycles[f];if(current&&current.id!==key){data.activityHistory.push(cloneData(current));data.activityCycles[f]=null;current=null;changed=true}var activities=data.activities.filter(function(a){return a.frequency===f});if(!current&&activities.length){var archived=data.activityHistory.findIndex(function(c){return c.id===key});current=archived>=0?data.activityHistory.splice(archived,1)[0]:{id:key,frequency:f,openedAt:(now||new Date()).toISOString(),items:[]};data.activityCycles[f]=current;changed=true}if(current){var items=activities.map(function(a){var old=current.items.find(function(i){return i.activityId===a.id&&i.revision===a.revision}),item=activitySnapshot(a,old,now);return item});if(JSON.stringify(items)!==JSON.stringify(current.items)){current.items=items;changed=true}}});return changed}
function activityCycleItem(activity) {
  const cycle = AION_STATE.data.activityCycles[activity.frequency];
  return cycle?.items.find(item => item.activityId === activity.id && item.revision === activity.revision);
}
function activityValue(activity) {
  const item = activityCycleItem(activity);
  return item?.value ?? Number(!!item?.done);
}
function activityDone(activity) { return !!activityCycleItem(activity)?.done; }
function currentActivities(frequency) {
  const {characters, activities} = AION_STATE.data;
  const ids = new Set(characters.map(c => c.id));
  return activities.filter(a => a.active && a.frequency === frequency &&
    (a.scope === 'account' || ids.has(a.characterId)));
}

function individualProgress(frequency) {
  const result = new Map(AION_STATE.data.characters.map(c => [c.id, {done:0,total:0}]));
  for (const a of currentActivities(frequency)) {
    if (a.scope !== 'character') continue;
    const stats = result.get(a.characterId);
    stats.total++;
    if (activityDone(a)) stats.done++;
  }
  return result;
}

function copyCharacterRoutine(source, target) {
  const tasks = AION_STATE.data.activities.filter(a =>
    a.active && a.scope === 'character' && a.characterId === source);
  for (const task of tasks) {
    const copy = saveActivity({...task, characterId:target});
    if (task.catalogId) copy.catalogId = task.catalogId;
    else copy.routineGroup = task.routineGroup || task.id;
  }
}

function activityStats(f,character){var items=currentActivities(f).filter(function(a){return (character===undefined||a.scope==="account"||a.characterId===character)}),done=items.filter(activityDone).length;return {total:items.length,done:done,pending:items.length-done,percent:items.length?Math.round(done/items.length*100):0}}
function saveActivity(input, id, now) {
  const data = AION_STATE.data;
  const old = data.activities.find(activity => activity.id === id);
  if (!input.name.trim() || !['daily','weekly'].includes(input.frequency) || !['account','character'].includes(input.scope)) {
    throw Error('Informe nome, frequência e escopo válidos.');
  }
  const owner = data.characters.find(character => character.id === input.characterId);
  if (input.scope === 'character' && !owner && !(old && old.characterId === input.characterId)) throw Error('Selecione um personagem.');
  const stamp = (now || new Date()).toISOString();
  const activity = {
    ...old, id:old?.id || makeId(), name:input.name.trim(), description:input.description || '', category:input.category || '',
    frequency:input.frequency, scope:input.scope, characterId:input.scope === 'account' ? null : input.characterId,
    characterName:input.scope === 'account' ? '' : owner?.name ?? old.characterName,
    position:old?.position ?? data.activities.length, active:old?.active ?? true,
    createdAt:old?.createdAt || stamp, updatedAt:stamp, revision:old?.revision || 1
  };
  const type = input.tracking ?? old?.tracking ?? 'check';
  if (type === 'check') {
    delete activity.tracking;
    delete activity.goal;
  } else {
    activity.tracking = type;
    activity.goal = input.goal ?? old?.goal;
  }
  validateActivityTracking(activity);
  if (isAscensionTrial(activity)) {
    if (data.activities.some(a => a.id !== activity.id && isAscensionTrial(a))) {
      throw Error('O Rito de Ascensão já está cadastrado na conta.');
    }
    Object.assign(activity, {catalogId:'awakening-trial', scope:'account', characterId:null, characterName:''});
  }
  if (old && (old.frequency !== activity.frequency || old.scope !== activity.scope ||
      old.characterId !== activity.characterId || trackingType(old) !== type)) activity.revision++;
  if (old) data.activities[data.activities.indexOf(old)] = activity;
  else data.activities.push(activity);
  syncActivityCycles(now);
  return activity;
}
function setActivityValue(id, value, now) {
  const activity = AION_STATE.data.activities.find(entry => entry.id === id);
  if (!activity?.active) throw Error('Atividade indisponível.');
  const goal = activityGoal(activity);
  if (!Number.isInteger(value) || value < 0 || value > goal) throw Error('Informe um número inteiro de 0 a ' + goal + '.');
  syncActivityCycles(now);
  const item = activityCycleItem(activity);
  if (trackingType(activity) !== 'check') item.value = value;
  item.done = value === goal;
  item.completedAt = item.done ? item.completedAt || (now || new Date()).toISOString() : null;
}
function toggleActivity(id, done, now) {
  const activity = AION_STATE.data.activities.find(entry => entry.id === id);
  if (!activity) throw Error('Atividade indisponível.');
  setActivityValue(id, done ? activityGoal(activity) : 0, now);
}
