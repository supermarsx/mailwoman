import {afterEach, expect, it} from 'vitest';
import {render, waitFor} from '@solidjs/testing-library';
import {clearSettings, loadSettings} from '../api/settings.ts';
import {useInterfacePreferences} from './interfacePreferences.ts';
import {interfacePixels} from './interfaceScale.ts';
afterEach(()=>{clearSettings();document.documentElement.removeAttribute('style');});
it.each([150, 400])('applies %i percent independently of body zoom and resets account-owned scale',async(scale)=>{
 await loadSettings({fetcher:async()=>new Response(JSON.stringify({settings:{'appearance.uiScale':{value:scale,source:'global',locked:true},'reader.zoom':{value:80,source:'user',locked:false}}}))});
 const view=render(()=>{useInterfacePreferences();return null;});
 expect(document.documentElement.style.getPropertyValue('--mw-ui-zoom')).toBe(String(scale / 100));
 expect(interfacePixels(48)).toBe(4800 / scale);
 clearSettings();expect(document.documentElement.style.getPropertyValue('--mw-ui-zoom')).toBe('');view.unmount();
});
it('applies policy text settings and clears them on account reset and unmount',async()=>{
 const values:Record<string,unknown>={'appearance.fontSize':20,'appearance.fontWeight':'500','appearance.fontColor':'#123abc','appearance.lowContrast':true};
 await loadSettings({fetcher:async()=>new Response(JSON.stringify({settings:Object.fromEntries(Object.entries(values).map(([key,value])=>[key,{value,source:'domain',locked:true}]))}))});
 const view=render(()=>{useInterfacePreferences();return null;});const style=document.documentElement.style;
 await waitFor(()=>expect(style.getPropertyValue('--mw-ui-font-size')).toBe('20px'));
 expect(style.getPropertyValue('--mw-ui-font-weight')).toBe('500');expect(style.getPropertyValue('--mw-ui-text-color')).toBe('#123abc');expect(style.getPropertyValue('--mw-ui-text-mix')).toBe('82%');
 expect(style.getPropertyValue('--mw-ui-text-active')).toBe('var(--mw-ui-text-mixed)');
 clearSettings();await waitFor(()=>expect(style.getPropertyValue('--mw-ui-text-color')).toBe(''));expect(style.getPropertyValue('--mw-ui-text-active')).toBe('');view.unmount();expect(style.getPropertyValue('--mw-ui-font-size')).toBe('');
});

it('treats the built-in weight as the selected typeface’s default',async()=>{
 const loadWeight=(source:string)=>loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:{'appearance.fontWeight':{value:'400',source,locked:false}}}))});
 await loadWeight('default');
 const view=render(()=>{useInterfacePreferences();return null;});const style=document.documentElement.style;
 expect(style.getPropertyValue('--mw-ui-font-weight')).toBe('var(--mw-ui-preset-font-weight, 400)');
 await loadWeight('user');
 expect(style.getPropertyValue('--mw-ui-font-weight')).toBe('400');view.unmount();
});
