function clearCharacterErrors(){['character-name','character-class','character-ilevel','character-cp'].forEach(function(id){var field=document.getElementById(id);if(field&&field.removeAttribute){field.removeAttribute('aria-invalid');field.removeAttribute('aria-describedby')}})}
function markCharacterErrors(ids){var first;ids.filter(Boolean).forEach(function(id){var field=document.getElementById(id);if(field&&field.setAttribute){field.setAttribute('aria-invalid','true');field.setAttribute('aria-describedby','form-error')}if(!first)first=field});if(first&&first.focus)first.focus()}
function showToast(message,error){var item=document.createElement("div");item.className="toast"+(error?" error":"");item.textContent=message;document.getElementById("toast-region").appendChild(item);setTimeout(function(){item.remove()},4500)}
function esc(v){return String(v||"").replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]})}
function date(v){return v?new Date(v).toLocaleDateString("pt-BR",{day:"2-digit",month:"short",year:"numeric"}):"Ainda não atualizado"}
function renderApp(){
  updateStorageNotice();var cs=AION_STATE.data.characters,m=cs.find(function(c){return c.type==='main'}),a=cs.filter(function(c){return c.type!=='main'});
  document.getElementById('schema-version').textContent=AION_STATE.data.schemaVersion;
  document.getElementById('storage-label').textContent=AION_STATE.storageAvailable?'Armazenamento local':'Armazenamento indisponível';
  document.getElementById('character-summary').innerHTML='<article class="summary-card"><span class="summary-label">TOTAL DE PERSONAGENS</span><strong>'+cs.length+'</strong><span class="summary-note">'+(cs.length?'Personagens cadastrados':'Comece cadastrando o primeiro')+'</span></article><article class="summary-card main-summary"><span class="summary-label">PERSONAGEM PRINCIPAL</span><strong>'+(m?esc(m.name):'Nenhum definido')+'</strong><span class="summary-note">'+(m?'iLvl '+m.ilevel:'Defina um personagem principal')+'</span></article><article class="summary-card"><span class="summary-label">ALTERNATIVOS</span><strong>'+a.length+'</strong><span class="summary-note">'+(a.length?a.map(function(c){return esc(c.name)}).join(', '):'Nenhum alternativo')+'</span></article>';
  renderRosterPanel(cs);
}
function renderRosterPanel(cs){
  renderCharacterRoster(cs);
  document.querySelectorAll('[data-action=edit]').forEach(function(b){b.onclick=function(){openModal(b.dataset.id)}});
  document.querySelectorAll('[data-action=delete]').forEach(function(b){b.onclick=function(){deleteCharacter(b.dataset.id)}});
  document.querySelectorAll('[data-action=new]').forEach(function(b){b.onclick=function(){openModal()}});
}
function card(c){
  var icon=typeof characterClassIcon==='function'?characterClassIcon(c):'<span class="avatar" aria-hidden="true">'+esc(c.name.charAt(0).toUpperCase())+'</span>';
  var portrait=typeof characterPortrait==='function'?characterPortrait(c):'<div class="character-portrait-placeholder">Retrato ainda não adicionado</div>';
  var links=characterGuideButton(c);
  return '<article class="character-card character-detail-card '+(c.type==='main'?'is-main':'')+'"><div class="character-card-top">'+icon+'<div class="character-title"><h3 id="character-detail-title">'+esc(c.name)+'</h3><span>'+esc(c.className)+(c.type==='main'?'<b class="main-badge">Principal</b>':'<b class="alt-badge">Alternativo</b>')+'</span></div></div><div class="character-portrait-slot">'+portrait+'</div><div class="ilevel"><span>iLvl atual</span><strong>'+c.ilevel+'</strong></div><dl class="character-detail-meta"><dt>Servidor</dt><dd>'+esc(c.server||'Não informado')+'</dd><dt>Facção</dt><dd>'+esc(c.faction||'Não informada')+'</dd><dt>Atualização</dt><dd>'+date(c.ilevelUpdatedAt)+'</dd></dl><div class="character-detail-actions"><div class="card-menu"><button class="button button-ghost" type="button" data-action="edit" data-id="'+esc(c.id)+'" aria-label="Editar '+esc(c.name)+'">Editar</button><button class="button button-ghost character-delete" type="button" data-action="delete" data-id="'+esc(c.id)+'" aria-label="Excluir '+esc(c.name)+'">Excluir</button></div>'+(links?'<details class="character-resources" data-expansion-id="character-resources-'+esc(c.id)+'"><summary>Links</summary>'+links+'</details>':'<p class="character-no-guides">Sem guias vinculados</p>')+'</div></article>';
}
function characterGuideButton(c){
  var url=c.guideUrl!==undefined?c.guideUrl:typeof characterGuideUrl==='function'?characterGuideUrl(c.name):null;
  var profile=c.profileUrl!==undefined?c.profileUrl:typeof characterProfileUrl==='function'?characterProfileUrl(c,AION_STATE.data?AION_STATE.data.characters:[]):null;
  var guide=url?'<a class="button button-ghost character-guide" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">Guia <span aria-hidden="true">↗</span></a>':'';
  var profileLink=profile?'<a class="button button-ghost character-guide" href="'+esc(profile)+'" target="_blank" rel="noopener noreferrer">Perfil <span aria-hidden="true">↗</span></a>':'';
  var kisk=c.kiskUrl!==undefined?c.kiskUrl:typeof characterProfileUrl==='function'?characterProfileUrl(c,AION_STATE.data?AION_STATE.data.characters:[])||'https://kisk.app/':'https://kisk.app/';
  var kiskLink=kisk?'<a class="button button-ghost character-guide" href="'+esc(kisk)+'" target="_blank" rel="noopener noreferrer">Kisk <span aria-hidden="true">↗</span></a>':'';
  return guide||profileLink||kiskLink?'<div class="character-links">'+guide+profileLink+kiskLink+'</div>':'';
}
function openModal(id){clearCharacterErrors();var c=id&&AION_STATE.data.characters.find(function(x){return x.id===id});document.getElementById("character-form").reset();
  const field = document.getElementById('copy-routine-field');
  if (field) {
    const sources = AION_STATE.data.characters.filter(owner => AION_STATE.data.activities.some(a =>
      a.active && a.scope === 'character' && a.characterId === owner.id));
    field.hidden = !!c || !sources.length;
    document.getElementById('copy-routine').innerHTML = '<option value="">Não copiar</option>' +
      sources.map(owner => '<option value="'+esc(owner.id)+'">'+esc(owner.name)+'</option>').join('');
  }
  document.getElementById("form-error").textContent="";document.getElementById("modal-title").textContent=c?"Editar personagem":"Novo personagem";document.getElementById("character-id").value=c?c.id:"";if(c){document.getElementById("character-name").value=c.name;document.getElementById("character-class").value=c.className;document.getElementById("character-server").value=c.server;document.getElementById("character-faction").value=c.faction;document.getElementById("character-ilevel").value=c.ilevel;document.getElementById("character-main").checked=c.type==="main"}document.getElementById("character-modal").hidden=false;document.getElementById("character-name").focus()}
function closeModal(){document.getElementById("character-modal").hidden=true}
function updateStorageNotice(){var notice=document.getElementById("storage-notice");if(!notice)return;notice.textContent=AION_STATE.storageError||"";notice.hidden=!AION_STATE.storageError;var label=document.getElementById("storage-label");if(label)label.textContent=AION_STATE.storageError?"Atenção ao armazenamento":"Armazenamento local"}
function saveCharacter(e){
  e.preventDefault();var id=document.getElementById('character-id').value,n=document.getElementById('character-name').value.trim(),cl=document.getElementById('character-class').value.trim(),il=Number(document.getElementById('character-ilevel').value),err=document.getElementById('form-error');
  clearCharacterErrors();
  if(!n||!cl||!document.getElementById('character-ilevel').value.trim()||!Number.isFinite(il)||il<0){err.textContent='Informe nome, classe e um iLvl numérico igual ou maior que zero.';markCharacterErrors([!n?'character-name':null,!cl?'character-class':null,(!document.getElementById('character-ilevel').value.trim()||!Number.isFinite(il)||il<0)?'character-ilevel':null]);return}
  var cpText=document.getElementById('character-cp').value.trim(),cp=parseCombatPower(cpText);
  if(cp!==null&&!isValidCombatPower(cp)){err.textContent='Informe um CP numérico igual ou maior que zero (ex.: 98,30), ou deixe vazio.';markCharacterErrors(['character-cp']);return}
  var old=id&&AION_STATE.data.characters.find(function(c){return c.id===id}),main=document.getElementById('character-main').checked,now=new Date().toISOString(),c=Object.assign({},old||{},{id:id||makeId(),name:n,className:cl,server:document.getElementById('character-server').value.trim(),faction:document.getElementById('character-faction').value,ilevel:il,combatPower:cp,type:main?'main':'alt',ilevelUpdatedAt:old&&old.ilevel===il?old.ilevelUpdatedAt:now});
  if(typeof readCharacterCustomization==='function'){try{readCharacterCustomization(c)}catch(error){characterCustomizationError(error.message);return}}
  recordCharacterProgress(c,old,now);
  var result=A2.store.transact(function(){
  if(!id&&!main&&!AION_STATE.data.characters.some(function(x){return x.type==='main'}))c.type='main';
  if(c.type==='main')AION_STATE.data.characters.forEach(function(x){x.type='alt'});
  if(old)AION_STATE.data.characters[AION_STATE.data.characters.indexOf(old)]=c;else {
    AION_STATE.data.characters.push(c);
    const source = document.getElementById('copy-routine')?.value;
    if (source) copyCharacterRoutine(source,c.id);
  }
  rosterSelectedCharacterId=c.id;if(typeof cpSelectedCharacterId!=="undefined")cpSelectedCharacterId=c.id;
  },{render:function(){}});if(!result.ok){err.textContent=result.error.message;return}closeModal();document.getElementById('roster-search').value='';renderApp();focusRosterAction('edit',c.id);showToast('Personagem salvo com sucesso.');
}
function deleteCharacter(id){var c=AION_STATE.data.characters.find(function(x){return x.id===id});if(!c||!window.confirm('Excluir o personagem "'+c.name+'"? Esta ação não pode ser desfeita.'))return;AION_STATE.data.plans.forEach(function(p){if(p.scope==="character"&&p.characterId===id)p.characterName=c.name});AION_STATE.data.characters=AION_STATE.data.characters.filter(function(x){return x.id!==id});if(c.type==="main"&&AION_STATE.data.characters[0])AION_STATE.data.characters[0].type="main";saveState();renderApp();showToast("Personagem excluído.")}
A2.lifecycle.register("app",function(){var r=loadState();renderApp();if(r.reason==="unavailable")showToast("O armazenamento local está indisponível neste navegador. A sessão não será persistida.",true);document.getElementById("add-character").onclick=openModal;document.getElementById("close-modal").onclick=closeModal;document.getElementById("cancel-modal").onclick=closeModal;document.getElementById("character-form").onsubmit=saveCharacter;document.getElementById("export-button").onclick=function(){if(exportBackup())showToast("Backup exportado.")};document.getElementById("import-button").onclick=function(){document.getElementById("import-file").click()};document.getElementById("import-file").onchange=function(e){if(e.target.files[0])importBackup(e.target.files[0]);e.target.value=""}});
