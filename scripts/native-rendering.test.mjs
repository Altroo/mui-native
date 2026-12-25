// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access, cp, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import Module from 'node:module';
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
test('Portal native adaptation retains its locked source and license provenance', async () => {
  const record = JSON.parse(await readFile('upstream/native-rendering.json', 'utf8'));
  const manifest = JSON.parse(await readFile('node_modules/react-native/package.json', 'utf8'));
  assert.equal(manifest.name, record.package.name);
  assert.equal(manifest.version, record.reviewedPeer.version);
  const changes = record.reviewedPeer.changedSourceFiles;
  for (const file of Object.keys(changes)) assert(Object.hasOwn(record.package.sourceFiles, file));
  assert.equal(manifest.license, 'MIT');
  assert.equal(
    digest(await readFile('node_modules/react-native/LICENSE')),
    record.package.licenseSha256,
  );
  assert.equal(
    digest(await readFile(`upstream/licenses/react-native-${record.package.version}.txt`)),
    record.package.licenseSha256,
  );
  const { forwardedViewPatch } = JSON.parse(
    await readFile('packages/native-host/structural-observation-baseline.json', 'utf8'),
  );
  for (const [file, hash] of Object.entries(record.package.sourceFiles)) {
    const installed = digest(await readFile('node_modules/react-native/' + file));
    if (file === forwardedViewPatch.file && installed === forwardedViewPatch.sha256) continue;
    assert.equal(installed, changes[file] ?? hash, file);
  }
  for (const file of record.localFiles) await access(file);
});

test('patched React Native View keeps its native terminal when forwarded styles change', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'mui-forwarded-view-'));
  const previousActEnvironment = globalThis.IS_REACT_ACT_ENVIRONMENT;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  try {
    const relative = 'Libraries/Components/View/View.js';
    const path = join(directory, relative);
    await mkdir(dirname(path), { recursive: true });
    await cp('node_modules/react-native/' + relative, path);
    const patch = resolve('packages/native-host/patches/react-native-0.88.2-text-rendering.patch');
    const { forwardedViewPatch } = JSON.parse(
      await readFile('packages/native-host/structural-observation-baseline.json', 'utf8'),
    );
    if (digest(await readFile(path)) !== forwardedViewPatch.sha256)
      execFileSync('git', ['apply', `--include=${relative}`, patch], { cwd: directory });

    const require = Module.createRequire(import.meta.url);
    const React = require('react');
    const { act, create } = require('react-test-renderer');
    const { code } = require('@babel/core').transformSync(await readFile(path, 'utf8'), {
      filename: resolve('node_modules/react-native', relative),
      presets: ['module:@react-native/babel-preset'],
      babelrc: false,
      configFile: false,
    });
    const native = (props) => React.createElement('BareView', props);
    const bridge = (props) => React.createElement('BridgedView', props);
    const module = new Module(path);
    module.require = (request) => {
      if (request === './ViewNativeComponent') return native;
      if (request === '../../Text/TextAncestorContext') return React.createContext(false);
      return require(request);
    };
    module._compile(code, path);
    const View = module.exports.default;
    const element = (style, ref) =>
      React.createElement(View, { style, ref, id: 'native-id', 'aria-label': 'Label' });
    const style = { borderStartWidth: 3 };
    const register = Object.getOwnPropertyDescriptor(
      View,
      Symbol.for('altroo.mui-native.forwarded-view.v1'),
    ).value;
    register(style, bridge);
    const ref = React.createRef();
    const ordinaryRef = React.createRef();
    const extra = { borderStartWidth: 7 };
    const composed = [style, extra];
    register(style, bridge, ref, (value, owns) =>
      value === composed && owns(style) ? { inline: style, source: composed } : undefined,
    );
    const otherStyle = { borderStartWidth: 4 };
    let rejectedForeignLayer = false;
    const otherRef = React.createRef();
    register(otherStyle, bridge, otherRef, (value, owns) => {
      rejectedForeignLayer = !owns(style);
      return rejectedForeignLayer ? undefined : { inline: style, source: value };
    });
    let tree;
    let ordinary;
    try {
      await act(async () => {
        tree = create(element(style, ref), { createNodeMock: () => ({}) });
        ordinary = create(element([style, extra], ordinaryRef), { createNodeMock: () => ({}) });
      });
      const bridged = tree.root.findByType('BridgedView');
      assert.equal(bridged.props.altrooForwardedStyle, style);
      assert.equal(bridged.props.nativeID, 'native-id');
      assert.equal(bridged.props.accessibilityLabel, 'Label');
      const node = ref.current;
      const ordinaryNode = ordinaryRef.current;
      assert(node && ordinaryNode);
      assert.equal(ordinary.root.findByType('BareView').props.altrooForwardedStyle, undefined);

      await act(async () => {
        tree.update(element(composed, ref));
        ordinary.update(element(style, ordinaryRef));
      });
      assert.equal(ref.current, node);
      assert.equal(ordinaryRef.current, ordinaryNode);
      assert.equal(tree.root.findByType('BridgedView').props.altrooForwardedStyle, style);
      assert.equal(
        tree.root.findByType('BridgedView').props.altrooForwardedComposition.source,
        composed,
      );
      assert.equal(tree.root.findByType('BridgedView').props.style, composed);
      await act(async () => tree.update(element([extra], ref)));
      assert.equal(ref.current, node);
      assert.equal(tree.root.findByType('BridgedView').props.altrooForwardedComposition, undefined);
      assert.equal(ordinary.root.findByType('BareView').props.style, style);

      let foreign;
      try {
        await act(async () => {
          foreign = create(element(composed, otherRef), { createNodeMock: () => ({}) });
        });
        assert(rejectedForeignLayer);
        assert.equal(foreign.root.findByType('BareView').props.style, composed);
      } finally {
        await act(async () => foreign?.unmount());
      }

      const customArray = [style];
      Object.defineProperty(customArray, Symbol.iterator, {
        value() {
          throw new Error('Unrelated style iterator must not be used for host discovery');
        },
      });
      const customObject = new Proxy(
        { borderStartWidth: 5 },
        {
          getOwnPropertyDescriptor(target, key) {
            if (typeof key === 'symbol')
              throw new Error('Unrelated descriptor must not be inspected');
            return Reflect.getOwnPropertyDescriptor(target, key);
          },
        },
      );
      for (const unregistered of [customArray, customObject]) {
        let unrelated;
        try {
          await act(async () => {
            unrelated = create(element(unregistered, React.createRef()));
          });
          assert.equal(unrelated.root.findByType('BareView').props.style, unregistered);
        } finally {
          await act(async () => unrelated?.unmount());
        }
      }
    } finally {
      await act(async () => {
        tree?.unmount();
        ordinary?.unmount();
      });
    }
  } finally {
    if (previousActEnvironment === undefined) delete globalThis.IS_REACT_ACT_ENVIRONMENT;
    else globalThis.IS_REACT_ACT_ENVIRONMENT = previousActEnvironment;
    await rm(directory, { recursive: true, force: true });
  }
});

// QuartzCore is platform code. Linux CI skips this test; macOS checks execute
// the same native predicate compiled into the iOS host, without opening a device.
test(
  'UIKit observations accept native planar scale and reject unsafe transforms',
  {
    skip: process.platform !== 'darwin',
  },
  async () => {
    const directory = await mkdtemp(join(tmpdir(), 'mui-planar-transform-'));
    try {
      const binary = join(directory, 'planar-transform');
      execFileSync(
        'xcrun',
        [
          'clang++',
          '-std=c++20',
          '-Wall',
          '-Wextra',
          '-Werror',
          '-framework',
          'QuartzCore',
          '-framework',
          'Foundation',
          'tests/native/portal-planar-transform.mm',
          '-o',
          binary,
        ],
        { stdio: 'pipe' },
      );
      execFileSync(binary, [], { stdio: 'pipe' });
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  },
);

test('Android System font registration precedes all registered lazy view managers', async () => {
  const source = await readFile(
    'packages/native-host/android/src/main/java/com/altroo/muinativehost/AltrooMuiNativeHostPackage.kt',
    { encoding: 'utf8' },
  );
  const initializer = source.indexOf('  init {');
  const managers = source.indexOf('  override fun createViewManagers');
  assert(
    initializer >= 0 && initializer < managers,
    'Register fonts in the package constructor, before lazy view managers',
  );
  const bootstrap = source.slice(initializer, managers);
  assert.match(bootstrap, /ReactFontManager\.getInstance\(\)/);
  assert.match(
    bootstrap,
    /SystemFontRegistration\.ensure\(fontManager, \{ fontManager\.customFontFamilies \}\)/,
  );
  assert.match(
    bootstrap,
    /fontManager\.addCustomFont\(SystemFontRegistration\.FAMILY, Typeface\.DEFAULT\)/,
  );
  assert.doesNotMatch(source, /createNativeModules|getModule|NativeModule|TurboModule/);
  assert.deepEqual(
    [...source.matchAll(/\b(Altroo\w+Manager)\(\)/g)].map((match) => match[1]),
    [
      'AltrooMUITextInputManager',
      'AltrooMUIInteractiveViewManager',
      'AltrooMUINativePickerManager',
      'AltrooMUIPortalHostManager',
      'AltrooMUIPortalCanvasManager',
      'AltrooMUIStructuralViewManager',
      'AltrooMUITextColorMarkerManager',
    ],
  );
});

test('Android System registration is synchronous, idempotent, serializes library constructors and preserves app-owned families', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'mui-system-font-registration-'));
  try {
    execFileSync(
      'javac',
      [
        '--release',
        '17',
        '-Xlint:all',
        '-Werror',
        '-d',
        directory,
        'packages/native-host/android/src/main/java/com/altroo/muinativehost/SystemFontRegistration.java',
        'packages/native-host/android/src/test/java/com/altroo/muinativehost/SystemFontRegistrationTest.java',
      ],
      { stdio: 'pipe', timeout: 20000 },
    );
    const output = execFileSync(
      'java',
      ['-cp', directory, 'com.altroo.muinativehost.SystemFontRegistrationTest'],
      { encoding: 'utf8', timeout: 10000 },
    );
    assert.match(
      output,
      /System font registration JVM policy: \d+ assertions passed; no Android UI or Typeface emulation executed/,
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('the private Android font alias agrees across native registration and CSS normalization', async () => {
  const java = await readFile(
    'packages/native-host/android/src/main/java/com/altroo/muinativehost/SystemFontRegistration.java',
    { encoding: 'utf8' },
  );
  const css = await readFile('packages/system/src/nativeText.ts', { encoding: 'utf8' });
  const alias = java.match(/FAMILY = "([^"]+)"/)?.[1];
  assert(alias?.startsWith('__AltrooMUI'));
  assert.notEqual(alias, 'System');
  assert.equal(css.match(/const androidDefaultFontFamily = '([^']+)'/)?.[1], alias);
});

test('System pure context/helper imports remain independent of the native font bootstrap and renderer', async () => {
  const entries = [
    'packages/system/src/DefaultPropsProvider/index.ts',
    'packages/system/src/RtlProvider/index.tsx',
    'packages/system/src/createBreakpoints/index.ts',
  ];
  for (const entry of entries) {
    const { outputFiles, metafile } = await build({
      entryPoints: [entry],
      bundle: true,
      treeShaking: false,
      packages: 'external',
      platform: 'node',
      format: 'cjs',
      write: false,
      metafile: true,
      logLevel: 'silent',
    });
    for (const input of Object.values(metafile.inputs))
      for (const imported of input.imports)
        assert(
          !/^(?:react-native(?:\/|$)|@altroo\/mui-native(?:-host)?(?:\/|$))/.test(imported.path),
          entry + ' imported a renderer or Material: ' + imported.path,
        );
    const filename = join(process.cwd(), 'scripts', 'system-font-pure-import-check.cjs');
    const module = new Module(filename);
    module.filename = filename;
    module.paths = Module._nodeModulePaths(process.cwd());
    const load = Module._load;
    Module._load = function (request, parent, main) {
      assert(
        !/^(?:react-native(?:\/|$)|@altroo\/mui-native(?:-host)?(?:\/|$))/.test(request),
        'Pure System import initialized a renderer: ' + request,
      );
      return load.call(this, request, parent, main);
    };
    try {
      module._compile(outputFiles[0].text, filename);
      assert(Object.keys(module.exports).length > 0);
    } finally {
      Module._load = load;
    }
  }
});
