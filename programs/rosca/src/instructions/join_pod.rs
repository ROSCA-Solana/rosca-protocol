use anchor_lang::prelude::*;
use anchor_lang::system_program;
use crate::state::*;
use crate::errors::RoscaError;
use crate::constants::*;

/// Joins an existing ROSCA pod.
///
/// For **public pods**: the member calls this directly.
/// For **private pods**: the creator must co-sign the transaction
/// (passed as the `creator_approval` account).
///
/// The member pays the protocol fee and is added to the pod's member list.
/// Rotation slot handling depends on the pod's `rotation_type`.
pub fn handler(ctx: Context<JoinPod>, preferred_slot: Option<u8>) -> Result<()> {
    let pod = &mut ctx.accounts.pod_account;
    let member_key = ctx.accounts.member.key();

    // --- Validate pod state ---
    require!(pod.status == PodStatus::Forming, RoscaError::PodNotForming);
    require!(
        pod.members.len() < pod.max_members as usize,
        RoscaError::PodFull
    );

    // --- Validate member ---
    require!(
        ctx.accounts.member_account.kyc_verified,
        RoscaError::NotKycVerified
    );
    require!(
        !pod.members.contains(&member_key),
        RoscaError::AlreadyMember
    );

    // --- Private pod: validate creator co-signed ---
    if pod.is_private {
        let creator_account = ctx.accounts
            .creator_approval
            .as_ref()
            .ok_or(RoscaError::NotPodCreator)?;
        require!(creator_account.is_signer, RoscaError::NotPodCreator);
        require!(
            creator_account.key() == pod.creator,
            RoscaError::NotPodCreator
        );
    }

    // --- Pay protocol fee ---
    system_program::transfer(
        CpiContext::new(
            ctx.accounts.system_program.to_account_info(),
            system_program::Transfer {
                from: ctx.accounts.member.to_account_info(),
                to: ctx.accounts.protocol_treasury.to_account_info(),
            },
        ),
        PROTOCOL_FEE_LAMPORTS,
    )?;

    // --- Add member ---
    pod.members.push(member_key);

    // --- Handle rotation order ---
    match pod.rotation_type {
        RotationType::Sequential => {
            pod.rotation_order.push(member_key);
        }
        RotationType::MemberChoice => {
            let slot = preferred_slot.ok_or(RoscaError::InvalidSlotNumber)? as usize;
            require!(
                slot >= 1 && slot <= pod.max_members as usize,
                RoscaError::InvalidSlotNumber
            );
            let index = slot - 1;
            require!(
                pod.rotation_order[index] == Pubkey::default(),
                RoscaError::SlotAlreadyTaken
            );
            pod.rotation_order[index] = member_key;
        }
        RotationType::CreatorAssigned => {
            let slot = preferred_slot.ok_or(RoscaError::InvalidSlotNumber)? as usize;
            require!(
                slot >= 1 && slot <= pod.max_members as usize,
                RoscaError::InvalidSlotNumber
            );
            let index = slot - 1;
            require!(
                pod.rotation_order[index] == Pubkey::default(),
                RoscaError::SlotAlreadyTaken
            );
            pod.rotation_order[index] = member_key;
        }
    }

    msg!("Member {} joined pod {}", member_key, pod.pod_id);
    Ok(())
}

#[derive(Accounts)]
pub struct JoinPod<'info> {
    #[account(mut)]
    pub member: Signer<'info>,

    #[account(
        mut,
        seeds = [b"pod", pod_account.pod_id.as_ref()],
        bump = pod_account.bump,
    )]
    pub pod_account: Account<'info, PodAccount>,

    /// The joining member's MemberAccount — must be KYC verified.
    #[account(
        seeds = [b"member", member.key().as_ref()],
        bump = member_account.bump,
        constraint = member_account.wallet == member.key() @ RoscaError::UnauthorizedSigner,
    )]
    pub member_account: Account<'info, MemberAccount>,

    /// Protocol treasury wallet to receive the protocol fee.
    /// CHECK: Treasury wallet, validated by protocol operator.
    #[account(mut)]
    pub protocol_treasury: UncheckedAccount<'info>,

    /// For private pods: the creator must co-sign.
    /// For public pods: this can be omitted (pass None).
    /// CHECK: Validated manually in handler against pod.creator.
    pub creator_approval: Option<UncheckedAccount<'info>>,

    pub system_program: Program<'info, System>,
}
