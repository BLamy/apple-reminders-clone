import { test, expect } from '@playwright/test';

test('todo-crud', async ({ page }) => {
  await page.goto('/todos');

  // Empty state
  await expect(page.getByText('No todos yet. Add one above.')).toBeVisible();

  // Add first todo
  await page.getByRole('textbox', { name: 'What needs to be done?' }).fill('Buy groceries');
  await page.getByRole('button', { name: 'Add' }).click();
  await expect(page.getByText('Buy groceries')).toBeVisible();
  await expect(page.getByText('1 remaining')).toBeVisible();

  // Add second todo
  await page.getByRole('textbox', { name: 'What needs to be done?' }).fill('Walk the dog');
  await page.getByRole('button', { name: 'Add' }).click();
  await expect(page.getByText('Walk the dog')).toBeVisible();
  await expect(page.getByText('2 remaining')).toBeVisible();

  // Input should clear after adding
  await expect(page.getByRole('textbox', { name: 'What needs to be done?' })).toHaveValue('');

  // Toggle first todo as completed
  await page.getByRole('listitem').filter({ hasText: 'Buy groceries' }).getByRole('button').first().click();
  await expect(page.getByText('1 remaining')).toBeVisible();
  await expect(page.getByText('1 completed')).toBeVisible();

  // Delete completed todo
  await page.getByRole('listitem').filter({ hasText: 'Buy groceries' }).getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByText('Buy groceries')).not.toBeVisible();
  await expect(page.getByRole('listitem')).toHaveCount(1);
  await expect(page.getByText('1 remaining')).toBeVisible();
  await expect(page.getByText('0 completed')).toBeVisible();
});
