/** Private account/staff surfaces stay accessible independently of marketing
 * coverage and never participate in marketing page-view/event collection. */
export function isPrivateRoute(pathname: string | null): boolean {
  if (!pathname) return true;
  return ["/account-deletion", "/account-claims", "/privacy", "/admin"].some(
    root => pathname === root || pathname.startsWith(`${root}/`),
  );
}
