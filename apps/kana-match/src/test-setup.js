import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// jsdom has no matchMedia and no animations: tests run with reduced motion unless they say otherwise.
beforeEach(() => { globalThis.matchMedia = () => ({ matches: true }); });
afterEach(cleanup);
