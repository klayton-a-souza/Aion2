const assert = require('node:assert/strict');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const {pathToFileURL} = require('node:url');
const path = require('node:path');
const {seedDashboard} = require('./dashboard-account.fixture.cjs');

(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({reducedMotion:'reduce'});
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(pathToFileURL(path.resolve('index.html')).href+'#characters');
    await seedDashboard(p);
    await p.evaluate(() => {
      for (let i=1;i<=3;i++) AION_STATE.data.characters.push({id:'extra'+i,name:'Extra '+i,className:'Cantor',ilevel:i,type:'alt'});
      const add = (name,options={}) => saveActivity({name,frequency:'daily',scope:'character',characterId:'main',...options});
      toggleActivity(add('Missão').id,true);
      add('Corridas',{frequency:'weekly',tracking:'count',goal:3});
      add('Inativa').active=false;
      add('Removida',{characterId:'extra1'});
      AION_STATE.data.characters.find(c=>c.id==='extra1').id='replacement';
      saveState();
      renderApp();
      navigateTo('characters');
    });
    await p.click('#add-character');
    await p.fill('#character-name','Aurora');
    await p.fill('#character-class','Arqueira');
    await p.fill('#character-ilevel','3000');
    await p.selectOption('#copy-routine','main');
    await p.click('#character-form button[type=submit]');
    await p.reload();
    await p.fill('#roster-search','cleriga');
    assert.equal(await p.locator('[data-roster-character]').count(),1);
    await p.fill('#roster-search','');
    await p.selectOption('#roster-sort','low-cp');
    assert.match(await p.locator('[data-roster-character]').first().innerText(),/MästerFuria/);
    await p.selectOption('#roster-sort','low-level');
    assert.match(await p.locator('[data-roster-character]').first().innerText(),/Extra 1/);
    await p.selectOption('#roster-sort','ilevel');
    const first = p.locator('[data-roster-character]').first();
    assert.match(await first.innerText(),/Aurora/);
    await first.click();
    assert.match(await p.locator('#character-detail img[src*="ranger"]').first().getAttribute('src'),/ranger/);
    await p.click('[data-action=edit]');
    assert.equal(await p.isVisible('#copy-routine'),false);
    await p.keyboard.press('Escape');
    await p.evaluate(()=>navigateTo('activities'));
    const owner = p.locator('[data-matrix-owner]').filter({hasText:'Aurora'});
    assert.match(await owner.innerText(),/0 \/ 1/);
    assert.match(await p.innerText('.matrix-stats'),/1 de 3/);
    assert.equal(await p.locator('.matrix-scroll tbody tr').count(),1);
    for (const width of [1440,820,390]) {
      await p.setViewportSize({width,height:900});
      for (const route of ['home','characters','activities']) {
        await p.evaluate(r=>navigateTo(r),route);
        if (route==='characters') {
          await p.locator('[data-roster-character="main"]').click();
          for (const size of ['', '200%']) {
            await p.evaluate(s=>document.documentElement.style.fontSize=s,size);
            const fits=await p.locator('.character-roster-choice').evaluateAll(items=>items.every(item=>{
              const box=item.getBoundingClientRect();
              const text=item.querySelector('.character-roster-name').getBoundingClientRect();
              return text.top>=box.top && text.bottom<=box.bottom && item.scrollWidth<=item.clientWidth;
            }));
            assert(fits,'Conteúdo fora da ficha na lista em '+width+'px '+size);
          }
          await p.evaluate(()=>document.documentElement.style.fontSize='');
        }
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route+' '+width);
        if (process.env.A2_EVIDENCE_DIR) await p.screenshot({path:path.join(process.env.A2_EVIDENCE_DIR,'eight-'+route+width+'.png')});
      }
    }
    await p.selectOption('#matrix-status','pending');
    assert.equal(await p.locator('.matrix-scroll thead th').count(),2);
    await owner.click();
    assert.equal(await p.locator('.matrix-scroll').count(),0);
    await p.getByRole('checkbox',{name:/Missão · Aurora/}).click();
    assert.match(await owner.innerText(),/100%/);
    await p.click('#activity-mode-weekly');
    await p.getByRole('button',{name:/Aumentar execuções · Corridas · Aurora/}).click();
    await p.reload();
    assert.deepEqual(await p.evaluate(()=> {
      const data=AION_STATE.data;
      const id=data.characters.find(c=>c.name==='Aurora').id;
      return [activityStats('daily').done,...data.activities.filter(a=>a.characterId===id).map(a=>activityValue(a))];
    }),[2,1,1]);
    await p.evaluate(() => {
      const alts = AION_STATE.data.characters.filter(c=>c.type!=='main');
      alts.forEach((c,i)=>{ c.combatPower=[114.6,120.53,120.87,null,0,6.69,6.15][i]; });
      renderApp();
      navigateTo('home');
    });
    const original = await p.evaluate(()=>JSON.stringify(AION_STATE.data));
    const order = () => p.locator('.alt-scroll tbody tr').evaluateAll(rows=>rows.map(r=>r.dataset.accountCharacter));
    const level = p.locator('[data-secondary-sort=ilevel]');
    const cp = p.locator('[data-secondary-sort=combatPower]');
    await level.click();
    assert.equal((await order()).at(-1),'replacement');
    await level.press('Enter');
    assert.equal((await order())[0],'replacement');
    await level.click();
    await cp.click();
    assert.equal((await order()).length,8);
    assert.deepEqual((await order()).slice(0,4),['main','sorcerer','cleric','templar']);
    await cp.click();
    assert.equal((await order())[0],'extra2');
    assert.equal((await order()).at(-1),'replacement');
    await p.evaluate(()=>renderApp());
    assert.equal((await order())[0],'extra2');
    assert.equal(await p.locator('.alt-scroll [aria-sort]').getAttribute('aria-sort'),'ascending');
    assert.equal(await p.evaluate(()=>JSON.stringify(AION_STATE.data)),original);
    await seedDashboard(p);
    await p.evaluate(()=>{
      for(const characterId of ['templar','cleric']){
        saveActivity({name:'Missão diária',frequency:'daily',scope:'character',characterId});
      }
      saveState();
    });
    await p.reload();
    const home=p.locator('#activities-summary');
    const toggle=p.locator('#account-checklists > summary');
    assert.equal(await home.isVisible(),false);
    await toggle.click();
    const selected=home.locator('[data-home-pick][aria-pressed=true]');
    assert.equal(await selected.getAttribute('data-home-pick'),'templar');
    assert.equal(await p.evaluate(()=>interfaceCharacter().id),'main');
    const categories=home.locator('#dashboard-activity-list-daily .home-category');
    assert.equal(await categories.count(),2);
    assert.equal(await home.locator('.home-category[open]').count(),0);
    await categories.first().locator('summary').press('Enter');
    assert.equal(await home.locator('.home-category[open]').count(),1);
    await home.locator('#home-pending').check();
    await home.getByRole('checkbox',{name:/Missão diária/}).click();
    assert.equal(await home.getByRole('checkbox',{name:/Missão diária/}).count(),0);
    await home.locator('#home-next').click();
    assert.equal(await selected.getAttribute('data-home-pick'),'cleric');
    assert.equal(await home.locator('.home-category[open]').count(),0);
    await categories.last().locator('summary').click();
    await home.getByRole('checkbox',{name:/Atividade de teste da conta/}).click();
    await p.reload();
    assert.equal(await home.isVisible(),false);
    await toggle.click();
    assert.equal(await selected.getAttribute('data-home-pick'),'cleric');
    assert.equal(await home.locator('.home-category[open]').count(),0);
    for(const summary of await categories.locator('summary').all())await summary.click();
    assert.equal(await home.getByRole('checkbox',{name:/Missão diária/}).isChecked(),false);
    assert.equal(await home.getByRole('checkbox',{name:/Atividade de teste da conta/}).isChecked(),true);
    assert.match(await p.locator('#account-routine-daily').innerText(),/2 de 3/);
    assert.deepEqual(errors,[]);
    console.log('PASS oito personagens, busca, cópia independente, filtros, totais, recarga e três larguras.');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
