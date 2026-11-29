import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hasPrivilegedSecret } from './security-patterns.mjs';

test('detects privileged assignments, tokens, secret keys and URL parameters', () => {
  const jwt = `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ role: 'service_role' })).toString('base64url')}.signature`;
  for (const input of ['service_role_key="sensitive"', 'sb_secret_example', '?access_token=secret', jwt]) {
    assert.equal(hasPrivilegedSecret(input), true);
  }
  assert.equal(hasPrivilegedSecret('known-value', ['known-value']), true);
});

test('does not classify a public key or unrelated malformed JWT as privileged', () => {
  const jwt = `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ role: 'anon' })).toString('base64url')}.signature`;
  assert.equal(hasPrivilegedSecret(`sb_publishable_example ${jwt} eyJabc.bad.signature`), false);
  assert.equal(hasPrivilegedSecret('public text', ['']), false);
});
