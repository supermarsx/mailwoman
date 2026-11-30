// t66: the Settings navigation is grouped into categories.
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, fireEvent, screen, within, waitFor } from '@solidjs/testing-library';
import { Settings } from './Settings.tsx';
import { AppContext } from '../state/context.ts';
import { createThemeSlice } from '../state/slices/theme.ts';
import type { SliceContext } from '../state/slices/context.ts';
import type { AppState } from '../state/store.ts';
import { clearSettings, loadSettings } from '../api/settings.ts';
import { renderWithApp } from '../components/appHarness.tsx';
import { AssistService } from '../modules/assist/service.ts';
import { createSettingsNavigation } from './Settings/navigation.tsx';
import { SETTINGS_CATEGORIES, categoryOf, visibleCategories } from './Settings/settingsCategories.ts';

function renderEmbedded(linked = false, section = 'appearance') {
  const ctx = { client: {}, showToast: vi.fn() } as unknown as SliceContext;
  const app = { ...createThemeSlice(ctx), accountId: () => null, linkedMailboxId: () => (linked ? 'linked-1' : null) } as unknown as AppState;
  const navigation = createSettingsNavigation({ section });
  render(() => (
    <AppContext.Provider value={app}>
      <Settings embedded navigation={navigation} onClose={vi.fn()} />
    </AppContext.Provider>
  ));
  return { navigation, nav: screen.getByRole('navigation', { name: 'Settings sections' }) };
}

const groupNames = (nav: HTMLElement): string[] => within(nav).getAllByRole('group').map(group => group.getAttribute('aria-labelledby') ?? '').map(id => document.getElementById(id)?.textContent ?? '');
const desktopEntries=(nav:HTMLElement):HTMLButtonElement[]=>Array.from(nav.querySelectorAll<HTMLButtonElement>('button[data-settings-entry]'));

describe('Settings navigation categories (t66)', () => {
  beforeEach(() => { clearSettings(); localStorage.clear(); });

  it('every section belongs to exactly one category', () => {
    const ids = SETTINGS_CATEGORIES.flatMap(category => category.sections.map(entry => entry.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(categoryOf('linked-accounts')?.id).toBe('account');
    expect(categoryOf('metadata')?.id).toBe('about');
    expect(categoryOf('preferences')).toBeUndefined();
  });

  it('groups the sections under labelled category headings, in order', () => {
    const { nav } = renderEmbedded();
    expect(groupNames(nav)).toEqual(['Account', 'Mail', 'Interface', 'Integrations', 'About']);
    const account = within(nav).getByRole('group', { name: 'Account' });
    expect(within(account).getAllByRole('button').map(button => button.textContent)).toEqual(['Linked mailboxes', 'Identities', 'Signatures', 'Security centre', 'Privacy']);
    // Headings are labels, not entries.
    expect(within(nav).queryByRole('button', { name: 'Account' })).toBeNull();
    const allSections=SETTINGS_CATEGORIES.flatMap(category=>category.sections.map(section=>section.id));
    expect(desktopEntries(nav).map(button=>button.dataset['settingsEntry'])).toEqual(allSections.filter(section=>section!=='assistant'));
  });

  it('hides Assistant settings and search results when off, with an administrator visibility override',async()=>{
    let available=false;
    const config=new AssistService(async()=>Response.json({availability:available?'enabled':'disabled',capabilities:available?['assistant']:[],endpoint_host:null,include_e2ee:false,include_attachments:false}));
    const navigation=createSettingsNavigation({section:'assistant',card:'settings-card-assistant'});
    const {app,result:{container}}=renderWithApp(()=><Settings embedded navigation={navigation} onClose={()=>{}}/>,{deps:{assistService:config}});
    await app.login({username:'me@example.org',password:'p'});
    const setPolicy=(enabled:boolean,show:boolean,locked=false)=>loadSettings({refresh:true,fetcher:async()=>Response.json({settings:{
      'assistant.enabled':{value:enabled,source:'user',locked},
      'assistant.showSettingsWhenDisabled':{value:show,source:'global',locked:true},
    }})});
    const entry=()=>container.querySelector('[data-settings-entry="assistant"]');
    await setPolicy(true,false);
    expect(entry()).not.toBeInTheDocument();
    expect(screen.getByTestId('settings-breadcrumb')).toHaveTextContent('Appearance');
    fireEvent.input(screen.getByRole('searchbox',{name:'Search settings'}),{target:{value:'archive'}});
    expect(container.querySelector('[data-settings-hit="assistant-allowArchive"]')).not.toBeInTheDocument();
    fireEvent.input(screen.getByRole('searchbox',{name:'Search settings'}),{target:{value:''}});
    available=true;await app.assist.loadConfig();
    await waitFor(()=>expect(entry()).toBeVisible());
    await setPolicy(false,false);
    expect(entry()).not.toBeInTheDocument();
    expect(screen.getByRole('checkbox',{name:'Enable AI Assistant'})).toBeEnabled();
    await setPolicy(false,false,true);
    expect(screen.queryByRole('checkbox',{name:'Enable AI Assistant'})).not.toBeInTheDocument();
    available=false;await app.assist.loadConfig();await setPolicy(false,true,true);
    await waitFor(()=>expect(entry()).toBeVisible());
    expect(app.assist.can('assistant')).toBe(false);
  });

  it('keeps linked-account settings visible and explains controls owned by the sign-in account', () => {
    const { nav } = renderEmbedded(true,'security');
    expect(groupNames(nav)).toEqual(['Account', 'Mail', 'Interface','Integrations','About']);
    expect(within(nav).getByRole('button',{name:'Security centre'})).toBeVisible();
    expect(screen.getByText('Managed by the sign-in account')).toBeVisible();
    expect(screen.getByRole('button',{name:'Open primary-account settings'})).toBeVisible();
  });

  it('search keeps the category heading as context and drops empty categories', () => {
    const { nav } = renderEmbedded();
    fireEvent.input(within(nav).getByRole('searchbox', { name: 'Search settings' }), { target: { value: 'nextcloud' } });
    expect(groupNames(nav)).toEqual(['Integrations']);
    expect(within(within(nav).getByRole('group', { name: 'Integrations' })).getByRole('button', { name: 'Nextcloud accounts' })).toBeInTheDocument();
    // A category name is a search term too.
    fireEvent.input(within(nav).getByRole('searchbox', { name: 'Search settings' }), { target: { value: 'integrations' } });
    expect(desktopEntries(nav).map(button => button.textContent)).toEqual(['Nextcloud accounts', 'Package tracking', 'API access']);
    fireEvent.input(within(nav).getByRole('searchbox', { name: 'Search settings' }), { target: { value: 'zzzz' } });
    expect(within(nav).queryAllByRole('group')).toHaveLength(0);
    expect(within(nav).getByRole('status')).toHaveTextContent('No matching settings sections.');
  });

  it('arrow keys move between entries across categories and skip headings', () => {
    const { nav } = renderEmbedded();
    const buttons = desktopEntries(nav);
    const privacy = within(nav).getByRole('button', { name: 'Privacy' });
    privacy.focus();
    fireEvent.keyDown(privacy, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(within(nav).getByRole('button', { name: 'Message display' }));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(privacy);
    fireEvent.keyDown(privacy, { key: 'End' });
    expect(document.activeElement).toBe(buttons.at(-1));
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(buttons[0]);
    fireEvent.keyDown(buttons[0]!, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(buttons.at(-1));
  });

  it('selecting an entry navigates and shows the category above the section', async () => {
    const { nav, navigation } = renderEmbedded();
    expect(screen.getByTestId('settings-breadcrumb')).toHaveTextContent('Interface');
    fireEvent.click(within(nav).getByRole('button', { name: 'Mail rules' }));
    await vi.waitFor(() => expect(navigation.route().section).toBe('rules'));
    expect(within(nav).getByRole('button', { name: 'Mail rules' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('settings-breadcrumb')).toHaveTextContent('Mail');
  });

  it('visibleCategories filters by support and query', () => {
    const groups = visibleCategories(section => section !== 'metadata', 'receipt', id => id);
    expect(groups.map(group => group.category.id)).toEqual(['mail']);
  });

  it('keeps the embedded Settings label and search in navigation without a separate heading or close cross',()=>{
    const {nav}=renderEmbedded();
    expect(screen.queryByRole('heading',{name:'Settings'})).toBeNull();
    expect(screen.queryByRole('button',{name:'Close settings'})).toBeNull();
    const label=within(nav).getByText('Settings',{exact:true}),search=within(nav).getByRole('searchbox',{name:'Search settings'});
    expect(label).toBeVisible();expect(label.compareDocumentPosition(search)&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.input(search,{target:{value:'server metadata'}});
    expect(desktopEntries(nav).map(button=>button.textContent)).toEqual(['Server information']);
    fireEvent.click(within(nav).getByRole('button',{name:'Settings sections'}));
    expect(screen.getByRole('menuitemradio',{name:'Server information'})).toBeVisible();
  });

  it('retains the close control for modal Settings',()=>{
    const ctx={client:{},showToast:vi.fn()} as unknown as SliceContext;
    const app={...createThemeSlice(ctx),accountId:()=>null} as unknown as AppState,onClose=vi.fn();
    render(()=><AppContext.Provider value={app}><Settings onClose={onClose}/></AppContext.Provider>);
    expect(screen.getByRole('dialog',{name:'Settings'})).toBeVisible();
    fireEvent.click(screen.getByRole('button',{name:'Close settings'}));expect(onClose).toHaveBeenCalledOnce();
  });
});

it('searches Language under Regional settings rather than Appearance',()=>{
 const groups=visibleCategories(()=>true,'language',id=>id);
 expect(groups.flatMap(group=>group.sections.map(section=>section.id))).toEqual(['time']);
});
