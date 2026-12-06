import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,readdir,rm} from 'node:fs/promises';
import {join} from 'node:path';
import os from 'node:os';
import {execFile} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {parseArgs,buildPlan,legCommands,runLeg,analyseLeg,writeSummary,imageRuntime} from './bench-rig.mjs';

const ID=c=>c.repeat(64);
const flag=(args,name)=>args[args.indexOf(name)+1];

test('read-only plan keeps direct HTTP/2 and prepared metadata explicit',()=>{
 const args=['plan','--run=reads','--backend=postgres','--http2=h2c','--read-warmup=0'];
 const baseline=buildPlan(parseArgs(args).args);
 const candidate=buildPlan(parseArgs([...args,'--prepared-metadata','--read-profile']).args);
 assert.equal(candidate.legs[0].env.MW_LOAD_FIXTURE_WARMUP_SECONDS,'0');
 assert.equal(candidate.legs[0].env.MW_LOAD_FIXTURE_ENDPOINTS,'goal-reads,goal-shape-Email/get,goal-shape-list-batch,changes');
 assert.equal(baseline.legs[0].env.MW_NATIVE_LOAD_PREPARED_MAIL,undefined);
 assert.equal(candidate.legs[0].env.MW_NATIVE_LOAD_PREPARED_MAIL,'on');
 assert.equal(candidate.legs[0].instrumented,true);
 const {generator}=legCommands(candidate,candidate.legs[0],{prefix:'reads',image:'fixture',envFile:'app.env',pgEnvFile:'pg.env'});
 assert.ok(generator.includes('MW_LOAD_FIXTURE_HTTP2=h2c'));
 assert.throws(()=>buildPlan(parseArgs(['plan','--run=reads','--http2=tls']).args),/direct HTTP/);
});

test('arguments are strict and the plan pins every role to disjoint CPUs recorded as MW_LOAD_HOST_*',()=>{
 assert.throws(()=>parseArgs(['go']));assert.throws(()=>parseArgs(['plan','--nope=1']));assert.throws(()=>parseArgs(['plan','x']));
 const plan=buildPlan(parseArgs(['plan','--run=r1','--vcpus=26']).args);
 assert.deepEqual(Object.fromEntries(Object.entries(plan.cpus.roles).map(([r,v])=>[r,v.cpuset])),{app:'1-4',generator:'5-8',rig:'9'});
 assert.deepEqual(plan.host,{MW_LOAD_HOST_DOCKER_VCPUS:'26',MW_LOAD_HOST_CPUSET_APP:'1-4',MW_LOAD_HOST_CPUSET_GENERATOR:'5-8',MW_LOAD_HOST_CPUSET_RIG:'9'});
 assert.equal(plan.generatorWorkers,4);assert.deepEqual(plan.legs.map(l=>l.id),['release-shapes','release-mix','diagnostics-shapes']);
 const pg=buildPlan(parseArgs(['plan','--run=r1','--backend=postgres','--app=8','--database=4','--generator=8','--legs=release-mix']).args);
 assert.equal(pg.cpus.roles.database.cpuset,'9-12');assert.equal(pg.host.MW_LOAD_HOST_CPUSET_DB,'9-12');assert.equal(pg.legs.length,1);
 assert.equal(pg.legs[0].env.MW_LOAD_FIXTURE_WORKERS,'8');
 const r0a=buildPlan(parseArgs(['plan','--run=r0a','--transport-concurrency=2,8']).args);
 assert.equal(r0a.generatorWorkers,2,'workers never exceed the smallest concurrency');
 const explicit=buildPlan(parseArgs(['plan','--run=r0a','--cpuset-app=2-5','--cpuset-generator=10-13','--cpuset-rig=20']).args);
 assert.equal(explicit.cpus.outsideCpuset,'0-1,6-9,14-19,21-25');
 assert.throws(()=>buildPlan(parseArgs(['plan','--run=r1','--legs=nope']).args));
 assert.throws(()=>buildPlan(parseArgs(['plan','--run=r1','--app=30']).args),/Not enough VM vCPUs/);
 assert.throws(()=>buildPlan(parseArgs(['plan','--run=r0a','--cpuset-app=1-4','--cpuset-generator=4-6','--cpuset-rig=9']).args),/both app and generator/);
});

test('PostgreSQL write-behind can be benchmarked without changing the synchronous control',()=>{
 const args=['plan','--run=r1','--backend=postgres','--legs=release-mix'];
 assert.equal(buildPlan(parseArgs(args).args).legs[0].env.MW_REQUEST_PROTECTION_ACCOUNTING,'synchronous');
 const selected=buildPlan(parseArgs([...args,'--request-protection-accounting=write-behind']).args);
 assert.equal(selected.legs[0].env.MW_REQUEST_PROTECTION_ACCOUNTING,'write-behind');
 assert.equal(selected.legs[0].env.MW_INDEX_PUBLICATION_ACK,'commit');
 assert.throws(()=>buildPlan(parseArgs([...args,'--request-protection-accounting=invalid']).args),/Invalid --request-protection-accounting/);
 assert.throws(()=>buildPlan(parseArgs(['plan','--run=r0a','--request-protection-accounting=write-behind']).args),/do not measure request protection/);
});

test('PostgreSQL can run the dedicated profile on the same CPUs and memory as the default',()=>{
 const args=['plan','--run=r1','--backend=postgres','--app=12','--database=8','--legs=release-mix'];
 const baseline=buildPlan(parseArgs(args).args);
 const tuned=buildPlan(parseArgs([...args,'--postgres-profile=dedicated']).args);
 assert.deepEqual(tuned.cpus,baseline.cpus);
 assert.deepEqual(tuned.legs,baseline.legs);
 const dbArgs=plan=>legCommands(plan,plan.legs[0],{prefix:'p',image:'img',envFile:'e',pgEnvFile:'g'}).database;
 assert.deepEqual(dbArgs(baseline).slice(-3),['postgres:16','-c','max_connections=300']);
 assert.equal(flag(dbArgs(tuned),'--memory'),'4g');
 for(const setting of ['shared_buffers=1024MB','max_wal_size=2048MB','fsync=on','full_page_writes=on','synchronous_commit=on']){
  assert.ok(dbArgs(tuned).includes(setting),setting);
 }
 assert.equal(tuned.databaseProfile.name,'dedicated');
 assert.throws(()=>buildPlan(parseArgs([...args,'--postgres-profile=bad']).args),/Invalid --postgres-profile/);
 assert.throws(()=>buildPlan(parseArgs(['plan','--run=r1','--postgres-profile=dedicated']).args),/needs --backend=postgres/);
});

test('docker commands: cpusets on every container, no network for SQLite, an internal network for PostgreSQL, secrets only in env files',()=>{
 const plan=buildPlan(parseArgs(['plan','--run=r0a']).args);
 const c=legCommands(plan,plan.legs[0],{prefix:'mw-rig-x-transport',image:'img',envFile:'/p/app.env',pgEnvFile:'/p/pg.env'});
 assert.equal(flag(c.app,'--cpuset-cpus'),'1-4');assert.equal(flag(c.app,'--network'),'none');
 assert.equal(flag(c.generator,'--cpuset-cpus'),'5-8');assert.equal(flag(c.generator,'--network'),'container:mw-rig-x-transport-app');
 assert.ok(c.generator.includes('MW_LOAD_HOST_CPUSET_APP=1-4'));assert.ok(c.generator.includes('--workers=4'));
 const sampler=c.sampler({app:ID('a'),generator:ID('b')});
 assert.equal(flag(sampler,'--cpuset-cpus'),'9');assert.ok(sampler.includes(`--label=app=${ID('a')}`));
 assert.ok(sampler.includes('type=bind,source=/sys/fs/cgroup,target=/host-cgroup,readonly'));
 assert.equal(c.database,null);assert.equal(c.network,null);
 assert.ok(!JSON.stringify(c.app).includes('MW_DB_KEY'));
 const pg=buildPlan(parseArgs(['plan','--run=r1','--backend=postgres','--legs=release-mix']).args);
 const p=legCommands(pg,pg.legs[0],{prefix:'mw-rig-y-release-mix',image:'img',envFile:'/p/a',pgEnvFile:'/p/b'});
 assert.deepEqual(p.network.slice(0,3),['network','create','--internal']);
 assert.equal(flag(p.database,'--network-alias'),'mw-load-pg');assert.equal(flag(p.database,'--cpuset-cpus'),'5-8');
 assert.equal(flag(p.app,'--network'),'mw-rig-y-release-mix-net');
 assert.deepEqual(p.cleanup.at(-1),['network','rm','mw-rig-y-release-mix-net']);
});

function fakeDocker(log,{reportStages,samples}){
 return async args=>{
  log.push(args);
  const [verb]=args;
  if(verb==='image')return 'sha256:feed';
  if(verb==='run'&&args[1]==='-d'){const name=args[args.indexOf('--name')+1];return name.endsWith('-app')?ID('a'):name.endsWith('-generator')?ID('b'):name.endsWith('-pg')?ID('d'):ID('c');}
  if(verb==='exec')return String(Date.now());
  if(verb==='ps')return `${ID('a')} mw-rig-t1-transport-app\n${ID('e')} mw-shots-greenmail-1`;
  if(verb==='wait')return '0';
  if(verb==='cp'){
   const dest=args[2];
   if(args[1].endsWith('/scratch/reports/.')){await mkdir(dest,{recursive:true});await writeFile(join(dest,'native-100.json'),JSON.stringify({kind:'coordinated-native-http-fixture',stages:reportStages}));}
   else await writeFile(dest,samples);
   return '';
  }
  if(verb==='logs')return 'log line';
  return '';
 };
}

test('one leg end to end with a recorded Docker: order, cleanup, private files removed, evidence written, then analysed',async()=>{
 const root=await mkdtemp(join(os.tmpdir(),'bench-rig-'));
 try{
  const plan=buildPlan(parseArgs(['plan','--run=r0a','--vcpus=12']).args);
  const stage={endpoint:'transport-healthz',concurrency:8,phase:'concurrency-ramp',requests:2000,acceptedDuringScheduledWindow:2000,acceptedDuringScheduledWindowRps:400,scheduledSeconds:5,errors:0,throttled:0,timeouts:0,latencyMs:{p50:1,p99:2},
   coordination:{scheduledStartAtMs:1000,scheduledEndAtMs:6000},diagnostics:{before:{pool:{operations:{read:{calls:0},write:{calls:0},other:{calls:0},commits:{sqlite:{calls:0},postgres:{calls:0}},autocommitWrites:0}}},after:{pool:{operations:{read:{calls:2000},write:{calls:0},other:{calls:0},commits:{sqlite:{calls:0},postgres:{calls:0}},autocommitWrites:0}}}}};
  const lines=Array.from({length:40},(_,i)=>JSON.stringify({schema:1,tMs:i*250,containers:{app:{cpu:{usage_usec:i*250_000,user_usec:0,system_usec:0}},generator:{cpu:{usage_usec:i*100_000,user_usec:0,system_usec:0}}},others:{[ID('e').slice(0,12)]:{usage_usec:i*1000}},procStat:{cpus:Object.fromEntries(Array.from({length:12},(_,c)=>[c,[0,i*25]]))}})).join('\n')+'\n';
  const log=[];
  const legDir=await runLeg(plan,plan.legs[0],{runId:'t1',image:'img',reportDir:join(root,'out'),privateDir:join(root,'private'),docker:fakeDocker(log,{reportStages:[stage],samples:lines})});
  const verbs=log.map(a=>a[0]+(a[0]==='run'?(a[1]==='-d'?' -d '+a[a.indexOf('--name')+1].split('-').at(-1):' setup'):a[0]==='volume'||a[0]==='rm'?' '+a[1]:''));
  assert.deepEqual(verbs.slice(0,9),['image','run setup','volume create','volume create','run setup','run -d app','run -d generator','run -d sampler','exec']);
  assert.ok(log[1].includes('ldd --version 2>&1 | head -1; ldd /out/request-load-fixture 2>&1; grep PRETTY_NAME /etc/os-release'),'the image runtime is recorded');
  assert.ok(verbs.indexOf('wait')<verbs.indexOf('cp'));
  assert.deepEqual(log.at(-2).slice(0,2),['rm','-f']);assert.deepEqual(log.at(-1).slice(0,2),['volume','rm']);
  assert.deepEqual(await readdir(join(root,'private')),[],'the private env file is removed');
  const infra=JSON.parse(await readFile(join(legDir,'infrastructure.json'),'utf8'));
  assert.equal(infra.cpusets.app,'1-4');assert.equal(infra.generatorExit,0);assert.equal(infra.imageId,'sha256:feed');
  assert.ok(!JSON.stringify(infra).includes('MW_DB_KEY'));
  const result=await analyseLeg(plan,plan.legs[0],legDir);
  assert.equal(result.rows.length,1);
  const row=result.rows[0];
  assert.equal(row.kind,'transport');assert.match(row.label,/transport control only/);
  assert.equal(row.usecCpuPerRequest.server,2500,'4 s of app CPU over 5 s / 2,000 requests ... per request');
  assert.equal(row.database.perRequest.reads,1);assert.equal(row.contaminated,false);
  assert.equal(row.quiet.vm.otherContainers.top[0].name,'mw-shots-greenmail-1');
  const summary=await writeSummary(plan,root,[result]);
  assert.equal(summary.rows.length,1);
  assert.match(await readFile(join(root,'summary.md'),'utf8'),/\| transport \| transport-healthz \| transport \|/);
  await assert.rejects(runLeg(plan,plan.legs[0],{runId:'t1',image:'img',reportDir:join(root,'out'),privateDir:join(root,'private'),docker:fakeDocker([],{reportStages:[],samples:''})}),/Existing evidence/);
 }finally{await rm(root,{recursive:true,force:true});}
});

test('PostgreSQL R1 creates, probes and connects to the same isolated fixture database',async()=>{
 const root=await mkdtemp(join(os.tmpdir(),'bench-rig-'));
 try{
  const plan=buildPlan(parseArgs(['plan','--run=r1','--backend=postgres','--legs=release-mix']).args);
  const log=[],privateDir=join(root,'private'),simulate=fakeDocker(log,{reportStages:[],samples:''});
  let created,connected;
  const docker=async args=>{
   if(args.includes('--env-file')){
    const env=await readFile(flag(args,'--env-file'),'utf8');
    if(args.includes('postgres:16'))created=env.match(/^POSTGRES_DB=(.+)$/m)[1];
    else connected=new URL(env.match(/^MW_LOAD_FIXTURE_PG_DSN=(.+)$/m)[1]).pathname.slice(1);
   }
   return simulate(args);
  };
  await runLeg(plan,plan.legs[0],{runId:'pg',image:'img',reportDir:root,privateDir,docker});
  assert.match(created,/^mw_fixture/);
  assert.equal(connected,created);
  const ready=log.find(args=>args.includes('pg_isready'));
  assert.equal(flag(ready,'-h'),'127.0.0.1');
  assert.equal(flag(ready,'-d'),created);
 }finally{await rm(root,{recursive:true,force:true});}
});

test('a failing leg still removes its containers and volumes',async()=>{
 const root=await mkdtemp(join(os.tmpdir(),'bench-rig-'));
 try{
  const plan=buildPlan(parseArgs(['plan','--run=r0a']).args),log=[];
  const docker=async args=>{log.push(args);if(args[0]==='run'&&args.includes('-d')&&args[args.indexOf('--name')+1].endsWith('-generator'))throw new Error('docker run failed');return args[0]==='run'?ID('a'):'';};
  await assert.rejects(runLeg(plan,plan.legs[0],{runId:'t2',image:'img',reportDir:root,privateDir:join(root,'p'),docker}),/docker run failed/);
  assert.ok(log.some(a=>a[0]==='rm'&&a.includes('mw-rig-t2-transport-app')));assert.ok(log.some(a=>a[0]==='volume'&&a[1]==='rm'));
 }finally{await rm(root,{recursive:true,force:true});}
});

test('an early fixture exit interrupts a generator waiting for readiness and preserves failure evidence',async()=>{
 const root=await mkdtemp(join(os.tmpdir(),'bench-rig-'));
 try{
  const plan=buildPlan(parseArgs(['plan','--run=r1','--legs=release-mix']).args),log=[];
  const simulate=fakeDocker(log,{reportStages:[],samples:'partial sample'}),run='run-14832c93-24da-481f-a502-ff006c26d873';
  let releaseGenerator;
  const docker=async args=>{
   if(args[0]==='wait'&&args[1].endsWith('-generator'))return new Promise(resolve=>{releaseGenerator=resolve;});
   if(args[0]==='wait'&&args[1].endsWith('-app'))return '101';
   if(args[0]==='rm')releaseGenerator?.('137');
   if(args[0]==='exec'&&args.at(-1).includes('readdirSync'))return run;
   return simulate(args);
  };
  await assert.rejects(runLeg(plan,plan.legs[0],{runId:'dead',image:'img',reportDir:root,privateDir:join(root,'p'),docker}),/app exited with code 101/);
  const dir=join(root,'release-mix');
  assert.equal(JSON.parse(await readFile(join(dir,'infrastructure.json'),'utf8')).appExit,101);
  assert.match(await readFile(join(dir,'app.log'),'utf8'),/log line/);
  assert.match(await readFile(join(dir,'generator.log'),'utf8'),/log line/);
  assert.ok(log.some(a=>a[0]==='cp'&&a[1].endsWith(`/${run}/report.json`)));
  assert.ok(!log.some(a=>a[0]==='cp'&&a[1].includes('handoff')));
  assert.deepEqual(await readdir(join(root,'p')),[]);
 }finally{await rm(root,{recursive:true,force:true});}
});

test('offline analysis excludes failed, invalid or unverifiable legs and distinguishes requested host sampling',async()=>{
 const root=await mkdtemp(join(os.tmpdir(),'bench-rig-'));
 try{
  const plan=buildPlan(parseArgs(['plan','--run=r1','--legs=release-mix','--host-sampler']).args);
  const leg=plan.legs[0],analyse=()=>analyseLeg(plan,leg,root);
  const infrastructure={generatorExit:0,appExit:0,clock:{offsetMs:0}};
  const verifiedMode=accounting=>({valid:true,requested:{requestProtection:{accounting}}});
  const report={kind:'coordinated-native-http-fixture',t34Modes:verifiedMode('write-behind'),stages:[{endpoint:'goal-65-35',coordination:{scheduledStartAtMs:1000,scheduledEndAtMs:6000}}]};
  const reports=join(root,'reports'),file=join(reports,'native-100.json'),infra=join(root,'infrastructure.json');
  await mkdir(reports);await writeFile(file,JSON.stringify(report));
  assert.match((await analyse()).notes.join(),/No infrastructure record/);
  for(const [record,reason] of [[{...infrastructure,failure:'app failed early'},/app failed early/],[{...infrastructure,appExit:101},/app exited with code 101/],[{...infrastructure,generatorExit:1},/generator exited with code 1/],[{appExit:0},/generator exit status was not recorded/]]){
   await writeFile(infra,JSON.stringify(record));
   const result=await analyse();assert.deepEqual(result.rows,[]);assert.match(result.notes.join(),reason);
  }
  await writeFile(infra,JSON.stringify(infrastructure));
  for(const [fields,reason] of [[{t34Modes:{valid:false,invalidReasons:['no mirror polls']}},/no mirror polls/],[{t34Modes:null},/not verified/],[{t34Modes:{valid:true}},/expected write-behind, verified no mode/],[{t34Modes:verifiedMode('synchronous')},/expected write-behind, verified synchronous/],[{coordinationValid:false},/coordination failed/],[{kind:'legacy'},/Unrecognized report kind/]]){
   await writeFile(file,JSON.stringify({...report,...fields}));
   const result=await analyse();assert.deepEqual(result.rows,[]);assert.match(result.notes.join(),reason);
  }
  await writeFile(file,JSON.stringify(report));
  const missing=await analyse();
  assert.equal(missing.rows[0].quiet.host.sampled,false);
  assert.match(missing.notes.join(),/requested Windows host sampling/);
  assert.match(missing.rows[0].quiet.reasons.join(),/was requested/);
  const host=times=>times.map(tMs=>JSON.stringify({tMs,processes:{1:{name:'idle',cpuSeconds:10}}})).join('\n');
  await writeFile(join(root,'host-samples.jsonl'),host([1000,3000,5000]));
  assert.match((await analyse()).rows[0].quiet.reasons.join(),/do not bracket/);
  await writeFile(join(root,'host-samples.jsonl'),host([1000,3000,5000,7000]));
  assert.equal((await analyse()).rows[0].quiet.host.sampled,true);
 }finally{await rm(root,{recursive:true,force:true});}
});

test('the command line refuses a run without the bench slot confirmation and prints a plan without Docker',async()=>{
 const script=fileURLToPath(new URL('./bench-rig.mjs',import.meta.url));
 const exec=args=>new Promise(resolve=>execFile(process.execPath,[script,...args],(error,stdout,stderr)=>resolve({code:error?.code??0,stdout,stderr})));
 const refused=await exec(['run','--run=r0a','--run-id=x','--image=i','--report-root=r','--private-root=p']);
 assert.equal(refused.code,1);assert.match(refused.stderr,/--confirm-bench-slot/);
 const plan=await exec(['plan','--run=r0a']);
 assert.equal(plan.code,0);assert.equal(JSON.parse(plan.stdout).run,'r0a');
});

test('either generator: node workers by default, or the native mw-loadgen mounted read-only with one thread per generator CPU',()=>{
 const node=buildPlan(parseArgs(['plan','--run=r1']).args);
 assert.equal(node.generator.implementation,'node');
 const native=buildPlan(parseArgs(['plan','--run=r1','--generator=6','--generator-impl=native','--native-generator-bin=/opt/lg/mw-loadgen']).args);
 assert.equal(native.generatorWorkers,1);assert.equal(native.generator.threads,6);
 const c=legCommands(native,native.legs[0],{prefix:'p',image:'img',envFile:'e',pgEnvFile:'g'});
 assert.ok(c.generator.includes('MW_LOAD_GENERATOR=native'));assert.ok(c.generator.includes('MW_NATIVE_GENERATOR_BIN=/rig-bin/mw-loadgen'));
 assert.ok(c.generator.includes('MW_NATIVE_GENERATOR_THREADS=6'));assert.ok(c.generator.includes('--workers=1'));
 assert.ok(c.generator.some(arg=>/^type=bind,source=.*lg,target=\/rig-bin,readonly$/.test(arg)));
 assert.ok(!legCommands(node,node.legs[0],{prefix:'p',image:'img',envFile:'e',pgEnvFile:'g'}).generator.includes('MW_LOAD_GENERATOR=native'));
 assert.throws(()=>buildPlan(parseArgs(['plan','--run=r0a','--generator-impl=native','--native-generator-bin=/x']).args),/transport group/);
 assert.throws(()=>buildPlan(parseArgs(['plan','--run=r1','--generator-impl=native']).args),/native-generator-bin/);
 assert.throws(()=>buildPlan(parseArgs(['plan','--run=r1','--generator-impl=go']).args));
});

test('the default cpusets fit the 26-vCPU Docker VM for every run and backend (decision D3)',()=>{
 for(const args of [['--run=r0a'],['--run=r1'],['--run=r1','--backend=postgres']]){
  const plan=buildPlan(parseArgs(['plan',...args]).args);
  assert.equal(plan.cpus.vcpus,26);assert.ok(plan.cpus.usedCpus.at(-1)<26);
  assert.ok(plan.cpus.roles.app.cpus<=12&&plan.cpus.roles.generator.cpus<=8&&(plan.cpus.roles.database?.cpus??4)<=4);
 }
 // The largest split allowed for M0-M3 fits: app 12, database 4, generator 8, rig 1 = CPUs 1-25.
 assert.equal(buildPlan(parseArgs(['plan','--run=r1','--backend=postgres','--app=12','--database=4','--generator=8']).args).cpus.roles.rig.cpuset,'25');
});

test('the image runtime record names the C library and the allocator from ldd',()=>{
 const glibc=imageRuntime(['ldd (Debian GLIBC 2.36-9+deb12u14) 2.36','\tlibc.so.6 => /lib/x86_64-linux-gnu/libc.so.6 (0x1)','PRETTY_NAME="Debian GNU/Linux 12 (bookworm)"'].join('\n'));
 assert.equal(glibc.libc,'glibc');assert.match(glibc.allocator,/glibc malloc/);assert.equal(glibc.ldd.length,3);
 assert.equal(imageRuntime('musl libc (x86_64)\nVersion 1.2.5').libc,'musl');
 assert.equal(imageRuntime('\tnot a dynamic executable').libc,'static (libc not visible to ldd)');
 assert.equal(imageRuntime('libjemalloc.so.2 => /usr/lib/libjemalloc.so.2 GLIBC').allocator,'jemalloc (shared library)');
 assert.equal(imageRuntime('').libc,'unknown');
});
