// copied from playground-app@4a254727eb397766e75a468e2595d1c8a1d7e485 (src/lib/playground/land-permissions.ts)
// Registry of written land permissions that Playground relies on for on-site missions.
// An entry only counts as granted when it names a stored, reviewed document reference.
// Nothing in this file may be changed to "granted" without that written permission.
export type PermissionStatus = 'not_granted' | 'granted';
export type LandPermission = {
  siteId: string;
  title: string;
  status: PermissionStatus;
  documentRef: string | null;
  reviewedBy: string | null;
  note: string;
};

export const landPermissions: readonly LandPermission[] = [
  {
    siteId: 'black-mountain-ranch',
    title: 'Black Mountain Ranch',
    status: 'not_granted',
    documentRef: null,
    reviewedBy: null,
    note: 'Proposed flagship; not acquired. No written permission for public or member site access is on file.',
  },
];

/** On-site work is allowed only with a granted, documented and reviewed permission. Unknown sites are never allowed. */
export function onSiteAllowed(siteId: string): boolean {
  const p = landPermissions.find((x) => x.siteId === siteId);
  return Boolean(p && p.status === 'granted' && p.documentRef && p.reviewedBy);
}

export function permissionNotice(siteId: string): string {
  const p = landPermissions.find((x) => x.siteId === siteId);
  if (!p) return 'No permission record exists for this site. Use public access or your own written landholder permission.';
  return onSiteAllowed(siteId)
    ? `${p.title}: written permission on file (${p.documentRef}).`
    : `${p.title}: on-site work is not permitted. ${p.note}`;
}
