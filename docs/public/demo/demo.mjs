const $ = (selector) => document.querySelector(selector);
const workspace = $('#workspace');
const compose = $('#compose');
const composeForm = $('#compose-form');
const encode = (value) => String(value ?? '').replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const initialMail = [
  ['m1', 'Priya Raman', 'priya@example.org', 'Spring catalogue: print proof', 'Hi Alex,\n\nThe updated cover proof is ready. Could you check how the blue looks on the uncoated stock before Thursday?\n\nIf page 3 still feels too dark, I can send another proof before we commit to the print run.\n\nThanks,\nPriya', 'Mar 10', 'Inbox', true],
  ['m2', 'Nadia Haddad', 'nadia@example.org', 'Venue options for the launch evening', 'Hi Alex,\n\nThe Long Gallery can hold 120 guests, and the Garden Room can hold 80. The Long Gallery is available on both dates.\n\nCan we decide after the walkthrough on Wednesday?\n\nNadia', 'Mar 10', 'Inbox', true],
  ['m3', 'City Library', 'library@example.org', 'A reading list for spring', 'Our spring list is ready: twelve new titles, a poetry evening and an April reading group. Drop by the library desk for the printed list.', 'Mar 10', 'Inbox', true],
  ['m4', 'Jordan Ellis', 'jordan@example.org', 'Thursday agenda · room change', 'We’re in meeting room 4 this week. We’ll cover the catalogue, launch evening and copy for the new site. Please add any other items by Wednesday.', 'Mar 9', 'Inbox', false],
  ['m5', 'Fernhill Print', 'billing@example.org', 'Invoice 2026-031', 'Hello Alex,\n\nYour proofing invoice is ready for review. The invoice covers two colour proofs and a paper stock sample.\n\nThanks,\nFernhill Print', 'Mar 8', 'Inbox', false],
  ['m6', 'Mei Lindqvist', 'mei@example.org', 'April team offsite', 'Let’s keep the morning for planning and take a longer lunch together. I’ve pencilled in 17 April.', 'Mar 7', 'Archive', false],
  ['m7', 'Lena Brooks', 'lena@example.org', 'Re: Website copy review', 'Thanks for the notes. I’ll send the revised About page on Monday.', 'Mar 7', 'Sent', false],
  ['m8', 'Alex Morgan', 'priya@example.org', 'March production notes', 'Hi Priya,\n\nOne more item for the production checklist:', 'Mar 6', 'Drafts', false],
];
const initialUsers = [
  ['Alex Morgan', 'alex@studio.example.org', 'Enabled'],
  ['Priya Raman', 'priya@studio.example.org', 'Enabled'],
  ['Nadia Haddad', 'nadia@studio.example.org', 'Enabled'],
  ['Jordan Ellis', 'jordan@studio.example.org', 'Suspended'],
];
const initialDomains = [['studio.example.org', 'Engine', true], ['archive.example.org', 'JMAP', false]];
const folders = ['Inbox', 'Drafts', 'Sent', 'Archive', 'Spam', 'Trash'];
const sections = { Overview: ['Dashboard'], People: ['Users', 'Domains'], Security: ['Security centre'], Operations: ['Audit log'] };
const mailSelect = { Inbox: 'm1' };
let state, draftKey, toastTimer;
const mode = () => location.hash.startsWith('#admin') ? 'admin' : 'mail';

function reset() {
  state = {
    folder:'Inbox', mail:initialMail.map(([id, name, addr, subject, body, date, folder, unread]) =>
      ({id,name,addr,subject,body,date,folder,unread,flagged:false})),
    selected:mailSelect.Inbox, mobileReader:false, search:'', adminSearch:'', section:'Dashboard',
    users:initialUsers.map((row)=>row.slice()), domains:initialDomains.map((row)=>row.slice()), next:10,
    events:[['10:42','Admin sign-in accepted'],['10:31','Backup verified'],['09:45','One session revocation completed']],
  };
  if (compose.open) compose.close();
}
reset();

function toast(message) {
  $('#status').textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('#status').textContent = ''; }, 3500);
}
function mailMatches(mail, query) {
  if (!query.trim()) return true;
  return (query.toLowerCase().match(/(?:[^\s"]+|"[^"]*")+/g) ?? []).every((token) => {
    const [field, ...rest] = token.split(':');
    const plain = token.replaceAll('"','');
    const term = rest.join(':').replaceAll('"','');
    if (field === 'from' && term) return (mail.name+' '+mail.addr).toLowerCase().includes(term);
    if (field === 'subject' && term) return mail.subject.toLowerCase().includes(term);
    if (token === 'is:unread') return mail.unread;
    if (token === 'is:flagged') return mail.flagged;
    return [mail.name,mail.addr,mail.subject,mail.body].some((v) => v.toLowerCase().includes(plain));
  });
}
function mailRows() {
  const mails = state.mail.filter((m) => (state.search || m.folder === state.folder) && mailMatches(m,state.search));
  return mails.length ? mails.map((m) => `<button type="button" class="message ${m.unread?'unread':''}"
    data-message="${m.id}" aria-pressed="${m.id===state.selected}"><span class="row"><strong>${encode(m.name)}</strong>
    <time>${encode(m.date)}</time></span><span class="subject">${m.flagged?'★ ':''}${encode(m.subject)}</span>
    <span class="preview">${state.search?encode(m.folder)+' · ':''}${encode(m.body.split('\n').filter(Boolean).join(' '))}</span></button>`).join('')
    : '<p class="empty">No messages here.</p>';
}
function readMessage() {
  const m = state.mail.find(({id}) => id === state.selected);
  if (!m) return '<p class="empty">Select a message to open it.</p>';
  const initials = m.name.split(' ').map((word)=>word[0]).slice(0,2).join('');
  return `<div class="toolbar" aria-label="Message actions">
    <button type="button" class="back" data-action="back">Message list</button>
    ${m.folder==='Drafts'?'<button type="button" data-action="edit">Edit draft</button>':'<button type="button" data-action="reply">Reply</button>'}
    <button type="button" data-action="unread" aria-pressed="${m.unread}">${m.unread?'Mark read':'Mark unread'}</button>
    <button type="button" data-action="flag" aria-pressed="${m.flagged}">${m.flagged?'Unflag':'Flag'}</button>
    ${m.folder!=='Archive'?'<button type="button" data-action="archive">Archive</button>':''}
    ${m.folder!=='Trash'?'<button type="button" data-action="trash">Move to trash</button>':'<button type="button" data-action="restore">Move to inbox</button>'}
    </div><span class="eyebrow">${encode(m.folder)} / Message</span>
    <h2>${encode(m.subject)}</h2><div class="sender"><span class="avatar" aria-hidden="true">${encode(initials)}</span>
    <div><strong>${encode(m.name)}</strong><br><span class="muted">${encode(m.addr)} · ${encode(m.date)}</span></div></div>
    <div class="body-copy">${encode(m.body)}</div>`;
}
function renderMail() {
  workspace.innerHTML = `<div class="workspace"><aside class="sidebar"><span class="nav-label">Mailbox</span>
    <p class="muted">alex@example.org</p><button type="button" class="primary" data-action="compose">+ Compose</button>
    <nav aria-label="Mail folders">${folders.map((name)=>`<button type="button" data-folder="${name}" aria-current="${state.folder===name}">
      <span>${name}</span><span class="count">${state.mail.filter((m)=>m.folder===name && (name!=='Inbox'||m.unread)).length}</span></button>`).join('')}</nav>
    </aside><div class="mail-body ${state.mobileReader?'mobile-reader':''}">
      <section class="list" aria-labelledby="mail-title"><div class="pane-title"><h1 id="mail-title">${state.search?'Search results':state.folder}</h1>
      <input id="mail-search" type="search" aria-label="Search demo mail" placeholder="Search mail, e.g. subject:proof" value="${encode(state.search)}"></div>
      <div id="mail-rows">${mailRows()}</div></section><article class="reader" aria-label="Message reader">${readMessage()}</article>
    </div></div>`;
}
function metric(label, number, note) {
  return `<div class="card metric"><span class="muted">${label}</span><strong>${number}</strong><span class="muted">${note}</span></div>`;
}
const activity = [['Mon',38],['Tue',55],['Wed',48],['Thu',73],['Fri',90],['Sat',64],['Sun',42]];
function dashboard() {
  return `<div class="metrics">${metric('Accounts',state.users.length,'Provisioned')}${metric('Domains',state.domains.length,'In this workspace')}${metric('Active sessions',3,'Sample telemetry')}</div>
    <div class="admin-grid"><section class="card"><h2>Setup checklist</h2><ul class="checks">
      <li><span class="badge good">Done</span> Add a mail domain</li>
      <li><span class="badge good">Done</span> Configure a mail server</li>
      <li><span class="badge warn">Open</span> Review your domains <button type="button" data-section="Domains">Open domains</button></li>
    </ul></section><section class="card"><h2>Request activity</h2><p class="muted">Sample requests, last seven days</p>
    <div class="bars" role="list" aria-label="Daily sample requests">${activity.map(([day,n])=>`<div class="bar" role="listitem" aria-label="${day}: ${n} requests"><i class="h${n}" aria-hidden="true"></i><span aria-hidden="true">${day}</span></div>`).join('')}</div>
    </section></div>`;
}
function userRows() {
  return state.users.map(([name,addr,status],i)=>({name,addr,status,i}))
    .filter((u)=>[u.name,u.addr,u.status].some((v)=>v.toLowerCase().includes(state.adminSearch.toLowerCase())))
    .map(({name,addr,status,i})=>`<tr><td><strong>${encode(name)}</strong><br><span class="muted">${encode(addr)}</span></td>
    <td><span class="badge ${status==='Enabled'?'good':'warn'}">${status}</span></td>
    <td><button type="button" data-user="${i}">${status==='Enabled'?'Suspend':'Enable'}</button></td></tr>`).join('')
    || '<tr><td colspan="3">No matching accounts.</td></tr>';
}
function users() {
  return `<input type="search" id="admin-filter" class="filter" value="${encode(state.adminSearch)}" aria-label="Filter demo users" placeholder="Filter by name, address or status">
  <div class="table-wrap"><table><thead><tr><th>Mailbox account</th><th>Status</th><th>Demo action</th></tr></thead><tbody id="user-rows">${userRows()}</tbody></table></div>`;
}
function domains() {
  return `<form id="domain-form" class="inline-form"><label>Domain<input name="domain" required maxlength="85" autocomplete="off" placeholder="team.example.org"></label><button class="primary" type="submit">Add demo domain</button></form>
  <div class="table-wrap"><table><thead><tr><th>Domain</th><th>Mode</th><th>Status</th></tr></thead><tbody>
  ${state.domains.map(([name,type,ready])=>`<tr><td>${encode(name)}</td><td>${encode(type)}</td><td><span class="badge ${ready?'good':'warn'}">${ready?'Ready':'Needs configuration'}</span></td></tr>`).join('')}</tbody></table></div>`;
}
function security() {
  return '<div class="admin-grid"><section class="card"><h2>Sign-in protection</h2><ul class="checks"><li><span class="badge good">Enabled</span> Rate limiting</li><li><span class="badge good">Enforced</span> Administrator MFA</li><li><span class="badge good">Enabled</span> Request screening</li></ul></section><section class="card"><h2>Server controls</h2><p class="muted">These are illustrative settings. This page has no server credentials or security controls.</p><button type="button" data-section="Audit log">View audit log</button></section></div>';
}
function audit() {
  return `<section class="card"><h2>Recent activity</h2><ul class="events">${state.events.map(([time,event])=>`<li><span class="muted">${encode(time)}</span> · ${encode(event)}</li>`).join('')}</ul></section>`;
}
const details = {
  Dashboard:'Review the sample server, mailbox accounts and operational activity.',
  Users:'Filter mailbox accounts and try suspending or re-enabling one.',
  Domains:'Explore sample mail domains or add one to this sandbox.',
  'Security centre':'See sample policy and sign-in protection status.',
  'Audit log':'Read the sample audit trail and the actions you took in this visit.',
};
function renderAdmin() {
  const views = { Dashboard:dashboard, Users:users, Domains:domains, 'Security centre':security, 'Audit log':audit };
  workspace.innerHTML = `<div class="workspace"><aside class="sidebar"><span class="nav-label">Administrator</span><p class="muted">Demo operator</p>
  <nav aria-label="Admin sections">${Object.entries(sections).map(([group,names])=>`<span class="nav-label">${group}</span>
    ${names.map((name)=>`<button type="button" data-section="${name}" aria-current="${name===state.section}">${name}</button>`).join('')}`).join('')}</nav>
  </aside><section class="admin-content"><span class="eyebrow">Admin console</span><h1>${state.section}</h1><p class="muted">${details[state.section]}</p>
    ${views[state.section]()}</section></div>`;
}
function render() {
  for (const name of ['mail','admin']) {
    const a = $('#'+name+'-mode');
    if (name===mode()) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current');
  }
  if (mode()==='mail') renderMail(); else renderAdmin();
}
function addEvent(event) { state.events.unshift(['Now',event]); }
function showCompose(existing, reply) {
  draftKey = existing?.id;
  composeForm.reset();
  $('#compose-title').textContent = existing ? 'Edit draft' : reply ? 'Reply' : 'New message';
  composeForm.elements.to.value = existing?.addr ?? reply?.addr ?? '';
  composeForm.elements.subject.value = existing?.subject ?? (reply ? 'Re: '+reply.subject.replace(/^Re:\s*/i,'') : '');
  composeForm.elements.body.value = existing?.body ?? '';
  composeForm.elements.to.required = false;
  compose.showModal();
  (reply ? composeForm.elements.body : composeForm.elements.to).focus();
}
function saveMessage(send) {
  const fields = composeForm.elements;
  const to = fields.to.value.trim();
  if (send && !to) { fields.to.required = true; fields.to.reportValidity(); return; }
  const row = { id:draftKey ?? 'm'+state.next++, name:'Alex Morgan', addr:to,
    subject:fields.subject.value.trim()||'(No subject)', body:fields.body.value, date:'Just now',
    folder:send?'Sent':'Drafts', unread:false, flagged:false };
  state.mail = [row,...state.mail.filter(({id})=>id!==row.id)];
  state.search=''; state.folder=row.folder; state.selected=row.id; state.mobileReader=false;
  compose.close(); renderMail();
  toast(send?'Added to demo Sent. Nothing was delivered.':'Saved in demo Drafts.');
}
workspace.addEventListener('focusin',(event) => {
  if (event.target === workspace && location.hash === '#workspace') history.replaceState(null,'','#'+mode());
});
workspace.addEventListener('click',(event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const { folder, message, action, section, user } = button.dataset;
  if (folder) {
    state.folder=folder; state.search=''; state.selected=state.mail.find((m)=>m.folder===folder)?.id; state.mobileReader=false;
    renderMail(); workspace.querySelector(`[data-folder="${folder}"]`)?.focus(); return;
  }
  if (message) {
    state.selected=message; state.mobileReader=true;
    const m=state.mail.find((row)=>row.id===message); if(m) m.unread=false;
    renderMail(); (workspace.querySelector('.back').getClientRects().length ? workspace.querySelector('.back') : workspace.querySelector(`[data-message="${message}"]`))?.focus();
    return;
  }
  if (section) { state.section=section; state.adminSearch=''; renderAdmin(); workspace.querySelector('[aria-current=true]')?.focus(); return; }
  if (user !== undefined) {
    const row=state.users[Number(user)];
    row[2]=row[2]==='Enabled'?'Suspended':'Enabled'; addEvent(row[0]+' · '+row[2]);
    $('#user-rows').innerHTML=userRows(); workspace.querySelector(`[data-user="${user}"]`)?.focus();
    toast(row[0]+' is now '+row[2].toLowerCase()+' in the demo.'); return;
  }
  if (action==='compose') return showCompose();
  if (action==='back') { state.mobileReader=false; renderMail(); workspace.querySelector(`[data-message="${state.selected}"]`)?.focus(); return; }
  const m=state.mail.find((r)=>r.id===state.selected);
  if (!m) return;
  if (action==='reply') return showCompose(null,m);
  if (action==='edit') return showCompose(m);
  if (action==='flag') { m.flagged=!m.flagged; toast(m.flagged?'Message flagged.':'Flag removed.'); }
  if (action==='unread') { m.unread=!m.unread; toast(m.unread?'Marked unread.':'Marked read.'); }
  const target={archive:'Archive',trash:'Trash',restore:'Inbox'}[action];
  if (target) { m.folder=target; state.selected=undefined; state.mobileReader=false; toast('Moved to '+target+'.'); }
  renderMail(); workspace.querySelector(target?'#mail-search':`[data-action="${action}"]`)?.focus();
});
workspace.addEventListener('input',(event) => {
  if (event.target.id==='mail-search') {
    state.search=event.target.value; $('#mail-title').textContent=state.search?'Search results':state.folder;
    $('#mail-rows').innerHTML=mailRows();
  } else if (event.target.id==='admin-filter') {
    state.adminSearch=event.target.value; $('#user-rows').innerHTML=userRows();
  }
});
workspace.addEventListener('submit',(event) => {
  if (event.target.id!=='domain-form') return;
  event.preventDefault();
  const field=event.target.elements.domain, value=field.value.trim().toLowerCase();
  if (!/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)*example\.(?:org|com|net)$/.test(value)) {
    field.setCustomValidity('Use a fictional name ending in example.org, example.com or example.net.'); field.reportValidity(); return;
  }
  if(state.domains.some(([name])=>name===value)) { field.setCustomValidity('This demo domain already exists.'); field.reportValidity(); return; }
  state.domains.push([value,'Engine',false]); addEvent('Added demo domain '+value); renderAdmin(); workspace.querySelector('[name="domain"]')?.focus(); toast('Demo domain added.');
});
workspace.addEventListener('input',(event) => { if(event.target.name==='domain') event.target.setCustomValidity(''); });
composeForm.addEventListener('submit',(event) => { event.preventDefault(); saveMessage(true); });
$('#save-draft').addEventListener('click',()=>saveMessage(false));
$('#dismiss-compose').addEventListener('click',()=>compose.close());
$('#theme').addEventListener('click',()=> {
  const light=document.documentElement.dataset.theme!=='light';
  document.documentElement.dataset.theme=light?'light':'dark';
  $('#theme').textContent=light?'Dark':'Light';
  $('#theme').setAttribute('aria-label',light?'Switch to dark theme':'Switch to light theme');
});
$('#reset').addEventListener('click',()=>{reset();render();toast('Demo reset to its original sample data.');});
window.addEventListener('hashchange',()=> { if(location.hash!=='#workspace') render(); });
render();
