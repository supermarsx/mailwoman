import {afterEach,expect,it,vi} from 'vitest';
const policy=vi.hoisted(()=>({values:{} as Record<string,{value:unknown}>}));
vi.mock('./settings.ts', async (importOriginal) => ({ ...(await importOriginal<typeof import('./settings.ts')>()),settings:()=>policy.values}));
import {emailGetFull,HEADER_PROPERTIES,listMailbox,queryFromSender,searchEmails,listHeaderProperties,EVENTS_VIEW_ID} from './jmap.ts';
afterEach(()=>{policy.values={};});
it('projects only list fields by default while retaining full reply and delivery context on opening a message',()=>{
 for(const request of [listMailbox('a','inbox'),searchEmails('a',{text:'hello'}),queryFromSender('a','other@example.org')]){
  const args=request.methodCalls.find(call=>call[0]==='Email/get')![1];
  expect(args.properties).toEqual(HEADER_PROPERTIES);
  expect(args.properties).toEqual(expect.arrayContaining(['sentAt','size','mailwomanAuth','mailwomanFocus','mailwomanMentions']));
  expect(args.fetchHTMLBodyValues).toBeUndefined();expect(args.fetchTextBodyValues).toBeUndefined();
 }
 const [reader]=emailGetFull('a','message').methodCalls;
 expect(reader![1].properties).toEqual(expect.arrayContaining([
  'cc','bcc','replyTo','sentAt','messageId','references','header:X-Original-To:asAddresses:all','header:Supersedes:asText','htmlBody',
 ]));
});
it('honors explicit header preloading and conditionally requests the list expiry fields',()=>{
 policy.values={'mail.cache.preloadHeaders':{value:true},'mail.expiry.hideExpired':{value:'dim'}};
 expect(listHeaderProperties()).toEqual(expect.arrayContaining(['cc','bcc','replyTo','messageId','references','header:Delivered-To:asAddresses:all','header:Reply-By:asText']));
 expect(listHeaderProperties().filter(field=>field==='header:Expires:asText')).toHaveLength(1);
 policy.values['mail.cache.preloadHeaders']={value:false};
 expect(listHeaderProperties()).toEqual([...HEADER_PROPERTIES,'header:Expires:asText','header:Expiry-Date:asText']);
 expect(searchEmails('a',{text:'hello'}).methodCalls[1]![1].properties).toEqual(listHeaderProperties());
 expect(listMailbox('a',EVENTS_VIEW_ID).methodCalls[1]![1].properties).toEqual([...listHeaderProperties(),'mailwomanCalendar']);
});
