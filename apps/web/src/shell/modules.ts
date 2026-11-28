import type { IconName } from '../components/Icon.tsx';
// FROZEN app-shell module registry (plan §2.5) — the V2-lesson wiring contract.
// e0 authors this registry + the four stub module entries + their route stubs;
// the four Batch-B web builders (e4–e7) fill each module's `mount()` + views;
// **e10 registers them into the running shell nav/router and asserts each is
// reachable** (the explicit mount step V2 lacked, plan risk #1). e10 now points
// each `mount()` at the ENGINE-BACKED host (`./mounts.tsx`): the mock backends are
// gone from the running app (Calendar renders over `app.calendarController()`;
// Tasks/Notes/Contacts render over their slices, which speak `client.jmap`). The
// shell router (`./router.ts`) turns the `route` fields below into live surfaces.
//
// The registry is the single source of truth for the shell: nav-rail entries,
// per-module ribbon tabs, command-palette entries, and routes all derive from
// it, so a module cannot ship "unit-green but unmounted".

import { lazy, type JSX } from 'solid-js';
import { t } from '../i18n/index.ts';

// Each module is lazy-loaded into its own chunk, off the login→inbox mail
// critical path (plan risk #10 / e11 bundle gate). Calendar routes through the
// engine-backed host (`./mounts.tsx`); Tasks/Notes/Contacts are engine-backed via
// their slices, so their module components are lazy-imported directly. These are
// module-level constants (stable references) so `mount()` never re-creates them.
const CalendarMount = lazy(() => import('./mounts.tsx'));
const TasksMount = lazy(() => import('../modules/tasks/index.tsx').then((m) => ({ default: m.TasksModule })));
const NotesMount = lazy(() => import('../modules/notes/index.tsx').then((m) => ({ default: m.NotesModule })));
const ContactsMount = lazy(() => import('../modules/contacts/index.tsx').then((m) => ({ default: m.ContactsModule })));
const NotificationsMount = lazy(() => import('../modules/notifications/index.tsx'));
export const NOTIFICATIONS_MODULE:AppModule={id:'notifications',get label(){return t('common-module-notifications');},icon:'bell',route:'/notifications',mount:()=>NotificationsMount,ribbonTabs:[],commandPaletteEntries:[]};

/** A module's root view component (a Solid component function). */
export type ModuleComponent = () => JSX.Element;

/** A ribbon tab a module contributes to the shell ribbon (§2.5). */
export interface RibbonTabEntry {
  id: string;
  label: string;
}

/** A command-palette entry a module contributes (§2.5). `run` is wired to real
 *  actions by each module / e10; the registry only declares the seam. */
export interface CommandPaletteEntry {
  id: string;
  label: string;
  run: () => void;
}

/**
 * One mountable app module (§2.5). `mount()` returns the module's root
 * component — a factory (not the component directly) so e10 can lazy-load it
 * off the mail critical path via a dynamic import (plan risk #10).
 */
export interface AppModule {
  /** Stable module id (`'calendar' | 'tasks' | 'notes' | 'contacts'`). */
  id: string;
  /** Nav-rail label, in the active locale (the entries below read it through a
   *  getter, so the nav follows a language switch). */
  readonly label: string;
  /** Native SVG nav-rail icon. */
  icon: IconName;
  /** Base route (§2.5 uses `/calendar/:view?`, `/tasks`, `/notes/:id?`,
   *  `/contacts/:id?`; the param forms are wired by e10's router). */
  route: string;
  /** Produce the module's root component (direct now; lazy `import()` at e10). */
  mount: () => ModuleComponent;
  ribbonTabs: RibbonTabEntry[];
  commandPaletteEntries: CommandPaletteEntry[];
}

/**
 * The four V3 PIM modules (plan §0.5). Mail stays the existing screen; these
 * mount beside it. `route` is the base hash route (plan §2.5 param forms:
 * `/calendar/:view?`, `/tasks`, `/notes/:id?`, `/contacts/:id?`); the shell
 * router (`./router.ts`) resolves them. `mount()` returns the engine-backed host.
 */
export const APP_MODULES: readonly AppModule[] = [
  {
    id: 'calendar',
    get label() {
      return t('common-module-calendar');
    },
    icon: 'calendar',
    route: '/calendar',
    mount: () => CalendarMount,
    ribbonTabs: [],
    commandPaletteEntries: [],
  },
  {
    id: 'tasks',
    get label() {
      return t('common-module-tasks');
    },
    icon: 'check',
    route: '/tasks',
    mount: () => TasksMount,
    ribbonTabs: [],
    commandPaletteEntries: [],
  },
  {
    id: 'notes',
    get label() {
      return t('common-module-notes');
    },
    icon: 'file',
    route: '/notes',
    mount: () => NotesMount,
    ribbonTabs: [],
    commandPaletteEntries: [],
  },
  {
    id: 'contacts',
    get label() {
      return t('common-module-contacts');
    },
    icon: 'users',
    route: '/contacts',
    mount: () => ContactsMount,
    ribbonTabs: [],
    commandPaletteEntries: [],
  },
];

/**
 * The V4 key-management module (plan §2.5), under Settings/Security. e0 authors
 * this registry entry + the `modules/keys/` placeholder + the `keys` store slice;
 * e2 fills the full surface (generate/import/backup, contact keys, trust/verify);
 * **e8 folds this into the shell nav/router** (its `shell/modules.ts` mount step)
 * and swaps to the real engine + WASM crypto worker. Kept OUT of [`APP_MODULES`]
 * for now so the running PIM nav + router surfaces are unchanged until e8 mounts
 * it (the `keys` surface is not a PIM route; e8 wires `#/keys`).
 */
const KeysMount = lazy(() => import('../modules/keys/index.tsx').then((m) => ({ default: m.KeysModule })));

export const KEYS_MODULE: AppModule = {
  id: 'keys',
  get label() {
    return t('common-module-keys');
  },
  icon: 'oauthClients',
  route: '/keys',
  mount: () => KeysMount,
  ribbonTabs: [],
  commandPaletteEntries: [],
};

/** Look up a module by id (nav/router helper for e10). */
export function moduleById(id: string): AppModule | undefined {
  return APP_MODULES.find((m) => m.id === id) ?? (id === KEYS_MODULE.id ? KEYS_MODULE : id===NOTIFICATIONS_MODULE.id?NOTIFICATIONS_MODULE:id===ASSISTANT_MODULE.id?ASSISTANT_MODULE:undefined);
}

const AssistantMount=lazy(()=>import('../modules/assist/AssistantModule.tsx'));
export const ASSISTANT_MODULE:AppModule={id:'assistant',get label(){return t('common-module-assistant');},icon:'assistant',route:'/assistant',mount:()=>AssistantMount,ribbonTabs:[],commandPaletteEntries:[]};
