use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Transfer};
use crate::state::*;
use crate::errors::RoscaError;
use crate::constants::*;

/// Contributes USDC to the active pod for the current round.
///
/// The member transfers exactly `contribution_amount` USDC from their
/// token account to the pod vault. Each member can only contribute once per round.
/// Reputation increases by 5 for each on-time contribution.
pub fn handler(ctx: Context<Contribute>) -> Result<()> {
    let pod = &mut ctx.accounts.pod_account;
    let member_key = ctx.accounts.member.key();

    // --- Validate pod state ---
    require!(pod.status == PodStatus::Active, RoscaError::PodNotActive);

    // --- Find member index ---
    let member_index = pod.members.iter()
        .position(|m| *m == member_key)
        .ok_or(RoscaError::NotAMember)?;

    // --- Check not ejected ---
    require!(
        pod.ejected_bitmap & (1u64 << member_index) == 0,
        RoscaError::MemberEjected
    );

    // --- Check not already contributed this round ---
    require!(
        pod.contributions_bitmap & (1u64 << member_index) == 0,
        RoscaError::AlreadyContributed
    );

    // --- Transfer USDC from member to vault ---
    token::transfer(
        CpiContext::new(
            ctx.accounts.token_program.to_account_info(),
            Transfer {
                from: ctx.accounts.member_usdc_account.to_account_info(),
                to: ctx.accounts.vault.to_account_info(),
                authority: ctx.accounts.member.to_account_info(),
            },
        ),
        pod.contribution_amount,
    )?;

    // --- Update pod state ---
    pod.total_deposited = pod.total_deposited
        .checked_add(pod.contribution_amount)
        .ok_or(RoscaError::ArithmeticOverflow)?;
    pod.contributions_this_round += 1;
    pod.contributions_bitmap |= 1u64 << member_index;

    // --- Update member reputation (+5 for on-time contribution) ---
    let member_account = &mut ctx.accounts.member_account;
    member_account.reputation_score = member_account.reputation_score
        .saturating_add(REPUTATION_GAIN)
        .min(100);
    member_account.contribution_count += 1;

    msg!(
        "Member {} contributed {} to pod {}. Round {} ({}/{})",
        member_key,
        pod.contribution_amount,
        pod.pod_id,
        pod.current_round,
        pod.contributions_this_round,
        pod.members.len()
    );
    Ok(())
}

#[derive(Accounts)]
pub struct Contribute<'info> {
    #[account(mut)]
    pub member: Signer<'info>,

    #[account(
        mut,
        seeds = [b"pod", pod_account.pod_id.as_ref()],
        bump = pod_account.bump,
    )]
    pub pod_account: Account<'info, PodAccount>,

    /// The contributor's MemberAccount — for reputation tracking.
    #[account(
        mut,
        seeds = [b"member", member.key().as_ref()],
        bump = member_account.bump,
    )]
    pub member_account: Account<'info, MemberAccount>,

    /// The member's USDC token account (source of contribution).
    #[account(
        mut,
        constraint = member_usdc_account.mint == vault.mint @ RoscaError::WrongMint,
        constraint = member_usdc_account.owner == member.key() @ RoscaError::UnauthorizedSigner,
    )]
    pub member_usdc_account: Account<'info, TokenAccount>,

    /// The pod's USDC vault (destination for contribution).
    #[account(
        mut,
        seeds = [b"vault", pod_account.key().as_ref()],
        bump,
    )]
    pub vault: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
}
