import { test, expect } from '@playwright/test';

test.describe('Authentication Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should display phone input screen', async ({ page }) => {
    // Wait for app to load
    await page.waitForLoadState('networkidle');
    
    // Check for phone input screen elements
    await expect(page.getByText('Pagami-Bek')).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Enter your phone number')).toBeVisible();
    await expect(page.getByText('+297')).toBeVisible();
  });

  test('should validate phone number format', async ({ page }) => {
    await page.waitForLoadState('networkidle');
    
    // Try to continue without entering a number
    const continueButton = page.getByRole('button', { name: /continue/i });
    
    // Enter invalid phone number (too short)
    const phoneInput = page.locator('input[type="text"]').first();
    await phoneInput.fill('123');
    
    // Button should be disabled or show error
    await expect(continueButton).toBeDisabled();
  });

  test('should accept valid Aruba phone number', async ({ page }) => {
    await page.waitForLoadState('networkidle');
    
    // Enter valid phone number
    const phoneInput = page.locator('input[type="text"]').first();
    await phoneInput.fill('5971234');
    
    // Continue button should be enabled
    const continueButton = page.getByRole('button', { name: /continue/i });
    await expect(continueButton).toBeEnabled();
  });

  test('should navigate to OTP screen after phone submission', async ({ page }) => {
    await page.waitForLoadState('networkidle');
    
    // Enter valid phone number
    const phoneInput = page.locator('input[type="text"]').first();
    await phoneInput.fill('5971234');
    
    // Click continue
    const continueButton = page.getByRole('button', { name: /continue/i });
    await continueButton.click();
    
    // Should navigate to OTP screen
    await expect(page.getByText(/verification code/i)).toBeVisible({ timeout: 10000 });
  });
});

test.describe('OTP Verification', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate through phone screen first
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    
    const phoneInput = page.locator('input[type="text"]').first();
    await phoneInput.fill('5971234');
    
    const continueButton = page.getByRole('button', { name: /continue/i });
    await continueButton.click();
    
    // Wait for OTP screen
    await expect(page.getByText(/verification code/i)).toBeVisible({ timeout: 10000 });
  });

  test('should display OTP input fields', async ({ page }) => {
    // Should have 6 input fields for OTP
    const otpInputs = page.locator('input[type="text"], input[type="number"]');
    await expect(otpInputs).toHaveCount(6);
  });

  test('should show resend option', async ({ page }) => {
    await expect(page.getByText(/resend/i)).toBeVisible();
  });
});

test.describe('Visual Regression', () => {
  test('phone screen matches snapshot', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000); // Wait for animations
    
    await expect(page).toHaveScreenshot('phone-screen.png', {
      maxDiffPixels: 100,
    });
  });
});
