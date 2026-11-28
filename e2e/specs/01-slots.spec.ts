import { expect, test } from '@playwright/test';
import { SLOTS_PATH, SLOTS_PIN } from '../lib/data';

test('slots page stays locked until the correct PIN is entered', async ({
  page,
}) => {
  await page.goto(SLOTS_PATH);

  const pinInput = page.getByLabel('Enter PIN');
  const unlockButton = page.getByRole('button', { name: 'Unlock' });
  const placeholder = page.getByText('Coming soon');

  await expect(pinInput).toBeVisible();
  await expect(unlockButton).toBeDisabled();
  await expect(placeholder).toBeHidden();

  await pinInput.fill('000000');
  await unlockButton.click();

  await expect(page.getByRole('alert')).toHaveText('Wrong PIN');
  await expect(pinInput).toHaveValue('');
  await expect(placeholder).toBeHidden();

  await pinInput.fill(SLOTS_PIN);
  await unlockButton.click();

  await expect(placeholder).toBeVisible();
  await expect(pinInput).toBeHidden();
});
