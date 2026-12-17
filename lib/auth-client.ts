import type { RoleName, SellerProfile } from "./store-types";

export interface AuthUser {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  companyOrganization: string;
  contactNo: string;
  emailVerifiedAt: string | null;
  createdAt: string;
}

export interface ClientAuthContext {
  user: AuthUser | null;
  roles: RoleName[];
  isAdmin: boolean;
  isApprovedSeller: boolean;
  emailVerified: boolean;
  sellerProfile: SellerProfile | null;
  unreadNotificationsCount: number;
}

export const AUTH_CHANGE_EVENT = "visualsec-auth-change";

export function notifyAuthChange(user: AuthUser | null): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<AuthUser | null>(AUTH_CHANGE_EVENT, { detail: user })
  );
}
