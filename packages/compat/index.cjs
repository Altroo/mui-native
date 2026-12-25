// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
const supported = require('./supported.json');
function resolveMuiImport(name, platform) {
  if (platform !== 'ios' && platform !== 'android') return name;
  if (!name.startsWith('@mui/')) return name;
  const root = name.split('/').slice(0, 2).join('/');
  const subpath = name.slice(root.length + 1);
  const config = supported[root];
  if (!config || (subpath && !config.subpaths.includes(subpath)))
    throw new Error(
      `[mui-native:import] ${name} is not implemented for native. See the compatibility inventory.`,
    );
  return config.target + (subpath ? '/' + subpath : '');
}
// Match the app's exact peer once, before Metro starts resolving imports.
// Modified peers (including the full renderer patch) keep their own View.
function forwardedViewFiles(projectRoot) {
  if (!projectRoot) return;
  const { dirname, join } = require('node:path');
  const { readFileSync } = require('node:fs');
  const { createHash } = require('node:crypto');
  const hash = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');
  try {
    const paths = [projectRoot];
    const peer = require.resolve('react-native/package.json', { paths });
    const host = dirname(require.resolve('@altroo/mui-native-host/package.json', { paths }));
    const baseline = JSON.parse(
      readFileSync(join(host, 'structural-observation-baseline.json'), 'utf8'),
    );
    const patch = baseline.forwardedViewPatch;
    if (!patch || JSON.parse(readFileSync(peer, 'utf8')).version !== baseline.reactNativeVersion)
      return;
    const original = join(dirname(peer), patch.file);
    const forwarded = join(host, 'dist/ForwardedView.js');
    if (hash(original) === baseline.files[patch.file] && hash(forwarded) === patch.sha256)
      return { original, forwarded };
  } catch (error) {
    if (!['MODULE_NOT_FOUND', 'ENOENT', 'ERR_PACKAGE_PATH_NOT_EXPORTED'].includes(error.code))
      throw error;
  }
}
function withMuiNative(config, { forwardedView = false } = {}) {
  const previous = config.resolver?.resolveRequest;
  const view = forwardedView && forwardedViewFiles(config.projectRoot);
  return {
    ...config,
    resolver: {
      ...config.resolver,
      resolveRequest(context, name, platform) {
        const nativeView = (platform === 'ios' || platform === 'android') && view;
        // Resolve the peer's own dependencies beside the original, including
        // relative imports and React in a strict (e.g. pnpm) installation.
        const origin =
          nativeView && context.originModulePath === view.forwarded
            ? { ...context, originModulePath: view.original }
            : context;
        const result = (previous ?? context.resolveRequest)(
          origin,
          resolveMuiImport(name, platform),
          platform,
        );
        return nativeView && result?.type === 'sourceFile' && result.filePath === view.original
          ? { ...result, filePath: view.forwarded }
          : result;
      },
    },
  };
}
module.exports = { resolveMuiImport, withMuiNative };
function createNativeTsconfig({
  extends: base = './tsconfig.json',
  nodeModulesPath = './node_modules',
} = {}) {
  const paths = {};
  for (const [name, config] of Object.entries(supported)) {
    for (const subpath of ['', ...config.subpaths]) {
      paths[name + (subpath ? '/' + subpath : '')] = [
        `${nodeModulesPath}/${config.target}/dist/${subpath ? subpath + '/' : ''}index.d.ts`,
      ];
    }
  }
  return { extends: base, compilerOptions: { customConditions: ['react-native'], paths } };
}
module.exports.createNativeTsconfig = createNativeTsconfig;
