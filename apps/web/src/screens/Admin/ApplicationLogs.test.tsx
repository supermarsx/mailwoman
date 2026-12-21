import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@solidjs/testing-library';
import { ApplicationLogs, type ApplicationLogsApi } from './ApplicationLogs.tsx';
import { renderInShell } from './shell/testkit.tsx';
import { expectNoAxeViolations } from './shell/uxTestkit.ts';
describe('application logs', () => {
    it('passes the incident reference on the first application log request', async () => {
        const history = vi.fn<ApplicationLogsApi['history']>(async () => ({kind:'ok',etag:null,data:{
            events:[],cursor:null,discarded:0,capacity:1000,retentionSeconds:86400,processLocal:true,
        }}));
        renderInShell(() => <ApplicationLogs api={{history}} initialQuery="audit-123"/>);
        expect(await screen.findByDisplayValue('audit-123')).toBeVisible();
        expect(history.mock.calls[0]?.[0].get('q')).toBe('audit-123');
        expect(history).toHaveBeenCalledTimes(1);
    });
    it('copies the visible rows without requesting the next page', async () => {
        const history = vi.fn<ApplicationLogsApi['history']>(async () => ({ kind: 'ok', etag: null, data: {
            events: [{ id: 9, firstSeen: 100, lastSeen: 102, repeatCount: 3, level: 'WARN', target: 'mw_test', fields: { message: 'Visible warning', account: '[redacted]' } }],
            cursor: 8, discarded: 0, capacity: 1000, retentionSeconds: 86400, processLocal: true,
        } }));
        const writeText = vi.fn(async (_text: string) => undefined);
        const previous = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
        try {
            renderInShell(() => <ApplicationLogs api={{ history }}/>);
            await screen.findByText('Visible warning');
            fireEvent.click(screen.getByRole('button', { name: 'Copy visible logs' }));
            expect(await screen.findByText('Visible logs copied.')).toBeInTheDocument();
            expect(writeText).toHaveBeenCalledWith(expect.stringContaining('WARN mw_test (3×)'));
            expect(writeText).toHaveBeenCalledWith(expect.stringContaining('message: Visible warning\naccount: [redacted]'));
            expect(history).toHaveBeenCalledTimes(1);
        } finally {
            if (previous) Object.defineProperty(navigator, 'clipboard', previous);
            else Reflect.deleteProperty(navigator, 'clipboard');
        }
    });
    it('labels process-local limits and renders redacted fields as text', async () => {
        const history = vi.fn<ApplicationLogsApi['history']>(async () => ({ kind: 'ok', etag: null, data: { events: [{ id: 1, firstSeen: 100, lastSeen: 102, repeatCount: 3, level: 'WARN', target: 'mw_test', fields: { message: '<img src=x onerror=alert(1)>', password: '[redacted]' } }], cursor: null, discarded: 2, capacity: 1000, retentionSeconds: 86400, processLocal: true } }));
        const { container } = renderInShell(() => <ApplicationLogs api={{ history }}/>);
        expect(await screen.findByText('[redacted]')).toBeInTheDocument();
        expect(screen.getByText(/cleared on restart/i)).toBeInTheDocument();
        expect(container.querySelector('img')).toBeNull();
        fireEvent.change(screen.getByLabelText('Severity'), { target: { value: 'WARN' } });
        fireEvent.click(screen.getByRole('button', { name: 'Apply filters' }));
        await vi.waitFor(() => expect(history).toHaveBeenCalledTimes(2));
        expect(history.mock.calls[1]![0].get('level')).toBe('WARN');
        await expectNoAxeViolations(container);
    });
});
