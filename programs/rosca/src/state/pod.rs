use anchor_lang::prelude::*;

/// Maximum number of members allowed in a single pod.
/// The creator sets their own `max_members` per pod (e.g., 10),
/// but this is the hard protocol ceiling to keep account sizes manageable.
pub const MAX_MEMBERS: usize = 50;

/// Represents the lifecycle status of a ROSCA pod.
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Debug)]
pub enum PodStatus {
    /// Pod is open and accepting members (before first round starts).
    Forming,
    /// Pod is active and rounds are in progress.
    Active,
    /// Pod is temporarily paused (e.g., dispute under review).
    Paused,
    /// All rounds completed, awaiting security deposit distribution.
    Completed,
    /// A dispute has been raised and the pod is frozen.
    Disputed,
}

impl Default for PodStatus {
    fn default() -> Self {
        PodStatus::Forming
    }
}

/// Determines how the payout rotation order is decided.
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, Debug)]
pub enum RotationType {
    /// Pot order follows the order members joined the pod (automatic).
    Sequential,
    /// Members pick their preferred slot when joining (first-come-first-served).
    MemberChoice,
    /// The creator assigns each member to a specific slot.
    CreatorAssigned,
}

impl Default for RotationType {
    fn default() -> Self {
        RotationType::Sequential
    }
}

/// The on-chain account that stores all state for a single ROSCA pod.
///
/// ## Security Model: Buffer Round
/// The first round (Round 0) is a "security deposit" — everyone contributes but
/// nobody receives a payout. From Round 1 onward, each payout releases the
/// *previous* round's pot to the current rotation winner. The vault always holds
/// at least one round's worth of contributions as collateral.
///
/// ## Rotation Order
/// `members` tracks WHO is in the pod (join order).
/// `rotation_order` tracks the PAYOUT order (who receives the pot, and when).
#[account]
#[derive(Default)]
pub struct PodAccount {
    /// PDA bump seed, stored for CPI signing.
    pub bump: u8,

    /// Unique identifier for this pod (used as PDA seed).
    pub pod_id: Pubkey,

    /// The wallet that created this pod.
    pub creator: Pubkey,

    /// Whether only the creator can add members (true = invite-only).
    pub is_private: bool,

    /// Whether idle funds earn yield via DeFi (e.g., Kamino Finance).
    /// Set at pod creation, immutable afterwards.
    pub yield_enabled: bool,

    /// How the payout rotation order is determined.
    /// Set at pod creation, immutable afterwards.
    pub rotation_type: RotationType,

    /// List of member public keys in join order (max 50).
    pub members: Vec<Pubkey>,

    /// Payout order — `rotation_order[0]` receives the pot in Round 1, etc.
    /// For Sequential: grows as members join.
    /// For MemberChoice/CreatorAssigned: pre-filled with Pubkey::default(),
    /// members claim specific slots.
    pub rotation_order: Vec<Pubkey>,

    /// The fixed USDC amount each member must contribute per cycle (smallest unit).
    pub contribution_amount: u64,

    /// Duration of each contribution cycle in days.
    pub cycle_duration_days: u32,

    /// Current round number (0 = security deposit round, 1+ = payout rounds).
    pub current_round: u8,

    /// Index into `rotation_order` for the next payout recipient.
    /// Incremented after each payout round.
    pub rotation_index: u8,

    /// Unix timestamp when the current cycle ends. Zero while Forming.
    pub cycle_end_timestamp: i64,

    /// Total USDC deposited in the current round (resets each round).
    pub total_deposited: u64,

    /// Records the Round 0 deposit total (informational, for frontend display).
    pub security_deposit_pool: u64,

    /// Accumulated yield earned on the buffer (Phase 2 — Kamino integration).
    pub yield_earned: u64,

    /// Accumulated yield held in the pod treasury.
    pub treasury_balance: u64,

    /// Current lifecycle status of the pod.
    pub status: PodStatus,

    /// Maximum number of members this pod allows.
    pub max_members: u8,

    /// Number of members who have contributed in the current round.
    pub contributions_this_round: u8,

    /// Bitmask tracking which members contributed this round.
    /// Bit i = 1 if `members[i]` has contributed. Resets each round.
    pub contributions_bitmap: u64,

    /// Bitmask tracking which members have claimed their security deposit refund.
    /// Bit i = 1 if `members[i]` has claimed. Used after pod completion.
    pub claims_bitmap: u64,

    /// Bitmask tracking ejected members.
    /// Bit i = 1 if `members[i]` has been ejected (missed_count >= 2).
    pub ejected_bitmap: u64,
}

impl PodAccount {
    /// Calculates the space needed for a PodAccount on-chain.
    pub const SPACE: usize = 8   // discriminator
        + 1                       // bump
        + 32                      // pod_id
        + 32                      // creator
        + 1                       // is_private
        + 1                       // yield_enabled
        + 1                       // rotation_type
        + 4 + (32 * MAX_MEMBERS)  // members vec
        + 4 + (32 * MAX_MEMBERS)  // rotation_order vec
        + 8                       // contribution_amount
        + 4                       // cycle_duration_days
        + 1                       // current_round
        + 1                       // rotation_index
        + 8                       // cycle_end_timestamp
        + 8                       // total_deposited
        + 8                       // security_deposit_pool
        + 8                       // yield_earned
        + 8                       // treasury_balance
        + 1                       // status
        + 1                       // max_members
        + 1                       // contributions_this_round
        + 8                       // contributions_bitmap
        + 8                       // claims_bitmap
        + 8;                      // ejected_bitmap
}
