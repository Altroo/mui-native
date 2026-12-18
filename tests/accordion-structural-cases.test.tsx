// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
import * as material from '@altroo/mui-native';
import * as system from '@altroo/mui-native-system';
import { componentRootStyle, createTheme, createNativeStyleCache } from '@altroo/mui-native-system';
import {
  prepareAccordionStructuralCases as compileAccordionStructuralCases,
  createAccordionStructuralPreparation,
} from '../packages/material/src/accordionStructuralRoot';
import {
  prepareNativeRootStyleProjection,
  refreshNativeRootPreparation,
} from '@altroo/mui-native-system/internal/prepared-style';
import { nativeStyleCacheRegistry } from '../packages/system/src/nativeStyleCache';
import * as preparedStyles from '../packages/system/src/sx';
import * as nativeCandidates from '../packages/material/src/cardContentCandidates';
const theme = createTheme();
const context = {
  classes: ['MuiAccordion-root'],
  width: 400,
  firstOfType: false,
  lastOfType: false,
  lastChild: false,
};
function compile(
  programme: Parameters<typeof compileAccordionStructuralCases>[0]['programme'],
  facts = context,
) {
  return compileAccordionStructuralCases({ theme, programme, context: facts, direction: 'ltr' });
}
test('Accordion case preparation is confined to the internal entry point', () => {
  expect(prepareNativeRootStyleProjection).toEqual(expect.any(Function));
  expect(system).not.toHaveProperty('prepareNativeRootStyleProjection');
  expect(material).not.toHaveProperty('prepareNativeRootStyleProjection');
});
test('retained Accordion CSS selects all structural combinations without callback replay', () => {
  const source = jest.fn(() => ({
    minHeight: 48,
    '&:first-of-type': { minHeight: 80, borderTopLeftRadius: 4 },
    '&:last-of-type': { minHeight: 100, borderBottomLeftRadius: 4 },
    '&:last-child': { opacity: 0.6 },
  }));
  const prepared = componentRootStyle(theme, 'MuiAccordion', {}, source, undefined, context, true);
  expect(source).toHaveBeenCalledTimes(1);
  const cases = compile(prepared.programme);
  expect(source).toHaveBeenCalledTimes(1);
  expect(cases.map((value) => value.minHeight)).toEqual([48, 48, 80, 80, 100, 100, 100, 100]);
  expect(cases[0].borderTopLeftRadius).toBeUndefined();
  expect(cases[2].borderTopLeftRadius).toBe(4);
  expect(cases[4].borderBottomLeftRadius).toBe(4);
  expect(cases[7]).toMatchObject({
    borderTopLeftRadius: 4,
    borderBottomLeftRadius: 4,
    opacity: 0.6,
  });
});
test.each([false, true])(
  'structural cases reuse the ordinary cascade with first and last facts set to %s',
  (ordinary) => {
    const prepared = componentRootStyle(
      theme,
      '',
      {},
      {
        minHeight: 48,
        '&:first-of-type': { minHeight: 64 },
        '&:first-of-type:last-child': { minHeight: 80 },
      },
      undefined,
      context,
      true,
    );
    const project = preparedStyles.prepareNativeRootStyleProjection;
    const prepare = jest
      .spyOn(preparedStyles, 'prepareNativeRootStyleProjection')
      .mockImplementation((...args) => {
        const projection = project(...args);
        jest.spyOn(projection, 'resolve');
        return projection;
      });
    try {
      const cases = compile(prepared.programme, {
        ...context,
        firstOfType: ordinary,
        lastChild: ordinary,
      });
      expect(cases.map((value) => value.minHeight)).toEqual([48, 48, 64, 80, 48, 48, 64, 80]);
      expect(prepare).toHaveBeenCalledTimes(1);
      // The ordinary result and two different branches cover all eight cases.
      expect(prepare.mock.results[0]!.value.resolve).toHaveBeenCalledTimes(2);
    } finally {
      prepare.mockRestore();
    }
  },
);
test('a new stylesheet revision invalidates ordinary selector facts', () => {
  const cache = createNativeStyleCache({ key: 'ordinary-root-facts' });
  try {
    nativeStyleCacheRegistry.commit([{ cache, css: 'padding:1px;', hasRules: true }]);
    const source = componentRootStyle(
      theme,
      '',
      {},
      { '&:first-of-type': { opacity: 0.3 } },
      undefined,
      { ...context, styleCache: cache },
      true,
    );
    const projection = prepareNativeRootStyleProjection(theme, source.programme, {
      ...context,
      styleCache: cache,
    });
    expect(projection.ordinaryFacts).toEqual({ firstOfType: false });
    cache.reset();
    expect(projection.ordinaryFacts).toBeUndefined();
  } finally {
    cache.dispose();
  }
});
test('case evaluation drops an ordinary match if the cache changes between cases', () => {
  const cache = createNativeStyleCache({ key: 'ordinary-case-revision' });
  const project = prepareNativeRootStyleProjection;
  const prepare = jest
    .spyOn(preparedStyles, 'prepareNativeRootStyleProjection')
    .mockImplementation((...args) => {
      const projection = project(...args);
      const resolve = projection.resolve;
      jest.spyOn(projection, 'resolve').mockImplementationOnce((facts) => {
        const result = resolve(facts);
        cache.reset();
        return result;
      });
      return projection;
    });
  try {
    nativeStyleCacheRegistry.commit([{ cache, css: 'padding:1px;', hasRules: true }]);
    const source = componentRootStyle(
      theme,
      '',
      {},
      { minHeight: 48, '&:last-child': { minHeight: 80 } },
      undefined,
      { ...context, styleCache: cache },
      true,
    );
    const cases = compile(source.programme, { ...context, lastChild: true });
    expect(cases.map((value) => value.minHeight)).toEqual([48, 80, 48, 80, 48, 80, 48, 80]);
    expect(prepare.mock.results[0]!.value.resolve).toHaveBeenCalledTimes(2);
  } finally {
    prepare.mockRestore();
    cache.dispose();
  }
});
test('projected root facts leave retained ancestor selectors unchanged', () => {
  const parent = componentRootStyle(
    theme,
    '',
    {},
    { '&:first-of-type .MuiAccordion-root': { paddingTop: '11px' } },
    undefined,
    { firstOfType: true },
  );
  const child = componentRootStyle(
    theme,
    '',
    {},
    { '&:first-of-type': { minHeight: 80 } },
    undefined,
    {
      ...context,
      ancestors: [
        {
          theme,
          name: '',
          props: {},
          prepared: parent.prepared,
          context: {
            firstOfType: true,
            descendantClasses: context.classes,
            descendantPath: [{ classes: context.classes }],
          },
        },
      ],
    },
    true,
  );
  const cases = compile(child.programme);
  expect(cases.map((value) => value.paddingTop)).toEqual(Array(8).fill(11));
  expect(cases.map((value) => value.minHeight)).toEqual([
    undefined,
    undefined,
    80,
    80,
    undefined,
    undefined,
    80,
    80,
  ]);
});
test('genuine native shorthand wins in every case and getters are captured once', () => {
  const prepared = componentRootStyle(
    theme,
    '',
    {},
    {
      '&:first-of-type': { minHeight: 80, borderTopLeftRadius: 4 },
      '&:last-of-type': { minHeight: 100, borderBottomLeftRadius: 4 },
    },
    undefined,
    context,
    true,
  );
  let reads = 0;
  const inline = {
    get minHeight() {
      reads++;
      return 90;
    },
    borderRadius: 7,
  };
  const cases = compile([prepared.programme, inline]);
  expect(reads).toBe(1);
  for (const value of cases) {
    expect(value.minHeight).toBe(90);
    expect(value.borderTopLeftRadius ?? value.borderRadius).toBe(7);
    expect(value.borderBottomLeftRadius ?? value.borderRadius).toBe(7);
  }
});
test('View programmes omit text fields while guarding conditional inherited text', () => {
  const ordinary = componentRootStyle(
    theme,
    '',
    {},
    { color: 'red', minHeight: 48 },
    undefined,
    context,
    true,
  );
  for (const value of compile(ordinary.programme)) expect(value).not.toHaveProperty('color');
  const conditional = componentRootStyle(
    theme,
    '',
    {},
    { '&:first-of-type': { color: 'red' } },
    undefined,
    context,
    true,
  );
  expect(new Set(compile(conditional.programme).map((value) => JSON.stringify(value))).size).toBe(
    1,
  );
});
test('a conditional direction cannot be hidden by equal physical heights', () => {
  const prepared = componentRootStyle(
    theme,
    '',
    {},
    { '&:first-of-type': { direction: 'rtl', minHeight: 48 } },
    undefined,
    context,
    true,
  );
  expect(compile(prepared.programme).every((value) => value.direction !== 'rtl')).toBe(true);
});

test('cache projection snapshots genuine inline getters once and reuses its epoch result', () => {
  const cache = createNativeStyleCache({ key: 'case-projection-getter' });
  const snapshot = jest.spyOn(nativeCandidates, 'snapshotNativeStyleProgramme');
  try {
    nativeStyleCacheRegistry.commit([{ cache, css: 'padding:1px;', hasRules: true }]);
    let reads = 0;
    const preparation = createAccordionStructuralPreparation({
      theme,
      context,
      direction: 'ltr',
      programme: {
        get opacity() {
          reads++;
          return 0.3;
        },
      },
    });
    expect(reads).toBe(1);
    expect(snapshot).toHaveBeenCalledTimes(1);
    cache.reset();
    const refreshed = refreshNativeRootPreparation(preparation);
    expect(refreshed).not.toBe(preparation);
    expect(refreshed.every((value) => value.opacity === 0.3)).toBe(true);
    expect(refreshNativeRootPreparation(preparation)).toBe(refreshed);
    expect(reads).toBe(1);
    expect(snapshot).toHaveBeenCalledTimes(1);
  } finally {
    snapshot.mockRestore();
    cache.dispose();
  }
});

test('conditional inherited color preserves independent native corners and geometry', () => {
  const source = jest.fn(() => ({
    minHeight: 48,
    '&:first-of-type': { color: 'red', minHeight: 80, borderTopLeftRadius: 4 },
    '&:last-of-type': { minHeight: 100, borderBottomLeftRadius: 4 },
  }));
  const prepared = componentRootStyle(theme, 'MuiAccordion', {}, source, undefined, context, true);
  const cases = compile(prepared.programme);
  expect(cases.map((value) => value.minHeight)).toEqual([48, 48, 80, 80, 100, 100, 100, 100]);
  expect(cases[2].borderTopLeftRadius).toBe(4);
  expect(cases[4].borderBottomLeftRadius).toBe(4);
  expect(cases.every((value) => !Object.hasOwn(value, 'color'))).toBe(true);
  expect(source).toHaveBeenCalledTimes(1);
});
