import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { findPrivilegedSecretLeaks } from './security';

describe('security test helpers', () => {
  it('renders script-like input as inert text', () => {
    const maliciousContent =
      '<img src=x onerror=window.compromised=true><script>window.compromised=true</script>';
    const { container } = render(createElement('p', null, maliciousContent));

    expect(screen.getByText(maliciousContent)).toBeInTheDocument();
    expect(container.querySelector('img, script')).toBeNull();
  });

  it('detects synthetic privileged secrets and accepts safe assets', () => {
    const safeAssets = [
      'const publicProjectUrl = "https://example.supabase.co";',
      'const publicClientKey = "public-anon-placeholder";',
    ];
    const syntheticLeak =
      'const service_role_key = "synthetic-placeholder-secret";';

    expect(findPrivilegedSecretLeaks(safeAssets)).toEqual([]);
    expect(findPrivilegedSecretLeaks([...safeAssets, syntheticLeak])).toEqual([
      syntheticLeak,
    ]);
  });

  it('checks URLs, logs, and errors for accidental secret exposure', () => {
    const diagnosticChannels = [
      'https://example.supabase.co/orders',
      'Order submission failed.',
      'Request failed; reference=trace-placeholder',
    ];
    const leakedDiagnostic =
      'https://example.test/?service_role_key="synthetic-placeholder-secret"';

    expect(findPrivilegedSecretLeaks(diagnosticChannels)).toEqual([]);
    expect(findPrivilegedSecretLeaks([...diagnosticChannels, leakedDiagnostic]))
      .toContain(leakedDiagnostic);
  });
});
