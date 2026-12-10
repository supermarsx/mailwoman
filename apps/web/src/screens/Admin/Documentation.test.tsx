import { fireEvent, screen, within } from '@solidjs/testing-library';
import { createSignal } from 'solid-js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadAdminManualPage, type ManualNode } from 'virtual:mailwoman-admin-manual';
import { Documentation } from './Documentation.tsx';
import { parseAdminPath } from './shell/router.ts';
import { renderInShell } from './shell/testkit.tsx';

vi.mock('virtual:mailwoman-admin-manual', () => ({
  adminManualPages: [
    { slug: 'admin/index', title: 'Administrator manual', section: 'admin', headings: ['Overview'] },
    { slug: 'reference/settings', title: 'Settings reference', section: 'reference', headings: ['Account lookups'] },
    { slug: 'engineering/history/record', title: 'Old engineering record', section: 'engineering', headings: [], searchable: false },
  ],
  loadAdminManualPage: vi.fn(),
}));

const loadPage = vi.mocked(loadAdminManualPage);
const articles: Record<string, readonly ManualNode[]> = {
  'admin/index': [
    { tag: 'h1', children: ['Administrator manual'] },
    { tag: 'a', attrs: { href: '#/documentation/reference/settings?anchor=lookups' }, children: ['Lookups section'] },
    { tag: 'a', attrs: { href: '#/documentation/engineering/history/record' }, children: ['Archive record'] },
    { tag: 'a', attrs: { href: 'https://example.com/settings' }, children: ['External reference'] },
    { tag: 'a', attrs: { href: 'javascript:throw(1)' }, children: ['Blocked link'] },
    { tag: 'script', children: ['Blocked markup'] },
    { tag: 'img', attrs: { src: '/assets/admin-manual/example.webp', alt: 'Console screenshot' } },
    { tag: 'img', attrs: { src: 'https://example.com/tracker', alt: 'Unbundled screenshot' } },
  ],
  'reference/settings': [
    { tag: 'h1', children: ['Settings reference'] },
    { tag: 'h2', attrs: { id: 'lookups' }, children: ['Account lookups'] },
  ],
  'engineering/history/record': [{ tag: 'h1', children: ['Old engineering record'] }],
};

function openManual(path = '/admin#/documentation') {
  const [route, setRoute] = createSignal(parseAdminPath(path));
  return renderInShell(() => <Documentation />, { route, navigate: path => setRoute(parseAdminPath(path)) });
}

beforeEach(() => {
  loadPage.mockReset();
  loadPage.mockImplementation(async slug => articles[slug] ?? []);
});
afterEach(() => vi.unstubAllGlobals());

describe('Documentation', () => {
  it('opens archived articles through links and leaves them out of the documentation index', async () => {
    openManual();
    const index = within(screen.getByRole('navigation', { name: 'Documentation' }));
    expect(index.queryByRole('link', { name: 'Old engineering record' })).toBeNull();
    fireEvent.input(screen.getByRole('searchbox', { name: 'Search documentation' }), { target: { value: 'old engineering record' } });
    expect(index.queryByRole('link', { name: 'Old engineering record' })).toBeNull();
    fireEvent.click(await screen.findByRole('link', { name: 'Archive record' }));
    expect(await screen.findByRole('heading', { name: 'Old engineering record' })).toBeVisible();
  });

  it('loads one article at a time and filters the index by heading text', async () => {
    const { navigate } = openManual();
    expect(await screen.findByRole('heading', { name: 'Administrator manual' })).toBeVisible();
    expect(loadPage.mock.calls.map(([slug]) => slug)).toEqual(['admin/index']);
    fireEvent.input(screen.getByRole('searchbox', { name: 'Search documentation' }), { target: { value: 'ACCOUNT lookups' } });
    const index = within(screen.getByRole('navigation', { name: 'Documentation' }));
    expect(index.queryByRole('link', { name: 'Administrator manual' })).toBeNull();
    fireEvent.click(index.getByRole('link', { name: 'Settings reference' }));
    expect(navigate).toHaveBeenCalledWith('/admin#/documentation/reference/settings');
    expect(await screen.findByRole('heading', { name: 'Account lookups' })).toBeVisible();
    expect(loadPage.mock.calls.map(([slug]) => slug)).toEqual(['admin/index', 'reference/settings']);
  });

  it('keeps article links and images under the deployment prefix and handles link fragments', async () => {
    vi.stubGlobal('__MW_BASE__', '/mail');
    const { container, navigate } = openManual();
    const link = await screen.findByRole('link', { name: 'Lookups section' });
    expect(link).toHaveAttribute('href', '/mail/admin#/documentation/reference/settings?anchor=lookups');
    expect(screen.getByRole('img', { name: 'Console screenshot' })).toHaveAttribute('src', '/mail/assets/admin-manual/example.webp');
    expect(screen.queryByRole('img', { name: 'Unbundled screenshot' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Blocked link' })).toBeNull();
    expect(container.querySelector('script')).toBeNull();
    expect(screen.getByRole('link', { name: 'External reference' })).toHaveAttribute('rel', 'noopener noreferrer');
    fireEvent.click(link);
    expect(navigate).toHaveBeenCalledWith('/admin#/documentation/reference/settings?anchor=lookups');
    expect(await screen.findByRole('heading', { name: 'Account lookups' })).toHaveAttribute('data-manual-anchor', 'lookups');
    expect(screen.getByRole('link', { name: 'Open in the published manual' })).toHaveAttribute('href', 'https://supermarsx.github.io/mailwoman/reference/settings');
  });

  it('offers retry and the published manual when an article fails to load', async () => {
    loadPage.mockRejectedValueOnce(new Error('Offline'));
    openManual();
    expect(await screen.findByRole('alert')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Open in the published manual' })).toHaveAttribute('href', 'https://supermarsx.github.io/mailwoman/admin/');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('heading', { name: 'Administrator manual' })).toBeVisible();
  });

  it('keeps the index usable for an unknown article URL', () => {
    openManual('/admin#/documentation/reference/unknown');
    expect(screen.getByText('This manual page is unavailable.')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Administrator manual' })).toBeVisible();
    expect(loadPage).not.toHaveBeenCalled();
  });
});
