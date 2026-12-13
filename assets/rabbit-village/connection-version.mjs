export const VILLAGE_APP = 7;

export function villageAppVersion(url) {
  const value = url.searchParams.get('app'), version = Number(value);
  return Number.isInteger(version) && version > 1 && version <= VILLAGE_APP && String(version) === value ? version : 1;
}
