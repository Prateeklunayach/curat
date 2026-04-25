import { test, expect } from '@playwright/test';

test.describe('Smoke Test', () => {
  test('should load the landing page', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Curator/i);
    await expect(page.getByText(/Intelligent Healthcare/i)).toBeVisible();
  });

  test('should navigate to login page', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: /Login/i }).first().click();
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole('button', { name: /Sign In/i })).toBeVisible();
  });

  test('should verify doctor and patient paths exist', async ({ page }) => {
    // Just verifying routes don't 404 immediately
    const doctorRes = await page.request.get('/doctor');
    // Should be a redirect (307) or 200 depending on auth state
    expect(doctorRes.status()).toBeLessThan(400);

    const patientRes = await page.request.get('/patient');
    expect(patientRes.status()).toBeLessThan(400);
  });
});
