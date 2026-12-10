import {expect,it,vi} from 'vitest';
import {clearPublicConfigCache} from './api/publicConfig.ts';
import {applyBranding,brandAssetUrl,refreshBranding} from './branding.ts';
it('refuses arbitrary asset URLs and restores bundled browser icons on removal',()=>{
 expect(brandAssetUrl('https://tracking.invalid/logo.png')).toBeUndefined();
 expect(brandAssetUrl('/api/assets/../../secret')).toBeUndefined();
 const icon=document.createElement('link');icon.rel='icon';icon.href='/favicon.svg';icon.type='image/svg+xml';icon.setAttribute('sizes','any');document.head.append(icon);
 const touch=document.createElement('link');touch.rel='apple-touch-icon';touch.href='/apple-touch-icon.png';touch.setAttribute('sizes','180x180');document.head.append(touch);
 const path=`/api/assets/${'a'.repeat(64)}`;
 applyBranding({brandName:'Team Mail',theme:'light',accent:'blue',loginNotice:null,usernameDomainHint:null,faviconUrl:path});
 expect(icon.getAttribute('href')).toBe(path);expect(icon.type).toBe('image/png');expect(document.title).toBe('Team Mail');
 expect(icon).not.toHaveAttribute('sizes');
 expect(touch).toHaveAttribute('href',path);
 expect(touch).not.toHaveAttribute('sizes');
 applyBranding({brandName:'Mailwoman',theme:'light',accent:'blue',loginNotice:null,usernameDomainHint:null,faviconUrl:null});
 expect(icon.getAttribute('href')).toBe('/favicon.svg');expect(icon.type).toBe('image/svg+xml');expect(icon).toHaveAttribute('sizes','any');icon.remove();
 expect(touch).toHaveAttribute('href','/apple-touch-icon.png');expect(touch).not.toHaveAttribute('type');expect(touch).toHaveAttribute('sizes','180x180');touch.remove();
});

it('refreshes branding after save while an older read is still in flight',async()=>{
 let finishOld!:(response:Response)=>void;
 const previous=new Promise<Response>(resolve=>{finishOld=resolve;});
 const fetch=vi.fn().mockReturnValueOnce(previous).mockResolvedValueOnce(Response.json({brandName:'New Mail'}));
 clearPublicConfigCache();
 vi.stubGlobal('fetch',fetch);
 try{
  const stale=refreshBranding();
  await vi.waitFor(()=>expect(fetch).toHaveBeenCalledTimes(1));
  await refreshBranding(true);
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(document.title).toBe('New Mail');
  finishOld(Response.json({brandName:'Old Mail'}));
  await stale;
  expect(document.title).toBe('New Mail');
 }finally{
  vi.unstubAllGlobals();
  clearPublicConfigCache();
 }
});
