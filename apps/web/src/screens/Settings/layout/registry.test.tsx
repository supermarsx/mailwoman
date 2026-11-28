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
import {SETTINGS_REGISTRY,searchRegistry} from './registry.ts';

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
it('finds rows of other sections through the static registry',()=>{
 const hits=searchRegistry('forward header','reader');
 expect(hits.some(h=>h.section==='compose'&&h.row==='quote-style')).toBe(true);
 expect(searchRegistry('forward header','compose').some(h=>h.section==='compose')).toBe(false);
 expect(searchRegistry('','reader')).toEqual([]);
});
