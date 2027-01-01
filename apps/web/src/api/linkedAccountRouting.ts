import linkedScope from './linked-scope.json' with { type: 'json' };

/** Mirrors the audited server scope: both sides read `linked-scope.json`
 * (t87), and the server refuses any selector outside its `mailbox` rules.
 * Unknown mailbox APIs fail closed while a child is selected; omitting a
 * selector would execute against the primary. */
export type LinkedRoute='mailbox'|'primary'|'public'|'signed'|'unsupported';
type Scope=Exclude<LinkedRoute,'unsupported'>;
interface Rule {path?:string;prefix?:string;segments?:number;suffix?:string;scope:Scope;resource?:boolean}
// Preserve scope precedence across literal and parameterized routes. Index the
// manifest once instead of scanning all rules for every request and attachment.
const {routes}=linkedScope;
const scopes=['mailbox','primary','public','signed'] as const;
const byScope=scopes.map(scope=>({scope,paths:new Set<string>(),patterns:[] as Rule[]}));
const resources:Rule[]=[];
for(const rule of routes as readonly Rule[]){
  const bucket=byScope.find(item=>item.scope===rule.scope);
  // A malformed rule must break the build's tests, not silently widen a scope.
  if(!bucket||(rule.path===undefined)===(rule.prefix===undefined)
    ||(rule.prefix!==undefined&&!(Number.isInteger(rule.segments)&&rule.segments!>0))
    ||(rule.resource&&rule.scope!=='mailbox'))throw new Error(`Invalid linked scope rule ${JSON.stringify(rule)}`);
  if(rule.path!==undefined)bucket.paths.add(rule.path);
  else bucket.patterns.push(rule);
  if(rule.resource)resources.push(rule);
}
function matches(rule:Rule,path:string):boolean {
  if(rule.path!==undefined)return path===rule.path;
  if(!path.startsWith(rule.prefix!))return false;
  const tail=path.slice(rule.prefix!.length).split('/');
  return tail.length===rule.segments&&tail.every(Boolean)&&(rule.suffix===undefined||tail[tail.length-1]===rule.suffix);
}
export function linkedUnsignedResource(path:string):boolean {
  return resources.some(rule=>matches(rule,path));
}
export function linkedRoute(path:string):LinkedRoute {
  // `mailbox` wins over the others so a path never leaves the selected mailbox
  // because a broader primary rule also matches it.
  for(const {scope,paths,patterns} of byScope){
    if(paths.has(path)||patterns.some(rule=>matches(rule,path)))return scope;
  }
  return 'unsupported';
}

/** Only cookie-authenticated unsigned download URLs carry mwLink. Signed URLs
 * and external destinations must never acquire a selector or parent secrets. */
export function linkedResourceUrl(input:string,linkId:string,serverBase:string):string {
  const base=new URL(serverBase);
  const url=new URL(input,base);
  const prefix=base.pathname.replace(/\/$/,'');
  if(url.origin!==base.origin||url.username||url.password||!url.pathname.startsWith(`${prefix}/`))throw new Error('Unsupported linked resource');
  const path=url.pathname.slice(prefix.length);
  if(!linkedUnsignedResource(path)||!linkId||url.searchParams.has('mwLink'))throw new Error('Unsupported linked resource');
  url.searchParams.set('mwLink',linkId);
  return url.href;
}
