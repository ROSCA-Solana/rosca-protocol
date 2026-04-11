use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Transfer};
use crate::state::*;
use crate::errors::RoscaError;
use crate::constants::*;

/// Triggers the rotation at the end of a contribution cycle.
///
/// Can be called by anyone (typically the crank service) when:
/// - The cycle deadline has passed, OR
/// - All active members have already contributed (early completion)
///
/// ## Buffer Round Logic
/// - **Round 0**: Security deposit round. No payout. Funds stay in vault.
/// - **Round 1+**: The previous round's buffer is paid to the current winner.
///   The current round's contributions become the new buffer.
/// - **Last round**: Status transitions to `Completed`.
pub fn handler(ctx: Context<TriggerRotation>) -> Result<()> {
    // Extract account infos upfront to avoid borrow conflicts during CPI.
    let pod_info = ctx.accounts.pod_account.to_account_info();
    let vault_info = ctx.accounts.vault.to_account_info();
    let winner_info = ctx.accounts.winner_usdc_account.to_account_info();
    let token_program_info = ctx.accounts.token_program.to_account_info();

    let pod = &mut ctx.accounts.pod_account;
    let clock = Clock::get()?;

    // --- Validate pod state ---
    require!(pod.status == PodStatus::Active, RoscaError::PodNotActive);

    // --- Calculate active member count (excluding ejected) ---
    let total_members = pod.members.len() as u8;
    let ejected_count = pod.ejected_bitmap.count_ones() as u8;
    let active_count = total_members - ejected_count;

    // --- Can trigger if deadline passed OR all active members contributed ---
    let all_contributed = pod.contributions_this_round >= active_count;
    require!(
        clock.unix_timestamp >= pod.cycle_end_timestamp || all_contributed,
        RoscaError::CycleNotEnded
    );

    // --- Handle payout based on round ---
    if pod.current_round == 0 {
        // Security deposit round — no payout, record the deposit amount
        pod.security_deposit_pool = pod.total_deposited;
        msg!("Security deposit round complete. Pool: {}", pod.security_deposit_pool);
    } else {
        // Payout round — transfer the buffer to the winner
        // Buffer = vault balance before this round's deposits
        // Which equals: vault.amount - total_deposited (this round's contributions)
        let vault_balance = ctx.accounts.vault.amount;
        let payout_amount = vault_balance
            .checked_sub(pod.total_deposited)
            .ok_or(RoscaError::ArithmeticOverflow)?;

        if payout_amount > 0 {
            let winner = pod.rotation_order[pod.rotation_index as usize];

            // Validate the winner's token account
            require!(
                ctx.accounts.winner_usdc_account.owner == winner,
                RoscaError::UnauthorizedSigner
            );
            require!(
                ctx.accounts.winner_usdc_account.mint == ctx.accounts.vault.mint,
                RoscaError::WrongMint
            );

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
                        to: winner_info.clone(),
                        authority: pod_info.clone(),
                    },
                    signer_seeds,
                ),
                payout_amount,
            )?;

            msg!(
                "Payout: {} USDC to {} (rotation slot {})",
                payout_amount,
                winner,
                pod.rotation_index
            );
        }

        pod.rotation_index += 1;
    }

    // --- Advance to next round ---
    pod.current_round += 1;
    pod.total_deposited = 0;
    pod.contributions_this_round = 0;
    pod.contributions_bitmap = 0;

    // --- Check if pod is complete ---
    if pod.rotation_index >= pod.members.len() as u8 {
        pod.status = PodStatus::Completed;
        msg!("Pod {} completed! Members can now claim refunds.", pod.pod_id);
    } else {
        pod.cycle_end_timestamp = clock.unix_timestamp
            + (pod.cycle_duration_days as i64 * SECONDS_PER_DAY);
        msg!(
            "Round {} started. Next deadline: {}",
            pod.current_round,
            pod.cycle_end_timestamp
        );
    }

    Ok(())
}

#[derive(Accounts)]
pub struct TriggerRotation<'info> {
    /// Anyone can call this (typically the crank service).
    pub caller: Signer<'info>,

    #[account(
        mut,
        seeds = [b"pod", pod_account.pod_id.as_ref()],
        bump = pod_account.bump,
    )]
    pub pod_account: Account<'info, PodAccount>,

    /// The pod's USDC vault.
    #[account(
        mut,
        seeds = [b"vault", pod_account.key().as_ref()],
        bump,
    )]
    pub vault: Account<'info, TokenAccount>,

    /// The winner's USDC token account for receiving the payout.
    /// For Round 0 (no payout), pass any valid token account — it won't be used.
    #[account(mut)]
    pub winner_usdc_account: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
}
