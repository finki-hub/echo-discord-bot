import { readdirSync } from 'node:fs';

// Resolved relative to this file, so it works from both src (tsx) and dist.
/* eslint-disable security/detect-non-literal-fs-filename -- the directory is one of two literals */
export const getModuleFiles = (directory: 'commands' | 'events') =>
  readdirSync(new URL(`../${directory}/`, import.meta.url)).filter(
    (file) => file.endsWith('.js') || file.endsWith('.ts'),
  );
/* eslint-enable security/detect-non-literal-fs-filename -- end of module discovery */
