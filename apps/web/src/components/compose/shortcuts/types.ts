// Types of the compose shortcut layer (t127). The registry (`commands.ts`), the
// resolver (`keys.ts`, `keymap.ts`) and the per-editor implementations all speak
// these. `EditorCommands` and `ComposeShortcutHost` are the contract between the
// table and the editors: change them only together with every implementation.

import type { LinkEdit } from '../insert/linkEdit.ts';

/** The three body modes of the composer (`BodyMode` in Compose.tsx). */
export type ComposeBodyMode = 'html' | 'rich' | 'plain';

/**
 * Where a command listens. `body`: the message body element only. `composer`:
 * focus anywhere in the composer, the body included. `findBar`: the inputs of
 * the find and replace bar.
 */
export type ShortcutScope = 'body' | 'composer' | 'findBar';

/** The sections of the help dialog, in display order. */
export type ShortcutFamily = 'character' | 'paragraph' | 'editing' | 'composer';
export const SHORTCUT_FAMILIES: readonly ShortcutFamily[] = ['character', 'paragraph', 'editing', 'composer'];

/**
 * A logical modifier of a binding. `Mod` is Ctrl on Windows and Linux and
 * Command on Apple platforms. `Ctrl` is the physical Control key and is only
 * used in Apple bindings (on other platforms `Mod` already is Control).
 */
export type Modifier = 'Mod' | 'Ctrl' | 'Alt' | 'Shift';

/** A place the caret must be in for a binding to apply (Tab is shared by lists and tables). */
export type BindingContext = 'listItem' | 'table';

/**
 * One key binding.
 *
 * `by: 'key'` matches the character or key name the layout produces
 * (`event.key`): letters, named keys, and the punctuation the earlier handlers
 * matched that way. `by: 'code'` matches the physical key (`event.code`) and is
 * used for the digit row only, where the character under Shift differs from
 * layout to layout.
 */
export interface KeySpec {
  mods: readonly Modifier[];
  by: 'key' | 'code';
  /** `event.key` in lower case (`'b'`, `'Tab'`, `' '`) or `event.code` (`'Digit8'`). */
  key: string;
  /** The binding applies only while the caret is in this context. */
  when?: BindingContext;
  /** Matched but not listed in help and tooltips (a second spelling of a listed binding). */
  hidden?: true;
  /** The key cap to show when it is not the matched character (`'='` for the `+` of superscript). */
  label?: string;
}

export const COMMAND_IDS = [
  // character formatting
  'format.bold', 'format.italic', 'format.underline', 'format.strike', 'format.code',
  'format.subscript', 'format.superscript', 'format.clear',
  'format.size.grow', 'format.size.shrink', 'format.size.growFine', 'format.size.shrinkFine',
  'format.font.dialog', 'format.highlight', 'format.case.cycle',
  // paragraph and structure
  'block.normal', 'block.heading1', 'block.heading2', 'block.heading3', 'block.heading4', 'block.heading5', 'block.heading6',
  'block.quote', 'block.code', 'list.bullet', 'list.number', 'list.check',
  'block.indent', 'block.outdent',
  'align.left', 'align.center', 'align.right', 'align.justify',
  'block.moveUp', 'block.moveDown', 'block.duplicate', 'insert.rule',
  // insert, clipboard, editing
  'insert.link', 'link.remove', 'paste.plain', 'paste.merge', 'insert.dateTime', 'insert.nbsp',
  'edit.findReplace', 'edit.findNext', 'edit.findPrevious', 'edit.undo', 'edit.redo',
  'table.nextCell', 'table.previousCell', 'table.rowsColumns',
  'tidy.selection', 'tidy.spaces', 'tidy.emptyParagraphs', 'tidy.matchFont', 'tidy.cleanPasted', 'tidy.curlQuotes', 'tidy.straightenQuotes',
  // composer
  'compose.send', 'compose.saveDraft', 'compose.focusNext', 'compose.focusPrevious', 'compose.shortcutsHelp',
] as const;
export type CommandId = (typeof COMMAND_IDS)[number];

/** One row of the registry. */
export interface ComposeCommand {
  id: CommandId;
  family: ShortcutFamily;
  /** Fluent id, catalog `compose-shortcuts`. */
  labelKey: string;
  scope: ShortcutScope;
  /** Body modes the command exists in. Composer-scope commands list all three. */
  modes: readonly ComposeBodyMode[];
  /** `compose.feature.<id>` switches that must all be on; an off switch makes the key inert. */
  gates?: readonly string[];
  /** Default bindings: Windows and Linux. */
  win: readonly KeySpec[];
  /** Default bindings: Apple platforms. */
  mac: readonly KeySpec[];
  /**
   * The keydown is left to the browser when the command runs (paste as plain
   * text arms a flag and lets the browser's own paste event follow).
   */
  passThrough?: true;
  /** Not a row of the help dialog (a menu entry, or an action without a place there). */
  noHelp?: true;
}

/** A user's change to one command's bindings (wired to settings by a later step). */
export type BindingOverride = 'disabled' | readonly KeySpec[];
export type BindingOverrides = Partial<Record<CommandId, BindingOverride>>;

/**
 * What the resolver and the dispatcher need from an editor. One implementation
 * per body mode. Everything is synchronous and must not walk the document:
 * `can` and `inContext` are called on a resolved key only, never on a key the
 * table does not list.
 */
export interface EditorCommands {
  readonly mode: ComposeBodyMode;
  /** True between `compositionstart` and `compositionend` of this editor. */
  composing(): boolean;
  /** Whether the caret is in a list item / a table cell. */
  inContext(context: BindingContext): boolean;
  /** Whether the command would do something here. False leaves the key to the browser. */
  can(id: CommandId): boolean;
  /** Run the command. False when nothing was done (the key is then left alone). */
  run(id: CommandId): boolean;
}

/**
 * What an editor's command implementation needs from the user interface
 * around it. Supplied by the shortcut layer of that editor.
 */
export interface EditorShortcutUi {
  /** Open the link dialog: a new link over `selectedText`, or `edit` for the link under the caret. */
  requestLink(request: { selectedText: string; edit?: LinkEdit }): void;
  openFontDialog(): void;
  openFindReplace(): void;
  /** Text for the editor's polite status line (`''` clears it). */
  report(message: string): void;
  /** The text `insert.dateTime` inserts. */
  dateTimeText(): string;
}

/** The panes F6 cycles through, in order. */
export type ComposePane = 'recipients' | 'subject' | 'ribbon' | 'body' | 'attachments' | 'status';

/** What composer-scope commands need from the composer. Supplied by Compose.tsx. */
export interface ComposeShortcutHost {
  /** A send or save is in flight: `compose.send` is ignored. */
  busy(): boolean;
  /** Submit the compose form: the Send button's path with every send check. */
  send(): void;
  saveDraft(): void;
  /** Move focus to the next (1) or previous (-1) pane. */
  focusPane(direction: 1 | -1): void;
  openShortcutsHelp(): void;
  /** Plain-text mode has no editor-owned link dialog: Ctrl+K goes to the composer's. */
  requestLink?(request: { selectedText: string }): void;
}
