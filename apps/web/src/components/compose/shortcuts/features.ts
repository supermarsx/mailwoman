// The composer feature switches the shortcut layer reads (t127 §4.4). The
// registry gates each command by id (`commands.ts`); this file maps the
// autoformat families to their switches and builds the chord table from a
// settings reader, so an editor needs one call for each.
//
// Defaults (`composeFeatures.ts`): Markdown-style marks, blocks and auto-links
// are on; curly quotes, dashes and the ellipsis (`format.autoformatTypography`)
// and Ctrl+Enter to send (`options.sendShortcut`) are off until the user turns
// them on.

import type { AutoformatFamilies } from './autoformat/rules.ts';
import { isApplePlatform } from './display.ts';
import { buildKeymap, type ComposeKeymap } from './keymap.ts';
import type { BindingOverrides, ComposeBodyMode, ShortcutScope } from './types.ts';

/** Whether a `compose.feature.<id>` switch is on (`composeFeatureOn`, read reactively by the caller). */
export type FeatureReader = (featureId: string) => boolean;

export function autoformatFamilies(featureOn: FeatureReader): AutoformatFamilies {
  return {
    inline: featureOn('format.autoformatInline'),
    blocks: featureOn('format.autoformatBlocks'),
    links: featureOn('format.autoformatLinks') && featureOn('insert.link'),
    typography: featureOn('format.autoformatTypography'),
    strike: featureOn('format.strikethrough'),
    lists: featureOn('format.lists'),
    rule: featureOn('insert.horizontalLine'),
  };
}

/** The chord table of a body listener in `mode`. Call inside a memo over the settings so it is rebuilt when they change, never per key. */
export function bodyKeymap(mode: ComposeBodyMode, featureOn: FeatureReader, overrides?: BindingOverrides, apple = isApplePlatform()): ComposeKeymap {
  const scopes: readonly ShortcutScope[] = ['body', 'composer'];
  return buildKeymap({ apple, mode, scopes, featureOn, ...(overrides ? { overrides } : {}) });
}

/** The chord table of the compose root (recipient fields, subject, the HTML source textarea). */
export function composerKeymap(featureOn: FeatureReader, overrides?: BindingOverrides, apple = isApplePlatform()): ComposeKeymap {
  return buildKeymap({ apple, mode: null, scopes: ['composer'], featureOn, ...(overrides ? { overrides } : {}) });
}
