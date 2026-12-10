import {fireEvent, render, screen} from '@solidjs/testing-library';
import {createSignal} from 'solid-js';
import {expect, it, vi} from 'vitest';
import {HtmlCodeField} from './HtmlCodeField.tsx';
import {highlightHtmlSource} from './htmlCodeHighlight.ts';

it('colors markup and preserves every character, including incomplete HTML', () => {
  const source = `<!DOCTYPE html><p class="x>y" id=hello><!-- <b> -->&amp;</p><img src='a`;
  const parts = highlightHtmlSource(source)!;
  expect(parts.map(part => part.text).join('')).toBe(source);
  expect(parts).toEqual(expect.arrayContaining([
    {kind: 'tag', text: '<!DOCTYPE html>'},
    {kind: 'attribute', text: 'class'},
    {kind: 'value', text: '"x>y"'},
    {kind: 'value', text: 'hello'},
    {kind: 'comment', text: '<!-- <b> -->'},
    {kind: 'entity', text: '&amp;'},
    {kind: 'value', text: "'a"},
  ]));
});

it('keeps the native textarea, selection, and authored markup while escaping the mirror', () => {
  const original = '<script>alert(1)</script>\n<img src=x onerror=alert(1)>\n';
  const inputRef = vi.fn();
  const onInput = vi.fn();
  const [source, setSource] = createSignal(original);
  const {container} = render(() => (
    <HtmlCodeField source={source()} busy maxLength={786_432} inputRef={inputRef}
      onInput={value => { onInput(value); setSource(value); }} />
  ));
  const textarea = screen.getByRole<HTMLTextAreaElement>('textbox', {name: 'HTML source'});
  const mirror = container.querySelector('.html-code-field__mirror')!;
  expect(inputRef).toHaveBeenCalledWith(textarea);
  expect(textarea).toHaveAttribute('aria-busy', 'true');
  expect(textarea).toHaveAttribute('wrap', 'off');
  expect(textarea).toHaveAttribute('maxlength', '786432');
  expect(textarea).toHaveValue(original);
  expect(mirror).toHaveAttribute('aria-hidden', 'true');
  expect(mirror.textContent).toBe(original);
  expect(mirror.querySelector('script,img')).toBeNull();
  expect(container.querySelector('[data-line-number="3"]')).toBeInTheDocument();

  const edited = '<p>new source</p>';
  textarea.value = edited;
  textarea.setSelectionRange(3, 6);
  fireEvent.input(textarea);
  expect(onInput).toHaveBeenCalledWith(edited);
  expect(textarea.selectionStart).toBe(3);
  expect(textarea.selectionEnd).toBe(6);
  expect(mirror.textContent).toBe(edited);
});

it('aligns the mirror and visible line numbers with both native scroll axes', () => {
  const {container} = render(() => (
    <HtmlCodeField source={'<p>row</p>\n'.repeat(100)} busy={false} maxLength={786_432}
      inputRef={() => undefined} onInput={() => undefined} />
  ));
  const textarea = screen.getByRole('textbox');
  textarea.scrollTop = 426;
  textarea.scrollLeft = 45;
  fireEvent.scroll(textarea);
  expect(container.querySelector('pre')?.style.transform).toBe('translate(-45px, -426px)');
  const numbers = container.querySelectorAll('[data-line-number]');
  expect(numbers[0]?.textContent).toBe('22');
  expect(numbers.length).toBeLessThan(20);
  expect(numbers[0]?.parentElement?.style.transform).toBe('translateY(-6px)');
});

it('uses native text for oversized or dense source', () => {
  const source = '<b>x</b>'.repeat(6_005);
  expect(highlightHtmlSource(source)).toBeUndefined();
  expect(highlightHtmlSource('x'.repeat(196_609))).toBeUndefined();
  const {container} = render(() => (
    <HtmlCodeField source={source} busy={false} maxLength={786_432}
      inputRef={() => undefined} onInput={() => undefined} />
  ));
  expect(screen.getByRole('textbox')).toHaveValue(source);
  expect(container.querySelector('.html-code-field__entry--plain')).toBeInTheDocument();
  expect(container.querySelector('pre')?.textContent).toBe('');
});
