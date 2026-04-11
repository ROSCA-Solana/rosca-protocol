/**
 * Authentication and authorization types.
 */

// ---------------------------------------------------------------------------
// User Roles
// ---------------------------------------------------------------------------

export enum UserRole {
  SUPER_ADMIN = "super_admin",
  ADMIN = "admin",
  MODERATOR = "moderator",
  SUPPORT = "support",
  MEMBER = "member",
}

/**
 * Role hierarchy — higher index = more privilege.
 * Used by authorize() to check "at least role X".
 */
export const ROLE_HIERARCHY: UserRole[] = [
  UserRole.MEMBER,
  UserRole.SUPPORT,
  UserRole.MODERATOR,
  UserRole.ADMIN,
  UserRole.SUPER_ADMIN,
];

/**
 * Check if a role has at least the required privilege level.
 */
export function hasMinimumRole(userRole: UserRole, requiredRole: UserRole): boolean {
  return ROLE_HIERARCHY.indexOf(userRole) >= ROLE_HIERARCHY.indexOf(requiredRole);
}

// ---------------------------------------------------------------------------
// JWT Payload
// ---------------------------------------------------------------------------

export interface JwtPayload {
  /** Wallet address (always present for members, optional for admin) */
  wallet: string;
  /** User role */
  role: UserRole;
  /** Admin user ID (set only for admin/staff users) */
  adminId?: string;
  /** Admin email (set only for admin/staff users) */
  email?: string;
  /** Authentication type */
  authType: "wallet" | "admin";
  /** Issued at (set by JWT library) */
  iat?: number;
  /** Expires at (set by JWT library) */
  exp?: number;
}

// ---------------------------------------------------------------------------
// Authenticated Request User
// ---------------------------------------------------------------------------

/**
 * Attached to `request.user` after authentication middleware.
 */
export interface AuthenticatedUser {
  wallet: string;
  role: UserRole;
  adminId?: string;
  email?: string;
  authType: "wallet" | "admin";
}
