import { test, expect } from '@playwright/test';
import { USERS, openBrowserAs, detailValue } from './helpers.js';

// The most important journey in OpsDesk, done by three people in three browser windows:
// a user reports a problem, the admin assigns it, the engineer fixes it, the user closes it.
test('report, assign, work, resolve and close, with live updates', async ({ browser }) => {
  const title = `Printer on floor 2 is jammed (${Date.now()})`;

  const admin = await openBrowserAs(browser, USERS.admin);
  const ravi = await openBrowserAs(browser, USERS.user);
  const asha = await openBrowserAs(browser, USERS.engineer);

  // 1. Ravi reports the incident.
  await ravi.goto('/incidents/new');
  await ravi.getByLabel('Title').fill(title);
  await ravi.getByLabel('Description').fill('Paper stuck inside, error light blinking.');
  await ravi.getByLabel('Priority').selectOption('P2');
  await ravi.getByRole('button', { name: 'Submit incident' }).click();

  await expect(ravi).toHaveURL(/\/incidents\/[a-f0-9]{24}$/);
  await expect(ravi.getByRole('heading', { name: title })).toBeVisible();
  await expect(detailValue(ravi, 'Assigned to')).toHaveText('Unassigned');
  const incidentUrl = ravi.url();

  // The admin was not refreshing anything, yet gets a pop-up straight away (Socket.IO).
  await expect(admin.getByRole('status').getByText(title)).toBeVisible();

  // 2. The admin assigns Asha.
  await admin.goto(incidentUrl);
  await admin.getByLabel('Assigned engineer').selectOption({ label: USERS.engineer.name });
  await admin.getByRole('button', { name: 'Assign' }).click();
  await expect(detailValue(admin, 'Assigned to')).toHaveText(USERS.engineer.name);

  // Ravi's open page updates by itself.
  await expect(detailValue(ravi, 'Assigned to')).toHaveText(USERS.engineer.name);

  // 3. Asha starts work and resolves it.
  await asha.goto(incidentUrl);
  await asha.getByRole('button', { name: 'Start work' }).click();
  await expect(detailValue(asha, 'Status')).toHaveText('In progress');

  await asha.getByLabel(/comment/i).fill('Cleared the jam and replaced the roller.');
  await asha.getByRole('button', { name: 'Post comment' }).click();
  await expect(asha.getByText('Cleared the jam and replaced the roller.')).toBeVisible();

  await asha.getByRole('button', { name: 'Mark resolved' }).click();
  await expect(detailValue(asha, 'Status')).toHaveText('Resolved');

  // 4. Ravi confirms the fix and closes it.
  await ravi.reload();
  await ravi.getByRole('button', { name: 'Close incident' }).click();
  await expect(detailValue(ravi, 'Status')).toHaveText('Closed');
  await expect(ravi.getByText('This incident is closed.')).toBeVisible();
});

test('a user cannot open someone else\'s incident', async ({ browser }) => {
  const ravi = await openBrowserAs(browser, USERS.user);
  await ravi.goto('/incidents/new');
  await ravi.getByLabel('Title').fill('Monitor flickers');
  await ravi.getByLabel('Description').fill('Only on the left screen.');
  await ravi.getByRole('button', { name: 'Submit incident' }).click();
  await expect(ravi).toHaveURL(/\/incidents\/[a-f0-9]{24}$/);
  const incidentUrl = ravi.url();

  // A brand-new user (registered through the API) tries to open Ravi's incident.
  const stranger = await browser.newPage();
  const email = `stranger.${Date.now()}@opsdesk.test`;
  const apiUrl = 'http://localhost:5100/api';
  await stranger.request.post(`${apiUrl}/auth/register`, {
    data: { name: 'Stranger', email, password: 'password123' },
  });
  await stranger.goto('/login');
  await stranger.getByLabel('Email').fill(email);
  await stranger.getByLabel('Password').fill('password123');
  await stranger.getByRole('button', { name: 'Log in' }).click();
  await expect(stranger.getByRole('heading', { name: 'Dashboard' })).toBeVisible();

  await stranger.goto(incidentUrl);
  await expect(stranger.getByRole('alert')).toHaveText('Incident not found.');
});
