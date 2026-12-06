#!/usr/bin/env node
// t120: runs the self-contained sidebar timing spec (apps/web/e2e/sidebar-perf.spec.ts)
// and writes its numbers under .orchestration/benchmarks/t120-20261206/.
//
//   node scripts/perf/t120-sidebar.mjs <label> [--sizes=50,500,2000] [--iterations=15]
//        [--latency=150] [--reverse] [--skip-build] [--grep=<test title pattern>]
//        [--keep-raw] [--note=<text for the results header>]
//
//   <label>  before | after | after-rerun | any other name. `after-rerun` runs the
//            tests in the opposite order (stage-order check).
//   Output   <label>.json (summary and raw samples), raw-<label>/ (one file per
//            test), and a section appended to results.md.
//
//   node scripts/perf/t120-sidebar.mjs failures <vitest-json> [<out.txt>]
//            lists the failed tests of a `vitest run --reporter=json` report by name.
//
// It starts no server stack and sends nothing off this machine: the spec builds
// the web client, previews it on an ephemeral 127.0.0.1 port and answers every
// request itself.
import {spawnSync} from 'node:child_process';
import {appendFileSync,existsSync,mkdirSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import {cpus,totalmem,freemem} from 'node:os';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..','..');
const WEB=join(ROOT,'apps','web');
const OUT=join(ROOT,'.orchestration','benchmarks','t120-20261206');

/** Failed tests of a vitest JSON report, as `file > full test name`, sorted. */
export function failures(report) {
  const failed=[];
  for(const file of report.testResults){
    const name=file.name.split('\\').join('/').split('/apps/web/')[1]??file.name;
    const own=file.assertionResults.filter(test=>test.status==='failed');
    for(const test of own)failed.push(`${name} > ${test.fullName}`);
    if(file.status==='failed'&&own.length===0)failed.push(`${name} > (file failed to run: ${String(file.message).split('\n')[0].slice(0,200)})`);
  }
  return failed.sort();
}

/** Quantile by linear interpolation between order statistics (the usual "type 7"). */
export function quantile(sorted,q) {
  if(sorted.length===0)return null;
  const position=(sorted.length-1)*q,low=Math.floor(position),high=Math.ceil(position);
  return sorted[low]+(sorted[high]-sorted[low])*(position-low);
}
const round=value=>value===null?null:Math.round(value*10)/10;
export function stats(values) {
  const sorted=values.filter(value=>typeof value==='number'&&Number.isFinite(value)).sort((a,b)=>a-b);
  if(sorted.length===0)return {n:0,min:null,p50:null,p95:null,max:null,mean:null,sd:null};
  const mean=sorted.reduce((sum,value)=>sum+value,0)/sorted.length;
  const sd=Math.sqrt(sorted.reduce((sum,value)=>sum+(value-mean)**2,0)/Math.max(1,sorted.length-1));
  return {n:sorted.length,min:round(sorted[0]),p50:round(quantile(sorted,0.5)),p95:round(quantile(sorted,0.95)),max:round(sorted.at(-1)),mean:round(mean),sd:round(sd)};
}

/** Group the measured (non warm-up) samples by scenario, bootstrap mode and folder count. */
export function summarise(samples) {
  const groups=new Map();
  for(const sample of samples){
    if(sample.warmup)continue;
    const key=`${sample.scenario}|${sample.bootstrap}|${sample.folders}`;
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(sample);
  }
  const rows=[];
  for(const list of groups.values()){
    const first=list[0],metrics={};
    for(const name of Object.keys(first.metrics))metrics[name]=stats(list.map(sample=>sample.metrics[name]));
    const tally=values=>{const counts={};for(const value of values)counts[value]=(counts[value]??0)+1;return counts;};
    const sources={};
    for(const name of Object.keys(first.sources))sources[name]=tally(list.map(sample=>sample.sources[name]));
    // The request set seen most often, and how many samples had exactly it.
    const sets=tally(list.map(sample=>[...sample.requests].sort().join(' | ')));
    const [commonest,count]=Object.entries(sets).sort((a,b)=>b[1]-a[1])[0];
    rows.push({scenario:first.scenario,bootstrap:first.bootstrap,folders:first.folders,samples:list.length,metrics,sources,
      requests:{count:stats(list.map(sample=>sample.requests.length)),commonest:commonest===''?[]:commonest.split(' | '),samplesWithCommonest:count},
      longTasks:list.reduce((sum,sample)=>sum+sample.longTasks,0),
      dom:{added:stats(list.map(sample=>sample.dom.added)),removed:stats(list.map(sample=>sample.dom.removed))}});
  }
  return rows.sort((a,b)=>a.scenario.localeCompare(b.scenario)||a.bootstrap.localeCompare(b.bootstrap)||a.folders-b.folders);
}

/** Share of CPU time that was not idle over `ms`, across all logical CPUs (0..100). */
async function cpuBusy(ms=1000) {
  const read=()=>cpus().reduce((sum,cpu)=>{const total=Object.values(cpu.times).reduce((a,b)=>a+b,0);return {idle:sum.idle+cpu.times.idle,total:sum.total+total};},{idle:0,total:0});
  const a=read();await new Promise(done=>setTimeout(done,ms));const b=read();
  return Math.round(100*(1-(b.idle-a.idle)/Math.max(1,b.total-a.total)));
}
const git=(...args)=>spawnSync('git',args,{cwd:ROOT,encoding:'utf8'}).stdout.trim();

// What each scenario's table row shows, in order: [metric, column title].
const COLUMNS={
  boot:[['verified_tree','verified → tree attached (probe)'],['verified_tree_frame','verified → tree frame (probe)'],['mark_sidebar_ready','mw:sidebar-ready (app)'],['nav_tree','navigation → tree'],['verified_settings','verified → settings answer (probe)'],['mark_settings_ready','mw:settings-ready (app)'],['mark_settings_confirmed','mw:settings-confirmed (app)']],
  click:[['click_highlight_frame','click → highlight frame (probe)'],['click_rows_painted','click → rows painted (probe)'],['click_sync','click script time'],['mark_folder_highlight','mw:folder-highlight (app)'],['mark_folder_rows','mw:folder-rows (app)']],
  switch:[['click_ack_frame','pick → busy frame (probe)'],['click_tree','pick → tree attached (probe)'],['click_tree_frame','pick → tree frame (probe)'],['click_rows_painted','pick → rows painted (probe)'],['mark_switch','mw:mailbox-switch (app)'],['mark_sidebar_ready','mw:sidebar-ready (app)'],['click_settings_ready','pick → settings ready (app)'],['click_settings_released','pick → settings answer (probe)']],
  count:[['response_badge_frame','answer → badge frame (probe)'],['push_badge','push → badge (probe)']],
  settings:[['click_control_frame','click → first control frame (probe)'],['click_last_answer','click → last answer (probe)'],['mark_settings','mw:settings-open / -section (app)'],['requests_before_control','requests before control'],['requests_total','requests in all'],['files_before_control','files before control'],['files_total','files in all']],
};
const family=scenario=>scenario.startsWith('settings-')||scenario.startsWith('section-')?'settings':scenario.startsWith('folder-click')?'click':scenario.startsWith('switch')?'switch':scenario==='count-delta'?'count':'boot';
const cell=value=>value===null||value===undefined?'–':String(value);

export function markdown(meta,rows) {
  const lines=[`## ${meta.label} — ${meta.finished}`,'',
    `- commit \`${meta.commit}\`${meta.dirty?' (working tree had uncommitted changes: '+meta.dirty+')':''}; Node ${meta.node}; Chromium ${meta.chromium||'unknown'}; ${meta.cpus} logical CPUs`,
    `- injected latency ${meta.latency} ms per endpoint; ${meta.iterations} measured iterations after 2 warm-ups; order ${meta.reverse?'reversed':'as listed'}; sizes ${meta.sizes}`,
    `- host: CPU busy ${meta.cpuBusyBefore}% before, ${meta.cpuBusyAfter}% after (1 s samples, all CPUs); free memory ${meta.freeGbBefore} GB of ${meta.totalGb} GB; run took ${meta.minutes} min`,
    `- Playwright exit code ${meta.exitCode}${meta.note?'; '+meta.note:''}`,
    '','All times in ms as `p50 / p95 [min–max]` over the measured iterations. p95 is interpolated between order statistics.',''];
  for(const [name,title] of [['boot','Page load'],['click','Folder click'],['switch','Mailbox switch'],['count','Count change'],['settings','Settings']]){
    const mine=rows.filter(row=>family(row.scenario)===name);
    if(mine.length===0)continue;
    const columns=COLUMNS[name];
    lines.push(`### ${title}`,'',`| scenario | bootstrap | folders | n | ${columns.map(column=>column[1]).join(' | ')} | source | requests | long tasks | nodes +/− (p50) |`,`|---|---|---|---|${columns.map(()=>'---').join('|')}|---|---|---|---|`);
    for(const row of mine){
      const source=Object.entries(row.sources).map(([key,counts])=>`${key}: ${Object.entries(counts).map(([value,count])=>`${value||'(none)'}×${count}`).join(', ')}`).join('; ');
      lines.push(`| ${row.scenario} | ${row.bootstrap} | ${row.folders} | ${row.samples} | ${columns.map(([metric])=>{const s=row.metrics[metric];return s&&s.n?`${cell(s.p50)} / ${cell(s.p95)} [${cell(s.min)}–${cell(s.max)}]`:'–';}).join(' | ')} | ${source||'–'} | ${cell(row.requests.count.p50)} | ${row.longTasks} | ${cell(row.dom.added.p50)} / ${cell(row.dom.removed.p50)} |`);
    }
    lines.push('');
  }
  lines.push('### App measures against the probe','','Difference `app − probe` in ms for the same interval or instant: `p50 [min–max]`. The tree measures of the app end on the first frame that has the tree, so the `_frame` rows are the like-for-like comparison; the others compare with the moment the first row was attached (inside the mounting task).','','| scenario | bootstrap | folders | metric | p50 [min–max] | n |','|---|---|---|---|---|---|');
  for(const row of rows)for(const [metric,s] of Object.entries(row.metrics))if(metric.includes('_minus_probe')&&s.n)lines.push(`| ${row.scenario} | ${row.bootstrap} | ${row.folders} | ${metric} | ${cell(s.p50)} [${cell(s.min)}–${cell(s.max)}] | ${s.n} |`);
  lines.push('','### Requests started between the start instant and the tree (commonest set per scenario)','');
  for(const row of rows)if(family(row.scenario)!=='count')lines.push(`- ${row.scenario} / ${row.bootstrap} / ${row.folders}: ${row.requests.commonest.length?row.requests.commonest.join(', '):'none'} (${row.requests.samplesWithCommonest} of ${row.samples} samples)`);
  lines.push('');
  return lines.join('\n');
}

async function main() {
  const [label,...rest]=process.argv.slice(2);
  if(!label||label.startsWith('-')){console.error('usage: node scripts/perf/t120-sidebar.mjs <label> [--sizes=…] [--iterations=…] [--latency=…] [--reverse] [--skip-build] [--grep=…] [--keep-raw] [--note=…]\n       node scripts/perf/t120-sidebar.mjs failures <vitest-json> [<out.txt>]');process.exit(2);}
  if(label==='failures'){
    const list=failures(JSON.parse(readFileSync(resolve(rest[0]),'utf8')));
    if(rest[1])writeFileSync(resolve(rest[1]),list.join('\n')+(list.length?'\n':''));else console.log(list.join('\n'));
    console.error(`${list.length} failing`);
    return;
  }
  const flag=name=>{const found=rest.find(item=>item===`--${name}`||item.startsWith(`--${name}=`));return found===undefined?undefined:found.includes('=')?found.slice(found.indexOf('=')+1):'1';};
  const sizes=flag('sizes')??'50,500,2000',iterations=flag('iterations')??'15',latency=flag('latency')??'150';
  const reverse=flag('reverse')!==undefined||label==='after-rerun',grep=flag('grep');
  const raw=join(OUT,`raw-${label}`);
  // --keep-raw: add to (or replace files in) an earlier run of this label instead of starting over, e.g. to redo one test.
  mkdirSync(OUT,{recursive:true});if(flag('keep-raw')===undefined)rmSync(raw,{recursive:true,force:true});mkdirSync(raw,{recursive:true});
  const started=Date.now(),cpuBusyBefore=await cpuBusy(),freeGbBefore=Math.round(freemem()/2**30);
  const env={...process.env,MW_SIDEBAR_PERF_OUT:raw,MW_SIDEBAR_PERF_SIZES:sizes,MW_SIDEBAR_PERF_ITERATIONS:iterations,MW_SIDEBAR_PERF_LATENCY:latency,
    ...(reverse?{MW_SIDEBAR_PERF_ORDER:'reverse'}:{}),...(flag('skip-build')!==undefined?{MW_SIDEBAR_PERF_SKIP_BUILD:'1'}:{})};
  // One command line for the shell (pnpm is a script on Windows); the pattern is the only user-supplied part.
  const command=`pnpm exec playwright test -c e2e/sidebar-perf.config.ts --project=chromium${grep?` --grep ${JSON.stringify(grep)}`:''}`;
  const run=spawnSync(command,{cwd:WEB,env,stdio:'inherit',shell:true});
  const cpuBusyAfter=await cpuBusy();
  const files=readdirSync(raw).filter(name=>name.endsWith('.json')).sort();
  const samples=[],unknownPaths=new Set(),unknownMethods=new Set();let chromium='';
  for(const name of files){
    const data=JSON.parse(readFileSync(join(raw,name),'utf8'));
    samples.push(...data.samples);chromium=data.chromium||chromium;
    for(const path of data.unknownPaths)unknownPaths.add(path);
    for(const method of data.unknownMethods)unknownMethods.add(method);
  }
  const meta={label,finished:new Date().toISOString(),commit:git('rev-parse','--short=9','HEAD'),dirty:git('status','--porcelain','--','apps/web/src','apps/web/e2e').split('\n').filter(Boolean).join('; '),
    node:process.version,chromium,cpus:cpus().length,latency:Number(latency),iterations:Number(iterations),sizes,reverse,cpuBusyBefore,cpuBusyAfter,freeGbBefore,totalGb:Math.round(totalmem()/2**30),
    minutes:Math.round((Date.now()-started)/6000)/10,exitCode:run.status,note:flag('note')??''};
  const rows=summarise(samples);
  writeFileSync(join(OUT,`${label}.json`),JSON.stringify({meta,summary:rows,fixture:{unansweredPaths:[...unknownPaths].sort(),unknownJmapMethods:[...unknownMethods].sort()},samples},null,1));
  const results=join(OUT,'results.md');
  if(!existsSync(results))writeFileSync(results,'# t120 sidebar timings\n\nWritten by `node scripts/perf/t120-sidebar.mjs <label>`; see README.md in this directory for what each scenario and column means.\n\n');
  appendFileSync(results,markdown(meta,rows)+'\n');
  console.log(`\n${samples.length} samples from ${files.length} tests -> ${join(OUT,`${label}.json`)}`);
  process.exit(run.status??1);
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await main();
