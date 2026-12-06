// t120 R11: the notification permission prompt (and its write) waits for this visit's confirmed
// settings, not for a 'ready' map. A kept copy makes the map 'ready' first; here the map is held
// 'ready' with the policy keys present while confirmation is withheld, so a gate that read the
// status instead would show the prompt. (The stale-safe allowlist keeps notification keys out of
// a real kept copy; this checks the second layer on its own.)
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,render,screen} from '@solidjs/testing-library';
import {NotificationPermissionPrompt} from './NotificationPermissionPrompt.tsx';
import {activateAccountPreferences,suspendAccountPreferences} from '../api/accountPreferenceLifecycle.ts';
import {clearSettings,loadSettings,settingsLoadStatus,type SettingEntry} from '../api/settings.ts';
import type {NotificationConfig} from '../screens/Settings/types.ts';

const gate=vi.hoisted(()=>({set:(_value:boolean)=>{}}));
vi.mock('../api/settings.ts',async(importOriginal)=>{
 const actual=await importOriginal<typeof import('../api/settings.ts')>();
 const {createSignal}=await import('solid-js');
 const [withheld,setWithheld]=createSignal(false);
 gate.set=setWithheld;
 return {...actual,settingsConfirmed:()=>!withheld()&&actual.settingsConfirmed()};
});
vi.mock('./toast/toast.ts',()=>({toast:{success:vi.fn(),error:vi.fn()}}));
const config:NotificationConfig={enabled:false,rules:[],quietHours:{enabled:false,start:'22:00',end:'07:00'}};
const entry=(value:boolean):SettingEntry=>({value,locked:false,source:'default'});
afterEach(()=>{cleanup();gate.set(false);suspendAccountPreferences();clearSettings();sessionStorage.clear();vi.restoreAllMocks();vi.unstubAllGlobals();});

it('does not offer or request permission while a ready map is unconfirmed, and offers it once confirmed',async()=>{
 activateAccountPreferences('account','verified_realm_0001');
 gate.set(true);
 await loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:{'notifications.askPermission':entry(true),'notifications.enabled':entry(false)}}),{headers:{'content-type':'application/json'}})});
 const request=vi.fn(async()=> 'granted' as NotificationPermission);
 vi.stubGlobal('Notification',{permission:'default',requestPermission:request});
 const service={notifications:vi.fn(async()=>config),saveNotifications:vi.fn(async(_value:NotificationConfig)=>{})};
 render(()=><NotificationPermissionPrompt service={service}/>);
 expect(settingsLoadStatus()).toBe('ready');
 await new Promise(resolve=>setTimeout(resolve,20));
 expect(screen.queryByRole('dialog')).toBeNull();
 expect(service.notifications).not.toHaveBeenCalled();
 expect(request).not.toHaveBeenCalled();
 gate.set(false);
 expect(await screen.findByRole('button',{name:'Allow notifications'})).toBeInTheDocument();
});
