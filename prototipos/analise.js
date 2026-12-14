// Adaptadores da demonstração. Sem inicializar o app ou carregar o armazenamento real.
const expandedDetails = new Map();
const analysisModal = document.getElementById('analysis-modal');
const dialogBody = document.getElementById('cp-dialog');
const statusBox = document.getElementById('analysis-status');
let statusTimeout;

function esc(value) {
  const node = document.createElement('span');
  node.textContent = value ?? '';
  return node.innerHTML.replaceAll('"','&quot;').replaceAll("'",'&#39;');
}

function initializeAnalysis(roster) {
  const data = createInitialState();
  data.cpAssessment = initialCPAssessment();
  data.characters = roster.map(c => {
    const character = {id:'demo-'+c.id, name:c.name, className:c.job, type:c.id?'alt':'main'};
    // Apenas a última medição vem da captura. As anteriores ilustram os gráficos.
    const ratios = [.72,.76,.83,.85,.94,1];
    ratios.forEach((ratio,index) => {
      const before = index ? {...character} : null;
      character.ilevel = Math.round(c.level*ratio);
      character.combatPower = Number((c.cp*ratio).toFixed(2));
      const stamp = new Date(Date.now() - (ratios.length-index)*86400000).toISOString();
      recordCharacterProgress(character,before,stamp);
      character.progressHistory.at(-1).source = index===ratios.length-1?'Valor da captura':'Exemplo simulado';
    });
    return character;
  });
  AION_STATE.data = data;
}

// A transação do módulo de CP usa este destino exclusivamente em memória.
function saveState() {
  validateCPAssessment(AION_STATE.data.cpAssessment);
  return true;
}
function renderApp() {
  AION_STATE.data.characters.forEach((c,i)=>{
    Object.assign(characters[i],{level:c.ilevel,cp:c.combatPower,goal:cpDesiredTarget(c).target});
  });
  render();
}
function showToast(message,error) {
  statusBox.textContent = error ? message : 'Alteração aplicada apenas nesta demonstração.';
  clearTimeout(statusTimeout);
  statusTimeout = setTimeout(()=>statusBox.textContent='',3200);
}

function rememberSectionExpansion(area,root) {
  if(!root?.dataset.character)return;
  const open = Array.from(root.querySelectorAll('details'),el=>el.open);
  expandedDetails.set(root.dataset.character,open);
}
function restoreSectionExpansion(area,root) {
  const open = expandedDetails.get(root.dataset.character);
  if(open)root.querySelectorAll('details').forEach((el,index)=>el.open=!!open[index]);
}

function editAttributes(character) {
  const fields=cpField('demo-level','iLvl','number',character.ilevel)+
    cpField('demo-cp','Poder de combate (opcional)','text',combatPowerInputValue(character.combatPower));
  cpDialog('Editar atributos · '+character.name,fields+
    '<p>As alterações atualizam os gráficos e a meta nesta sessão.</p>',()=>{
      const level=cpNullableNumber('demo-level');
      const cp=parseCombatPower(cpInput('demo-cp'));
      if(!Number.isFinite(level)||level<0)throw Error('Informe um iLvl igual ou maior que zero.');
      if(cp!==null&&!isValidCombatPower(cp))throw Error('Confira o CP. Use, por exemplo, 188,50.');
      return cpMutation(()=>{
        const previous={...character};
        const stamp=new Date().toISOString();
        character.ilevel=level;
        character.combatPower=cp;
        if(level!==previous.ilevel)character.ilevelUpdatedAt=stamp;
        recordCharacterProgress(character,previous,stamp);
      });
    },'edit-attributes');
  document.getElementById('demo-cp').inputMode='decimal';
}

function mountAnalysis(index) {
  const character=AION_STATE.data.characters[index];
  cpSelectedCharacterId=character.id;
  const root=document.getElementById('cp-assessment');
  renderCPAssessment();
  root.dataset.character=character.id;
  restoreSectionExpansion('cp-assessment',root);
  root.querySelector('.cp-intro').textContent='Histórico simulado com base na captura. As edições duram até recarregar a página.';
  root.querySelectorAll('svg[aria-label]').forEach(chart=>{
    chart.setAttribute('aria-label',chart.getAttribute('aria-label').replace('registros reais','registros da demonstração'));
  });
  const recent=root.querySelector(':scope > details > p');
  if(recent)recent.textContent='Últimas 10 atualizações. Os gráficos incluem todo o histórico desta sessão.';
  document.getElementById('jump-analysis').onclick=()=>{
    const title=document.getElementById('cp-assessment-title');
    title.focus({preventScroll:true});
    root.scrollIntoView({block:'start'});
  };
  document.getElementById('edit-attributes').onclick=()=>editAttributes(character);
}

// O diálogo nativo restringe o foco e preserva os formulários do aplicativo.
new MutationObserver(()=>{
  if(dialogBody.hidden){analysisModal.close();return;}
  analysisModal.showModal();
  dialogBody.querySelector('form').removeAttribute('role');
  analysisModal.setAttribute('aria-labelledby','cp-dialog-title');
  dialogBody.querySelector('input,select,textarea')?.focus();
}).observe(dialogBody,{attributes:true,attributeFilter:['hidden']});
analysisModal.oncancel=e=>{
  e.preventDefault();
  document.getElementById('cp-cancel').click();
};
