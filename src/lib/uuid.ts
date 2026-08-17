export const crypto = globalThis.crypto;

export function randomUUID(): string {
  return crypto.randomUUID();
}
