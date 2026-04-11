use anchor_lang::prelude::*;
use crate::state::*;
use crate::errors::RoscaError;
use crate::constants::*;

/// Slashes a specific member who missed a contribution after the deadline.
///
/// Can be called by anyone (typically the crank service) after the cycle deadline
/// has passed. Penalizes the member's reputation and increments their missed count.
/// If the member has missed 2+ times, they are ejected from the pod.
pub fn handler(ctx: Context<SlashMember>) -> Result<()> {
    let pod = &mut ctx.accounts.pod_account;
    let clock = Clock::get()?;

    // --- Validate pod state ---
    require!(pod.status == PodStatus::Active, RoscaError::PodNotActive);
    require!(
        clock.unix_timestamp >= pod.cycle_end_timestamp,
        RoscaError::CycleNotEnded
    );

    // --- Find the member in the pod ---
    let member_wallet = ctx.accounts.member_account.wallet;
    let member_index = pod.members.iter()
        .position(|m| *m == member_wallet)
        .ok_or(RoscaError::NotAMember)?;

    // --- Check member is not already ejected ---
    require!(
        pod.ejected_bitmap & (1u64 << member_index) == 0,
        RoscaError::MemberEjected
    );

    // --- Check member did NOT contribute this round ---
    require!(
        pod.contributions_bitmap & (1u64 << member_index) == 0,
        RoscaError::AlreadyContributed // They DID contribute, can't slash
    );

    // --- Apply penalties ---
    let member_account = &mut ctx.accounts.member_account;
    member_account.reputation_score = member_account.reputation_score
        .saturating_sub(REPUTATION_PENALTY);
    member_account.missed_count += 1;

    // --- Eject if too many misses ---
    if member_account.missed_count >= MAX_MISSED_BEFORE_EJECT {
        pod.ejected_bitmap |= 1u64 << member_index;
        msg!(
            "Member {} EJECTED from pod {} (missed {} times)",
            member_wallet,
            pod.pod_id,
            member_account.missed_count
        );
    } else {
        msg!(
            "Member {} slashed in pod {}. Reputation: {}, Missed: {}",
            member_wallet,
            pod.pod_id,
            member_account.reputation_score,
            member_account.missed_count
        );
    }

    Ok(())
}

#[derive(Accounts)]
pub struct SlashMember<'info> {
    /// Anyone can call this (typically the crank service).
    pub caller: Signer<'info>,

    #[account(
        mut,
        seeds = [b"pod", pod_account.pod_id.as_ref()],
        bump = pod_account.bump,
    )]
    pub pod_account: Account<'info, PodAccount>,

    /// The MemberAccount of the member being slashed.
    #[account(
        mut,
        seeds = [b"member", member_account.wallet.as_ref()],
        bump = member_account.bump,
    )]
    pub member_account: Account<'info, MemberAccount>,
}
