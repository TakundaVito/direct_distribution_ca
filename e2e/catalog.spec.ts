import { test,expect } from '@playwright/test';
test('events navigation and booking tabs work',async({page})=>{
 await page.goto('/products');
 await page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:'Event rentals',exact:true}).click();
 await expect(page).toHaveURL(/\/rentals$/);
 await expect(page.getByRole('heading',{name:'The pieces that bring it together.'})).toBeVisible();
 await page.getByRole('link',{name:'Plan your event',exact:true}).click();
 await expect(page).toHaveURL(/\/bookings$/);
 await expect(page.getByLabel('Rental piece')).toBeVisible();
 await page.getByRole('button',{name:'Photography',exact:true}).click();
 await expect(page.getByRole('combobox',{name:/Package/})).toBeVisible();
 await page.getByRole('button',{name:'Event rental',exact:true}).click();
 await expect(page.getByRole('button',{name:'Event rental',exact:true})).toHaveAttribute('aria-pressed','true');
 await expect(page.getByLabel('Rental piece')).toBeVisible();
});
test('rental search, details and a preview booking request',async({page})=>{
 await page.goto('/rentals');
 await page.getByRole('searchbox',{name:'Search collection'}).fill('arch');
 await expect(page.getByText('1 PIECES IN THE COLLECTION',{exact:false})).toBeVisible();
 await page.locator('a[href="/rentals/arch-rental"]').click();
 await expect(page.getByRole('heading',{name:'Arch Rental',exact:true})).toBeVisible();
 await page.getByLabel('Start date',{exact:true}).fill('2090-01-01');
 await page.getByLabel('End date',{exact:true}).fill('2090-01-02');
 await page.getByRole('button',{name:'Check dates',exact:true}).click();
 await expect(page.getByRole('status')).toContainText('Preview');
 await page.getByRole('link',{name:'Request these dates'}).click();
 await page.getByLabel('Your name',{exact:true}).fill('Preview Customer');
 await page.getByLabel('Email address',{exact:true}).fill('preview@example.com');
 await page.getByRole('button',{name:'Send booking request',exact:true}).click();
 await expect(page.getByRole('status')).toContainText('nothing was saved or sent');
});
test('optional photography fields stay optional',async({page})=>{
 await page.goto('/bookings?type=photography&start=2090-01-01');
 await expect(page.getByRole('combobox',{name:/Package/})).not.toHaveAttribute('required');
 await expect(page.getByRole('checkbox')).not.toBeChecked();
 await expect(page.getByLabel(/Phone number/)).not.toHaveAttribute('required');
});
