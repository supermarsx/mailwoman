import {afterEach,it,expect,vi,beforeEach} from 'vitest';
import {fireEvent,screen,waitFor,within} from '@solidjs/testing-library';
import {ObservabilityStats} from './ObservabilityStats.tsx';
import {engineDashboard} from './Dashboard/fixtures.ts';
import {dashboardReturning,renderInShell,holding} from './shell/testkit.tsx';
import {loadRequestHistory} from '../../api/admin/requestHistory.ts';
import {Show} from 'solid-js';
import {useShell} from './shell/context.ts';
vi.mock('../../api/admin/requestHistory.ts',()=>({loadRequestHistory:vi.fn(),loadNotFoundPaths:vi.fn(()=>Promise.reject(new Error('not in this test')))}));
beforeEach(()=>{vi.mocked(loadRequestHistory).mockResolvedValue({from:0,to:3600,bucketSeconds:60,series:[{t:0,requests:1,errors5xx:0,p50Ms:5,p95Ms:10,coverage:'complete'}],coverage:{observedSeconds:3600,requestedSeconds:3600,gaps:[]},policy:{defaultRangeSeconds:3600,maxRangeSeconds:2592000,retentionDays:30},scope:'server',timing:'response-ready'});});
it('exposes all dashboard traffic series and median latency from actual supplied buckets',async()=>{
 renderInShell(()=><ObservabilityStats/>,{loadDashboard:dashboardReturning({kind:'ok',data:engineDashboard()})});
 expect(await screen.findByRole('region',{name:'Response time'})).toBeInTheDocument();
 expect(screen.getByRole('region',{name:'Requests'})).toBeInTheDocument();
 expect(screen.getByTestId('spark-p50')).toHaveTextContent('Median: Latest 5 ms, highest 5 ms');
 expect(screen.getByTestId('spark-p95')).toHaveTextContent('95th percentile: Latest 10 ms, highest 10 ms');
 expect(screen.getByText('Pending outbox messages')).toBeInTheDocument();
});
it('does not fabricate statistics when the source is unavailable',async()=>{
 vi.mocked(loadRequestHistory).mockRejectedValue(new Error('unavailable'));
 renderInShell(()=><ObservabilityStats/>,{loadDashboard:dashboardReturning({kind:'unavailable'})});
 expect(await screen.findByText('Not available')).toHaveAttribute('role','status');
 expect(screen.queryByRole('figure')).not.toBeInTheDocument();
});
it('loads request history without requiring dashboard access',async()=>{
 const dashboard=dashboardReturning({kind:'ok',data:engineDashboard()});
 // The production shell waits for grants before rendering a protected screen.
 const Ready=()=>{const shell=useShell();return <Show when={shell.can.grants().kind==='listed'}><ObservabilityStats/></Show>;};
 renderInShell(()=><Ready/>,{loadMe:holding(['observability.read']),loadDashboard:dashboard});
 expect(await screen.findByRole('region',{name:'Requests'})).toBeInTheDocument();
 expect(dashboard).not.toHaveBeenCalled();
});

const original=Object.getOwnPropertyDescriptor(navigator,'clipboard');
afterEach(()=>{
 if(original)Object.defineProperty(navigator,'clipboard',original);
 else Reflect.deleteProperty(navigator,'clipboard');
});
function clipboard(){
 const writeText=vi.fn<(text:string)=>Promise<void>>().mockResolvedValue(undefined);
 Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText}});
 return writeText;
}
it('copies each key figure once with the period and accessible comparisons',async()=>{
 const write=clipboard();
 renderInShell(()=><ObservabilityStats/>,{loadDashboard:dashboardReturning({kind:'ok',data:engineDashboard()})});
 const button=await screen.findByRole('button',{name:'Copy all metrics'});
 await waitFor(()=>expect(button).toBeEnabled());
 fireEvent.click(button);
 expect(await screen.findByText('Copied')).toBeInTheDocument();
 const text=write.mock.calls[0]![0];
 expect(text).toContain('seconds per bucket');
 expect(text).toContain('Requests\t1\tThe same as the previous period.');
 expect(text).toContain('Storage and delivery, now');
 expect(text).not.toContain('→');
 const rows=text.split('\n').filter(row=>row.includes('\t'));
 const tiles=within(screen.getByTestId('stats-tiles')).getAllByRole('figure');
 expect(rows.map(row=>row.split('\t')[0])).toEqual(tiles.map(tile=>tile.querySelector('figcaption')!.textContent));
});
it('offers selected text if clipboard access fails and omits restricted dashboard data',async()=>{
 clipboard().mockRejectedValue(new Error('blocked'));
 const Ready=()=>{const shell=useShell();return <Show when={shell.can.grants().kind==='listed'}><ObservabilityStats/></Show>;};
 renderInShell(()=><Ready/>,{loadMe:holding(['observability.read'])});
 const button=await screen.findByRole('button',{name:'Copy all metrics'});
 await waitFor(()=>expect(button).toBeEnabled());
 fireEvent.click(button);
 const field=await screen.findByRole<HTMLTextAreaElement>('textbox',{name:'Key figures'});
 expect(field.value).toContain('Requests\t1');
 expect(field.value).not.toContain('Provisioned users');
 expect(field.selectionEnd-field.selectionStart).toBe(field.value.length);
 fireEvent.click(screen.getByRole('button',{name:'Close'}));
 expect(field).not.toBeInTheDocument();
});
