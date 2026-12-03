const LIMIT = 262144;

export function validateSave(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid game save.');
  const entries = Object.entries(value);
  if (entries.length > 128 || entries.some(([key, item]) => key.length > 256 || typeof item !== 'string') || JSON.stringify(value).length > LIMIT) throw new Error('Game save is too large or invalid.');
  return Object.assign(Object.create(null), value);
}

export function changeSave(current, message) {
  const next = Object.assign(Object.create(null), current);
  if (message.action === 'clear') return Object.create(null);
  if (typeof message.key !== 'string' || message.key.length > 256) throw new Error('Invalid save key.');
  if (message.action === 'set' && typeof message.value === 'string') next[message.key] = message.value;
  else if (message.action === 'remove') delete next[message.key];
  else throw new Error('Invalid save operation.');
  return validateSave(next);
}
