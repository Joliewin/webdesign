import { describe, expect, it } from 'vitest';
import type { BackendOperation } from './backend';

describe('test infrastructure example', () => {
  it('demonstrates a passing assertion', () => {
    expect('Yunnan Tasty Garden').toContain('Yunnan');
  });

  it('demonstrates a failing assertion without failing the suite', () => {
    const deliberatelyFailingAssertion = () => expect(2 + 2).toBe(5);

    expect(deliberatelyFailingAssertion).toThrowError();
  });

  it('allows conceptual backend operations to be substituted', async () => {
    const readMenu: BackendOperation<{ category: string }, string[]> =
      async ({ category }) => [`Synthetic ${category} sample`];

    await expect(readMenu({ category: 'noodle' })).resolves.toEqual([
      'Synthetic noodle sample',
    ]);
  });
});
