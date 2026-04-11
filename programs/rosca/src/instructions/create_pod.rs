use anchor_lang::prelude::*;
use anchor_lang::system_program;
use crate::state::*;
use crate::errors::RoscaError;
use crate::constants::*;

/// Creates a new ROSCA pod.
///
/// The creator is automatically added as the first member and pays the protocol fee.
/// The pod starts in `Forming` status — the creator must later call `start_pod`
/// to begin the contribution rounds.
pub fn handler(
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
    // --- Validate inputs ---
    require!(
        max_members >= MIN_MEMBERS && (max_members as usize) <= MAX_MEMBERS,
        RoscaError::InvalidSlotNumber
    );
    require!(contribution_amount > 0, RoscaError::InvalidContributionAmount);
    require!(
        cycle_duration_days >= MIN_CYCLE_DAYS && cycle_duration_days <= MAX_CYCLE_DAYS,
        RoscaError::InvalidCycleDuration
    );
    require!(
        ctx.accounts.member_account.kyc_verified,
        RoscaError::NotKycVerified
    );

    // --- Pay protocol fee (SOL transfer to treasury) ---
    system_program::transfer(
        CpiContext::new(
            ctx.accounts.system_program.to_account_info(),
            system_program::Transfer {
                from: ctx.accounts.creator.to_account_info(),
                to: ctx.accounts.protocol_treasury.to_account_info(),
            },
        ),
        PROTOCOL_FEE_LAMPORTS,
    )?;

    // --- Initialize pod ---
    let creator_key = ctx.accounts.creator.key();
    let pod = &mut ctx.accounts.pod_account;

    pod.bump = ctx.bumps.pod_account;
    pod.pod_id = pod_id;
    pod.creator = creator_key;
    pod.is_private = is_private;
    pod.yield_enabled = yield_enabled;
    pod.rotation_type = rotation_type;
    pod.contribution_amount = contribution_amount;
    pod.cycle_duration_days = cycle_duration_days;
    pod.current_round = 0;
    pod.rotation_index = 0;
    pod.cycle_end_timestamp = 0; // Set when start_pod is called
    pod.total_deposited = 0;
    pod.security_deposit_pool = 0;
    pod.yield_earned = 0;
    pod.treasury_balance = 0;
    pod.status = PodStatus::Forming;
    pod.max_members = max_members;
    pod.contributions_this_round = 0;
    pod.contributions_bitmap = 0;
    pod.claims_bitmap = 0;
    pod.ejected_bitmap = 0;

    // --- Add creator as first member ---
    pod.members = vec![creator_key];

    // --- Set rotation order based on type ---
    match rotation_type {
        RotationType::Sequential => {
            pod.rotation_order = vec![creator_key];
        }
        RotationType::MemberChoice | RotationType::CreatorAssigned => {
            let slot = creator_slot.ok_or(RoscaError::InvalidSlotNumber)? as usize;
            require!(
                slot >= 1 && slot <= max_members as usize,
                RoscaError::InvalidSlotNumber
            );
            let mut order = vec![Pubkey::default(); max_members as usize];
            order[slot - 1] = creator_key;
            pod.rotation_order = order;
        }
    }

    msg!("Pod created: {} by {}", pod_id, creator_key);
    Ok(())
}

#[derive(Accounts)]
#[instruction(pod_id: Pubkey)]
pub struct CreatePod<'info> {
    #[account(mut)]
    pub creator: Signer<'info>,

    #[account(
        init,
        payer = creator,
        space = PodAccount::SPACE,
        seeds = [b"pod", pod_id.as_ref()],
        bump,
    )]
    pub pod_account: Account<'info, PodAccount>,

    /// Creator's MemberAccount — must exist and be KYC verified.
    #[account(
        seeds = [b"member", creator.key().as_ref()],
        bump = member_account.bump,
        constraint = member_account.wallet == creator.key() @ RoscaError::UnauthorizedSigner,
    )]
    pub member_account: Account<'info, MemberAccount>,

    /// CHECK: Protocol treasury wallet. Verified against PROTOCOL_TREASURY_PUBKEY in constants.
    #[account(
        mut,
        constraint = protocol_treasury.key().to_string() == PROTOCOL_TREASURY_PUBKEY @ RoscaError::UnauthorizedSigner
    )]
    pub protocol_treasury: UncheckedAccount<'info>,

    pub system_program: Program<'info, System>,
}
