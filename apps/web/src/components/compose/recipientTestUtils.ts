import {screen, within} from '@solidjs/testing-library';

// jsdom resolves label.control by walking the document. Scoping field queries
// to the header avoids doing that for every control in the format ribbon.
export const composerHeader = () => within(screen.getByTestId('compose-header'));

/** The serialised value of a recipient field in tests: its chips (comma separated) then the typed text. */
export function recipientValue(input: HTMLElement): string {
  const root = input.closest('.compose-rf');
  const chips = Array.from(root?.querySelectorAll<HTMLElement>('li[data-recipient]') ?? []).map(item => item.dataset.recipient ?? '');
  const typed = (input as HTMLInputElement).value;
  return (chips.length > 0 ? `${chips.join(', ')}, ` : '') + typed;
}

/** The finished recipients of a field (by its input or group), comma separated, no trailing separator. */
export function recipientList(input: HTMLElement): string {
  return recipientValue(input).replace(/,\s*$/u, '');
}

// The full ribbon has hundreds of controls. Narrow the role query to the
// labeled button's group so repeated waits do not recompute the accessible
// name of every editor control in jsdom.
export function composerButton(name: 'Send' | 'From'): HTMLElement {
  const label = screen.getByText(name, { selector: 'button > span' });
  return within(label.parentElement!.parentElement!).getByRole('button', { name });
}
