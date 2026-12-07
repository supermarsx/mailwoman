// Screenshot fixture for the composer's attachment area (t124).
//
//   ?route=compose    the real Compose with a forward seed of attachments: what the
//                     user sees today (BEFORE) and, once Compose renders the new
//                     list, AFTER. The backend is not there; requests are answered
//                     by the spec with empty objects.
//   ?route=component  the new list on its own (components/compose/attachments),
//                     controlled by a signal, for component-only shots.
//
// Other parameters: case=one|five|many|near|over, theme=<data-theme>,
// density=compact|cozy|relaxed, dir=rtl, locale=<tag>, view=list.
import { createSignal } from 'solid-js';
import { render } from 'solid-js/web';
import { activateAccountPreferences, preferenceAccount } from '../src/api/accountPreferenceLifecycle.ts';
import { Compose } from '../src/components/Compose.tsx';
import { ComposeAttachments, VIEW_STORAGE_KEY } from '../src/components/compose/attachments/ComposeAttachments.tsx';
import type { ComposeAttachment } from '../src/components/compose/attachments/origin.ts';
import { ToastRegion } from '../src/components/toast/index.ts';
import { loadCatalog } from '../src/i18n';
import { setActiveLocale } from '../src/i18n/registry.ts';
import { LOCALES, type Locale } from '../src/i18n/locales.ts';
import { makeContactsClient, defaultSeed } from '../src/modules/contacts/mockClient.ts';
import { AppContext } from '../src/state/context.ts';
import { createAppState } from '../src/state/store.ts';
import '../src/theme/themes.css.ts';
import '../src/styles/app.css';

const MIB = 1024 * 1024;
const file = (name: string, size: number, contentType: string | null = null): ComposeAttachment => ({ name, size, blobId: `blob-${name}`, contentType });
const CASES: Record<string, ComposeAttachment[]> = {
  one: [file('Quarterly report.pdf', 482_133, 'application/pdf')],
  five: [
    file('Quarterly report.pdf', 482_133, 'application/pdf'), file('budget-2027.xlsx', 96_400), file('team photo.jpg', 2_480_112, 'image/jpeg'),
    file('notes.txt', 1_204, 'text/plain'), file('recording.m4a', 5_120_774, 'audio/mp4'),
  ],
  many: [
    file('A very long file name that does not fit in one chip and has to be cut with an ellipsis before its extension.pdf', 1_482_133, 'application/pdf'),
    file('تقرير الربع الثالث النهائي للمراجعة.docx', 86_400), file('דוח רבעוני.pdf', 12_800, 'application/pdf'), file('会议纪要 2026-12.txt', 3_204, 'text/plain'),
    file('archive.tar.gz', 7_120_774), file('IMG_0001.jpg', 3_480_112, 'image/jpeg'), file('IMG_0002.jpg', 3_511_090, 'image/jpeg'), file('IMG_0003.jpg', 2_980_456, 'image/jpeg'),
    file('contract (signed) v2 FINAL final.pdf', 640_221, 'application/pdf'), file('README', 812), file('data.csv', 44_190, 'text/csv'), file('slides.pptx', 2_310_556),
    file('unknown-size.bin', 0), file('voice memo.m4a', 1_120_774, 'audio/mp4'),
  ],
  near: [file('video-clip.mp4', 20 * MIB, 'video/mp4'), file('slides.pptx', 7 * MIB), file('notes.txt', 1_204, 'text/plain')],
  over: [file('disk-image.iso', 34 * MIB), file('video-clip.mp4', 6 * MIB, 'video/mp4'), file('notes.txt', 1_204, 'text/plain')],
};

const params = new URLSearchParams(location.search);
const root = document.documentElement;
root.dataset['theme'] = params.get('theme') ?? 'light';
if (params.get('density')) root.dataset['density'] = params.get('density')!;
if (params.get('dir') === 'rtl') root.dir = 'rtl';
const locale = params.get('locale');
if (locale && (LOCALES as readonly string[]).includes(locale)) { setActiveLocale(locale as Locale); root.lang = locale; }
try { if (params.get('view') === 'list') localStorage.setItem(VIEW_STORAGE_KEY, 'list'); else localStorage.removeItem(VIEW_STORAGE_KEY); } catch { /* no storage */ }
document.getElementById('mw-boot')?.remove();
await Promise.all(['mail', 'common', 'compose-attachments'].map(loadCatalog));

const files = CASES[params.get('case') ?? 'five'] ?? CASES['five']!;
const mount = document.getElementById('root') ?? document.body.appendChild(document.createElement('div'));
activateAccountPreferences('fixture-account', 'fixture-authority');

if (params.get('route') === 'component') {
  const [list, setList] = createSignal(files);
  render(() => (
    <main style={{ padding: '16px', 'max-inline-size': '60rem' }} data-testid="attachments-fixture">
      <ComposeAttachments
        files={list()} onChange={setList} inline={params.get('case') === 'five' ? [{ size: 48_200 }, { size: 51_100 }] : []}
        owner={preferenceAccount()} accountId="fixture-account" downloadUrl="/jmap/download/{accountId}/{blobId}/{name}?type={type}"
        uploadUrl="/jmap/upload/{accountId}" maxUploadSize={50_000_000} readable={true} subject="Quarterly report"
        onAttachFiles={() => {}} onOpenAttachment={() => {}} onDownloadAttachment={() => {}}
      />
      <ToastRegion/>
    </main>
  ), mount);
} else {
  const app = createAppState(makeContactsClient(defaultSeed()));
  // The app state applies its appearance to :root (at creation and again when the account's preferences
  // load, which the stubbed backend answers with defaults: dark, cozy). Keep the shot's theme and density.
  const wanted = { theme: params.get('theme') ?? 'light', density: params.get('density') ?? undefined };
  // Through the app's own setters, so the inline values it derives from the theme follow too.
  const pin = (): void => {
    if (root.dataset['theme'] !== wanted.theme) app.setTheme(wanted.theme as Parameters<typeof app.setTheme>[0]);
    if (wanted.density && root.dataset['density'] !== wanted.density) app.setDensity(wanted.density as Parameters<typeof app.setDensity>[0]);
  };
  new MutationObserver(pin).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-density'] });
  pin();
  render(() => (
    <AppContext.Provider value={app}>
      <main data-testid="attachments-fixture">
        <Compose
          embedded active onClose={() => {}}
          initial={{ mode: 'forward', to: 'boss@example.org', cc: '', subject: 'Fwd: Quarterly report', bodyHtml: '<p>See attached.</p>', bodyText: 'See attached.', inReplyTo: [], references: [], attachments: files.map(item => ({ ...item })), quotesDecrypted: false }}
        />
      </main>
    </AppContext.Provider>
  ), mount);
}
