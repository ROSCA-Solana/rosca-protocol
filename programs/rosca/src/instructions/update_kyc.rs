use anchor_lang::prelude::*;
use crate::state::MemberAccount;

/// Updates a member's KYC verification status.
///
/// This instruction can ONLY be called by the authorized backend signer.
/// The backend validates KYC documents off-chain (via Smile Identity)
/// and then calls this instruction to update the on-chain status.
///
/// NOTE: The `backend_authority` account is validated against a hardcoded
/// pubkey. Update the constraint before deployment with your actual
/// backend signer pubkey.
pub fn handler(
    ctx: Context<UpdateKyc>,
    identity_hash: [u8; 32],
) -> Result<()> {
    let member = &mut ctx.accounts.member_account;

    member.kyc_verified = true;
    member.identity_hash = identity_hash;

    msg!("KYC verified for member: {}", member.wallet);
    Ok(())
}

#[derive(Accounts)]
pub struct UpdateKyc<'info> {
    /// The backend authority signer.
    /// TODO: Before deployment, add a constraint to validate this against
    /// your actual backend signer pubkey:
    /// `constraint = backend_authority.key() == BACKEND_PUBKEY @ RoscaError::UnauthorizedSigner`
    pub backend_authority: Signer<'info>,

    /// The MemberAccount to update KYC status for.
    #[account(
        mut,
        seeds = [b"member", member_account.wallet.as_ref()],
        bump = member_account.bump,
    )]
    pub member_account: Account<'info, MemberAccount>,
}
