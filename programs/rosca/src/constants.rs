/// Protocol fee charged when a member joins or creates a pod (in lamports).
/// 0.01 SOL = 10,000,000 lamports.
pub const PROTOCOL_FEE_LAMPORTS: u64 = 10_000_000;

/// Minimum number of members required to start a pod.
pub const MIN_MEMBERS: u8 = 2;

/// Minimum cycle duration in days.
pub const MIN_CYCLE_DAYS: u32 = 7;

/// Maximum cycle duration in days.
pub const MAX_CYCLE_DAYS: u32 = 365;

/// Reputation points awarded per on-time contribution.
pub const REPUTATION_GAIN: u8 = 5;

/// Reputation points deducted per missed contribution.
pub const REPUTATION_PENALTY: u8 = 10;

/// Number of missed contributions before automatic ejection.
pub const MAX_MISSED_BEFORE_EJECT: u8 = 2;

/// Starting reputation score for new members.
pub const INITIAL_REPUTATION: u8 = 50;

/// Seconds in one day (for cycle duration calculations).
pub const SECONDS_PER_DAY: i64 = 86_400;

/// The official protocol treasury address.
pub const PROTOCOL_TREASURY_PUBKEY: &str = "FeeN33wmSuNCZAtMrHce9Hx3qdbQQDop5WMPZhreyr4S";

/// The authorized backend authority for KYC updates.
/// Generated via: bash scripts/generate-keypair.sh backend-authority
/// Secret key stored in: keys/backend-authority.json (NEVER commit)
pub const BACKEND_AUTHORITY_PUBKEY: &str = "AHkvduC5nxGmpEBpQVGEHjsJ3GiVhnfrDGjBinfWicxb";
