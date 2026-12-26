// Navigation is the section list (SettingsNav) and a section's own tab row; the
// layout kit adds no navigation of its own (no jump bar, rail, toolbar or collapse).
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {fireEvent,getNodeText,render,screen,waitFor,within} from '@solidjs/testing-library';
import {RetainedSettingsSection} from '../RetainedSettingsSection.tsx';
import {ReaderAppearanceSettings,READER_CARDS} from '../ReaderAppearance.tsx';
import {MailFeaturePreferences} from '../MailFeaturePreferences.tsx';
import {MailInteractionPreferences} from '../MailInteractionPreferences.tsx';
import {FolderRoles} from '../FolderRoles.tsx';
import {SettingsSearchResults} from '../SettingsSearchResults.tsx';
import {SettingsNavigationContext,createSettingsNavigation} from '../navigation.tsx';
import {clearSettings} from '../../../api/settings.ts';
import {t} from '../../../i18n';

let locked=false;
beforeEach(()=>{
 clearSettings();locked=false;localStorage.clear();
 vi.stubGlobal('fetch',vi.fn(async()=>new Response(JSON.stringify({settings:{'reader.fontSize':{value:16,source:'global',locked}}}))));
});
afterEach(()=>{vi.unstubAllGlobals();clearSettings();});
const mount=()=>render(()=><RetainedSettingsSection name="reader" active accountBound={false}>{()=><ReaderAppearanceSettings/>}</RetainedSettingsSection>);
const ALL_KEYS=['colorMode','fontSize','lineHeight','contentWidth','zoom','actionStyle','attachmentsDensity','attachmentsCollapsed','loading','loadingDelayMs','autoHideHeader','scrollHideHeader','scrollHideAttachments','scrollHideRemoteImages','scrollHideLinkedFiles'];

it('keeps every message display setting exactly once within its grouped subtabs',async()=>{
 mount();
 await waitFor(()=>{
  const labels=Array.from(document.querySelectorAll('label'),label=>getNodeText(label).trim().replace(/\s+/g,' '));
  for(const key of ALL_KEYS)expect(labels.filter(text=>text===t(`reader-${key}`)),key).toHaveLength(1);
 });
 expect(READER_CARDS.flatMap(c=>[...c.keys,...(c.leading?[c.leading]:[]),...(c.toggles??[])]).sort()).toEqual([...ALL_KEYS].sort());
 for(const card of READER_CARDS)expect(document.querySelectorAll(`section[id="${card.id}"]`)).toHaveLength(1);
 expect(screen.getAllByRole('tab')).toHaveLength(9);
 expect(screen.queryByRole('search')).toBeNull();
 expect(screen.queryByRole('textbox',{name:/search/i})).toBeNull();
 expect(document.querySelector('[data-kit-toggle],[data-kit-card],[data-kit-grid]')).toBeNull();
 // Resolve names only for buttons exposed by the active tab. In jsdom each
 // accessible button name can trigger a full scan of all retained labels.
 for(const button of screen.queryAllByRole('button'))expect(button).not.toHaveAccessibleName(/collapse all/i);
});
it('keeps the administrator lock note on a held setting',async()=>{
 locked=true;mount();
 await waitFor(()=>expect(document.querySelector('[data-testid=setting-lock-note]')).toBeInTheDocument());
 expect(document.getElementById('reader-fontSize')!).toBeDisabled();
});
it('lists the shortcuts-section cards without dropping a setting',async()=>{
 render(()=><RetainedSettingsSection name="shortcuts" active accountBound={false}>{()=><><MailFeaturePreferences/><MailInteractionPreferences/></>}</RetainedSettingsSection>);
 expect(await screen.findAllByText(t('settings-row-actions-mode'),{selector:'label'})).toHaveLength(1);
 expect(document.querySelectorAll('[data-setting-row]').length).toBeGreaterThanOrEqual(5);
});
it('scrolls to and outlines the card named by the route',async()=>{
 const nav=createSettingsNavigation({section:'reader',card:'reader-card-loading'});
 const scroll=vi.fn();Element.prototype.scrollIntoView=scroll;
 render(()=><SettingsNavigationContext.Provider value={nav}><RetainedSettingsSection name="reader" active accountBound={false}>{()=><ReaderAppearanceSettings/>}</RetainedSettingsSection></SettingsNavigationContext.Provider>);
 await waitFor(()=>expect(scroll).toHaveBeenCalled());
 expect(document.getElementById('reader-card-loading')).toHaveAttribute('data-card-flash');
});
it('opens the dedicated Smart Archive tab from its card route',async()=>{
 const nav=createSettingsNavigation({section:'reader',card:'settings-card-smart-archive'});
 Element.prototype.scrollIntoView=vi.fn();
 render(()=><SettingsNavigationContext.Provider value={nav}><RetainedSettingsSection name="reader" active accountBound={false}>{()=><ReaderAppearanceSettings/>}</RetainedSettingsSection></SettingsNavigationContext.Provider>);
 await waitFor(()=>expect(screen.getByRole('tab',{name:'Smart Archive'})).toHaveAttribute('aria-selected','true'));
 await waitFor(()=>expect(document.getElementById('settings-card-smart-archive')).toBeVisible());
});
it('the section search lists matching settings rows from every section and opens the card',async()=>{
 const open=vi.fn();
 render(()=><SettingsSearchResults id="search-results" query="forward header" supported={()=>true} onClose={()=>undefined} onSelect={open}/>);
 const hit=await screen.findByRole('button',{name:new RegExp(t('settings-quote-style'))});
 fireEvent.click(hit);
 expect(open).toHaveBeenCalledWith(expect.objectContaining({section:'compose',card:'compose-card-addressing',row:hit.getAttribute('data-settings-hit')}));
});
it('Special folders stays visible without a collapsed disclosure when deep-linked',async()=>{
 const nav=createSettingsNavigation({section:'folders',card:'folders-card-roles'});
 Element.prototype.scrollIntoView=vi.fn();
 const folders=()=>[{id:'inbox',name:'Inbox',role:'inbox',mailwomanUpstreamName:'INBOX'}];
 render(()=><SettingsNavigationContext.Provider value={nav}><RetainedSettingsSection name="folders" active accountBound={false}>{()=><FolderRoles folders={folders}/>}</RetainedSettingsSection></SettingsNavigationContext.Provider>);
 const card=document.getElementById('folders-card-roles')!;expect(card).toBeVisible();expect(card.querySelector('details')).toBeNull();expect(within(card).getByRole('heading')).toHaveTextContent(t('settings-folder-role-title'));
});

it('search targets scroll to and highlight the exact setting row, and repeat on a second selection',async()=>{
 const nav=createSettingsNavigation({section:'reader',card:'reader-card-text',row:'reader-fontSize'});
 const scroll=vi.fn();Element.prototype.scrollIntoView=scroll;
 render(()=><SettingsNavigationContext.Provider value={nav}><RetainedSettingsSection name="reader" active accountBound={false}>{()=><ReaderAppearanceSettings/>}</RetainedSettingsSection></SettingsNavigationContext.Provider>);
 const control=document.getElementById('reader-fontSize')!;
 await waitFor(()=>expect(control.closest('[data-setting-row]')).toHaveAttribute('data-card-flash'));
 expect(document.getElementById('reader-card-text')).not.toHaveAttribute('data-card-flash');
 expect(document.activeElement).toBe(control);
 const calls=scroll.mock.calls.length;
 await nav.navigate({section:'reader',card:'reader-card-text',row:'reader-fontSize'});
 await waitFor(()=>expect(scroll.mock.calls.length).toBeGreaterThan(calls));
 expect(control.closest('[data-setting-row]')).toHaveAttribute('data-card-flash');
 await nav.navigate({section:'reader',card:'reader-card-action-placement',row:'reader-action-delete'});
 const action=document.getElementById('reader-action-delete')!;
 await waitFor(()=>expect(action.closest('[data-setting-row]')).toHaveAttribute('data-card-flash'));
 expect(action).toBeVisible();expect(control).not.toBeVisible();
});
