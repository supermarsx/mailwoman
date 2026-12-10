import {AssistantPreferences} from '../AssistantPreferences.tsx';
import {loadCatalog} from '../../../i18n';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {render,screen,waitFor} from '@solidjs/testing-library';
import {RetainedSettingsSection} from '../RetainedSettingsSection.tsx';
import {ReaderAppearanceSettings} from '../ReaderAppearance.tsx';
import {MailFeaturePreferences} from '../MailFeaturePreferences.tsx';
import {MailInteractionPreferences} from '../MailInteractionPreferences.tsx';
import {ComposePreferences} from '../ComposePreferences.tsx';
import {DraftSavePreferences} from '../DraftSavePreferences.tsx';
import {CachePreferences} from '../CachePreferences.tsx';
import {ContactAppearance} from '../ContactAppearance.tsx';
import {UndoRedoPreferences} from '../UndoRedoPreferences.tsx';
import {Preferences} from '../Preferences.tsx';
import {KeyboardShortcuts} from '../KeyboardShortcuts.tsx';
import {createSettingsNavigation} from '../navigation.tsx';
import {loadPrefs} from '../prefs.ts';
import {clearSettings} from '../../../api/settings.ts';
import {t} from '../../../i18n';
import {createRoot} from 'solid-js';
import {setActiveLocale} from '../../../i18n/registry.ts';
import {SETTINGS_REGISTRY,createSettingsSearch} from './registry.ts';

vi.mock('../../../state/context.ts',()=>({useApp:()=>({clearMailCache:()=>undefined})}));
beforeEach(async()=>{await loadCatalog('assist');clearSettings();localStorage.clear();vi.stubGlobal('fetch',vi.fn(async()=>new Response(JSON.stringify({settings:{}}))));});
afterEach(()=>{vi.unstubAllGlobals();clearSettings();});

const SECTIONS:Record<string,()=>unknown>={
 assistant:()=><AssistantPreferences/>,
 reader:()=><><ReaderAppearanceSettings/><ContactAppearance/><CachePreferences/></>,
 shortcuts:()=><><Preferences prefs={loadPrefs} onChange={()=>undefined}/><KeyboardShortcuts navigation={createSettingsNavigation({section:'shortcuts'})}/><MailFeaturePreferences/><MailInteractionPreferences/><UndoRedoPreferences/></>,
 compose:()=><><ComposePreferences/><DraftSavePreferences/></>,
};
// Rows that exist only for some values of another setting.
const CONDITIONAL=new Set(['draft-interval']);

for(const [name,body] of Object.entries(SECTIONS)){
 it(`${name}: every registry row is rendered exactly once and each associated label appears once`,async()=>{
  render(()=><RetainedSettingsSection name={name} active accountBound={false}>{body as ()=>never}</RetainedSettingsSection>);
  await screen.findAllByRole('heading',{level:4});
  const specs=SETTINGS_REGISTRY.filter(c=>c.section===name);
  expect(specs.length).toBeGreaterThan(0);
  for(const card of specs){
   await waitFor(()=>expect(document.querySelectorAll(`[id="${card.id}"]`)).toHaveLength(1));
   for(const row of card.rows){
    if(CONDITIONAL.has(row.id))continue;
    expect(document.querySelectorAll(`[id="${row.id}"]`),row.id).toHaveLength(1);
    const container=document.getElementById(row.id)?.closest('[data-setting-row]');
    const labels=container?.querySelectorAll(`label[for="${row.id}"], :scope > span[id="${row.id}"]`);
    expect(labels?.length,row.label).toBe(1);
    expect(labels?.[0]?.textContent,row.label).toBe(t(row.label));
   }
  }
 });
}
function search(query:string, supported:(section:string)=>boolean=()=>true) {
 return createRoot(dispose=>{
  try {return createSettingsSearch()(query,supported);}
  finally {dispose();}
 });
}

it('ranks the matching setting and includes its section and card context',async()=>{
 await Promise.all(['settings','reader','mail'].map(loadCatalog));
 expect(search('forward header')[0]).toMatchObject({
  kind:'row',section:'compose',row:'quote-style',card:'compose-card-addressing',
  categoryTitle:t('settings-category-mail'),sectionTitle:t('settings-compose-title'),
  cardTitle:t('settings-compose-card-addressing'),label:t('settings-quote-style'),description:t('settings-quote-help'),
 });
 expect(search('forward header',section=>section!=='compose').some(hit=>hit.section==='compose')).toBe(false);
 expect(search('writing background')[0]).toMatchObject({kind:'row',section:'compose',row:'compose-writing-background'});
 expect(search(' , - ')).toEqual([]);
});

it('finds settings, cards and sections through alternative terms',async()=>{
 await Promise.all(['settings','settings-policy','reader','mail'].map(loadCatalog));
 expect(search('how do I change draft autosave')[0]).toMatchObject({kind:'row',section:'compose',row:'draft-save-mode'});
 expect(search('totp authenticator')[0]).toMatchObject({kind:'card',section:'security',card:'twofa-card-totp'});
 expect(search('virtual folder')[0]).toMatchObject({kind:'section',section:'searches'});
 expect(search('settings-card-mailing-lists')).toEqual([]);
});

it('finds sections by category without adding their unrelated rows',()=>{
 const hits=search('integrations');
 expect(hits.filter(hit=>hit.kind==='section').map(hit=>hit.section)).toEqual(['nextcloud','packages','access']);
 expect(hits.some(hit=>hit.row==='search-default-scope')).toBe(false);
});

it('looks up localized labels and alternatives without exposing keyword strings',async()=>{
 const existing=createRoot(dispose=>({find:createSettingsSearch(),dispose}));
 setActiveLocale('pt-PT');
 try {
  await Promise.all(['settings','reader'].map(loadCatalog));
  const hit=existing.find('aumentar texto',()=>true).find(result=>result.row==='reader-fontSize');
  expect(hit).toMatchObject({label:'Tamanho da letra de leitura (px)',sectionTitle:'Apresentação das mensagens'});
 } finally {existing.dispose();setActiveLocale('en');}
});
