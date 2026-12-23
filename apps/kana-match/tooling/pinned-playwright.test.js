// @vitest-environment node
// Visual baselines are only comparable when made in one pinned environment.
// These checks fail if the Playwright Docker image drifts from the installed Playwright.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const read = (p) => readFileSync(root + p, 'utf8');
const lock = JSON.parse(read('package-lock.json'));
const version = lock.packages['node_modules/@playwright/test'].version;
const image = `mcr.microsoft.com/playwright:v${version}-noble`;

describe('pinned Playwright environment', () => {
  it('CI runs e2e inside the Playwright image that matches the installed version', () => {
    expect(read('.github/workflows/ci.yml')).toContain(`image: ${image}`);
  });

  it('the local e2e script uses the same image on the same CPU arch as CI', () => {
    const script = read('scripts/e2e-docker.sh');
    expect(script).toContain("packages['node_modules/@playwright/test'].version");
    expect(script).toContain('mcr.microsoft.com/playwright:v${VERSION}-noble');
    expect(script).toContain('--platform linux/amd64');
  });

  it('npm e2e scripts go through the pinned image', () => {
    const pkg = JSON.parse(read('apps/kana-match/package.json'));
    expect(pkg.scripts.e2e).toContain('e2e-docker.sh');
    expect(pkg.scripts['e2e:update']).toContain('e2e-docker.sh');
  });
});
