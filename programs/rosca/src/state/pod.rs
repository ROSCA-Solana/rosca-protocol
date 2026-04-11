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
/// A pod tracks its members, contribution rules, rotation schedule,
/// treasury balance, and security deposit buffer.
///
/// ## Security Model: Buffer Round
/// The first round of contributions is a "security deposit" — nobody receives
/// a payout. Starting from round 2, each payout releases the *previous* round's
/// pot to the current rotation winner. When the pod completes, the original
/// security deposit is split equally among all members, plus any yield earned.
///
/// ## Rotation Order
/// The `members` vec tracks WHO is in the pod (join order).
/// The `rotation_order` vec tracks the PAYOUT order (who receives the pot, and when).
/// These are kept separate so that rotation slots can be chosen independently of join order.
#[account]
#[derive(Default)]
pub struct PodAccount {
    /// Unique identifier for this pod (used as PDA seed).
    pub pod_id: Pubkey,

    /// The wallet that created this pod.
    pub creator: Pubkey,

    /// Whether only the creator can add members (true = invite-only).
    /// If false, any KYC-verified user can join until the pod is full.
    pub is_private: bool,

    /// Whether idle funds (security deposit buffer) are deposited into
    /// a yield protocol (e.g., Kamino Finance) to earn interest.
    /// Set by the creator at pod creation and cannot be changed afterwards.
    pub yield_enabled: bool,

    /// How the payout rotation order is determined.
    /// Set by the creator at pod creation and cannot be changed afterwards.
    pub rotation_type: RotationType,

    /// List of member public keys in join order (max 20).
    /// Tracks WHO is in the pod.
    pub members: Vec<Pubkey>,

    /// Payout order — determines WHO receives the pot in WHICH round.
    /// `rotation_order[0]` receives the pot in Round 1,
    /// `rotation_order[1]` in Round 2, etc.
    /// Kept separate from `members` so slot selection is independent of join order.
    pub rotation_order: Vec<Pubkey>,

    /// The fixed USDC amount each member must contribute per cycle (in smallest unit).
    pub contribution_amount: u64,

    /// Duration of each contribution cycle in days.
    pub cycle_duration_days: u32,

    /// The current round number (0 = security deposit round, 1+ = payout rounds).
    pub current_round: u8,

    /// Index into `rotation_order` indicating whose turn it is to receive the pot.
    /// Only meaningful when current_round >= 1.
    pub rotation_index: u8,

    /// Unix timestamp when the current cycle ends.
    /// Set when the creator calls `start_pod`. Zero while status is Forming.
    pub cycle_end_timestamp: i64,

    /// Total USDC deposited in the current cycle (resets each round).
    pub total_deposited: u64,

    /// The security deposit pool — funds from Round 0 that are locked
    /// until the pod completes. If yield_enabled, these are deposited
    /// into a yield protocol. Distributed equally to all members at pod end.
    pub security_deposit_pool: u64,

    /// Accumulated yield earned on the security deposit buffer.
    /// Only grows if yield_enabled is true.
    pub yield_earned: u64,

    /// Accumulated yield held in the pod treasury for protocol distribution.
    pub treasury_balance: u64,

    /// Current lifecycle status of the pod.
    pub status: PodStatus,

    /// Maximum number of members this pod allows.
    pub max_members: u8,

    /// Number of members who have contributed in the current round.
    /// Resets to 0 at the start of each new round.
    pub contributions_this_round: u8,
}

impl PodAccount {
    /// Calculates the space needed for a PodAccount on-chain.
    ///
    /// Layout:
    /// - discriminator: 8
    /// - pod_id (Pubkey): 32
    /// - creator (Pubkey): 32
    /// - is_private (bool): 1
    /// - yield_enabled (bool): 1
    /// - rotation_type (RotationType enum): 1
    /// - members (Vec<Pubkey>): 4 (length prefix) + 32 * MAX_MEMBERS
    /// - rotation_order (Vec<Pubkey>): 4 (length prefix) + 32 * MAX_MEMBERS
    /// - contribution_amount (u64): 8
    /// - cycle_duration_days (u32): 4
    /// - current_round (u8): 1
    /// - rotation_index (u8): 1
    /// - cycle_end_timestamp (i64): 8
    /// - total_deposited (u64): 8
    /// - security_deposit_pool (u64): 8
    /// - yield_earned (u64): 8
    /// - treasury_balance (u64): 8
    /// - status (PodStatus enum): 1
    /// - max_members (u8): 1
    /// - contributions_this_round (u8): 1
    pub const SPACE: usize = 8   // discriminator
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
        + 1;                      // contributions_this_round
}
