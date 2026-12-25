// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

// Ship the JS hunk of the reviewed renderer patch without changing the app's
// installed peer. Metro can then map the exact source it actually executes.
export async function buildForwardedView() {
  const host = resolve('packages/native-host');
  const {
    files,
    forwardedViewPatch: view,
    reactNativeVersion,
  } = JSON.parse(await readFile(join(host, 'structural-observation-baseline.json'), 'utf8'));
  const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
  const source = await readFile(join('node_modules/react-native', view.file));
  if (digest(source) === view.sha256) return source;
  if (digest(source) !== files[view.file]) throw new Error('Unexpected React Native View source');
  const directory = await mkdtemp(join(tmpdir(), 'mui-forwarded-view-'));
  try {
    const target = join(directory, view.file);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, source);
    const patch = join(host, 'patches', `react-native-${reactNativeVersion}-text-rendering.patch`);
    execFileSync('git', ['apply', '--no-index', `--include=${view.file}`, patch], {
      cwd: directory,
    });
    const result = await readFile(target);
    if (digest(result) !== view.sha256) throw new Error('Unexpected forwarded View output');
    return result;
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
