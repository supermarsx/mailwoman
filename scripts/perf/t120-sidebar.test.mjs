import {test} from 'node:test';
import assert from 'node:assert/strict';
import {failures,markdown,quantile,stats,summarise} from './t120-sidebar.mjs';

test('quantile interpolates between order statistics', () => {
  const values=Array.from({length:15},(_,index)=>index+1);
  assert.equal(quantile(values,0.5),8);
  // 15 samples: p95 lies 30% of the way from the 14th to the 15th value, not on the maximum.
  assert.ok(Math.abs(quantile(values,0.95)-14.3)<1e-9);
  assert.equal(quantile([7],0.95),7);
  assert.equal(quantile([],0.5),null);
});

test('stats ignore missing values and report the spread', () => {
  assert.deepEqual(stats([3,null,1,undefined,2,Number.NaN]),{n:3,min:1,p50:2,p95:2.9,max:3,mean:2,sd:1});
  assert.deepEqual(stats([null]),{n:0,min:null,p50:null,p95:null,max:null,mean:null,sd:null});
});

const sample=(scenario,folders,iteration,value,extra={})=>({scenario,folders,bootstrap:'seed',iteration,warmup:iteration<2,metrics:{click_rows_painted:value,mark_rows_minus_probe:0.5},sources:{rows:'disk'},requests:['jmap:Email/query+Email/get'],longTasks:1,dom:{added:4,removed:2},...extra});

test('summarise drops warm-ups and groups by scenario, bootstrap mode and folder count', () => {
  const rows=summarise([sample('folder-click-miss',50,0,900),sample('folder-click-miss',50,1,900),sample('folder-click-miss',50,2,10),sample('folder-click-miss',50,3,20),
    sample('folder-click-miss',500,2,30,{requests:[]}),sample('folder-click-disk',50,2,5)]);
  assert.deepEqual(rows.map(row=>[row.scenario,row.folders,row.samples]),[['folder-click-disk',50,1],['folder-click-miss',50,2],['folder-click-miss',500,1]]);
  const miss=rows[1];
  assert.equal(miss.metrics.click_rows_painted.p50,15);
  assert.equal(miss.metrics.click_rows_painted.max,20);
  assert.deepEqual(miss.sources,{rows:{disk:2}});
  assert.deepEqual(miss.requests.commonest,['jmap:Email/query+Email/get']);
  assert.equal(miss.longTasks,2);
  assert.deepEqual(rows[2].requests.commonest,[]);
});

test('the results section names every scenario row and the app-against-probe differences', () => {
  const text=markdown({label:'before',finished:'2026-12-06T00:00:00.000Z',commit:'abc123def',dirty:'',node:'v24',chromium:'149',cpus:8,latency:150,iterations:15,sizes:'50',reverse:false,
    cpuBusyBefore:5,cpuBusyAfter:6,freeGbBefore:10,totalGb:32,minutes:1,exitCode:0,note:''},summarise([sample('folder-click-miss',50,2,10),sample('folder-click-miss',50,3,20)]));
  assert.match(text,/^## before/);
  assert.match(text,/\| folder-click-miss \| seed \| 50 \| 2 \|/);
  assert.match(text,/\| folder-click-miss \| seed \| 50 \| mark_rows_minus_probe \| 0\.5 \[0\.5–0\.5\] \| 2 \|/);
});

test('failures lists failed tests by file and full name, and a file that did not run', () => {
  const report={testResults:[
    {name:'F:\\repo\\apps\\web\\src\\a.test.ts',status:'failed',message:'',assertionResults:[{status:'passed',fullName:'a ok'},{status:'failed',fullName:'a breaks'}]},
    {name:'/repo/apps/web/src/b.test.ts',status:'failed',message:'SyntaxError: boom\n at x',assertionResults:[]},
    {name:'/repo/apps/web/src/c.test.ts',status:'passed',message:'',assertionResults:[{status:'passed',fullName:'c ok'}]},
  ]};
  assert.deepEqual(failures(report),['src/a.test.ts > a breaks','src/b.test.ts > (file failed to run: SyntaxError: boom)']);
});
