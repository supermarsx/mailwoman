import { createSignal, useContext } from 'solid-js';
import { settings, settingsConfirmed, settingsLoadStatus } from '../../api/settings.ts';
import { preferenceAccount } from '../../api/accountPreferenceLifecycle.ts';
import { loadCatalog, t } from '../../i18n';
import { useSetting } from '../../screens/Settings/useSetting.ts';
import { AppContext } from '../../state/context.ts';
import { isComposeBackground, type ComposeBackground } from '../../theme/appearance.ts';
import { toast } from '../toast/index.ts';

export const WRITING_BACKGROUND_KEY = 'mail.compose.writingBackground';
export const WRITING_BACKGROUNDS = ['theme', 'light', 'dark'] as const;

export type SurfaceTone = 'dark' | 'light';

export function surfaceTone(pref: ComposeBackground, appearance: SurfaceTone): SurfaceTone {
  return pref === 'theme' ? appearance : pref;
}

export function toggledBackground(pref: ComposeBackground, appearance: SurfaceTone): ComposeBackground {
  return surfaceTone(pref, appearance) === 'dark' ? 'light' : 'dark';
}

export function writingBackground(legacy: ComposeBackground = 'theme'): ComposeBackground {
  const entry = settings()[WRITING_BACKGROUND_KEY];
  if (!entry) return legacy;
  return isComposeBackground(entry.value) ? entry.value : 'theme';
}

/** Both editors save through the same account setting as the settings page. */
export function useWritingBackground() {
  void loadCatalog('settings-policy');
  const app = useContext(AppContext);
  const [local, setLocal] = createSignal<ComposeBackground>('theme');
  const setting = app ? useSetting<ComposeBackground>(WRITING_BACKGROUND_KEY, 'theme', isComposeBackground) : undefined;
  const value = () => app ? writingBackground(app.appearancePrefs().composeBackground) : local();
  const disabled = () => !!setting && (setting.locked() || setting.saving()
    || (!setting.entry() && !settingsConfirmed() && settingsLoadStatus() !== 'signed-out'));
  const tooltip = () => t(setting?.locked() ? 'settings-policy-locked' : 'mail-compose-dark-background-help');

  async function toggle(): Promise<void> {
    if (disabled()) return;
    const next = toggledBackground(value(), app?.appearance() === 'dark' ? 'dark' : 'light');
    if (!app) {
      setLocal(next);
      return;
    }
    if (!setting?.entry()) {
      // Older servers offer this preference through the appearance document.
      app.setAppearancePrefs({ composeBackground: next });
      return;
    }
    const owner = preferenceAccount();
    if (!await setting.set(next) && preferenceAccount() === owner) toast.error(setting.error());
  }

  return { value, disabled, tooltip, toggle };
}
