import type { StaffAuthority } from "./workspace-contracts";

export function canAct(
  authority: StaffAuthority | null,
  capability: string,
  stepUp = false,
) {
  return Boolean(
    authority?.capabilities.includes(capability) &&
      (!stepUp ||
        (authority.stepUpVerified ?? authority.assuranceLevel === "aal2")),
  );
}
