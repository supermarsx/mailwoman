//! Shared Exchange ActiveSync wire types.
//!
//! The transport types are independent of account authentication, mailbox
//! storage, and the HTTP implementation of either protocol direction.

pub mod compose;
pub mod folder_sync;
pub mod hierarchy;
pub mod options;
pub mod ping;
pub mod provision;
pub mod query;
pub mod settings;
pub mod sync;
pub mod wbxml;
