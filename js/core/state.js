var AION_STATE={data:null,storageAvailable:false};
function cloneData(value){return JSON.parse(JSON.stringify(value))}
function createInitialState(){var data=cloneData(AION_DEFAULTS);data.updatedAt=new Date().toISOString();return data}
function isValidState(data){try{prepareState(data);return true}catch(e){return false}}
function makeId(){return "char-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,8)}
function prepareState(data){
  if(!data||data.project!=="aion-2"||["1.0.0","1.1.0","1.2.0","1.3.0","1.4.0"].indexOf(data.schemaVersion)<0||!Array.isArray(data.characters)||!Array.isArray(data.activePlans)||!Array.isArray(data.activities)||!data.preferences||typeof data.preferences!=="object")throw new Error("Estrutura ou versão incompatível.");
  var next=cloneData(data),ids=new Set(),numbers=new Set(),active=0,activeScopes=new Set();
  if(next.completedPlans===undefined)next.completedPlans=[];if(next.activityHistory===undefined)next.activityHistory=[];
  if(!Array.isArray(next.completedPlans)||!Array.isArray(next.activityHistory)||next.activePlans.length||next.completedPlans.length)throw new Error("Coleções legadas desconhecidas; dados preservados para conversão.");
  function unique(id){if(typeof id!=="string"||!id||ids.has(id))throw new Error("IDs ausentes ou duplicados.");ids.add(id)}
  next.characters.forEach(function(c){if(!c||typeof c.name!=="string"||!c.name.trim()||typeof c.className!=="string"||!c.className.trim()||!Number.isFinite(c.ilevel)||c.ilevel<0||["main","alt"].indexOf(c.type)<0)throw new Error("Personagem inválido.");unique(c.id);if(c.server===undefined)c.server="";if(c.faction===undefined)c.faction="";if(c.ilevelUpdatedAt===undefined)c.ilevelUpdatedAt=null;if(typeof c.server!=="string"||["","Elyos","Asmodianos"].indexOf(c.faction)<0||c.ilevelUpdatedAt!==null&&!stamp(c.ilevelUpdatedAt))throw new Error("Campos opcionais do personagem inválidos.")});
  if(next.characters.filter(function(c){return c.type==="main"}).length>1)throw new Error("Mais de um personagem principal.");
  if(data.schemaVersion==="1.0.0"||data.schemaVersion==="1.1.0"){
    if(next.activePlans.length||(next.completedPlans||[]).length)throw new Error("Planos legados desconhecidos: preserve o arquivo para conversão.");
    next.plans=[];next.nextPlanNumber=1;
  }
  if(!Array.isArray(next.plans)||!Number.isSafeInteger(next.nextPlanNumber)||next.nextPlanNumber<1)throw new Error("Sequência de planos inválida.");
  function text(v){return typeof v==="string"&&v.trim().length>0}
  function stamp(v){return typeof v==="string"&&Number.isFinite(Date.parse(v))}
  next.plans.forEach(function(p){if(!p)throw new Error("Plano inválido.");if(p.description===undefined)p.description="";if(data.schemaVersion!=="1.4.0"&&p.scope===undefined){p.scope="account";p.characterId=null}if(["account","character"].indexOf(p.scope)<0||p.scope==="account"&&p.characterId!==null||p.scope==="character"&&!text(p.characterId))throw new Error("Escopo do plano inválido.");if(p.characterName===undefined)p.characterName="";if(typeof p.characterName!=="string")throw new Error("Vínculo do plano inválido.");unique(p.id);if(!Number.isSafeInteger(p.number)||p.number<1||numbers.has(p.number)||p.number>=next.nextPlanNumber||!text(p.title)||typeof p.description!=="string"||!stamp(p.createdAt)||["draft","active","completed","cancelled"].indexOf(p.status)<0||!Array.isArray(p.stages))throw new Error("Plano inválido.");numbers.add(p.number);if(p.status==="active"){active++;var context=JSON.stringify([p.scope,p.characterId]);if(activeScopes.has(context))throw new Error("Mais de um plano ativo neste escopo.");activeScopes.add(context)}
    if(p.status!=="draft"&&!stamp(p.startedAt)||["completed","cancelled"].indexOf(p.status)>=0&&!stamp(p.closedAt)||p.status==="draft"&&(p.startedAt!==null||p.closedAt!==null)||p.status==="active"&&p.closedAt!==null)throw new Error("Datas do plano inconsistentes.");
    p.stages.forEach(function(s,i){if(!s)throw new Error("Etapa inválida.");if(s.description===undefined)s.description="";unique(s.id);if(!text(s.title)||typeof s.description!=="string"||s.position!==i||!Array.isArray(s.objectives))throw new Error("Etapa inválida.");s.objectives.forEach(function(o,j){if(!o)throw new Error("Objetivo inválido.");if(o.details===undefined)o.details="";if(typeof o.details!=="string")throw new Error("Descrição detalhada inválida.");unique(o.id);if(!text(o.description)||o.position!==j||typeof o.done!=="boolean"||(o.done?!stamp(o.completedAt):o.completedAt!==null))throw new Error("Objetivo inválido.")})});
    var os=p.stages.reduce(function(all,s){return all.concat(s.objectives)},[]);if(p.status==="completed"&&(!os.length||os.some(function(o){return !o.done})))throw new Error("Plano concluído incompleto.");
  });if(data.schemaVersion!=="1.4.0"&&active>1)throw new Error("Mais de um plano ativo legado.");
  if(["1.3.0","1.4.0"].indexOf(data.schemaVersion)<0){if(next.activities.length||next.activityHistory.length)throw new Error("Atividades legadas desconhecidas; preserve os dados para conversão.");next.resetSettings=cloneData(DEFAULT_RESETS);next.activityCycles={daily:null,weekly:null}}
  validateResets(next.resetSettings);if(!next.activityCycles||next.activityCycles.daily===undefined||next.activityCycles.weekly===undefined||!Array.isArray(next.activityHistory))throw new Error("Ciclos inválidos.");
  next.activities.forEach(function(a,i){if(!a)throw new Error("Atividade inválida.");if(a.description===undefined)a.description="";if(a.category===undefined)a.category="";if(a.characterName===undefined)a.characterName="";validateActivityTracking(a);unique(a.id);if(!text(a.name)||typeof a.description!=="string"||typeof a.category!=="string"||["daily","weekly"].indexOf(a.frequency)<0||["account","character"].indexOf(a.scope)<0||a.scope==="character"&&!text(a.characterId)||a.scope==="account"&&a.characterId!==null||typeof a.characterName!=="string"||typeof a.active!=="boolean"||a.position!==i||!Number.isSafeInteger(a.revision)||a.revision<1||!stamp(a.createdAt)||!stamp(a.updatedAt))throw new Error("Atividade inválida.")});
  var catalogKeys=new Set();next.activities.forEach(function(a){if(a.catalogId!==undefined){if(typeof a.catalogId!=="string"||! /^[a-z0-9-]{1,80}$/.test(a.catalogId))throw new Error("Identificador de catálogo inválido.");var key=JSON.stringify([a.catalogId,a.scope,a.characterId]);if(catalogKeys.has(key))throw new Error("Modelo duplicado para o mesmo escopo/personagem.");catalogKeys.add(key)}});
  var cycleKeys=new Set();function validateCycle(c,f){if(c===null)return;if(typeof c.id!=="string"||c.id.indexOf(c.frequency+"|")!==0||cycleKeys.has(c.id)||["daily","weekly"].indexOf(c.frequency)<0||f&&f!==c.frequency||!stamp(c.openedAt)||!Array.isArray(c.items))throw new Error("Registro de ciclo inválido.");cycleKeys.add(c.id);var parts=c.id.split("|"),weekly=c.frequency==="weekly",time=parts[2],period=parts[weekly?4:3];if(parts.length!==(weekly?5:4)||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(period)||!Number.isFinite(Date.parse(period))||new Date(period).toISOString().slice(0,10)!==period)throw new Error("Identificação de período inválida.");validateResets({timezone:parts[1],dailyTime:time,weeklyTime:time,weeklyDay:weekly?Number(parts[3]):0});var seen=new Set();c.items.forEach(function(i){if(!i)throw new Error("Registro inválido.");if(i.description===undefined)i.description="";if(i.category===undefined)i.category="";if(i.characterName===undefined)i.characterName="";if(typeof i.description!=="string"||typeof i.category!=="string"||typeof i.characterName!=="string"||i.scope==="account"&&i.characterId!==null)throw new Error("Detalhes históricos inválidos.");if(!text(i.activityId)||seen.has(i.activityId)||!text(i.name)||typeof i.active!=="boolean"||typeof i.done!=="boolean"||!Number.isSafeInteger(i.revision)||i.revision<1||["account","character"].indexOf(i.scope)<0||i.scope==="character"&&!text(i.characterId)||(i.done?!stamp(i.completedAt):i.completedAt!==null))throw new Error("Registro de atividade inválido.");validateTrackedSnapshot(i);seen.add(i.activityId)})}
  validateCycle(next.activityCycles.daily,"daily");validateCycle(next.activityCycles.weekly,"weekly");next.activityHistory.forEach(function(c){if(!c)throw new Error("Histórico inválido.");validateCycle(c)});
  ["daily","weekly"].forEach(function(f){var c=next.activityCycles[f];if(c)c.items.forEach(function(i){var a=next.activities.find(function(x){return x.id===i.activityId});if(!a||a.frequency!==f||a.revision!==i.revision||a.scope!==i.scope||a.characterId!==i.characterId||trackingType(a)!==trackingType(i)||activityGoal(a)!==activityGoal(i))throw new Error("Referência inconsistente no ciclo atual.")})});
  mergeAscensionTrials(next);
  var chosen=next.characters.find(function(c){return c.id===next.preferences.activeCharacterId})||next.characters.find(function(c){return c.type==="main"})||next.characters[0];next.preferences.activeCharacterId=chosen?chosen.id:null;next.schemaVersion="1.4.0";return next;
}

function isAscensionTrial(a) {
  return a.catalogId === 'awakening-trial' ||
    (!a.catalogId && a.frequency === 'weekly' && /^(rito de ascens[aã]o|prova de despertar \/ ascens[aã]o)$/i.test(a.name.trim()));
}

function mergeAscensionTrials(data) {
  const trials = data.activities.filter(isAscensionTrial);
  if (!trials.length || trials.length === 1 && trials[0].scope === 'account' && trials[0].catalogId) return;
  const shared = trials.find(a => a.scope === 'account') || trials.find(a => a.active) || trials[0];
  Object.assign(shared, {catalogId:'awakening-trial', scope:'account', characterId:null,
    characterName:'', active:trials.some(a => a.active)});
  const ids = new Set(trials.map(a => a.id));
  data.activities = data.activities.filter(a => !ids.has(a.id) || a === shared);
  data.activities.forEach((a, index) => { a.position = index; });
  for (const cycle of Object.values(data.activityCycles)) {
    if (!cycle?.items) continue;
    const items = cycle.items.filter(i => ids.has(i.activityId));
    if (!items.length) continue;
    cycle.items = cycle.items.filter(i => !ids.has(i.activityId));
    if (cycle.frequency !== shared.frequency) continue;
    const completed = items.find(i => i.done);
    const value = completed ? activityGoal(shared) : items.reduce((sum, i) =>
      sum + (trackingType(i) === trackingType(shared) ? i.value || 0 : 0), 0);
    cycle.items.push(activitySnapshot(shared, {done:!!completed, completedAt:completed?.completedAt, value}));
  }
}


function migrateState(data){return prepareState(data)}
