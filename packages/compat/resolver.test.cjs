// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { resolveMuiImport, withMuiNative } = require('./index.cjs');
test('public native subpaths map; browser imports stay original', () => {
  assert.equal(resolveMuiImport('@mui/material/Button', 'ios'), '@altroo/mui-native/Button');
  assert.equal(resolveMuiImport('@mui/material/Button', 'web'), '@mui/material/Button');
  assert.equal(resolveMuiImport('@mui/x-data-grid-premium', 'web'), '@mui/x-data-grid-premium');
  assert.throws(() => resolveMuiImport('@mui/x-data-grid-premium', 'ios'), /not implemented/);
  assert.throws(
    () => resolveMuiImport('@mui/material/internal/private', 'android'),
    /not implemented/,
  );
});
test('existing Metro resolver remains in the chain', () => {
  let observed;
  const config = withMuiNative({
    resolver: {
      resolveRequest: (_, name) => {
        observed = name;
        return 'ok';
      },
    },
  });
  assert.equal(config.resolver.resolveRequest({}, '@mui/material', 'android'), 'ok');
  assert.equal(observed, '@altroo/mui-native');
});

test('only a matching, opted-in native View uses the forwarded source and original imports', async (t) => {
  const { createHash } = require('node:crypto');
  const { mkdir, mkdtemp, realpath, rm, writeFile } = require('node:fs/promises');
  const { tmpdir } = require('node:os');
  const { join } = require('node:path');
  const projectRoot = await realpath(await mkdtemp(join(tmpdir(), 'mui-view-')));
  t.after(() => rm(projectRoot, { recursive: true, force: true }));
  const peer = join(projectRoot, 'node_modules/react-native');
  const host = join(projectRoot, 'node_modules/@altroo/mui-native-host');
  const original = join(peer, 'View.js');
  const forwarded = join(host, 'dist/ForwardedView.js');
  const hash = (text) => createHash('sha256').update(text).digest('hex');
  await mkdir(peer, { recursive: true });
  await mkdir(join(host, 'dist'), { recursive: true });
  await writeFile(join(peer, 'package.json'), JSON.stringify({ version: '0.88.2' }));
  await writeFile(join(host, 'package.json'), '{}');
  await writeFile(
    join(host, 'structural-observation-baseline.json'),
    JSON.stringify({
      reactNativeVersion: '0.88.2',
      files: { 'View.js': hash('stock') },
      forwardedViewPatch: { file: 'View.js', sha256: hash('patched') },
    }),
  );
  await writeFile(original, 'stock');

  const result = { type: 'sourceFile', filePath: original };
  const context = { resolveRequest: () => result };
  const config = { projectRoot };
  const resolve = () => withMuiNative(config, { forwardedView: true }).resolver.resolveRequest;
  assert.equal(resolve()(context, './View', 'ios'), result);
  await writeFile(forwarded, 'patched');
  assert.equal(withMuiNative(config).resolver.resolveRequest(context, './View', 'ios'), result);
  const route = resolve();
  assert.equal(route(context, './View', 'web'), result);
  for (const platform of ['ios', 'android']) {
    assert.equal(route(context, './View', platform).filePath, forwarded);
    const dependency = {
      originModulePath: forwarded,
      resolveRequest: (ctx) => ctx.originModulePath,
    };
    assert.equal(route(dependency, './ViewNativeComponent', platform), original);
    assert.equal(dependency.originModulePath, forwarded);
  }
  const mock = { type: 'sourceFile', filePath: join(projectRoot, 'View.js') };
  config.resolver = { resolveRequest: () => mock };
  assert.equal(resolve()(context, './View', 'android'), mock);
  delete config.resolver;

  await writeFile(original, 'patched');
  assert.equal(resolve()(context, './View', 'android'), result);
  await writeFile(original, 'stock');
  await writeFile(forwarded, 'modified');
  assert.equal(resolve()(context, './View', 'ios'), result);
});
