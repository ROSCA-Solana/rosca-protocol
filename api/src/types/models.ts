/**
 * Data Transfer Objects — typed interfaces for API responses.
 * These replace the `any` casts scattered across route handlers.
 */

// ---------------------------------------------------------------------------
// Member DTO
// ---------------------------------------------------------------------------

export interface MemberDto {
  wallet: string;
  kycVerified: boolean;
  kycStatus: string;
  reputationScore: number;
  contributionCount: number;
  missedCount: number;
  podsCompleted: number;
  createdAt: number;        // unix timestamp
  verifiedAt: string | null;
  isSuspended?: boolean;
}

export interface MemberDetailDto extends MemberDto {
  unreadNotifications: number;
  activePods: number;
}

// ---------------------------------------------------------------------------
// Pod DTO
// ---------------------------------------------------------------------------

export interface PodDto {
  address: string;
  podId: string;
  creator: string;
  isPrivate: boolean;
  status: string;
  memberCount: number;
  maxMembers: number;
  contributionAmount: string;
  cycleDurationDays: number;
  currentRound: number;
  cycleEndTimestamp: number;
  // Off-chain
  name: string | null;
  description: string | null;
  avatarUrl: string | null;
  tags: string[];
}

export interface PodDetailDto extends PodDto {
  yieldEnabled: boolean;
  rotationType: string;
  members: string[];
  rotationOrder: string[];
  rotationIndex: number;
  totalDeposited: string;
  securityDepositPool: string;
  yieldEarned: string;
  treasuryBalance: string;
  contributionsThisRound: number;
  contributionsBitmap: string;
  ejectedBitmap: string;
  claimsBitmap: string;
  inviteCode: string | null;
}

// ---------------------------------------------------------------------------
// Pod Member DTO  
// ---------------------------------------------------------------------------

export interface PodMemberDto {
  wallet: string;
  index: number;
  contributedThisRound: boolean;
  isEjected: boolean;
  reputationScore: number;
  contributionCount: number;
  missedCount: number;
  kycVerified: boolean;
}

// ---------------------------------------------------------------------------
// Notification DTO
// ---------------------------------------------------------------------------

export interface NotificationDto {
  id: string;
  type: string;
  title: string;
  body: string;
  data: any;
  read: boolean;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Dispute DTO
// ---------------------------------------------------------------------------

export interface DisputeDto {
  id: string;
  podId: string;
  raisedBy: string;
  reason: string;
  status: string;
  resolution: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

// ---------------------------------------------------------------------------
// Admin User DTO
// ---------------------------------------------------------------------------

export interface AdminUserDto {
  id: string;
  email: string;
  name: string;
  role: string;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Audit Log DTO
// ---------------------------------------------------------------------------

export interface AuditLogDto {
  id: string;
  adminId: string;
  adminEmail?: string;
  action: string;
  resource: string;
  oldValue: any;
  newValue: any;
  ipAddress: string | null;
  requestId: string | null;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Analytics DTOs
// ---------------------------------------------------------------------------

export interface PlatformOverview {
  totalMembers: number;
  totalPods: number;
  activePods: number;
  completedPods: number;
  totalDisputes: number;
  openDisputes: number;
  kycVerified: number;
  kycPending: number;
}

export interface LeaderboardEntry {
  wallet: string;
  reputationScore: number;
  contributionCount: number;
  podsCompleted: number;
  kycVerified: boolean;
}
