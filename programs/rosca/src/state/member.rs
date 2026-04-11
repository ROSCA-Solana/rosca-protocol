use anchor_lang::prelude::*;

/// The on-chain account that stores profile and reputation data for a ROSCA member.
///
/// Each member has one MemberAccount created as a PDA seeded by their wallet address.
/// This account tracks KYC status, reputation scoring, and participation history.
#[account]
pub struct MemberAccount {
    /// The member's wallet public key.
    pub wallet: Pubkey,

    /// Whether this member has passed KYC verification.
    /// Set to `true` by the backend signer via the `update_kyc` instruction.
    pub kyc_verified: bool,

    /// Reputation score (0–100). Increases with on-time contributions,
    /// decreases with missed contributions.
    pub reputation_score: u8,

    /// Total number of successful contributions made across all pods.
    pub contribution_count: u32,

    /// Number of missed contributions. If >= 2 in a single pod, the member is ejected.
    pub missed_count: u8,

    /// Number of pods this member has fully completed.
    pub pods_completed: u16,

    /// SHA-256 hash of the member's identity document (from KYC provider).
    /// Used for Sybil resistance without storing PII on-chain.
    pub identity_hash: [u8; 32],

    /// Unix timestamp of when this member account was created.
    pub created_at: i64,
}

impl MemberAccount {
    /// Calculates the space needed for a MemberAccount on-chain.
    ///
    /// Layout:
    /// - discriminator: 8
    /// - wallet (Pubkey): 32
    /// - kyc_verified (bool): 1
    /// - reputation_score (u8): 1
    /// - contribution_count (u32): 4
    /// - missed_count (u8): 1
    /// - pods_completed (u16): 2
    /// - identity_hash ([u8; 32]): 32
    /// - created_at (i64): 8
    pub const SPACE: usize = 8  // discriminator
        + 32                     // wallet
        + 1                      // kyc_verified
        + 1                      // reputation_score
        + 4                      // contribution_count
        + 1                      // missed_count
        + 2                      // pods_completed
        + 32                     // identity_hash
        + 8;                     // created_at
}
