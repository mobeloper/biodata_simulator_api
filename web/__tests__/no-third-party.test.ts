import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findThirdPartyRequests } from '../scripts/check-no-third-party.mjs';

describe('check-no-third-party', () => {
  it('rejects an external <script src> in a temporary fixture (negative control)', () => {
    const dir = mkdtempSync(join(tmpdir(), 'no-third-party-'));
    try {
      writeFileSync(
        join(dir, 'index.html'),
        '<!doctype html><html><head><script src="https://cdn.example.com/app.js"></script></head><body></body></html>',
        'utf8',
      );
      const violations = findThirdPartyRequests(dir);
      expect(violations).toEqual([
        { file: 'index.html', kind: 'html-resource', url: 'https://cdn.example.com/app.js' },
      ]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('allows outbound <a href> links and documented namespace URLs', () => {
    const dir = mkdtempSync(join(tmpdir(), 'no-third-party-ok-'));
    try {
      writeFileSync(
        join(dir, 'index.html'),
        '<!doctype html><html><body><a href="https://github.com/mobeloper/biodata_simulator_api">GitHub</a><svg xmlns="http://www.w3.org/2000/svg"></svg></body></html>',
        'utf8',
      );
      expect(findThirdPartyRequests(dir)).toEqual([]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
