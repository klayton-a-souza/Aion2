function activityProgressControl(activity, surface) {
  const value = activityValue(activity);
  const goal = activityGoal(activity);
  const type = trackingType(activity);
  const who = esc(activity.name + ' · ' + activityOwner(activity));
  const id = esc(activity.id);
  const attr = 'data-progress-id="' + id + '"';
  const prefix = 'progress-' + surface + '-' + id + '-';
  const unavailable = !activity.active;
  if (type === 'check') {
    return `<label class="progress-check"><input id="${prefix}check" type="checkbox" ${attr} data-progress-op="check"
      aria-label="${who}" ${value ? 'checked' : ''} ${unavailable ? 'disabled' : ''}>${value ? 'Feito' : 'Pendente'}</label>`;
  }
  const status = value === goal ? 'Concluída' : value ? 'Parcial' : 'Pendente';
  const button = (op, label, sign, disabled) => `<button type="button" id="${prefix}${op}" ${attr}
    data-progress-op="${op}" aria-label="${label} · ${who}" ${disabled || unavailable ? 'disabled' : ''}>${sign}</button>`;
  const control = type === 'count'
    ? button('minus','Diminuir execuções','−',value === 0) + `<span>${value} / ${goal}</span>` + button('plus','Aumentar execuções','+',value === goal)
    : `<input id="${prefix}minutes" type="number" min="0" max="${goal}" step="1" required value="${value}"
        ${attr} data-progress-op="minutes" aria-label="Minutos registrados · ${who}" ${unavailable ? 'disabled' : ''}><span>/ ${goal} min</span>`;
  return `<div class="activity-progress"><div class="activity-progress-controls">${control}</div>
    <span class="activity-progress-status">${status}${type === 'count' ? ' · Execuções' : ''}</span></div>`;
}

function activityEntryHtml(activity, surface) {
  const dashboard = surface === 'home';
  const meta = esc(activityOwner(activity)) + (activity.category ? ' · ' + esc(activity.category) : '') +
    (!activity.active ? ' · Inativa' : '');
  const info = `<span>${esc(activity.name)}<small>${meta}</small>${activity.description ? '<small class="activity-description">' + esc(activity.description) + '</small>' : ''}</span>`;
  if (trackingType(activity) === 'check') {
    const attribute = dashboard ? 'data-dashboard-activity' : 'data-activity-check';
    return `<label class="${dashboard ? 'dashboard-check' : ''}"><input type="checkbox" ${attribute}="${esc(activity.id)}"${activityDone(activity) ? ' checked' : ''}${activity.active ? '' : ' disabled'}>${info}</label>`;
  }
  return `<div class="numeric-activity">${info}${activityProgressControl(activity, surface)}</div>`;
}

// Keep the live input and the next click target mounted while editing partial values.
function bindMinuteEntry(input) {
  const activity = AION_STATE.data.activities.find(a => a.id === input.dataset.progressId);
  input.oninput = () => {
    if (!Number.isFinite(input.valueAsNumber)) return;
    const value = Math.max(0, Math.min(activity.goal, Math.trunc(input.valueAsNumber)));
    if (value !== input.valueAsNumber) input.value = value;
    const cycles = ['daily','weekly'].map(f => AION_STATE.data.activityCycles[f]?.id);
    const done = activityDone(activity);
    activityMutation(() => setActivityValue(activity.id,value), () => {
      if (done !== activityDone(activity) || ['daily','weekly'].some((f,i) => cycles[i] !== AION_STATE.data.activityCycles[f]?.id)) {
        renderApp();
        return;
      }
      document.querySelectorAll('[data-progress-op="minutes"]').forEach(field => {
        if (field.dataset.progressId !== activity.id) return;
        if (field !== input) field.value = value;
        field.closest('.activity-progress').querySelector('.activity-progress-status').textContent =
          value === activity.goal ? 'Concluída' : value ? 'Parcial' : 'Pendente';
      });
      const minutes = document.getElementById('matrix-minutes');
      if (minutes) minutes.textContent = matrixMinutes(matrixActivities());
      const overview = document.getElementById('account-routine-overview');
      if (overview) renderAccountRoutineList(overview,{daily:activityStats('daily'),weekly:activityStats('weekly')});
    });
  };
  input.onblur = () => { input.value = activityValue(activity); };
  input.onkeydown = event => {
    if (event.key === 'Enter') { event.preventDefault(); input.value = activityValue(activity); }
  };
}

function bindActivityProgress(root) {
  root.querySelectorAll('[data-progress-op]').forEach(control => {
    const op = control.dataset.progressOp;
    if (op === 'minutes') { bindMinuteEntry(control); return; }
    function update() {
      const id = control.dataset.progressId;
      activityMutation(() => {
        const activity = AION_STATE.data.activities.find(a => a.id === id);
        if (op === 'check') toggleActivity(id, control.checked);
        else {
          const now = new Date();
          syncActivityCycles(now);
          const value = activityValue(activity) + (op === 'plus' ? 1 : -1);
          setActivityValue(id, Math.max(0, Math.min(activityGoal(activity), value)), now);
        }
      });
      // At either bound the pressed button becomes disabled. Keep keyboard access to its counterpart.
      const next = document.getElementById(control.id);
      if (next?.disabled && (op === 'plus' || op === 'minus')) {
        next.parentElement.querySelector('button:enabled')?.focus({preventScroll:true});
      }
    }
    if (op === 'plus' || op === 'minus') control.onclick = update;
    else control.onchange = update;
  });
}
