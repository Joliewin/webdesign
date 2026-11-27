import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll } from 'vitest';

export const mockBackendServer = setupServer();

beforeAll(() => mockBackendServer.listen());
afterEach(() => mockBackendServer.resetHandlers());
afterAll(() => mockBackendServer.close());
afterEach(() => cleanup());
