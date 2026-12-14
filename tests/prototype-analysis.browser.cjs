const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

async function verify(page,theme) {
  const url = pathToFileURL('prototipos/'+theme+'.html').href;
  await page.goto(url);
  await page.click('nav [data-page="1"]');
  await page.click('#jump-analysis');
  assert.equal(await page.innerText('#cp-desired-target'),'190');
  assert.equal(await page.locator('.cp-chart svg').count(),2);
  assert.equal(await page.locator('.cp-chart svg:visible, #cp-community .median-meter:visible').count(),0);
  await page.click('#cp-community .cp-panel-toggle');
  assert.equal(await page.locator('#cp-community .median-meter:visible').count(),2);
  await page.click('#cp-community .cp-panel-toggle');
  await page.click('#edit-attributes');
  await page.fill('#demo-level','2800');
  await page.fill('#demo-cp','204,75');
  await page.click('#cp-dialog [type=submit]');
  assert.equal(await page.innerText('#cp-desired-target'),'210');
  await page.locator('.cp-chart .cp-panel-toggle').last().click();
  assert.equal(await page.locator('.cp-chart .cp-panel-content:visible circle').count(),7);
  await page.click('[data-expansion-id^=cp-notes] summary');
  await page.click('#cp-add-note');
  await page.selectOption('#cp-note-role','healer');
  await page.fill('#cp-note-healing','Teste de cura');
  await page.click('#cp-dialog [type=submit]');
  await page.click('.choices [data-char="7"]');
  assert.equal(await page.locator('#cp-desired-target').count(),0);
  assert.equal(await page.locator('[data-expansion-id^=cp-notes] li').count(),0);
  await page.click('.choices [data-char="0"]');
  await page.click('header button[data-theme="modern-dashboard"]');
  assert.match(await page.innerText('[data-expansion-id^=cp-notes]'),/Teste de cura/);
  assert.equal(await page.evaluate(()=>localStorage.length),0);
  await page.reload();
  await page.click('nav [data-page="1"]');
  assert.equal(await page.innerText('#cp-desired-target'),'190');
}

(async()=>{
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({viewport:{width:390,height:844}});
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    for(const theme of ['dark-fantasy','modern-dashboard','obsidian-gold']) await verify(page,theme);
    assert.deepEqual(errors,[]);
    console.log('PASS análise nos três protótipos, gráficos, meta, observações, troca de tema e isolamento.');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});
