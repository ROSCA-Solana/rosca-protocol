use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, CloseAccount};
use crate::state::*;
use crate::errors::RoscaError;

/// Closes a completed pod and reclaims all account rent.
///
/// Can only be called by the creator after ALL eligible members have
/// claimed their refunds. Closes the vault token account and the pod PDA,
/// returning all rent to the creator.
pub fn handler(ctx: Context<ClosePod>) -> Result<()> {
    let pod = &ctx.accounts.pod_account;

    // --- Validate pod state ---
    require!(pod.status == PodStatus::Completed, RoscaError::PodNotCompleted);

    // --- Validate all eligible members have claimed ---
    let total_members = pod.members.len() as u64;
    let ejected_count = pod.ejected_bitmap.count_ones() as u64;
    let eligible_members = total_members - ejected_count;
    let claimed_count = pod.claims_bitmap.count_ones() as u64;
    require!(claimed_count >= eligible_members, RoscaError::ClaimsNotComplete);

    // --- Close the vault token account (returns rent to creator) ---
    let pod_id = pod.pod_id;
    let bump = pod.bump;
    let signer_seeds: &[&[&[u8]]] = &[&[
        b"pod",
        pod_id.as_ref(),
        &[bump],
    ]];

    token::close_account(
        CpiContext::new_with_signer(
            ctx.accounts.token_program.to_account_info(),
            CloseAccount {
                account: ctx.accounts.vault.to_account_info(),
                destination: ctx.accounts.creator.to_account_info(),
                authority: ctx.accounts.pod_account.to_account_info(),
            },
            signer_seeds,
        ),
    )?;

    // The pod_account is closed by Anchor's `close = creator` constraint,
    // which returns the pod account rent to the creator.

    msg!("Pod {} closed. All rent returned to creator.", pod.pod_id);
    Ok(())
}

#[derive(Accounts)]
pub struct ClosePod<'info> {
    #[account(mut)]
    pub creator: Signer<'info>,

    /// The pod account — closed after this instruction via `close = creator`.
    #[account(
        mut,
        close = creator,
        seeds = [b"pod", pod_account.pod_id.as_ref()],
        bump = pod_account.bump,
        has_one = creator @ RoscaError::NotPodCreator,
    )]
    pub pod_account: Account<'info, PodAccount>,

    /// The pod's USDC vault — closed here via CPI.
    #[account(
        mut,
        seeds = [b"vault", pod_account.key().as_ref()],
        bump,
    )]
    pub vault: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
}
