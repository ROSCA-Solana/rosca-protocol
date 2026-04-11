/**
 * Standardized API types used across all routes and middleware.
 */

// ---------------------------------------------------------------------------
// API Response Envelope
// ---------------------------------------------------------------------------

/**
 * Every API response follows this shape.
 * Success: { success: true, data: T, meta?: ... }
 * Error:   { success: false, error: { code, message, details? } }
 */
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: ApiError;
  meta?: ApiMeta;
}

export interface ApiError {
  code: string;           // machine-readable: "AUTH_INVALID_TOKEN"
  message: string;        // human-readable
  details?: any;          // field-level validation errors, etc.
}

export interface ApiMeta {
  page?: number;
  limit?: number;
  total?: number;
  requestId?: string;
  timestamp?: string;
}

// ---------------------------------------------------------------------------
// Pagination
// ---------------------------------------------------------------------------

export interface PaginationQuery {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ---------------------------------------------------------------------------
// Helper to build responses
// ---------------------------------------------------------------------------

export function success<T>(data: T, meta?: ApiMeta): ApiResponse<T> {
  return { success: true, data, meta };
}

export function paginated<T>(
  items: T[],
  total: number,
  page: number,
  limit: number,
  requestId?: string,
): ApiResponse<PaginatedResult<T>> {
  return {
    success: true,
    data: {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
    meta: { page, limit, total, requestId },
  };
}

export function error(
  code: string,
  message: string,
  details?: any,
): ApiResponse<never> {
  return {
    success: false,
    error: { code, message, details },
  };
}
