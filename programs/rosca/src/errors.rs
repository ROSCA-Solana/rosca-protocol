use anchor_lang::prelude::*;

/// Custom error codes for the ROSCA protocol.
///
/// Anchor auto-assigns numeric codes starting from 6000.
#[error_code]
pub enum RoscaError {
    // --- Member Errors ---

    /// Member has not completed KYC verification.
    #[msg("Member must complete KYC verification before joining a pod.")]
    NotKycVerified,

    /// The wallet is already a member of this pod.
    #[msg("This wallet is already a member of the pod.")]
    AlreadyMember,

    /// The wallet is not a member of this pod.
    #[msg("This wallet is not a member of the pod.")]
    NotAMember,

    /// The member has been ejected from this pod.
    #[msg("This member has been ejected from the pod.")]
    MemberEjected,

    // --- Pod Status Errors ---

    /// The pod has reached its maximum member capacity.
    #[msg("This pod is full and cannot accept new members.")]
    PodFull,

    /// The pod is not in an Active status.
    #[msg("This pod is not currently active.")]
    PodNotActive,

    /// The pod is not in the Forming status.
    #[msg("This pod is no longer accepting new members.")]
    PodNotForming,

    /// The pod is not in the Completed status.
    #[msg("This pod has not completed yet.")]
    PodNotCompleted,

    /// The pod has not reached the minimum number of members to start.
    #[msg("The pod needs more members before it can start.")]
    InsufficientMembers,

    // --- Contribution Errors ---

    /// The contribution amount does not match the pod's required amount.
    #[msg("Contribution amount does not match the pod's required amount.")]
    InvalidContributionAmount,

    /// The member has already contributed for this round.
    #[msg("You have already contributed for this round.")]
    AlreadyContributed,

    /// The member has missed a contribution for the current cycle.
    #[msg("Member has missed a contribution and is being penalized.")]
    MissedContribution,

    // --- Cycle / Rotation Errors ---

    /// The current cycle has not ended yet.
    #[msg("The current contribution cycle has not ended yet.")]
    CycleNotEnded,

    /// The requested rotation slot is already taken.
    #[msg("This rotation slot is already taken by another member.")]
    SlotAlreadyTaken,

    /// The requested slot number is out of range.
    #[msg("Invalid slot number. Must be between 1 and max_members.")]
    InvalidSlotNumber,

    /// Not all rotation slots are filled before starting.
    #[msg("All rotation slots must be filled before the pod can start.")]
    RotationOrderIncomplete,

    /// The operation is not allowed for this pod's rotation type.
    #[msg("This operation is not supported for the pod's rotation type.")]
    WrongRotationType,

    // --- Authorization Errors ---

    /// The signer is not authorized to perform this action.
    #[msg("Unauthorized signer for this instruction.")]
    UnauthorizedSigner,

    /// Only the pod creator can perform this action.
    #[msg("Only the pod creator can perform this action.")]
    NotPodCreator,

    // --- Token / Fee Errors ---

    /// The provided token mint does not match the expected USDC mint.
    #[msg("The provided token mint does not match the expected USDC mint.")]
    WrongMint,

    /// The protocol fee payment was insufficient or missing.
    #[msg("Insufficient protocol fee payment.")]
    InsufficientProtocolFee,

    // --- Security Deposit / Yield Errors ---

    /// The security deposit round has not been completed yet.
    #[msg("The security deposit round must be completed before payouts begin.")]
    SecurityDepositIncomplete,

    /// Yield features are not enabled for this pod.
    #[msg("Yield is not enabled for this pod.")]
    YieldNotEnabled,

    /// The member has already claimed their refund.
    #[msg("You have already claimed your refund.")]
    AlreadyClaimed,

    /// Not all members have claimed their refund yet.
    #[msg("All members must claim their refund before closing the pod.")]
    ClaimsNotComplete,

    // --- Validation Errors ---

    /// The cycle duration is outside the allowed range.
    #[msg("Cycle duration must be between 7 and 365 days.")]
    InvalidCycleDuration,

    /// Arithmetic overflow occurred.
    #[msg("Arithmetic overflow.")]
    ArithmeticOverflow,
}
