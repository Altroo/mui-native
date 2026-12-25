// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile, writeFile, mkdir, mkdtemp, cp, rm, realpath } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
const host = fileURLToPath(new URL('..', import.meta.url));
const root = fileURLToPath(new URL('../../..', import.meta.url));
const editor = JSON.parse(await readFile(join(host, 'native-input-baseline.json'), 'utf8'));
const structure = JSON.parse(
  await readFile(join(host, 'structural-observation-baseline.json'), 'utf8'),
);
async function fixture(t) {
  // Node resolves module roots through real paths, including macOS /var aliases.
  const folder = await realpath(await mkdtemp(join(tmpdir(), 'mui-structural-abi-')));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const nativeRoot = join(folder, 'node_modules/react-native'),
    copy = join(folder, 'host');
  await mkdir(join(copy, 'scripts'), { recursive: true });
  for (const path of [
    'scripts/verify-native-input.cjs',
    'scripts/verify-structural-input.cjs',
    'native-input-baseline.json',
    'structural-observation-baseline.json',
  ])
    await cp(join(host, path), join(copy, path));
  for (const path of new Set([...Object.keys(editor.files), ...Object.keys(structure.files)])) {
    await mkdir(join(nativeRoot, path, '..'), { recursive: true });
    await cp(join(root, 'node_modules/react-native', path), join(nativeRoot, path));
  }
  await writeFile(
    join(nativeRoot, 'package.json'),
    JSON.stringify({ name: 'react-native', version: structure.reactNativeVersion }),
  );
  const cache = join(folder, 'autolinking.json');
  await writeFile(
    cache,
    JSON.stringify({
      dependencies: {
        '@altroo/mui-native-host': {
          platforms: {
            android: {
              componentDescriptors: ['AltrooMUITextInputComponentDescriptor'],
              cxxModuleHeaderName: 'AltrooStructuralObserver',
            },
          },
        },
      },
    }),
  );
  const run = (script, ...args) =>
    spawnSync(process.execPath, [join(copy, 'scripts', script), ...args], { encoding: 'utf8' });
  return {
    folder,
    nativeRoot,
    copy,
    cache,
    run: (...args) => run('verify-structural-input.cjs', ...args),
    runEditor: (...args) => run('verify-native-input.cjs', ...args),
  };
}
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const rendererPatch = join(host, 'patches/react-native-0.88.2-text-rendering.patch');
const cachePatch = join(host, 'patches/react-native-0.88.2-text-cache.patch');

function applyPeerPatch(fixture, patch, ...args) {
  const result = spawnSync('git', ['apply', ...args, patch], {
    cwd: fixture.nativeRoot,
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr);
}

async function stockRendererSources(fixture) {
  const valid = fixture.run();
  assert.equal(valid.status, 0, valid.stderr);
  const files = Object.keys(structure.textRendererPatch);
  const cache = structure.textMeasureCachePatch.file;
  const read = (name) => readFile(join(fixture.nativeRoot, name));
  const renderer = files.find((name) => name !== cache);
  if (hash(await read(renderer)) === structure.textRendererPatch[renderer]) {
    const path = structure.forwardedViewPatch.file;
    const legacy = hash(await read(path)) === structure.files[path];
    applyPeerPatch(fixture, rendererPatch, '--reverse', ...(legacy ? [`--exclude=${path}`] : []));
  } else if (hash(await read(cache)) === structure.textMeasureCachePatch.sha256) {
    applyPeerPatch(fixture, cachePatch, '--reverse');
  }
  const stock = new Map();
  for (const name of files) {
    const bytes = await read(name);
    assert.equal(hash(bytes), structure.files[name], name);
    stock.set(name, bytes);
  }
  return stock;
}

test('actual source guard preserves the editor baseline and adds the structural ABI', async (t) => {
  const f = await fixture(t),
    r = f.run('--native-root', f.nativeRoot, '--android-autolinking', f.cache, '--root');
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, f.nativeRoot);
});
test('changed private Fabric hook source fails before native compilation', async (t) => {
  const f = await fixture(t),
    path = 'ReactCommon/react/renderer/uimanager/UIManagerCommitHook.h';
  await writeFile(
    join(f.nativeRoot, path),
    (await readFile(join(f.nativeRoot, path), 'utf8')) + '\n// changed peer\n',
  );
  const r = f.run();
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /Structural observation peer source changed.*UIManagerCommitHook/);
});
test('the text renderer patch must match in full', async (t) => {
  const f = await fixture(t);
  const stock = await stockRendererSources(f);
  // Package-manager patch parsers require Git file headers.
  const headers = (await readFile(rendererPatch, 'utf8')).match(/^diff --git /gm);
  assert.equal(headers?.length, stock.size + 1);
  applyPeerPatch(f, rendererPatch);
  const complete = f.run();
  assert.equal(complete.status, 0, complete.stderr);
  for (const [path, fingerprints] of Object.entries(structure.textMeasureCacheProbe)) {
    assert.equal(hash(await readFile(join(f.nativeRoot, path))), fingerprints.full);
  }
  const editorComplete = f.runEditor();
  assert.equal(editorComplete.status, 0, editorComplete.stderr);

  const view = structure.forwardedViewPatch;
  assert.equal(hash(await readFile(join(f.nativeRoot, view.file))), view.sha256);
  // The JavaScript handoff is additive. Older renderer patches with the
  // ordinary RN View maintain the same native ABI and retain their fallback.
  applyPeerPatch(f, rendererPatch, '--reverse', `--include=${view.file}`);
  const legacy = f.run();
  assert.equal(legacy.status, 0, legacy.stderr);
  applyPeerPatch(f, rendererPatch, `--include=${view.file}`);

  for (const [path, original] of stock) {
    const patched = await readFile(join(f.nativeRoot, path));
    await writeFile(join(f.nativeRoot, path), original);
    for (const run of [f.run, f.runEditor]) {
      const partial = run();
      assert.notEqual(partial.status, 0);
      assert.match(partial.stderr, /incomplete text renderer patch/);
    }
    await writeFile(join(f.nativeRoot, path), patched);
  }
});

async function verifyLayoutKeys(folder, source, stock) {
  const start = source.indexOf('inline bool areTextAttributesEquivalentLayoutWise(');
  const end = source.indexOf('inline bool areAttributedStringFragmentsEquivalentLayoutWise(');
  assert.ok(start >= 0 && end > start, 'The pinned layout-key functions are missing');
  const file = join(folder, 'keys.cpp');
  const binary = join(folder, 'keys');
  await writeFile(
    file,
    `#include <react/utils/hash_combine.h>
#include <cassert>
#include <cmath>
#include <optional>
#include <string>
#include <tuple>

// Minimal attribute fixture for compiling the actual upstream key functions.
enum class TextTransform { None, Uppercase };
enum class LayoutDirection { LeftToRight, RightToLeft };
enum class WritingDirection { LeftToRight, RightToLeft };
struct TextAttributes {
  std::string fontFamily;
  float fontSize{}, fontSizeMultiplier{}, maxFontSizeMultiplier{}, letterSpacing{}, lineHeight{};
  std::optional<int> fontWeight, fontStyle, fontVariant, fontVariationSettings, dynamicTypeRamp, alignment;
  std::optional<bool> allowFontScaling;
  std::optional<TextTransform> textTransform;
  std::optional<LayoutDirection> layoutDirection;
  std::optional<WritingDirection> baseWritingDirection;
};
bool floatEquality(float lhs, float rhs) {
  return lhs == rhs || (std::isnan(lhs) && std::isnan(rhs));
}

${source.slice(start, end)}

int main() {
  const bool stock = ${stock};
  TextAttributes initial;
  initial.textTransform = TextTransform::None;
  initial.layoutDirection = LayoutDirection::LeftToRight;
  initial.baseWritingDirection = WritingDirection::LeftToRight;
  auto uppercase = initial;
  uppercase.textTransform = TextTransform::Uppercase;
  auto rtl = initial;
  rtl.layoutDirection = LayoutDirection::RightToLeft;
  auto writing = initial;
  writing.baseWritingDirection = WritingDirection::RightToLeft;
  auto reset = initial;
  reset.baseWritingDirection.reset();

  for (const auto &changed : {uppercase, rtl, writing, reset}) {
    assert(areTextAttributesEquivalentLayoutWise(initial, changed) == stock);
    assert((textAttributesHashLayoutWise(initial) == textAttributesHashLayoutWise(changed)) == stock);
    assert(areTextAttributesEquivalentLayoutWise(changed, changed));
  }
}
`,
  );
  const compiled = spawnSync(
    process.env.CXX || 'clang++',
    ['-std=c++20', '-I', join(root, 'node_modules/react-native/ReactCommon'), file, '-o', binary],
    { encoding: 'utf8' },
  );
  assert.equal(compiled.status, 0, compiled.stderr || compiled.error?.message);
  const result = spawnSync(binary, [], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr || result.error?.message);
}

test('the exact measurement-cache patch separates shaping inputs and passes the source guard', async (t) => {
  const f = await fixture(t);
  const { file, sha256 } = structure.textMeasureCachePatch;
  const header = join(f.nativeRoot, file);
  const stock = (await stockRendererSources(f)).get(file).toString('utf8');
  await verifyLayoutKeys(f.folder, stock, true);

  applyPeerPatch(f, cachePatch);
  const patched = await readFile(header, 'utf8');
  assert.equal(hash(patched), sha256);
  await verifyLayoutKeys(f.folder, patched, false);
  for (const [path, fingerprints] of Object.entries(structure.textMeasureCacheProbe)) {
    assert.equal(hash(await readFile(join(f.nativeRoot, path))), fingerprints.cacheOnly);
  }
  const accepted = f.run('--native-root', f.nativeRoot);
  assert.equal(accepted.status, 0, accepted.stderr);

  await writeFile(header, patched + '\n// changed measurement input\n');
  const changed = f.run();
  assert.notEqual(changed.status, 0);
  assert.match(changed.stderr, /Structural observation peer source changed.*TextMeasureCache/);
});

test('both measurement probes must travel with the corrected cache, while the prior cache patch still works', async (t) => {
  const f = await fixture(t);
  const stock = await stockRendererSources(f);
  applyPeerPatch(f, cachePatch);
  const probes = Object.keys(structure.textMeasureCacheProbe);
  await writeFile(join(f.nativeRoot, probes[0]), stock.get(probes[0]));
  const incomplete = f.run();
  assert.notEqual(incomplete.status, 0);
  assert.match(incomplete.stderr, /incomplete text renderer patch/);
  await writeFile(join(f.nativeRoot, probes[1]), stock.get(probes[1]));
  const priorCache = f.run();
  assert.equal(priorCache.status, 0, priorCache.stderr);
});

test('wrong peer version still requires a reviewed upgrade', async (t) => {
  const f = await fixture(t);
  await writeFile(
    join(f.nativeRoot, 'package.json'),
    JSON.stringify({ name: 'react-native', version: '99.0.0' }),
  );
  const r = f.run();
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /Upgrade.*reviewed adapter/s);
});
test('mismatched native and JS roots preserve the existing guard', async (t) => {
  const f = await fixture(t);
  await mkdir(join(f.folder, 'other'));
  const r = f.run('--native-root', join(f.folder, 'other'));
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /different React Native roots/);
});
for (const provider of [null, undefined, 'OtherObserver', '']) {
  test('missing/wrong C++ autolinking provider rejects ' + provider, async (t) => {
    const f = await fixture(t),
      data = JSON.parse(await readFile(f.cache, 'utf8'));
    data.dependencies['@altroo/mui-native-host'].platforms.android.cxxModuleHeaderName = provider;
    await writeFile(f.cache, JSON.stringify(data));
    const r = f.run('--android-autolinking', f.cache);
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /missing its C\+\+ provider/);
  });
}
test('adding C++ observation never bypasses the existing Fabric input descriptor guard', async (t) => {
  const f = await fixture(t),
    data = JSON.parse(await readFile(f.cache, 'utf8'));
  data.dependencies['@altroo/mui-native-host'].platforms.android.componentDescriptors = [];
  await writeFile(f.cache, JSON.stringify(data));
  const r = f.run('--android-autolinking', f.cache);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /missing its Fabric descriptor/);
});
for (const args of [['--native-root'], ['--native-root', '--root'], ['--android-autolinking']]) {
  test('missing command path fails closed ' + args.join(' '), async (t) => {
    const f = await fixture(t),
      r = f.run(...args);
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /requires a path/);
  });
}

// The native host-element predicate depends on these trait/boundary contracts.
for (const path of [
  'Libraries/Components/View/View.js',
  'Libraries/Text/TextAncestorContext.js',
  'ReactCommon/react/renderer/components/view/ViewShadowNode.cpp',
  'ReactCommon/react/renderer/components/view/ViewShadowNode.h',
  'ReactCommon/react/renderer/components/view/platform/cxx/react/renderer/components/view/HostPlatformViewTraitsInitializer.h',
  'ReactCommon/react/renderer/components/view/platform/android/react/renderer/components/view/HostPlatformViewTraitsInitializer.h',
  'ReactCommon/react/renderer/core/ShadowNodeTraits.h',
  'ReactCommon/react/renderer/components/text/TextShadowNode.h',
  'ReactCommon/react/renderer/components/virtualview/VirtualViewShadowNode.h',
  'ReactCommon/react/renderer/components/root/RootShadowNode.h',
  'ReactCommon/react/renderer/components/modal/ModalHostViewShadowNode.h',
  'ReactCommon/react/renderer/components/inputaccessory/InputAccessoryShadowNode.h',
]) {
  test('changed host-element boundary source rejects before compilation: ' + path, async (t) => {
    const f = await fixture(t);
    await writeFile(
      join(f.nativeRoot, path),
      (await readFile(join(f.nativeRoot, path), 'utf8')) + '\n// changed host boundary\n',
    );
    const r = f.run();
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /Structural observation peer source changed/);
    assert.ok(r.stderr.includes(path));
  });
}
