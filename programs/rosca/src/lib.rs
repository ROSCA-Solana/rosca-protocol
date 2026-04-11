use anchor_lang::prelude::*;

pub mod constants;
pub mod errors;
pub mod instructions;
pub mod state;

// PUBLIC re-exports at crate root — required by Anchor's #[program] macro,
// which generates internal modules that resolve Account structs via `crate::StructName`.
pub use instructions::*;
pub use state::*;
pub use errors::*;

// Handler aliases to avoid collision with Anchor's generated `mod <fn_name>` inside #[program].
use instructions::register_member::handler as process_register_member;
use instructions::create_pod::handler as process_create_pod;
use instructions::join_pod::handler as process_join_pod;
use instructions::start_pod::handler as process_start_pod;
use instructions::contribute::handler as process_contribute;
use instructions::trigger_rotation::handler as process_trigger_rotation;
use instructions::slash_member::handler as process_slash_member;
use instructions::claim_refund::handler as process_claim_refund;
use instructions::close_pod::handler as process_close_pod;
use instructions::update_kyc::handler as process_update_kyc;

declare_id!("2LD3NvMtTp8ccsqFTJvFcWRaqBLhAaFwB5nKwTezY9Yc");

#[program]
pub mod rosca {
    use super::*;

    /// Register a new member on the protocol (one-time per wallet).
    pub fn register_member(ctx: Context<RegisterMember>) -> Result<()> {
        process_register_member(ctx)
    }

    /// Create a new ROSCA pod. Creator is auto-added as member #1.
    pub fn create_pod(
        ctx: Context<CreatePod>,
        pod_id: Pubkey,
        contribution_amount: u64,
        cycle_duration_days: u32,
        max_members: u8,
        is_private: bool,
        yield_enabled: bool,
        rotation_type: RotationType,
        creator_slot: Option<u8>,
    ) -> Result<()> {
        process_create_pod(
            ctx,
            pod_id,
            contribution_amount,
            cycle_duration_days,
            max_members,
            is_private,
            yield_enabled,
            rotation_type,
            creator_slot,
        )
    }

    /// Join an existing pod. For private pods, the creator must co-sign.
    pub fn join_pod(ctx: Context<JoinPod>, preferred_slot: Option<u8>) -> Result<()> {
        process_join_pod(ctx, preferred_slot)
    }

    /// Start the pod (Forming → Active). Only the creator can call this.
    pub fn start_pod(ctx: Context<StartPod>) -> Result<()> {
        process_start_pod(ctx)
    }

    /// Contribute USDC to the pod for the current round.
    pub fn contribute(ctx: Context<Contribute>) -> Result<()> {
        process_contribute(ctx)
    }

    /// Trigger the rotation at the end of a cycle. Anyone can call.
    pub fn trigger_rotation(ctx: Context<TriggerRotation>) -> Result<()> {
        process_trigger_rotation(ctx)
    }

    /// Slash a member who missed a contribution after the deadline.
    pub fn slash_member(ctx: Context<SlashMember>) -> Result<()> {
        process_slash_member(ctx)
    }

    /// Claim security deposit refund after pod completion.
    pub fn claim_refund(ctx: Context<ClaimRefund>) -> Result<()> {
        process_claim_refund(ctx)
    }

    /// Close a completed pod. Returns all rent to the creator.
    pub fn close_pod(ctx: Context<ClosePod>) -> Result<()> {
        process_close_pod(ctx)
    }

    /// Update KYC verification status (backend authority only).
    pub fn update_kyc(ctx: Context<UpdateKyc>, identity_hash: [u8; 32]) -> Result<()> {
        process_update_kyc(ctx, identity_hash)
    }
}
