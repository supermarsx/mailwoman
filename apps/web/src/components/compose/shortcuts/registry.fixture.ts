// The help list, typed by hand from §3 of the t127 plan and the user decisions
// of 2026-12-06. It imports nothing from the registry on purpose: adding,
// removing or changing a binding in `commands.ts` without touching this file
// fails the display and help dialog tests.
//
// Row: [command id, English label, bindings on Windows/Linux, bindings on Apple
// platforms]. An empty list is shown as "no key".

export type FixtureRow = readonly [id: string, label: string, win: readonly string[], mac: readonly string[]];

export const HELP_FIXTURE: Readonly<Record<'character' | 'paragraph' | 'editing' | 'composer', readonly FixtureRow[]>> = {
  character: [
    ['format.bold', 'Bold', ['Ctrl+B'], ['⌘B']],
    ['format.italic', 'Italic', ['Ctrl+I'], ['⌘I']],
    ['format.underline', 'Underline', ['Ctrl+U'], ['⌘U']],
    ['format.strike', 'Strikethrough', ['Ctrl+Shift+X'], ['⇧⌘X']],
    ['format.code', 'Inline code', ['Ctrl+E'], ['⌘E']],
    ['format.subscript', 'Subscript', ['Ctrl+='], ['⌘=']],
    ['format.superscript', 'Superscript', ['Ctrl+Shift+='], ['⇧⌘=']],
    ['format.clear', 'Clear formatting', ['Ctrl+\\', 'Ctrl+Space'], ['⌘\\']],
    ['format.size.grow', 'Increase font size', ['Ctrl+Shift+>'], ['⇧⌘>']],
    ['format.size.shrink', 'Decrease font size', ['Ctrl+Shift+<'], ['⇧⌘<']],
    ['format.size.growFine', 'Increase font size by 1 pt', ['Ctrl+]'], ['⌘]']],
    ['format.size.shrinkFine', 'Decrease font size by 1 pt', ['Ctrl+['], ['⌘[']],
    ['format.font.dialog', 'Font dialog', ['Ctrl+D'], ['⌘D']],
    ['format.highlight', 'Highlight', ['Ctrl+Alt+H'], ['⌃⌘H']],
    ['format.case.cycle', 'Change case', ['Shift+F3'], ['⇧F3']],
  ],
  paragraph: [
    ['block.normal', 'Normal text', ['Ctrl+Alt+0', 'Ctrl+Shift+N'], ['⌥⌘0', '⇧⌘N']],
    ['block.heading1', 'Heading 1', ['Ctrl+Alt+1'], ['⌥⌘1']],
    ['block.heading2', 'Heading 2', ['Ctrl+Alt+2'], ['⌥⌘2']],
    ['block.heading3', 'Heading 3', ['Ctrl+Alt+3'], ['⌥⌘3']],
    ['block.heading4', 'Heading 4', ['Ctrl+Alt+4'], ['⌥⌘4']],
    ['block.heading5', 'Heading 5', ['Ctrl+Alt+5'], ['⌥⌘5']],
    ['block.heading6', 'Heading 6', ['Ctrl+Alt+6'], ['⌥⌘6']],
    ['block.quote', 'Quote', ['Ctrl+Shift+9', 'Ctrl+Alt+Q'], ['⇧⌘9', '⌥⌘Q']],
    ['block.code', 'Code paragraph', ['Ctrl+Alt+C'], ['⌥⌘C']],
    ['list.bullet', 'Bulleted list', ['Ctrl+Shift+8'], ['⇧⌘8']],
    ['list.number', 'Numbered list', ['Ctrl+Shift+7'], ['⇧⌘7']],
    ['list.check', 'Checklist', [], []],
    ['block.indent', 'Increase indent', ['Tab', 'Ctrl+M'], ['Tab']],
    ['block.outdent', 'Decrease indent', ['Shift+Tab', 'Ctrl+Shift+M'], ['⇧Tab']],
    ['align.left', 'Align left', ['Ctrl+Shift+L'], ['⇧⌘L']],
    ['align.center', 'Center', ['Ctrl+Shift+E'], ['⇧⌘E']],
    ['align.right', 'Align right', ['Ctrl+Shift+R'], ['⇧⌘R']],
    ['align.justify', 'Justify', ['Ctrl+Shift+J'], ['⇧⌘J']],
    ['block.moveUp', 'Move paragraph up', ['Alt+Shift+↑'], ['⌃⇧↑']],
    ['block.moveDown', 'Move paragraph down', ['Alt+Shift+↓'], ['⌃⇧↓']],
    ['block.duplicate', 'Duplicate paragraph', [], []],
    ['insert.rule', 'Horizontal line', [], []],
  ],
  editing: [
    ['insert.link', 'Insert or edit link', ['Ctrl+K'], ['⌘K']],
    ['link.remove', 'Remove link', ['Ctrl+Shift+K'], ['⇧⌘K']],
    ['paste.plain', 'Paste as plain text', ['Ctrl+Shift+V'], ['⇧⌘V']],
    ['paste.merge', 'Paste and match formatting', ['Ctrl+Alt+V'], ['⌥⇧⌘V']],
    ['insert.dateTime', 'Insert date and time', ['Alt+Shift+D'], []],
    ['insert.nbsp', 'Non-breaking space', ['Ctrl+Shift+Space'], []],
    ['edit.findReplace', 'Find and replace', ['Ctrl+H'], ['⇧⌘H']],
    ['edit.findNext', 'Next match (in the find bar)', ['F3', 'Enter'], ['F3', 'Enter']],
    ['edit.findPrevious', 'Previous match (in the find bar)', ['Shift+F3', 'Shift+Enter'], ['⇧F3', '⇧Enter']],
    ['edit.undo', 'Undo', ['Ctrl+Z'], ['⌘Z']],
    ['edit.redo', 'Redo', ['Ctrl+Y', 'Ctrl+Shift+Z'], ['⇧⌘Z']],
    ['table.nextCell', 'Next table cell', ['Tab'], ['Tab']],
    ['table.previousCell', 'Previous table cell', ['Shift+Tab'], ['⇧Tab']],
    ['table.rowsColumns', 'Insert or delete table rows and columns', [], []],
    ['tidy.selection', 'Tidy selection', ['Ctrl+Alt+T'], []],
  ],
  composer: [
    ['compose.send', 'Send', ['Ctrl+Enter'], ['⌘Enter']],
    ['compose.saveDraft', 'Save draft', ['Ctrl+S'], ['⌘S']],
    ['compose.focusNext', 'Next pane', ['F6'], ['F6']],
    ['compose.focusPrevious', 'Previous pane', ['Shift+F6'], ['⇧F6']],
    ['compose.shortcutsHelp', 'Keyboard shortcuts', ['Ctrl+/'], ['⌘/']],
  ],
};
