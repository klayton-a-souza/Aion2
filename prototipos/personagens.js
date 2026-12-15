// A ficha, os diálogos e a análise são os mesmos da aplicação.
(() => {
  const examples = [
    ['L0rdFuria','Assassino',2768,188.50,'char-l0rdfuria-inicial'],
    ['WarriorL0rd','Templário',2219,114.60,'char-warriorl0rd-inicial'],
    ['LadyFuria','Clériga',2540,120.53,'char-ladyfuria-inicial'],
    ['MästerFuria','Feiticeiro',2533,120.87,'char-masterfuria-20261025'],
    ['LadyKan','Espiritualista',1717,83.65],
    ['LadyYelan','Arqueira',298,22.49],
    ['LadyErza','Gladiador',11,6.69],
    ['LadyMaki','Encantador',3,6.15]
  ];
  document.addEventListener('DOMContentLoaded',()=>{
    const data=createInitialState();
    data.characters=examples.map(([name,className,level,cp,id],i)=>{
      const c={id:id||'demo-'+i,name,className,type:i?'alt':'main',server:'Triniel',faction:'Asmodianos'};
      [.72,.78,.88,.91,.96,1].forEach((ratio,index)=>{
        const before=index?{...c}:null;
        c.ilevel=Math.round(level*ratio);
        c.combatPower=Number((cp*ratio).toFixed(2));
        c.ilevelUpdatedAt=new Date(Date.now()-(5-index)*86400000).toISOString();
        recordCharacterProgress(c,before,c.ilevelUpdatedAt);
        c.progressHistory.at(-1).source='Demonstração';
      });
      return c;
    });
    localStorage.setItem(AION_STORAGE_KEY,JSON.stringify(data));
    if(!location.hash)location.hash='characters';
  });

  const switches=[...document.querySelectorAll('[data-view]')];
  const requested=new URLSearchParams(location.search).get('vista');
  let view=switches.find(b=>b.dataset.view===requested)?.dataset.view||'galeria';
  const sort=document.getElementById('roster-sort');

  const crown='<span class="crown" role="img" aria-label="Principal">♛</span>';
  const title=c=>'<strong>'+esc(c.name)+(c.type==='main'?crown:'')+'</strong>';
  const portrait=c=>{
    const src=characterPortraitSource(c);
    return '<span class="portrait">'+(src?'<img alt="" src="'+esc(src)+'">':characterClassIcon(c))+'</span>';
  };
  const level=c=>c.ilevel.toLocaleString('pt-BR');
  const cp=c=>c.combatPower==null?'—':formatCombatPower(c.combatPower);
  function tiles(entries,list){
    for(const [button,c] of entries){
      button.innerHTML=portrait(c)+'<span class="identity">'+title(c)+'<small>'+esc(c.className)+'</small></span>'+
        (view==='galeria'?'<span class="attributes">iLvl <b>'+level(c)+'</b> CP <b>'+cp(c)+'</b></span>':'');
      list.append(button);
    }
  }
  function table(entries,list){
    const grid=document.createElement('table');
    grid.innerHTML='<thead><tr><th>Personagem</th><th>Classe</th><th></th><th></th><th>CP ideal</th><th>Situação</th></tr></thead><tbody></tbody>';
    for(const [index,key,asc,label] of [[2,'ilevel','low-level','iLvl'],[3,'combatPower','low-cp','CP']]){
      const th=grid.rows[0].cells[index];
      const control=document.createElement('button');
      const order=sort.value===key?'descending':sort.value===asc?'ascending':null;
      if(order)th.setAttribute('aria-sort',order);
      control.textContent=label+' '+(order==='descending'?'↓':order?'↑':'↕');
      control.onclick=()=>{
        sort.value=sort.value===key?asc:key;
        sort.dispatchEvent(new Event('change'));
        document.querySelectorAll('.demo-tabela thead button')[index-2].focus({preventScroll:true});
      };
      th.append(control);
    }
    for(const [button,c] of entries){
      const goal=cpDesiredTarget(c);
      const row=grid.tBodies[0].insertRow();
      row.dataset.cpStatus=goal.status;
      row.classList.toggle('current',button.getAttribute('aria-pressed')==='true');
      row.innerHTML='<th scope="row"></th><td>'+esc(c.className)+'</td><td>'+level(c)+'</td><td>'+cp(c)+'</td><td>'+(goal.target??'—')+'</td><td><span class="account-state">'+esc(goal.label)+'</span></td>';
      button.innerHTML=portrait(c)+title(c);
      row.cells[0].append(button);
      row.onclick=e=>{if(!button.contains(e.target))button.click()};
    }
    list.replaceChildren(grid);
  }

  // Reaproveita os botões da lista para preservar seleção e navegação por teclado.
  const renderBase=renderCharacterRoster;
  renderCharacterRoster=function(chars){
    const active=document.activeElement;
    const refocus=active?.matches('[data-roster-character]');
    renderBase(chars);
    switches.forEach(b=>b.setAttribute('aria-pressed',String(view===b.dataset.view)));
    const list=document.querySelector('.character-roster-list');
    if(!list)return;
    list.classList.add('demo-'+view);
    const byId=new Map(chars.map(c=>[c.id,c]));
    const entries=Array.from(list.querySelectorAll('[data-roster-character]'),b=>[b,byId.get(b.dataset.rosterCharacter)]);
    if(!entries.length)return;
    if(view==='tabela')table(entries,list);
    else tiles(entries,list);
    if(refocus)list.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
  };
  for(const button of switches)button.onclick=()=>{
    view=button.dataset.view;
    navigateTo('characters');
    renderRosterPanel(AION_STATE.data.characters);
  };
})();
