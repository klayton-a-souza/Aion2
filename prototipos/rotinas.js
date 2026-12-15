// Comparação local. Usa os personagens e o progresso da demonstração.
window.routineDemo=(()=>{
  const layouts={individual:'Por personagem',matrix:'Matriz',groups:'Por atividade'};
  let layout=Object.hasOwn(layouts,location.hash.slice(1))?location.hash.slice(1):'individual';
  let active;
  const key=(r,id)=>[period,r,id].join('-');
  const visible=(r,id)=>routines[period][r].includes(id)&&(!pending||!done.has(key(r,id)));
  const taskRows=()=>routines[period].map(([name,...ids],r)=>({name,r,ids})).filter(x=>!x.ids.includes(8));
  const button=(r,id,label='')=>{
    const k=key(r,id), checked=done.has(k);
    return `<button class="mark" data-task="${k}" aria-pressed="${checked}" aria-label="${routines[period][r][0]} · ${characters[id]?.name||'Conta'}">
      <span aria-hidden="true">${checked?'✓':''}</span>${label}</button>`;
  };
  function individual(){
    active??=characters.find(x=>{
      const {count,total}=stats(period,x.id);
      return count<total;
    })?.id??0;
    const c=characters[active];
    const list=characters.map(x=>{
      const {total,count}=stats(period,x.id);
      return `<button data-pick="${x.id}" aria-pressed="${active===x.id}">${avatar(x)}
        <span>${x.name}<small>${total?count+' / '+total:'Sem tarefas'}</small></span></button>`;
    }).join('');
    const checks=taskRows().filter(x=>visible(x.r,active)).map(x=>button(x.r,active,x.name)).join('');
    const next=characters.slice(active+1).concat(characters.slice(0,active)).find(x=>{
      const s=stats(period,x.id);return s.count<s.total;
    });
    return `<div class="by-char"><div class="pickers">${list}</div>
      <div class="worklist"><div class="row"><h2>${c.name}</h2>${progress(period,active)}</div>
      ${checks||'<p>Nenhuma tarefa individual para esta seleção.</p>'}
      ${next?`<button class="link" data-next="${next.id}">Próximo com pendências · ${next.name} →</button>`:''}</div></div>`;
  }
  function matrix(){
    const rows=taskRows().filter(x=>x.ids.some(id=>visible(x.r,id)));
    const cols=characters.filter(c=>rows.some(x=>visible(x.r,c.id)));
    if(!cols.length)return '<p>Todos os personagens concluíram as tarefas.</p>';
    return `<div class="scroll matrix"><table><thead><tr><th>Atividade</th>
      ${cols.map(c=>`<th>${c.name}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(x=>`<tr><th>${x.name}</th>${cols.map(c=>`<td>${visible(x.r,c.id)?button(x.r,c.id):x.ids.includes(c.id)?'✓':'—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  function groups(){
    return taskRows().map(({name,r,ids})=>{
      const tasks=ids.filter(id=>visible(r,id)).map(id=>button(r,id,characters[id].name)).join('');
      return tasks?`<div class="group"><h2>${name}</h2><div>${tasks}</div></div>`:'';
    }).join('')||'<p>Todos os personagens concluíram as tarefas.</p>';
  }
  function overview(){
    const totals=periods.map((label,f)=>{
      const {count,total,pct}=stats(f);
      return `<button data-period="${f}" aria-pressed="${period===f}"><span class="ring" style="--pct:${pct}%"><b>${pct}%</b></span>
        <span>${label}<strong>${count} <small>de ${total}</small></strong><small>${total-count} pendentes</small></span></button>`;
    }).join('');
    const rows=routines[period].map(([name,...ids],r)=>{
      const left=ids.filter(id=>!done.has(key(r,id)));
      return `<li><div><b>${name}</b><small>${left.length?left.map(id=>characters[id]?.name||'Conta').join(' · '):'Concluída'}</small></div>
        <span class="progress ${left.length?'':'complete'}">${bar((1-left.length/ids.length)*100)}${ids.length-left.length} / ${ids.length}</span></li>`;
    }).join('');
    return `<section class="panel report"><h2>Visão geral da conta</h2><div class="summary-grid"><div class="totals">${totals}</div>
      <div><small class="tag">${periods[period]} · Quem falta</small><ul>${rows}</ul></div></div></section>`;
  }
  return {
    options:()=>Object.entries(layouts).map(([k,v])=>`<button data-layout="${k}" aria-pressed="${layout===k}">${v}</button>`).join(''),
    filters:()=>`<div class="filters">${periods.map((label,f)=>`<button data-period="${f}" aria-pressed="${period===f}">${label}</button>`).join('')}
      <label><input type="checkbox" id="pending" ${pending?'checked':''}> Só pendentes</label></div>`,
    handle(d){
      if(d.layout){layout=d.layout;page=0;history.replaceState(null,'','#'+layout);}
      if(d.pick||d.next)active=Number(d.pick||d.next);
    },
    home(){
      const shared=routines[period].map(([name],r)=>visible(r,8)?button(r,8,name):'').join('');
      return `<section class="panel tasks">${({individual,matrix,groups})[layout]()}
        <div class="shared"><small class="tag">Conta compartilhada</small>${shared||'<small>Concluída</small>'}</div></section>
        ${overview()}${agenda()}${table(true)}`;
    }
  };
})();
