import { expect } from '@playwright/test';

// The users created by backend/scripts/seedTestData.js
export const USERS = {
  admin: { name: 'Olivia Admin', email: 'admin@opsdesk.test' },
  engineer: { name: 'Asha Engineer', email: 'asha@opsdesk.test' },
  user: { name: 'Ravi User', email: 'ravi@opsdesk.test' },
};
export const PASSWORD = 'password123';

// Logs in through the real login form and waits for the dashboard.
export const logIn = async (page, person) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill(person.email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Log in' }).click();

  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
};

// Opens a separate browser window with its own login (like a second person on another computer).
export const openBrowserAs = async (browser, person) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  await logIn(page, person);
  return page;
};

// The value next to a label on the incident detail page, e.g. detailValue(page, 'Assigned to').
export const detailValue = (page, label) => {
  return page.locator('dt', { hasText: label }).locator('xpath=following-sibling::dd[1]');
};
