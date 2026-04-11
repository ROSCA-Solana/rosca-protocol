use anchor_lang::prelude::*;
use anchor_spl::token::{Token, TokenAccount, Mint};
use crate::state::*;
use crate::errors::RoscaError;
use crate::constants::*;

/// Starts a pod, transitioning it from Forming → Active.
///
/// Only the creator can call this. Validates that enough members have joined,
/// rotation order is complete, and creates the USDC vault for contributions.
/// The contribution timer begins immediately.
pub fn handler(ctx: Context<StartPod>) -> Result<()> {
    let pod = &mut ctx.accounts.pod_account;
    let clock = Clock::get()?;

    // --- Validate pod state ---
    require!(pod.status == PodStatus::Forming, RoscaError::PodNotForming);
    require!(
        pod.members.len() >= MIN_MEMBERS as usize,
        RoscaError::InsufficientMembers
    );

    // --- Validate rotation order is complete ---
    let member_count = pod.members.len();
    match pod.rotation_type {
        RotationType::Sequential => {
            require!(
                pod.rotation_order.len() == member_count,
                RoscaError::RotationOrderIncomplete
            );
        }
        RotationType::MemberChoice | RotationType::CreatorAssigned => {
            // Check that the first `member_count` slots are filled
            // (remaining slots beyond member_count are unused)
            let filled = pod.rotation_order.iter()
                .take(member_count)
                .filter(|pk| **pk != Pubkey::default())
                .count();
            require!(filled == member_count, RoscaError::RotationOrderIncomplete);

            // Trim rotation_order to only active member slots
            pod.rotation_order.truncate(member_count);
        }
    }

    // --- Activate pod ---
    pod.status = PodStatus::Active;
    pod.cycle_end_timestamp = clock.unix_timestamp + (pod.cycle_duration_days as i64 * SECONDS_PER_DAY);

    msg!(
        "Pod {} started with {} members. Round 0 (security deposit) begins. Deadline: {}",
        pod.pod_id,
        member_count,
        pod.cycle_end_timestamp
    );
    Ok(())
}

#[derive(Accounts)]
pub struct StartPod<'info> {
    #[account(mut)]
    pub creator: Signer<'info>,

    #[account(
        mut,
        seeds = [b"pod", pod_account.pod_id.as_ref()],
        bump = pod_account.bump,
        has_one = creator @ RoscaError::NotPodCreator,
    )]
    pub pod_account: Account<'info, PodAccount>,

    /// The USDC (or other SPL token) mint for contributions.
    pub usdc_mint: Account<'info, Mint>,

    /// The pod's USDC vault — created here as a PDA token account.
    /// Authority is the pod_account PDA so only the program can move funds.
    #[account(
        init,
        payer = creator,
        token::mint = usdc_mint,
        token::authority = pod_account,
        seeds = [b"vault", pod_account.key().as_ref()],
        bump,
    )]
    pub vault: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}
