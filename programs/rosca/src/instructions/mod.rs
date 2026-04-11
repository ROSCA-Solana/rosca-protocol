// Suppress the warning about multiple `handler` functions being re-exported.
// We don't use `handler` directly — we use process_* aliases in lib.rs.
#![allow(ambiguous_glob_reexports)]

pub mod register_member;
pub mod create_pod;
pub mod join_pod;
pub mod start_pod;
pub mod contribute;
pub mod trigger_rotation;
pub mod slash_member;
pub mod claim_refund;
pub mod close_pod;
pub mod update_kyc;

// Glob re-exports are required because #[derive(Accounts)] generates hidden
// __client_accounts_* modules that Anchor's #[program] macro must find at
// the crate root. Named re-exports (e.g., `pub use claim_refund::ClaimRefund`)
// miss those hidden modules and cause "unresolved import crate" errors.
pub use register_member::*;
pub use create_pod::*;
pub use join_pod::*;
pub use start_pod::*;
pub use contribute::*;
pub use trigger_rotation::*;
pub use slash_member::*;
pub use claim_refund::*;
pub use close_pod::*;
pub use update_kyc::*;
