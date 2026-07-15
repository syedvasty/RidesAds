import { expect, test } from '@playwright/test';

for (const portal of [
  {name:'advertiser',url:'http://127.0.0.1:3100/login',heading:'Welcome back'},
  {name:'administrator',url:'http://127.0.0.1:3101/login',heading:'Operations sign in'},
]) test(`${portal.name} login is usable and security hardened`,async({page})=>{const response=await page.goto(portal.url);expect(response?.status()).toBe(200);await expect(page.getByRole('heading',{name:portal.heading})).toBeVisible();await expect(page.getByLabel('Email address')).toBeVisible();await expect(page.getByLabel('Password')).toHaveAttribute('type','password');expect(response?.headers()['x-powered-by']).toBeUndefined();expect(response?.headers()['content-security-policy']).toContain("frame-ancestors 'none'");expect(response?.headers()['strict-transport-security']).toContain('max-age=31536000')});
