import * as ExpoCrypto from 'expo-crypto';

// Supabase's email-link sign-in (PKCE) hashes a one-time code with SHA-256 using the
// browser WebCrypto API. React Native doesn't have it, so Supabase falls back to the
// weaker "plain" method and warns. This gives it the two pieces it uses, backed by
// expo-crypto: secure random numbers and SHA-256.
const g = globalThis as unknown as { crypto?: Record<string, unknown> };
const existing = g.crypto ?? {};

if (typeof existing.getRandomValues !== 'function' || typeof existing.subtle === 'undefined') {
  g.crypto = {
    ...existing,
    getRandomValues:
      typeof existing.getRandomValues === 'function'
        ? existing.getRandomValues
        : <T extends ArrayBufferView>(array: T) => ExpoCrypto.getRandomValues(array as never) as T,
    subtle: existing.subtle ?? {
      digest: (algorithm: string | { name: string }, data: BufferSource) => {
        const name = typeof algorithm === 'string' ? algorithm : algorithm.name;
        if (name.toUpperCase() !== 'SHA-256') throw new Error(`Unsupported digest: ${name}`);
        return ExpoCrypto.digest(ExpoCrypto.CryptoDigestAlgorithm.SHA256, data);
      },
    },
  };
}
