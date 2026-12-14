// Runs before every test file.
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';
// Adds readable checks such as expect(button).toBeDisabled() and expect(text).toBeInTheDocument().
import '@testing-library/jest-dom/vitest';

// Remove whatever the previous test rendered, so tests never see each other's screens.
afterEach(cleanup);
