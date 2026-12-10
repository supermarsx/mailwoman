import {test,expect} from '@playwright/test';
import {login,settingsSurface} from './helpers.ts';
test.use({serviceWorkers:'block'});test.setTimeout(90000);
for(const reducedMotion of ['no-preference','reduce'] as const)test(`settings search scrolls and highlights the exact row (${reducedMotion})`,async({page})=>{
 await page.setViewportSize({width:1280,height:720});await page.emulateMedia({reducedMotion});
 await page.route(/\/api\/settings(?:\?.*)?$/,route=>route.fulfill({json:{settings:{'reader.fontSize':{value:16,source:'default',locked:false},'notifications.askPermission':{value:false,source:'global',locked:true}}}}));
 await login(page);await page.getByRole('button',{name:'Settings',exact:true}).click();
 const screen=settingsSurface(page),search=screen.getByRole('searchbox',{name:'Search settings'});
 await search.fill('reading text size');
 const results=screen.getByRole('region',{name:'Search results'}),result=results.locator('[data-settings-hit="reader-fontSize"]');
 await expect(result).toHaveAccessibleDescription(/Message display/);
 await search.press('ArrowDown');await expect(result).toBeFocused();
 await result.press('Enter');
 const control=screen.locator('#reader-fontSize'),row=control.locator('xpath=ancestor::*[@data-setting-row][1]');
 await expect(control).toBeFocused();await expect(row).toHaveAttribute('data-card-flash','');await expect(row).toBeInViewport({ratio:1});
 expect(await row.evaluate(element=>getComputedStyle(element).outlineStyle)).toBe('solid');
 await expect(search).toHaveValue('');
 await expect(row).not.toHaveAttribute('data-card-flash','');
 await search.fill('Reading font size');await result.click();
 await expect(control).toBeFocused();await expect(row).toHaveAttribute('data-card-flash','');
});

test('narrow Settings keeps more than 30 results in a single reachable scrollport',async({page})=>{
 await login(page);await page.getByRole('button',{name:'Settings',exact:true}).click();
 await page.setViewportSize({width:390,height:844});
 const screen=settingsSurface(page),search=screen.getByRole('searchbox',{name:'Search settings'});
 const pane=screen.getByRole('region',{name:'Search results'}),results=pane.locator('[data-settings-search-result]');
 await search.fill('mail');
 await expect.poll(()=>results.count()).toBeGreaterThan(30);
 await search.press('ArrowDown');await page.keyboard.press('End');
 await expect(results.last()).toBeFocused();
 await expect(results.last()).toBeInViewport({ratio:1});
 expect(await pane.evaluate(element=>element.scrollWidth<=element.clientWidth+1)).toBe(true);
 await page.keyboard.press('Escape');
 await expect(pane).toHaveCount(0);await expect(search).toBeFocused();
});
