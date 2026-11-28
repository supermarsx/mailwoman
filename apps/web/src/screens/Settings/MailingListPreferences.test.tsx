import {afterEach,expect,it,vi} from 'vitest';
import {render,screen,fireEvent,waitFor} from '@solidjs/testing-library';
import {AppContext} from '../../state/context.ts';
import type {AppState} from '../../state/store.ts';
import {activateAccountPreferences,suspendAccountPreferences} from '../../api/accountPreferenceLifecycle.ts';
import {rememberedMailingLists} from '../../state/rememberedMailingLists.ts';
import {listKey,markUnsubscribed,clearUnsubscribed} from '../../state/listSubscription.ts';
import {MailingListPreferences} from './MailingListPreferences.tsx';
import {t} from '../../i18n';
vi.mock('../../components/MailingListBadge.tsx',()=>({MailingListBadge:(props:{headers:string;management:boolean})=><button data-testid="list-manager" data-management={props.management} data-headers={props.headers}>Manage saved commands</button>}));
afterEach(()=>{clearUnsubscribed(listKey('acct','news.example.test'));suspendAccountPreferences();});
it('searches remembered lists, labels requests honestly, opens existing manager and forgets without unsubscribing',async()=>{
 activateAccountPreferences('acct');await rememberedMailingLists.remember('acct','List-Id: News <news.example.test>\r\nList-Unsubscribe: <https://example.test/leave>','news@example.test','2026-11-28T10:00:00Z');await rememberedMailingLists.remember('acct','List-Id: Offers <offers.example.test>','shop@example.test');markUnsubscribed(listKey('acct','news.example.test'),'one-click');
 const search=vi.fn(async()=>{}),app={accountId:()=> 'acct',searchMessages:search}as unknown as AppState;
 render(()=><AppContext.Provider value={app}><MailingListPreferences/></AppContext.Provider>);
 expect(screen.getByText(t('settings-mailing-lists-requested'))).toBeVisible();expect(screen.getAllByTestId('list-manager')).toHaveLength(2);
 fireEvent.input(screen.getByRole('searchbox',{name:t('settings-mailing-lists-search')}),{target:{value:'news@'}});expect(screen.getAllByTestId('list-manager')).toHaveLength(1);expect(screen.getByTestId('list-manager')).toHaveAttribute('data-management','true');
 fireEvent.click(screen.getByRole('button',{name:t('settings-mailing-lists-forget')}));await waitFor(()=>expect(screen.queryByTestId('list-manager')).toBeNull());expect(search).not.toHaveBeenCalled();expect(rememberedMailingLists.rows()).toHaveLength(1);
});
