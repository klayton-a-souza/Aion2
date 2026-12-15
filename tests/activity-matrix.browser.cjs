const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

async function verify(page) {
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.clock.setFixedTime(new Date('2026-12-01T15:00:00Z'));
  await page.goto(pathToFileURL(path.resolve('index.html')).href + '#activities');
  await page.evaluate(() => {
    AION_STATE.data.characters = ['Alfa','Beta','Gama','Delta','Lua'].map((name,i) =>
      ({id:name,name,className:'Clériga',ilevel:100,type:i ? 'alt' : 'main'}));
    addCatalogSelection([{modelId:'attendance',scope:'account'}, {modelId:'sanctuary-raid',scope:'character',characterId:'Lua'}],true);
    toggleActivity(AION_STATE.data.activities[0].id,true);
    saveState();
  });
  await page.reload();
  await page.locator('#activity-mode-manage').click();
  async function create(name, tracking, goal, owners) {
    await page.locator('[data-activity-action=new]').click();
    await page.locator('#act-name').fill(name);
    await page.locator('#act-tracking').selectOption(tracking);
    await page.locator('#act-goal').fill(String(goal));
    if (owners.length) {
      await page.locator('#act-scope').selectOption('character');
      for (const name of owners) await page.locator('#act-links').getByLabel(name,{exact:true}).check();
    }
    await page.locator('#activity-dialog .button-primary').click();
    assert.equal(await page.locator('#activity-dialog').isHidden(),true);
  }
  await create('Explorar','minutes',45,[]);
  await create('Expedições','count',3,['Alfa','Lua']);
  await page.locator('#activity-mode-daily').click();
  const matrix = page.locator('#activities-page');
  const home = page.locator('#activities-summary');
  const row = matrix.getByRole('row',{name:/Expedições/});
  const minutes = root => root.getByRole('spinbutton',{name:/Explorar/});
  const plus = (root,name) => root.getByRole('button',{name:'Aumentar execuções · Expedições · '+name});
  assert.equal(await matrix.getByRole('columnheader').count(),6);
  assert.equal(await row.getByText('Sem vínculo',{exact:true}).count(),3);
  assert.equal(await minutes(matrix).count(),1);
  assert.match(await matrix.locator('.matrix-stats').innerText(),/1 de 4/);
  await minutes(matrix).fill('15');
  await plus(matrix,'Lua').click();
  assert.equal(await matrix.locator('#matrix-minutes').textContent(),'15');
  assert.match(await row.innerText(),/1 \/ 3/);
  await matrix.getByLabel('Estado').selectOption('pending');
  assert.equal(await matrix.getByText('Recompensa de Presença').count(),0);
  await minutes(matrix).fill('17');
  await page.locator('#activity-mode-weekly').click();
  assert.equal(await page.locator('#activity-mode-weekly').getAttribute('aria-pressed'),'true');
  await matrix.getByRole('checkbox',{name:/Raide do Santuário/}).click();
  assert.equal(await matrix.getByRole('checkbox').count(),0);
  await matrix.getByLabel('Estado').selectOption('done');
  assert.equal(await matrix.getByRole('checkbox',{name:/Raide do Santuário/}).isChecked(),true);
  await page.locator('#nav-home').click();
  await page.locator('#account-checklists > summary').click();
  await page.locator('#home-pick-Lua').click();
  for(const summary of await home.locator('.home-category > summary:visible').all())await summary.click();
  assert.equal(await minutes(home).inputValue(),'17');
  assert.match(await home.innerText(),/1 \/ 3/);
  await minutes(home).fill('28');
  await plus(home,'Lua').click();
  assert.match(await home.innerText(),/2 \/ 3/);
  await home.locator('#dashboard-activity-toggle-weekly').click();
  for(const summary of await home.locator('.home-category > summary:visible').all())await summary.click();
  assert.equal(await home.getByRole('checkbox',{name:/Raide do Santuário/}).isChecked(),true);
  await home.locator('#dashboard-activity-toggle-daily').click();
  await home.getByRole('checkbox',{name:/Recompensa de Presença/}).uncheck();
  await page.locator('#home-pick-Beta').click();
  assert.equal(await minutes(home).inputValue(),'28');
  assert.equal(await home.getByRole('button',{name:/Aumentar execuções/}).count(),0);
  await minutes(home).fill('35');
  await page.locator('#nav-activities').click();
  await page.locator('#activity-mode-daily').click();
  await matrix.getByLabel('Estado').selectOption('all');
  assert.match(await row.innerText(),/2 \/ 3/);
  assert.equal(await minutes(matrix).inputValue(),'35');
  assert.equal(await matrix.getByRole('checkbox',{name:/Recompensa de Presença/}).isChecked(),false);
  await minutes(matrix).fill('99');
  assert.equal(await minutes(matrix).inputValue(),'45');
  await minutes(matrix).fill('-8');
  assert.equal(await minutes(matrix).inputValue(),'0');
  await plus(matrix,'Lua').click();
  assert.equal(await plus(matrix,'Lua').isDisabled(),true);
  await matrix.getByLabel('Estado').selectOption('done');
  assert.equal(await row.getByText('Fora do filtro',{exact:true}).count(),1);
  await page.reload();
  assert.equal(await plus(matrix,'Lua').isDisabled(),true);
  await page.evaluate(() => { const copy=backupPayload();restoreBackup(copy);renderApp(); });
  assert.match(await row.innerText(),/3 \/ 3/);
  // The rendered decrement is still enabled when the date changes.
  await page.clock.setFixedTime(new Date('2026-12-02T15:00:00Z'));
  await matrix.getByRole('button',{name:'Diminuir execuções · Expedições · Lua'}).click();
  assert.match(await row.innerText(),/0 \/ 3/);
  await plus(matrix,'Lua').click();
  assert.match(await row.innerText(),/1 \/ 3/);
  await page.locator('#activity-mode-weekly').click();
  assert.equal(await matrix.getByRole('checkbox',{name:/Raide do Santuário/}).isChecked(),true);
  await page.clock.setFixedTime(new Date('2026-12-07T15:00:00Z'));
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  assert.equal(await matrix.getByRole('checkbox',{name:/Raide do Santuário/}).isChecked(),false);
  await page.locator('#activity-mode-daily').click();
  for (const width of [360,820,1440]) {
    await page.setViewportSize({width,height:900});
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),true);
    const last = plus(matrix,'Lua');
    await last.scrollIntoViewIfNeeded();
    assert.equal(await last.isVisible(),true);
  }
  if (!(await page.locator('#nav-characters').isVisible())) await page.locator('#sidebar-toggle').click();
  for (const [nav,section] of [['characters','characters-page'],['events','events-page'],['activities','activities-page']]) {
    await page.locator('#nav-'+nav).click();
    assert.equal(await page.locator('#'+section).isVisible(),true);
  }
  assert.deepEqual(errors,[]);
}
(async () => {
  const browser = await chromium.launch();
  try { await verify(await browser.newPage()); }
  finally { await browser.close(); }
  console.log('PASS cadastro e vínculos, controles nas duas direções, cliques após digitar, filtros, limites, ciclos, reload, backup e navegação.');
})().catch(error => { console.error(error); process.exitCode=1; });
