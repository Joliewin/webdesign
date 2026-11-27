const privilegedSecretPattern =
  /\b(?:service[_-]?role(?:[_-]?key)?|secret[_-]?key|private[_-]?key)\b\s*[:=]\s*["'][^"']+["']/i;

export function findPrivilegedSecretLeaks(
  values: string[],
): string[] {
  return values.filter((value) => privilegedSecretPattern.test(value));
}
