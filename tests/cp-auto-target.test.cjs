const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const run=(code,c)=>require('./helpers/runtime.cjs')(vm,fs,code,c),memory=new Map();
const ctx=vm.createContext({Date,Math,Set,Map,Intl,console,document:{addEventListener(){},getElementById(){return null}},localStorage:{getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)},setTimeout(){}});
for(const m of fs.readFileSync('index.html','utf8').matchAll(/<script src="([^"]+)"/g))run(fs.readFileSync(m[1],'utf8'),ctx);
run(`renderApp=function(){};showToast=function(){};loadState();AION_STATE.data.characters=[{id:'main',name:'L0rdFuria',className:'Assassino',type:'main',ilevel:2006,combatPower:98.3,progressHistory:[]}];AION_STATE.data=prepareState(AION_STATE.data);initializeMilestones('main');`,ctx);
let c=ctx.AION_STATE.data.characters[0];const data=ctx.AION_STATE.data;
assert.equal(data.cpAssessment.communityStudyVersion,2);
const bands=[
  [700,35,45],[1000,50,60],[1400,70,80],[1600,85,95],
  [1900,95,110],[2100,110,125],[2200,120,140],[2500,150,170],
  [2600,160,180],[2700,175,190],[2800,185,210],[3000,220,240]
];
assert.equal(ctx.CP_PROGRESSION.bands.length,bands.length);
for(const [i,[level,min,ideal]] of bands.entries()){
  for(const ilevel of [level,level+1,(bands[i+1]?.[0]??4000)-1]){
    for(const [combatPower,label] of [[0,'Abaixo do recomendado'],[min-.01,'Abaixo do recomendado'],[min,'Adequado'],[ideal-.01,'Adequado'],[ideal,'Ideal'],[ideal+1,'Ideal']]){
      const goal=ctx.cpDesiredTarget({ilevel,combatPower});
      assert.equal(goal.reference.ilevel,level);
      assert.equal(goal.reference.minimum,min);
      assert.equal(goal.target,ideal);
      assert.equal(goal.label,label);
      assert.equal(goal.minimumGap,Math.max(0,Math.round((min-combatPower)*100)/100));
      assert.equal(goal.difference,Math.max(0,Math.round((ideal-combatPower)*100)/100));
    }
  }
}
const screenshot=ctx.cpDesiredTarget({ilevel:2753,combatPower:186.38});
assert.equal(screenshot.reference.ilevel,2700);
assert.equal(screenshot.reference.minimum,175);
assert.equal(screenshot.target,190);
assert.equal(screenshot.label,'Adequado');
assert.equal(screenshot.minimumGap,0);
assert.equal(screenshot.difference,3.62);
const example=ctx.cpDesiredTarget({ilevel:2530,combatPower:149.99});
assert.equal(example.reference.ilevel,2500);
assert.equal(example.minimumGap,.01);
assert.equal(example.difference,20.01);
assert.equal(ctx.cpDesiredTarget({...c,ilevel:699}).target,null);
const missing=ctx.cpDesiredTarget({...c,combatPower:null});
assert.equal(missing.label,'CP não informado');
assert.equal(missing.minimumGap,null);
assert.equal(missing.difference,null);
assert.equal(ctx.accountCharacterProgress(c).combatPower.target,110);
for(const stage of ctx.activePlan('character','main').stages){
  const level=stage.objectives.find(o=>o.kind==='ilevel').target;
  assert.equal(stage.objectives.find(o=>o.kind==='combatPower').target,bands.find(b=>b[0]===level)[1]);
}
const plans=JSON.stringify(data.plans);assert.equal(ctx.cpPersonalTarget(c).target,110);ctx.cpDesiredTarget(c);assert.equal(JSON.stringify(data.plans),plans);
const legacy=JSON.parse(JSON.stringify(data));legacy.cpAssessment.communityStudyVersion=1;
legacy.cpAssessment.references.forEach(r=>r.medianCP*=1000);legacy.cpAssessment.references[0].medianCP=73000;
legacy.cpAssessment.extra={keep:true};const before=JSON.stringify({characters:legacy.characters,plans:legacy.plans});
let migrated=ctx.prepareState(legacy);assert.equal(migrated.cpAssessment.references[0].medianCP,73000);assert.equal(migrated.cpAssessment.references[3].medianCP,92);assert.equal(migrated.cpAssessment.references[3].scaleMigrationFrom,92000);assert.equal(migrated.cpAssessment.extra.keep,true);
assert.equal(JSON.stringify({characters:migrated.characters,plans:migrated.plans}),before);
for(let i=0;i<3;i++)migrated=ctx.prepareState(migrated);assert.equal(migrated.cpAssessment.references[3].medianCP,92);assert.equal(migrated.cpAssessment.references.length,8);
ctx.AION_STATE.data=migrated;assert(ctx.saveState());ctx.loadState();assert.equal(ctx.cpDesiredTarget(ctx.AION_STATE.data.characters[0]).target,110);
const b=ctx.backupPayload();ctx.restoreBackup(b);assert.equal(ctx.cpDesiredTarget(ctx.AION_STATE.data.characters[0]).target,110);
ctx.AION_STATE.data.cpAssessment.settings.upperRatio=1.2;assert.equal(ctx.cpDesiredTarget(ctx.AION_STATE.data.characters[0]).target,110);
ctx.AION_STATE.data.cpAssessment.references=[];assert.equal(ctx.cpDesiredTarget(ctx.AION_STATE.data.characters[0]).target,110);
console.log('PASS 12 faixas de CP, limites, níveis intermediários, marcos, migração e backup.');
