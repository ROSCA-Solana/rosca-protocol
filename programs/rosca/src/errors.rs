use anchor_lang::prelude::*;

/// Custom error codes for the ROSCA protocol.
///
/// Each variant maps to a unique error code that clients can match on.
/// Anchor auto-assigns numeric codes starting from 6000.
#[error_code]
pub enum RoscaError {
    /// Member has not completed KYC verification.
    #[msg("Member must complete KYC verification before joining a pod.")]
    NotKycVerified,

    /// The pod has reached its maximum member capacity.
    #[msg("This pod is full and cannot accept new members.")]
    PodFull,

    /// The wallet is already a member of this pod.
    #[msg("This wallet is already a member of the pod.")]
    AlreadyMember,

    /// The contribution amount does not match the pod's required amount.
    #[msg("Contribution amount does not match the pod's required amount.")]
    InvalidContributionAmount,

    /// The current cycle has not ended yet.
    #[msg("The current contribution cycle has not ended yet.")]
    CycleNotEnded,

    /// The provided token mint does not match the expected USDC mint.
    #[msg("The provided token mint does not match the expected USDC mint.")]
    WrongMint,

    /// The signer is not authorized to perform this action.
    #[msg("Unauthorized signer for this instruction.")]
    UnauthorizedSigner,

    /// The pod is not in an Active status.
    #[msg("This pod is not currently active.")]
    PodNotActive,

    /// The member has missed a contribution for the current cycle.
    #[msg("Member has missed a contribution and is being penalized.")]
    MissedContribution,

    /// Only the pod creator can perform this action (e.g., adding members to a private pod).
    #[msg("Only the pod creator can perform this action.")]
    NotPodCreator,

    /// The protocol fee payment was insufficient or missing.
    #[msg("Insufficient protocol fee payment.")]
    InsufficientProtocolFee,

    /// The pod is not in the Forming status (e.g., trying to join after rounds started).
    #[msg("This pod is no longer accepting new members.")]
    PodNotForming,

    /// The security deposit round (Round 0) has not been completed yet.
    #[msg("The security deposit round must be completed before payouts begin.")]
    SecurityDepositIncomplete,

    /// Yield features are not enabled for this pod.
    #[msg("Yield is not enabled for this pod.")]
    YieldNotEnabled,

    /// The pod has not reached the minimum number of members to start.
    #[msg("The pod needs more members before it can start.")]
    InsufficientMembers,

    /// The requested rotation slot is already taken by another member.
    #[msg("This rotation slot is already taken by another member.")]
    SlotAlreadyTaken,

    /// The requested slot number is out of range for this pod's size.
    #[msg("Invalid slot number. Must be between 1 and max_members.")]
    InvalidSlotNumber,

    /// Not all rotation slots are filled (required before starting the pod).
    #[msg("All rotation slots must be filled before the pod can start.")]
    RotationOrderIncomplete,

    /// The operation is not allowed for this pod's rotation type.
    #[msg("This operation is not supported for the pod's rotation type.")]
    WrongRotationType,
}

