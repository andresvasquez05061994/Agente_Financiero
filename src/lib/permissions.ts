import type { RoleCode } from "@/domain/types";

export type Permission =
  | "templates:read"
  | "templates:write"
  | "templates:approve"
  | "models:read"
  | "models:write"
  | "scenarios:write"
  | "discounts:write"
  | "discounts:override"
  | "approvals:decide"
  | "documents:write"
  | "documents:freeze"
  | "exports:create"
  | "admin:manage";

const matrix: Record<RoleCode, Permission[]> = {
  admin: [
    "templates:read",
    "templates:write",
    "templates:approve",
    "models:read",
    "models:write",
    "scenarios:write",
    "discounts:write",
    "discounts:override",
    "approvals:decide",
    "documents:write",
    "documents:freeze",
    "exports:create",
    "admin:manage",
  ],
  financial_engineer: [
    "templates:read",
    "templates:write",
    "models:read",
    "models:write",
    "scenarios:write",
    "discounts:write",
    "documents:write",
    "exports:create",
  ],
  sales: [
    "templates:read",
    "models:read",
    "discounts:write",
    "documents:write",
    "exports:create",
  ],
  viewer: ["templates:read", "models:read"],
};

export function can(role: RoleCode, permission: Permission): boolean {
  return matrix[role]?.includes(permission) ?? false;
}

export function permissionsFor(role: RoleCode): Permission[] {
  return matrix[role] ?? [];
}
