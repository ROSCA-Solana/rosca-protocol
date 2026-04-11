use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Transfer};
use crate::state::*;
use crate::errors::RoscaError;

/// Claims the member's share of the security deposit after pod completion.
///
/// Each member receives an equal share of the remaining vault balance
/// (security deposit + any yield earned). This is called individually
/// by each member after the pod reaches `Completed` status.
pub fn handler(ctx: Context<ClaimRefund>) -> Result<()> {
    // Extract account infos upfront to avoid borrow conflicts during CPI.
    let pod_info = ctx.accounts.pod_account.to_account_info();
    let vault_info = ctx.accounts.vault.to_account_info();
    let member_usdc_info = ctx.accounts.member_usdc_account.to_account_info();
    let token_program_info = ctx.accounts.token_program.to_account_info();

    let pod = &mut ctx.accounts.pod_account;
    let member_key = ctx.accounts.member.key();

    // --- Validate pod state ---
    require!(pod.status == PodStatus::Completed, RoscaError::PodNotCompleted);

    // --- Find member index ---
    let member_index = pod.members.iter()
        .position(|m| *m == member_key)
        .ok_or(RoscaError::NotAMember)?;

    // --- Check not already claimed ---
    require!(
        pod.claims_bitmap & (1u64 << member_index) == 0,
        RoscaError::AlreadyClaimed
    );

    // --- Check not ejected (ejected members forfeit their deposit) ---
    require!(
        pod.ejected_bitmap & (1u64 << member_index) == 0,
        RoscaError::MemberEjected
    );

    // --- Calculate share ---
    let total_members = pod.members.len() as u64;
    let ejected_count = pod.ejected_bitmap.count_ones() as u64;
    let eligible_members = total_members - ejected_count;

    // Each eligible member gets an equal share of the remaining vault balance
    let vault_balance = ctx.accounts.vault.amount;
    let share = vault_balance
        .checked_div(eligible_members)
        .unwrap_or(0);

    if share > 0 {
        // CPI: Transfer from vault (PDA signs)
        let pod_id = pod.pod_id;
        let bump = pod.bump;
        let signer_seeds: &[&[&[u8]]] = &[&[
            b"pod",
            pod_id.as_ref(),
            &[bump],
        ]];

        token::transfer(
            CpiContext::new_with_signer(
                token_program_info.clone(),
                Transfer {
                    from: vault_info.clone(),
                    to: member_usdc_info.clone(),
                    authority: pod_info.clone(),
                },
                signer_seeds,
            ),
            share,
        )?;
    }

    // --- Mark as claimed ---
    pod.claims_bitmap |= 1u64 << member_index;

    // --- Update member stats ---
    let member_account = &mut ctx.accounts.member_account;
    member_account.pods_completed += 1;

    msg!(
        "Member {} claimed {} from pod {}",
        member_key,
        share,
        pod.pod_id
    );
    Ok(())
}

#[derive(Accounts)]
pub struct ClaimRefund<'info> {
    #[account(mut)]
    pub member: Signer<'info>,

    #[account(
        mut,
        seeds = [b"pod", pod_account.pod_id.as_ref()],
        bump = pod_account.bump,
    )]
    pub pod_account: Account<'info, PodAccount>,

    /// The claiming member's MemberAccount — for updating pods_completed.
    #[account(
        mut,
        seeds = [b"member", member.key().as_ref()],
        bump = member_account.bump,
    )]
    pub member_account: Account<'info, MemberAccount>,

    /// The member's USDC token account to receive the refund.
    #[account(
        mut,
        constraint = member_usdc_account.owner == member.key() @ RoscaError::UnauthorizedSigner,
        constraint = member_usdc_account.mint == vault.mint @ RoscaError::WrongMint,
    )]
    pub member_usdc_account: Account<'info, TokenAccount>,

    /// The pod's USDC vault.
    #[account(
        mut,
        seeds = [b"vault", pod_account.key().as_ref()],
        bump,
    )]
    pub vault: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
}
