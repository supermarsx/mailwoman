//! Applies FolderSync changes to the hierarchy and cursor together.

use std::collections::{BTreeMap, BTreeSet};

use crate::folder_sync::{Change, Changes, Folder, Request, Response, SUCCESS};

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Hierarchy {
    sync_key: String,
    folders: BTreeMap<String, Folder>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Error {
    StaleRequest,
    Rejected(u16),
    InvalidResponse,
}

impl std::fmt::Display for Error {
    fn fmt(&self, out: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::StaleRequest => out.write_str("FolderSync started from a stale key"),
            Self::Rejected(status) => write!(out, "FolderSync failed with status {status}"),
            Self::InvalidResponse => out.write_str("inconsistent FolderSync response"),
        }
    }
}

impl std::error::Error for Error {}

impl Hierarchy {
    pub fn initial() -> Self {
        Self {
            sync_key: String::from("0"),
            folders: BTreeMap::new(),
        }
    }

    pub fn next_request(&self) -> Request {
        Request {
            sync_key: self.sync_key.clone(),
        }
    }

    /// Loads a previously committed key and its folder snapshot together.
    pub fn restore(
        sync_key: String,
        folders: impl IntoIterator<Item = Folder>,
    ) -> Result<Self, Error> {
        let mut snapshot = BTreeMap::new();
        for folder in folders {
            if folder.server_id.is_empty()
                || folder.server_id == "0"
                || snapshot.insert(folder.server_id.clone(), folder).is_some()
            {
                return Err(Error::InvalidResponse);
            }
        }
        if sync_key.is_empty() || (sync_key == "0" && !snapshot.is_empty()) {
            return Err(Error::InvalidResponse);
        }
        validate_parents(&snapshot)?;
        Ok(Self {
            sync_key,
            folders: snapshot,
        })
    }

    pub fn folders(&self) -> impl Iterator<Item = &Folder> {
        self.folders.values()
    }

    /// Generates the changes from the device's acknowledged view to a new
    /// owner-authorized snapshot. Callers store the replacement and reply
    /// atomically before accepting another request for this device.
    pub fn reconcile(
        &self,
        request: &Request,
        new_key: String,
        visible_folders: impl IntoIterator<Item = Folder>,
    ) -> Result<(Self, Response), Error> {
        if request.sync_key != self.sync_key && request.sync_key != "0" {
            return Err(Error::StaleRequest);
        }
        if new_key == "0" || new_key == request.sync_key {
            return Err(Error::InvalidResponse);
        }
        let next = Self::restore(new_key, visible_folders)?;
        let empty = BTreeMap::new();
        let old = if request.sync_key == "0" {
            &empty
        } else {
            &self.folders
        };
        let changes = next
            .folders
            .iter()
            .filter(|(id, folder)| old.get(*id).is_some_and(|previous| previous != *folder))
            .map(|(_, folder)| Change::Update(folder.clone()))
            .chain(
                old.keys()
                    .filter(|id| !next.folders.contains_key(*id))
                    .map(|id| Change::Delete {
                        server_id: id.clone(),
                    }),
            )
            .chain(
                next.folders
                    .iter()
                    .filter(|(id, _)| !old.contains_key(*id))
                    .map(|(_, folder)| Change::Add(folder.clone())),
            )
            .collect();
        let response = Response {
            status: SUCCESS,
            sync_key: Some(next.sync_key.clone()),
            changes: Some(Changes {
                include_count: true,
                entries: changes,
            }),
        };
        Ok((next, response))
    }

    /// Computes a replacement state. Persist the replacement in one transaction
    /// conditional on the same input key, alongside any derived folder changes.
    pub fn apply(&self, request: &Request, response: Response) -> Result<Self, Error> {
        if request.sync_key != self.sync_key {
            return Err(Error::StaleRequest);
        }
        if response.status != SUCCESS {
            return Err(Error::Rejected(response.status));
        }
        let sync_key = response
            .sync_key
            .filter(|key| !key.is_empty() && key != "0")
            .ok_or(Error::InvalidResponse)?;
        let mut folders = self.folders.clone();
        let mut changed = BTreeSet::new();
        for change in response
            .changes
            .into_iter()
            .flat_map(|changes| changes.entries)
        {
            let id = match &change {
                Change::Add(folder) | Change::Update(folder) => &folder.server_id,
                Change::Delete { server_id } => server_id,
            };
            if id.is_empty() || id == "0" || !changed.insert(id.clone()) {
                return Err(Error::InvalidResponse);
            }
            match change {
                Change::Add(folder) if !folders.contains_key(&folder.server_id) => {
                    folders.insert(folder.server_id.clone(), folder);
                }
                Change::Update(folder) if folders.contains_key(&folder.server_id) => {
                    folders.insert(folder.server_id.clone(), folder);
                }
                Change::Delete { server_id } if folders.remove(&server_id).is_some() => {}
                _ => return Err(Error::InvalidResponse),
            }
        }
        validate_parents(&folders)?;
        Ok(Self { sync_key, folders })
    }
}

fn validate_parents(folders: &BTreeMap<String, Folder>) -> Result<(), Error> {
    let mut verified = BTreeSet::new();
    for mut id in folders.keys().map(String::as_str) {
        let mut chain = BTreeSet::new();
        while id != "0" && !verified.contains(id) {
            if !chain.insert(id) {
                return Err(Error::InvalidResponse);
            }
            id = &folders.get(id).ok_or(Error::InvalidResponse)?.parent_id;
        }
        verified.extend(chain);
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::folder_sync::INVALID_SYNC_KEY;

    fn folder(id: &str, parent: &str) -> Folder {
        Folder {
            server_id: id.into(),
            parent_id: parent.into(),
            display_name: id.into(),
            folder_type: 12,
        }
    }

    fn response(key: &str, entries: Vec<Change>) -> Response {
        Response {
            status: SUCCESS,
            sync_key: Some(key.into()),
            changes: Some(Changes {
                include_count: true,
                entries,
            }),
        }
    }

    #[test]
    fn commits_parent_replacement_and_cursor_together() {
        let empty = Hierarchy::initial();
        let first = empty.next_request();
        let original = empty
            .apply(
                &first,
                response(
                    "one",
                    vec![
                        Change::Add(folder("old", "0")),
                        Change::Add(folder("child", "old")),
                    ],
                ),
            )
            .unwrap();
        let second = original.next_request();
        let moved = original
            .apply(
                &second,
                response(
                    "two",
                    vec![
                        Change::Update(folder("child", "new")),
                        Change::Delete {
                            server_id: "old".into(),
                        },
                        Change::Add(folder("new", "0")),
                    ],
                ),
            )
            .unwrap();
        assert_eq!(moved.next_request().sync_key, "two");
        assert_eq!(
            Hierarchy::restore(moved.next_request().sync_key, moved.folders().cloned()),
            Ok(moved.clone())
        );
        assert_eq!(
            moved.folders().cloned().collect::<Vec<_>>(),
            vec![folder("child", "new"), folder("new", "0")]
        );
        assert_eq!(
            moved.apply(&second, response("two", vec![])),
            Err(Error::StaleRequest)
        );
    }

    #[test]
    fn refuses_cycles_and_rejected_keys_without_advancing() {
        let empty = Hierarchy::initial();
        let request = empty.next_request();
        assert_eq!(
            empty.apply(
                &request,
                response(
                    "one",
                    vec![Change::Add(folder("a", "b")), Change::Add(folder("b", "a")),]
                )
            ),
            Err(Error::InvalidResponse)
        );
        assert_eq!(
            empty.apply(
                &request,
                Response {
                    status: INVALID_SYNC_KEY,
                    sync_key: None,
                    changes: None,
                }
            ),
            Err(Error::Rejected(INVALID_SYNC_KEY))
        );
        assert_eq!(empty.next_request().sync_key, "0");
    }

    #[test]
    fn reconciles_incremental_and_explicit_resync_to_the_same_state() {
        let root = Hierarchy::initial();
        let first = root.next_request();
        let (initial, reply) = root
            .reconcile(
                &first,
                "one".into(),
                [folder("parent", "0"), folder("child", "parent")],
            )
            .unwrap();
        assert_eq!(root.apply(&first, reply), Ok(initial.clone()));

        let current = [folder("child", "0"), folder("inbox", "0")];
        let second = initial.next_request();
        let (expected, reply) = initial
            .reconcile(&second, "two".into(), current.clone())
            .unwrap();
        assert_eq!(initial.apply(&second, reply), Ok(expected.clone()));
        let (reset, reply) = initial.reconcile(&first, "two".into(), current).unwrap();
        assert_eq!(reset, expected);
        assert_eq!(root.apply(&first, reply), Ok(expected));
    }
}
