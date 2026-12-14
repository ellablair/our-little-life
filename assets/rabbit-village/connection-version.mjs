export const VILLAGE_APP = 8;
// Older gateways reject an unknown app number. Announce the enhancement
// separately so the same page works throughout the Worker rollout.
export const VILLAGE_QUERY = 'app=7&garden=1';

export function villageAppVersion(url) {
  const value = url.searchParams.get('app'), version = Number(value);
  if (value === '7' && url.searchParams.get('garden') === '1') return 8;
  return Number.isInteger(version) && version > 1 && version <= VILLAGE_APP && String(version) === value ? version : 1;
}
