use anchor_lang::prelude::*;
use crate::state::MemberAccount;
use crate::constants::INITIAL_REPUTATION;

/// Registers a new member on the ROSCA protocol.
///
/// This is a one-time operation per wallet. The MemberAccount PDA
/// persists across all pods the member joins.
pub fn handler(ctx: Context<RegisterMember>) -> Result<()> {
    let member = &mut ctx.accounts.member_account;
    let clock = Clock::get()?;

    member.bump = ctx.bumps.member_account;
    member.wallet = ctx.accounts.user.key();
    member.kyc_verified = false;
    member.reputation_score = INITIAL_REPUTATION;
    member.contribution_count = 0;
    member.missed_count = 0;
    member.pods_completed = 0;
    member.identity_hash = [0u8; 32];
    member.created_at = clock.unix_timestamp;

    msg!("Member registered: {}", member.wallet);
    Ok(())
}

#[derive(Accounts)]
pub struct RegisterMember<'info> {
    #[account(mut)]
    pub user: Signer<'info>,

    #[account(
        init,
        payer = user,
        space = MemberAccount::SPACE,
        seeds = [b"member", user.key().as_ref()],
        bump,
    )]
    pub member_account: Account<'info, MemberAccount>,

    pub system_program: Program<'info, System>,
}
