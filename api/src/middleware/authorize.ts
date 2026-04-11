/**
 * Authorization middleware — role-based access control guard.
 */
import { FastifyRequest, FastifyReply } from "fastify";
import { UserRole, hasMinimumRole, AuthenticatedUser } from "../types/auth";
import { ForbiddenError, InsufficientRoleError, UnauthorizedError } from "../errors";

/**
 * Create a preHandler that requires the user to have at least the specified role.
 *
 * Usage:
 *   { preHandler: [authenticate, authorize(UserRole.ADMIN)] }
 *
 * The role check uses a hierarchy: MEMBER < SUPPORT < MODERATOR < ADMIN < SUPER_ADMIN.
 * A user with ADMIN role can access MODERATOR+ routes.
 */
export function authorize(...allowedRoles: UserRole[]) {
  return async function authorizeHandler(
    request: FastifyRequest,
    _reply: FastifyReply,
  ): Promise<void> {
    const user = (request as any).user as AuthenticatedUser | undefined;

    if (!user) {
      throw new UnauthorizedError("Authentication required");
    }

    // If specific roles are listed, check if user's role is in the list
    // OR if user's role is higher in the hierarchy than the minimum required
    const hasAccess = allowedRoles.some((requiredRole) =>
      hasMinimumRole(user.role, requiredRole),
    );

    if (!hasAccess) {
      throw new InsufficientRoleError(allowedRoles[0]);
    }
  };
}

/**
 * Shorthand: require at least support role (support, moderator, admin, super_admin).
 */
export const requireSupport = authorize(UserRole.SUPPORT);

/**
 * Shorthand: require at least moderator role.
 */
export const requireModerator = authorize(UserRole.MODERATOR);

/**
 * Shorthand: require at least admin role.
 */
export const requireAdmin = authorize(UserRole.ADMIN);

/**
 * Shorthand: require super_admin role.
 */
export const requireSuperAdmin = authorize(UserRole.SUPER_ADMIN);
