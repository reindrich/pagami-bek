import { test, expect } from '@playwright/test';

test.describe('Pagami-Bek App Tests', () => {
  
  test('app loads successfully', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    // Wait for React Native Web to render
    await page.waitForTimeout(2000);
    
    // Check that something rendered
    const body = page.locator('body');
    await expect(body).toBeVisible();
    
    // Check there's content
    const content = await body.textContent();
    expect(content).toBeTruthy();
  });

  test('app renders on mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
    
    await expect(page.locator('body')).toBeVisible();
  });

  test('app renders on tablet viewport', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
    
    await expect(page.locator('body')).toBeVisible();
  });

  test('can take screenshot for visual testing', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2000);
    
    // Take screenshot for visual regression
    await page.screenshot({ path: 'test-results/app-screenshot.png', fullPage: true });
  });
});

test.describe('API Integration', () => {
  test('backend API is reachable', async ({ request }) => {
    const response = await request.get('http://localhost:3000/health');
    expect(response.status()).toBe(200);
    
    const json = await response.json();
    expect(json.status).toBe('ok');
    expect(json.services.database).toBe('connected');
    expect(json.services.redis).toBe('connected');
  });

  test('OTP request endpoint works', async ({ request }) => {
    const response = await request.post('http://localhost:3000/auth/otp/request', {
      data: { phoneNumber: '5971234' }
    });
    
    expect(response.status()).toBe(200);
    const json = await response.json();
    expect(json.success).toBe(true);
    expect(json.message).toContain('sent');
  });
});
