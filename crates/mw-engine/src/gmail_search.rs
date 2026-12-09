use crate::{Engine, Result};
use mw_search::{Clause, Expr};
use mw_store::Mailbox;

#[derive(Default)]
struct ContextNeeds {
    mailboxes: bool,
    addresses: bool,
}

impl ContextNeeds {
    fn scan(&mut self, expr: &Expr) {
        match expr {
            Expr::Clause(Clause::MailboxName(_)) => self.mailboxes = true,
            Expr::Clause(Clause::SelfAddress(_)) => self.addresses = true,
            Expr::And(items) | Expr::Or(items) => {
                for item in items {
                    self.scan(item);
                }
            }
            Expr::Not(inner) => self.scan(inner),
            _ => {}
        }
    }
}

pub(crate) async fn resolve_account_operators(
    engine: &Engine,
    account: &str,
    clauses: &mut [Expr],
) -> Result<()> {
    let mut needs = ContextNeeds::default();
    for expr in clauses.iter() {
        needs.scan(expr);
    }
    if !needs.addresses && !needs.mailboxes {
        return Ok(());
    }
    let mailboxes = if needs.mailboxes {
        engine.mailbox_role_view(account).await?.mailboxes
    } else {
        Vec::new()
    };
    let mut addresses = Vec::new();
    if needs.addresses {
        let store = engine.store();
        let primary = match engine.runtime(account) {
            Some(runtime) if runtime.identity.contains('@') => runtime.identity,
            _ => store.get_account(account).await?.username,
        };
        let identities = store.list_native_personal_identities(account).await?;
        addresses.extend(
            std::iter::once(primary)
                .chain(identities.into_iter().map(|identity| identity.email))
                .filter_map(|email| {
                    let value = email.trim();
                    (value.len() <= 1024
                        && value.contains('@')
                        && !value
                            .chars()
                            .any(|ch| ch.is_control() || ch.is_whitespace()))
                    .then(|| value.to_lowercase())
                }),
        );
        addresses.sort();
        addresses.dedup();
    }
    for expr in clauses {
        resolve(expr, &mailboxes, &addresses);
    }
    Ok(())
}

fn resolve(expr: &mut Expr, mailboxes: &[Mailbox], addresses: &[String]) {
    match expr {
        Expr::Clause(Clause::MailboxName(value)) => {
            let role = match value.to_ascii_lowercase().as_str() {
                "spam" => Some("junk"),
                "draft" => Some("drafts"),
                "inbox" => Some("inbox"),
                "archive" => Some("archive"),
                "drafts" => Some("drafts"),
                "sent" => Some("sent"),
                "trash" => Some("trash"),
                "junk" => Some("junk"),
                _ => None,
            };
            if let Some(mailbox) = mailboxes
                .iter()
                .find(|mailbox| mailbox.id == *value)
                .or_else(|| {
                    role.and_then(|role| {
                        mailboxes
                            .iter()
                            .find(|mailbox| mailbox.role.as_deref() == Some(role))
                    })
                })
                .or_else(|| mailboxes.iter().find(|mailbox| mailbox.name == *value))
                .or_else(|| {
                    let mut matching = mailboxes
                        .iter()
                        .filter(|mailbox| mailbox.name.eq_ignore_ascii_case(value));
                    matching.next().filter(|_| matching.next().is_none())
                })
            {
                value.clone_from(&mailbox.id);
            }
            *expr = Expr::Clause(Clause::Mailbox(std::mem::take(value)));
        }
        Expr::Clause(Clause::SelfAddress(field)) => {
            *expr = match addresses {
                [] => Expr::Not(Box::new(Expr::All)),
                [address] => Expr::Clause(Clause::Address {
                    field: *field,
                    value: address.clone(),
                }),
                _ => Expr::Or(
                    addresses
                        .iter()
                        .map(|address| {
                            Expr::Clause(Clause::Address {
                                field: *field,
                                value: address.clone(),
                            })
                        })
                        .collect(),
                ),
            };
        }
        Expr::And(items) | Expr::Or(items) => {
            for item in items {
                resolve(item, mailboxes, addresses);
            }
        }
        Expr::Not(inner) => resolve(inner, mailboxes, addresses),
        _ => {}
    }
}
