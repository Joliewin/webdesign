export function watchBrowserDiagnostics(page, sensitiveValues) {
  const messages = [];
  const pageErrors = [];
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) messages.push(message.text());
  });
  page.on('pageerror', (error) => pageErrors.push(error.message));
  return async () => {
    const urls = page.url();
    const diagnostics = [...messages, ...pageErrors, urls].join('\n');
    if (sensitiveValues.some((value) => value && diagnostics.includes(value))) {
      throw new Error('Sensitive test data appeared in browser diagnostics or the URL.');
    }
    if (pageErrors.length) throw new Error(`Browser reported ${pageErrors.length} uncaught page error(s).`);
    const unexpected = messages.filter((message) => !/Failed to load resource: the server responded with a status of 503\b/.test(message));
    if (unexpected.length) throw new Error(`Browser reported ${unexpected.length} unexpected warning/error message(s).`);
    process.stdout.write(`Browser diagnostics: ${messages.length} warning/error message(s), no uncaught page errors or selected sensitive values in diagnostics/URL.\n`);
  };
}
