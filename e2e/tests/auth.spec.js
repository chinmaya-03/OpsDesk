import { test, expect } from '@playwright/test';
import { USERS, PASSWORD, logIn } from './helpers.js';

test('a logged-out visitor is sent to the login page', async ({ page }) => {
  await page.goto('/incidents');

  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: 'Log in to OpsDesk' })).toBeVisible();
});

test('a wrong password shows an error', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill(USERS.user.email);
  await page.getByLabel('Password').fill('wrong-password');
  await page.getByRole('button', { name: 'Log in' }).click();

  await expect(page.getByText('Invalid email or password')).toBeVisible();
});

test('a new person can register, is logged in, and can log out', async ({ page }) => {
  // A unique email each run, so the test also works against a database that was not reset.
  const email = `new.person.${Date.now()}@opsdesk.test`;

  await page.goto('/register');
  await page.getByLabel('Full name').fill('New Person');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel(/^Password/).fill(PASSWORD);
  await page.getByLabel('Confirm password').fill(PASSWORD);
  await page.getByRole('button', { name: /create account/i }).click();

  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  await expect(page.getByText('Welcome back, New Person.')).toBeVisible();

  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test('only admins see the Users page', async ({ page }) => {
  await logIn(page, USERS.user);
  await expect(page.getByRole('link', { name: 'Users' })).toHaveCount(0);

  await page.goto('/users');
  await expect(page.getByRole('heading', { name: 'Admins only' })).toBeVisible();
});
