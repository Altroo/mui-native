// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
import { I18nManager, Platform } from 'react-native';
import {
  componentRootStyle,
  createNativeStyleCache,
  createNativeStyledStyle,
  createTheme,
  resolveSx,
} from '../packages/system/src';

import { prepareNativeRootStyleProjection } from '../packages/system/src/internal/prepared-style';

const theme = createTheme();
const recipe = {
  '& .Mid': {
    '&.B .Leaf': { color: 'red' },
    '&.A .Leaf': { color: 'blue' },
  },
};

// Both equal-specificity rules match. Original MUI emits B/red before A/blue;
// the order of the matching native ancestors must not reverse that cascade.
test.each([
  {
    name: 'A then B',
    ancestors: [
      ['Mid', 'A'],
      ['Mid', 'B'],
    ],
  },
  {
    name: 'B then A',
    ancestors: [
      ['Mid', 'B'],
      ['Mid', 'A'],
    ],
  },
  {
    name: 'A then B then A',
    ancestors: [
      ['Mid', 'A'],
      ['Mid', 'B'],
      ['Mid', 'A'],
    ],
  },
])('nested rules retain source order across matching ancestors: $name', ({ ancestors }) => {
  expect(
    resolveSx(recipe, theme, {
      descendantOnly: true,
      descendantPath: [...ancestors.map((classes) => ({ classes })), { classes: ['Leaf'] }],
    }).color,
  ).toBe('blue');
});

test('reversing authored declaration order reverses an equal-specificity winner', () => {
  expect(
    resolveSx(
      { '& .Mid': { '&.A .Leaf': { color: 'blue' }, '&.B .Leaf': { color: 'red' } } },
      theme,
      {
        descendantOnly: true,
        descendantPath: [
          { classes: ['Mid', 'B'] },
          { classes: ['Mid', 'A'] },
          { classes: ['Leaf'] },
        ],
      },
    ).color,
  ).toBe('red');
});

test('the greatest matching selector-list specificity wins once across paths', () => {
  expect(
    resolveSx(
      {
        '& .Mid': {
          '&.A.X .Leaf, &.B .Leaf': { color: 'red' },
          '&.B .Leaf': { color: 'blue' },
        },
      },
      theme,
      {
        descendantOnly: true,
        descendantPath: [
          { classes: ['Mid', 'A', 'X'] },
          { classes: ['Mid', 'B'] },
          { classes: ['Leaf'] },
        ],
      },
    ).color,
  ).toBe('red');
});

test('prepared source-order resolution retains callbacks, getters and authored native layers', () => {
  let reads = 0;
  const callback = jest.fn(() => ({
    '& .Mid': {
      '&.B .Leaf': { color: 'red' },
      '&.A .Leaf': Object.defineProperty({}, 'color', {
        enumerable: true,
        get() {
          reads += 1;
          return 'blue';
        },
      }),
    },
  }));
  const programme = createNativeStyledStyle(
    theme,
    '',
    {},
    undefined,
    { baseStyle: callback },
    undefined,
  );
  const initial = componentRootStyle(theme, '', {}, undefined, programme);
  const changed = componentRootStyle(
    theme,
    '',
    {},
    undefined,
    { color: 'green' },
    {
      classes: ['Leaf'],
      ancestors: [
        {
          theme,
          name: '',
          props: {},
          prepared: initial.prepared,
          context: {
            descendantOnly: true,
            descendantPath: [
              { classes: ['Mid', 'A'] },
              { classes: ['Mid', 'B'] },
              { classes: ['Leaf'] },
            ],
          },
        },
      ],
    },
  );
  expect(changed.computed.color).toBe('blue');
  expect(changed.authored).toEqual([{ color: 'green' }]);
  expect(callback).toHaveBeenCalledTimes(1);
  expect(reads).toBe(1);
});

test('root projection preserves selector-list specificity, source order and lazy root facts', () => {
  const context = { classes: ['Mui-active'], width: 700, lastChild: false };
  const source = componentRootStyle(
    theme,
    '',
    {},
    {
      opacity: 0.2,
      '&.Mui-active:first-of-type, &.Mui-active': {
        opacity: 0.7,
        '@media (min-width:600px)': { opacity: 0.85 },
      },
      '&.Mui-active': { opacity: 0.5 },
      '&:last-child::before': { opacity: 0 },
    },
    undefined,
    context,
    true,
  );
  const firstOfType = jest.fn(() => true);
  Object.defineProperty(context, 'firstOfType', { get: firstOfType });
  const projection = prepareNativeRootStyleProjection(theme, source.programme, context);
  expect(firstOfType).toHaveBeenCalledTimes(1);
  expect(projection.ordinary.opacity).toBe(0.85);
  expect(projection.ordinaryFacts).toEqual({ firstOfType: true, lastChild: false });
  expect(
    projection.resolve({ firstOfType: false, lastChild: true, lastOfType: false }).opacity,
  ).toBe(0.5);
  expect(
    projection.resolve({ firstOfType: true, lastChild: true, lastOfType: false }).opacity,
  ).toBe(0.85);
});

test('a retained descendant resolves inherited direction for the same local selector facts', () => {
  const context = {
    firstOfType: false,
    parentDirection: 'ltr',
    protectPhysicalGeometry: true,
  } as const;
  const declaration = jest.fn(() => ({
    paddingStart: '12px',
    paddingEnd: '5px',
    left: '4px',
    '&:first-of-type': { paddingLeft: '19px', borderLeftWidth: '3px', borderLeftColor: 'red' },
    '&:last-of-type': { direction: 'ltr' },
  }));
  const source = componentRootStyle(theme, '', {}, declaration, undefined, context, true);
  const projection = prepareNativeRootStyleProjection(theme, source.programme, context);
  const first = { firstOfType: true, lastOfType: false, lastChild: false };
  expect(projection.resolve(first, 'ltr')).toMatchObject({
    direction: 'ltr',
    paddingLeft: 19,
    paddingRight: 5,
    left: 4,
    borderLeftWidth: 3,
  });
  expect(projection.resolve(first, 'rtl')).toMatchObject({
    direction: 'rtl',
    paddingLeft: 19,
    paddingRight: 12,
    left: 4,
    borderLeftWidth: 3,
  });
  expect(projection.resolve({ ...first, lastOfType: true }, 'rtl')).toMatchObject({
    direction: 'ltr',
    paddingLeft: 19,
    paddingRight: 5,
  });
  expect(projection.ordinary).toMatchObject({ direction: 'ltr', paddingLeft: 12, paddingRight: 5 });
  expect(declaration).toHaveBeenCalledTimes(1);
});

test.each([undefined, null, 'inherit', 'ltr'] as const)(
  'parent direction projection respects the native direction declaration %p',
  (direction) => {
    const context = {
      parentDirection: 'ltr',
      logicalInsets: { parentDirection: 'ltr' },
      protectPhysicalGeometry: true,
    } as const;
    const input = {
      direction: 'rtl',
      paddingStart: '12px',
      paddingEnd: '5px',
      textAlign: 'start',
    } as const;
    const native = { direction } as Parameters<typeof componentRootStyle>[4];
    const source = componentRootStyle(theme, '', {}, input, native, context, true);
    const projection = prepareNativeRootStyleProjection(theme, source.programme, context);
    const facts = { firstOfType: false, lastOfType: false, lastChild: false };
    expect(projection.resolve(facts, 'rtl')).toMatchObject(
      direction === 'ltr'
        ? { direction: 'ltr', paddingLeft: 12, paddingRight: 5, textAlign: 'left' }
        : { direction: 'rtl', paddingLeft: 5, paddingRight: 12, textAlign: 'right' },
    );
    expect(projection.resolve(facts, 'ltr')).toMatchObject({
      direction: 'ltr',
      paddingLeft: 12,
      paddingRight: 5,
      textAlign: 'left',
    });
  },
);

test.each([
  { platform: 'ios', globalRtl: true },
  { platform: 'android', globalRtl: true },
  { platform: 'android', globalRtl: false },
] as const)(
  'direction projection protects paint on $platform with global RTL=$globalRtl',
  ({ platform, globalRtl }) => {
    const platformMock = jest.replaceProperty(Platform, 'OS', platform);
    const rtlMock = jest.replaceProperty(I18nManager, 'isRTL', globalRtl);
    const swapMock = jest.replaceProperty(I18nManager, 'doLeftAndRightSwapInRTL', true);
    try {
      const context = { parentDirection: 'ltr', protectPhysicalGeometry: true } as const;
      const input = { paddingStart: '12px', paddingEnd: '5px', borderLeftWidth: '3px' };
      const source = componentRootStyle(theme, '', {}, input, undefined, context, true);
      const projection = prepareNativeRootStyleProjection(theme, source.programme, context);
      const facts = { firstOfType: false, lastOfType: false, lastChild: false };
      const rtl = projection.resolve(facts, 'rtl');
      const ltr = projection.resolve(facts, 'ltr');
      expect(rtl).not.toHaveProperty('borderLeftWidth');
      expect(rtl.borderEndWidth).toBe(3);
      if (globalRtl) {
        expect(ltr).toMatchObject({ paddingStart: 12, paddingEnd: 5, borderStartWidth: 3 });
        expect(rtl).toMatchObject({ paddingStart: 12, paddingEnd: 5 });
      } else {
        expect(ltr).toMatchObject({ paddingLeft: 12, paddingRight: 5, borderStartWidth: 3 });
        expect(rtl).toMatchObject({ paddingLeft: 5, paddingRight: 12 });
      }
    } finally {
      swapMock.restore();
      rtlMock.restore();
      platformMock.restore();
    }
  },
);

test('an empty root projection still validates its stylesheet cache', () => {
  const styleCache = createNativeStyleCache({ key: 'empty-root-projection' });
  const projection = prepareNativeRootStyleProjection(theme, undefined, { styleCache });
  styleCache.dispose();
  expect(() =>
    projection.resolve({ firstOfType: false, lastChild: false, lastOfType: false }),
  ).toThrow(/disposed/i);
});
