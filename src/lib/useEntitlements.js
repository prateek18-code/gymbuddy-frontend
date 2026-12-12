import { useGetMeQuery } from "@/app/api";

/**
 * What the signed-in user is allowed to do. The backend decides (see /auth/me).
 * While loading we assume access so the UI doesn't flash an upgrade wall.
 * When subscriptions go live, add more keys here (and in backend entitlement.service.js).
 */
export default function useEntitlements() {
  const { data, isLoading } = useGetMeQuery();
  return { chat: data?.entitlements?.chat ?? true, isLoading };
}
