// Run from the repository root after installing Playwright and building the site.
import console from 'node:console';
import { URL } from 'node:url';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';

const { chromium } = createRequire(resolve('./package.json'))('@playwright/test');
const browser = await chromium.launch();
const root = resolve('dist');
const origin = 'http://127.0.0.1:4144';
const errors = [];
try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: 880 },
      reducedMotion: 'reduce',
    });
    page.setDefaultTimeout(4500);
    page.on('pageerror', (e) => {
      console.error(e.message);
      errors.push(e.message);
    });
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url());
      const file = resolve(root, '.' + decodeURIComponent(url.pathname));
      if (url.origin !== origin || !file.startsWith(root + sep)) return route.abort();
      return route.fulfill({ path: file });
    });
    const go = (path) => page.goto(origin + '/' + path + '.html');
    const locate = (selector) => page.locator(selector).first();
    const click = (selector) => locate(selector).click();
    const fill = (selector, text) => locate(selector).fill(text);
    // Start outside the inbox so this also exercises a browser with no seeded storage.
    await go('buttons');
    const findRecord = async (term) => {
      await page.keyboard.press('Control+k');
      await fill('.flow-finder input', term);
      await page.locator('.flow-result').filter({ hasText: term }).first().click();
    };
    await findRecord('Sarah Miller');
    await page.waitForURL(origin + '/student-profile.html?record=row1');
    await page.locator('main h3').filter({ hasText: 'Sarah Miller' }).first().waitFor();
    await findRecord('Budget Allocation');
    const message = origin + '/mailbox-view.html?message=sample2';
    await page.waitForURL(message);
    await click('[data-flow-message] button.flow-task');
    await fill('dialog.task-editor input[name=title]', 'Check the original email');
    await click('dialog.task-editor button[type=submit]');
    await click('[data-flow-message] a.flow-task');
    await click('dialog.task-editor a[href]');
    await page.waitForURL(message);
    await locate('[data-flow-message] a.flow-task').waitFor();

    await go('mailbox');
    await click('#selectAll');
    assert(await locate('.list-group-item input').isChecked());
    await click('#selectAll');
    await click('.list-group-item-action');
    await click('.col-lg-9 .card-header button');
    await fill('#messageBody', '<b>local draft</b>');
    await click('#saveDraft');
    await page.waitForURL(/folder=drafts/);
    assert.equal(
      await page.evaluate(async () => {
        const records = await window.dashboardRecords('local draft');
        return JSON.stringify(records).includes('local draft');
      }),
      false,
    );
    await page.reload();
    await click('.list-group-item-action');
    assert.equal(
      await locate('#messageBody').evaluate((el) => el.value || el.innerText),
      '<b>local draft</b>'
    );
    await click('#composeForm [type=submit]');
    await page.waitForURL(/folder=sent/);
    await page.reload();
    assert.match(await locate('.list-group-item-action').textContent(), /local draft/);
    assert.equal(await locate('.list-group-item-action').locator('b').count(), 0);
    console.log('Mail passed at', width);
    for (const path of [
      'all-courses',
      'all-professors',
      'departments',
      'library-assets',
      'all-students',
    ]) {
      await go(path);
      const pager = page.locator('main .pagination button');
      await pager.nth(2).click();
      assert.equal(await locate('main .pagination .active').textContent(), '2');
    }
    await fill('main input[type=text]', 'Alex Johnson');
    assert.equal(await page.locator('main .dashboard-grid .dashboard-card.h-100').count(), 1);
    await click('a[href^="edit-student.html?"]');
    await fill('#fullName', 'Student Test');
    await click('main form button[type=submit]');
    await page.waitForURL(/all-students.html/);
    await page.reload();
    assert.match(await locate('main .dashboard-card.h-100 h5').textContent(), /Student Test/);
    await go('library-assets');
    await click('main .asset-card button.btn-outline-success');
    await page.waitForLoadState('domcontentloaded');
    await page.reload();
    assert.equal(await locate('.asset-status').textContent(), 'Checked Out');
    for (const path of [
      'student-profile',
      'professor-profile',
      'course-info',
      'edit-course',
      'edit-student',
      'edit-professor',
      'edit-department',
      'edit-library-assets',
      'add-course',
      'add-professor',
      'add-department',
      'add-library-assets',
    ])
      await go(path);
    console.log('Directories passed at', width);
    await go('index-1');
    await click('main .dropdown-toggle');
    await click('main .dropdown-item');
    assert.equal(
      await page.evaluate(() => window.Chart.getChart('revenueChart').data.labels.length),
      3
    );
    await go('index-2');
    await click('main .d-grid button');
    await page.waitForURL(/add-course.html/);
    await go('analytics');
    await click('main .btn-group button');
    assert.equal(
      await page.evaluate(() => window.Chart.getChart('enrollmentChart').data.labels.length),
      5
    );
    await go('widgets');
    await click('#task2');
    await page.reload();
    assert(await locate('#task2').isChecked());
    await go('dual-list-box');
    await click('#moveAllRight');
    await click('main button.btn-success');
    await page.reload();
    assert.equal(await page.locator('#leftList option').count(), 0);
    console.log('Reports passed at', width);
    await go('events');
    await click('main [data-bs-target="#addEventModal"]');
    await fill('#eventTitle', 'Local session');
    await fill('#eventDate', '2026-12-23');
    await fill('#eventLocation', 'Main Hall');
    await fill('#eventStartTime', '09:00');
    await fill('#eventEndTime', '10:00');
    await locate('#eventCategory').selectOption({ index: 1 });
    await click('#addEventModal button[type=submit]');
    await locate('.event-list h6').filter({ hasText: 'Local session' }).waitFor();
    await page.reload();
    await click('.event-list .calendar-mini');
    await locate('#eventDetailsModal.show').waitFor();
    assert.equal(await locate('#eventDetailsModalLabel').textContent(), 'Local session');
    console.log('Events passed at', width);
    await go('course-payment');
    await fill('#studentId', 'STU2024001');
    await click('#searchStudent');
    assert.equal(await locate('#studentName').inputValue(), 'Student Test');

    await page.goto(origin + '/library-assets.html?lang=ar&theme=dark');
    assert.equal(await locate('html').getAttribute('dir'), 'rtl');
    await locate('#categoryFilter').selectOption({ index: 2 });
    await click('main button.flex-grow-1 + button');
    assert.equal(await locate('#categoryFilter').inputValue(), '');
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
