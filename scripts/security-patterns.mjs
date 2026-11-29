export function hasPrivilegedSecret(content, knownSecrets = []) {
  const assignment = /(?:service[_-]?role(?:[_-]?key)?|serviceRole(?:Key)?|secret[_-]?key|secretKey|private[_-]?key|privateKey)\s*[:=]\s*["'`][^"'`]+["'`]/i;
  const urlSecret = /[?&](?:access_token|refresh_token|api[_-]?key|secret)=([^&#\s]+)/i;
  if (assignment.test(content) || urlSecret.test(content) || /\bsb_secret_[A-Za-z0-9_-]+/.test(content)) return true;
  if (knownSecrets.some((secret) => secret && content.includes(secret))) return true;

  for (const match of content.matchAll(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g)) {
    try {
      const payload = JSON.parse(Buffer.from(match[0].split('.')[1], 'base64url').toString('utf8'));
      if (payload.role === 'service_role') return true;
    } catch {
      // A token-shaped string is not necessarily a JWT.
    }
  }
  return false;
}
