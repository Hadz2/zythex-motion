/**
 * End-to-end test of the editing studio at an iPhone viewport.
 * Run: npm run build && npx vite preview --port 4173 & node tests/studio.e2e.cjs
 */
const { chromium, devices } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const URL = process.env.STUDIO_URL || 'http://localhost:4173/';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'zx-e2e-'));
// 4×4 red PNG
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAEklEQVR4nGP4z8AARwzEcQAAMm8H+R1lE9IAAAAASUVORK5CYII=', 'base64');
fs.writeFileSync(path.join(tmp, 'logo.png'), PNG);

let passed = 0;
const step = async (name, fn) => {
  try {
    await fn();
    passed++;
    console.log('✓', name);
  } catch (e) {
    console.log('✗', name, '\n   ', e.message.split('\n')[0]);
    process.exitCode = 1;
  }
};

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['iPhone 14 Pro'], deviceScaleFactor: 1, acceptDownloads: true });
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));

  const tab = (t) => p.click(`.ed-tabs >> text="${t}"`);
  const screen = () => p.locator('.ed-screen').screenshot();
  const totalTime = async () => (await p.locator('.time i').textContent()).replace('/ ', '').trim();
  const savedState = () => p.locator('[data-testid="saved"]').textContent();
  const waitSaved = () => p.waitForFunction(() => document.querySelector('[data-testid="saved"]')?.textContent?.includes('Saved'), null, { timeout: 5000 });

  await p.goto(URL);

  await step('library lists the three protected originals', async () => {
    for (const id of ['TheVault', 'TheVaultLaunch', 'TheVaultResearch', 'Checkout', 'LaunchCase']) await p.waitForSelector(`[data-testid="card-original-${id}"]`);
    assert.equal(await p.locator('.ed-badge').count(), 5);
    await p.waitForSelector('[data-testid="card-original-TheVaultLaunch"]');
  });

  await step('open The Launch Case and play the preview', async () => {
    await p.click('[data-testid="card-original-LaunchCase"] .ed-btn.primary');
    await p.waitForSelector('[data-testid="preview"]');
    assert.equal(await totalTime(), '0:15.0');
    assert.equal(await p.locator('.ed-marker').count(), 7);
    await p.click('button[aria-label="Play"].primary, .transport .primary');
    await p.waitForTimeout(800);
    const t = await p.locator('.time span').first().textContent();
    assert.ok(!t.startsWith('0:00.0'), `playhead did not move (${t})`);
    await p.click('.transport .primary'); // pause
  });

  await step('timeline: next/previous scene and six playback speeds', async () => {
    await p.click('[aria-label="Next scene"]');
    await p.waitForTimeout(200);
    assert.match(await p.locator('.scene-no').textContent(), /^[23]\/7/);
    await p.click('[aria-label="Previous scene"]');
    await p.click('[aria-label="Previous scene"]');
    await p.waitForTimeout(200);
    assert.match(await p.locator('.scene-no').textContent(), /^1\/7/);
    const speeds = await p.locator('select[aria-label="Playback speed"] option').allTextContents();
    assert.deepEqual(speeds, ['0.25×', '0.5×', '0.75×', '1×', '1.5×', '2×']);
    await p.selectOption('select[aria-label="Playback speed"]', '0.5');
  });

  await step('quality selector changes the preview and persists', async () => {
    await p.locator('.ed-marker').nth(5).click(); // grand reward
    await p.waitForTimeout(600);
    const full = await screen();
    await p.selectOption('select[aria-label="Preview quality"]', 'performance');
    await p.waitForTimeout(800);
    const perf = await screen();
    assert.ok(!full.equals(perf), 'performance preview should look different (lighter effects)');
    await p.selectOption('select[aria-label="Preview quality"]', 'full');
  });

  await step('editing text updates the preview', async () => {
    await p.locator('.ed-marker').nth(1).click(); // BOGO
    await p.waitForTimeout(300);
    for (let i = 0; i < 40; i++) await p.click('[aria-label="Next frame"]');
    await p.waitForTimeout(400);
    const before = await screen();
    await p.click('[data-testid="edit-ad"]');
    const bogo = p.locator('textarea').nth(1);
    const orig = await bogo.inputValue();
    assert.match(orig, /BUY ONE/);
    await bogo.fill('BUY TWO\nGET ONE\n*FREE.*');
    await p.waitForTimeout(700);
    const after = await screen();
    assert.ok(!before.equals(after), 'preview did not change');
  });

  await step('autosave + persistence after reload', async () => {
    await waitSaved();
    await p.reload();
    await p.waitForSelector('[data-testid="preview"]');
    await p.click('[data-testid="edit-ad"]');
    assert.match(await p.locator('textarea').nth(1).inputValue(), /BUY TWO/);
  });

  await step('undo / redo', async () => {
    const ta = p.locator('textarea').nth(1);
    await ta.fill('BUY THREE\nGET ONE\n*FREE.*');
    await p.locator('.ed-title').click(); // blur
    await p.click('[aria-label="Undo"]');
    assert.match(await ta.inputValue(), /BUY TWO/);
    await p.click('[aria-label="Redo"]');
    assert.match(await ta.inputValue(), /BUY THREE/);
  });

  await step('scene duration / speed recalculates the timeline', async () => {
    await tab('Scenes');
    await p.locator('.ed-scene').first().locator('.ed-seg >> text="1.5×"').click();
    await p.waitForTimeout(300);
    assert.equal(await totalTime(), '0:14.4'); // hook 1.8s → 1.2s
    await p.locator('.ed-scene').nth(2).locator('[aria-label="Enabled"]').click(); // disable anticipation
    await p.waitForTimeout(300);
    assert.equal(await totalTime(), '0:13.0');
    assert.equal(await p.locator('.ed-marker').count(), 6);
  });

  await step('duplicate a scene, reorder it, delete it', async () => {
    await p.locator('.ed-scene').first().locator('text="Duplicate"').click();
    assert.equal(await p.locator('.ed-scene').count(), 8);
    assert.equal(await p.locator('.ed-marker').count(), 7);
    await p.locator('.ed-scene').nth(1).locator('text="↓"').click();
    const del = p.locator('.ed-scene').nth(2).locator('text="Delete"');
    await del.click();
    await p.locator('.ed-scene').nth(2).locator('text="Tap again to confirm"').click();
    assert.equal(await p.locator('.ed-scene').count(), 7);
  });

  await step('motion presets', async () => {
    await tab('Motion');
    await p.click('text="High"');
    await p.waitForTimeout(200);
    const out = await p.locator('.ed-slider output').first().textContent();
    assert.notEqual(out, '100%');
  });

  await step('audio: music toggle, track volume, scene mute', async () => {
    await tab('Audio');
    const music = p.locator('[aria-label="Music on"]');
    assert.equal(await music.getAttribute('aria-checked'), 'true');
    await music.click();
    assert.equal(await music.getAttribute('aria-checked'), 'false');
    await p.locator('.ed-item summary').first().click();
    const vol = p.locator('.ed-item[open] input[type=range]').first();
    await vol.fill('0.5');
    await p.waitForTimeout(100);
    assert.match(await p.locator('.ed-item[open] summary').first().textContent(), /50%/);
    await p.locator('[aria-label="Scene sound"]').first().click();
    assert.equal(await p.locator('[aria-label="Scene sound"]').first().getAttribute('aria-checked'), 'false');
  });

  await step('upload an image from the device and use it', async () => {
    await tab('Assets');
    await p.locator('.ed-image').first().locator('text="Replace"').click();
    await p.locator('.ed-picker input[type=file]').setInputFiles(path.join(tmp, 'logo.png'));
    await p.waitForSelector('.ed-image-meta small:has-text("logo.png")');
    await waitSaved();
  });

  let exportedFile;
  await step('project export file', async () => {
    await tab('Project');
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('text="Export project file"')]);
    exportedFile = path.join(tmp, dl.suggestedFilename());
    await dl.saveAs(exportedFile);
    const data = JSON.parse(fs.readFileSync(exportedFile, 'utf8'));
    assert.equal(data.format, 'zythex-motion-project');
    assert.equal(Object.keys(data.assets).length, 1, 'uploaded image should be bundled');
  });

  await step('save + restore a version', async () => {
    await p.fill('input[placeholder="Label (optional)"]', 'checkpoint');
    await p.click('.ed-section:has-text("Versions") >> text="Save"');
    await p.waitForSelector('text=checkpoint');
    await tab('Scenes');
    await p.locator('.ed-scene').first().locator('text="Reset all"').or(p.locator('text="Reset all"')).first().click();
    await p.click('text="Tap again to confirm"');
    assert.equal(await totalTime(), '0:15.0');
    await tab('Project');
    await p.click('text="Restore"');
    await p.click('text="Restore?"');
    assert.equal(await totalTime(), '0:13.0');
  });

  await step('original cannot be deleted; duplicate can', async () => {
    assert.equal(await p.locator('text="Delete project"').count(), 0);
    await p.locator('.ed-section:has-text("Project") >> text="Duplicate"').first().click();
    await p.waitForFunction(() => document.querySelector('[data-testid="doc-name"]')?.textContent?.endsWith('copy'));
    await p.click('[data-testid="edit-ad"]');
    await tab('Project');
    await p.click('text="Delete project"');
    await p.click('text="Tap again to delete"');
    await p.waitForSelector('[data-testid="card-original-LaunchCase"]');
    assert.equal(await p.locator('text="The Launch Case copy"').count(), 0);
  });

  await step('import a project file', async () => {
    await p.click('[data-testid="card-original-Checkout"] .ed-btn.primary');
    await p.click('[data-testid="edit-ad"]');
    await tab('Project');
    await p.locator('.ed-section:has-text("Import") input[type=file]').setInputFiles(exportedFile);
    await p.waitForFunction(() => document.querySelector('[data-testid="doc-name"]')?.textContent?.includes('(imported)'));
    assert.equal(await totalTime(), '0:13.0');
  });

  await step('reset original to the designed version', async () => {
    await p.click('[aria-label="Back to projects"]');
    await p.click('[data-testid="card-original-LaunchCase"] .ed-btn.primary');
    await p.click('[data-testid="edit-ad"]');
    await tab('Project');
    await p.click('text="Reset to original"');
    await p.click('text="Tap again to confirm"');
    assert.equal(await totalTime(), '0:15.0');
  });

  await step('promotion fields + BOGO-guarantee validation blocks export', async () => {
    await tab('Export');
    for (const l of ['Promotion status', 'Official rules', 'Eligibility', 'Entry method', 'Prize disclosure', 'Restrictions']) await p.waitForSelector(`.ed-label:has-text("${l}")`);
    assert.equal(await p.locator('.ed-notice.error').count(), 0);
    await tab('Text');
    const reward9 = p.locator('details.ed-item').filter({ hasText: 'Reward 9' });
    await reward9.locator('summary').click();
    await reward9.locator('[aria-label="Includes BOGO"]').click();
    await tab('Export');
    await p.waitForSelector('.ed-notice.error');
    assert.match(await p.locator('.ed-draft').textContent(), /blocking/);
    await p.click('[aria-label="Undo"]');
    await p.waitForTimeout(200);
    assert.equal(await p.locator('.ed-section:has-text("Promotion checks") .ed-notice.error').count(), 0);
  });

  await step('export video is disabled without a token, and a bad token is reported', async () => {
    await tab('Export');
    assert.equal(await p.locator('button:has-text("EXPORT VIDEO")').isDisabled(), true);
    // Answer GitHub calls locally (a real 401 shape), so the check does not depend on the network.
    await p.route('https://api.github.com/**', (r) => r.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ message: 'Bad credentials' }) }));
    await p.fill('input[type=password]', 'github_pat_invalid');
    await p.click('text="Save & test"');
    await p.waitForSelector('.ed-notice.error:has-text("Bad credentials")', { timeout: 15000 });
    await p.unroute('https://api.github.com/**');
  });

  for (const id of ['TheVault', 'TheVaultLaunch', 'TheVaultResearch', 'Checkout', 'LaunchCase']) {
    await step(`${id}: text edits update the preview in every scene with copy`, async () => {
      await p.click('[aria-label="Back to projects"]');
      await p.click(`[data-testid="card-original-${id}"] .ed-btn.primary`);
      await p.click('[data-testid="edit-ad"]');
      const sections = p.locator('.ed-sheet-body > div > .ed-section');
      const n = await sections.count();
      const changed = [];
      for (let i = 0; i < n; i++) {
        const sec = sections.nth(i);
        const title = await sec.locator('h3').textContent();
        await sec.locator('text="View"').click();
        await p.waitForTimeout(500);
        const before = await screen();
        const input = sec.locator('textarea.ed-input, input.ed-input:not(.num)').first();
        await input.fill('ZYTHEX TEST');
        await p.waitForTimeout(600);
        const after = await screen();
        changed.push(`${title}: ${before.equals(after) ? 'unchanged' : 'changed'}`);
      }
      console.log('   ', changed.join(' · '));
      assert.ok(changed.every((c) => c.endsWith('changed') && !c.endsWith('unchanged')), 'some scene did not update');
      await tab('Project');
      await p.click('text="Reset to original"');
      await p.click('text="Tap again to confirm"');
    });
  }

  assert.deepEqual(errors, [], 'page errors: ' + errors.join('; '));
  console.log(`\n${passed} checks passed${process.exitCode ? ' — SOME FAILED' : ''}`);
  await browser.close();
})();
