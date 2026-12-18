// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
import {
  componentRootStyle,
  createTheme,
  type StyleContext,
  type NativeStyleTarget,
} from '@altroo/mui-native-system';
import { accordionBeforeCases } from '../packages/material/src/accordionBeforeStyles';
import type { NativeButtonGroupRule } from '../packages/material/src/buttonGroupContext';
import * as preparedStyles from '../packages/system/src/sx';
const theme = createTheme();
const marker = 'owned-panel';
function rule(
  prepared: ReturnType<typeof componentRootStyle>['prepared'],
  selector: NativeStyleTarget,
): NativeButtonGroupRule {
  return {
    selector,
    prepared,
    cascade(classes, path) {
      return {
        theme,
        name: '',
        props: {},
        prepared,
        context: {
          ...selector,
          descendantOnly: true,
          descendantClasses: classes,
          descendantPath: path,
        },
      };
    },
  };
}
function prepare(source: Parameters<typeof componentRootStyle>[3], context: StyleContext) {
  return componentRootStyle(theme, '', {}, source, undefined, context, true).prepared;
}
test('parent facts rebind retained root predicates without replaying caller CSS', () => {
  const source = jest.fn(() => ({
    '&::before': { height: '1px', opacity: 1 },
    '&:first-of-type::before': { display: 'none' },
    '&:last-of-type::before': { height: 3 },
    '&:last-child::before': { opacity: 0.4 },
  }));
  const selector = { classes: [marker], firstOfType: false, lastOfType: false, lastChild: false };
  const cases = accordionBeforeCases(
    theme,
    [rule(prepare(source, selector), selector)],
    {},
    marker,
  );
  expect(cases.map((value) => value.display)).toEqual([
    undefined,
    undefined,
    'none',
    'none',
    undefined,
    undefined,
    'none',
    'none',
  ]);
  expect(cases.map((value) => value.height)).toEqual([1, 1, 1, 1, 3, 3, 3, 3]);
  expect(cases.map((value) => value.opacity)).toEqual([1, 0.4, 1, 0.4, 1, 0.4, 1, 0.4]);
  expect(source).toHaveBeenCalledTimes(1);
});
test('outer ancestors retain their own facts while paths through the panel are projected', () => {
  const outer = { classes: ['outer'], firstOfType: false };
  const panel = { classes: [marker, 'MuiAccordion-root'], firstOfType: false, lastOfType: false };
  const outerStyle = prepare(
    {
      '&:first-of-type': { '& .MuiAccordion-root': { '&::before': { top: 20 } } },
      '& .MuiAccordion-root': { '&:first-of-type::before': { height: 7 } },
    },
    outer,
  );
  const panelStyle = prepare({ '&::before': { height: '1px', top: -1 } }, panel);
  const cases = accordionBeforeCases(
    theme,
    [rule(outerStyle, outer), rule(panelStyle, panel)],
    {},
    marker,
  );
  expect(cases.map((value) => value.top)).toEqual(Array(8).fill(-1));
  expect(cases.map((value) => value.height)).toEqual([1, 1, 7, 7, 1, 1, 7, 7]);
});

test('retained outer sheets do not acquire the panel structural facts', () => {
  const outer = { classes: ['outer'], firstOfType: false };
  const panel = { classes: [marker, 'MuiAccordion-root'], firstOfType: false };
  const outerPrepared = prepare(
    {
      '&:first-of-type': {
        '& .MuiAccordion-root': { '&::before': { top: 20 } },
      },
    },
    outer,
  );
  const prepared = componentRootStyle(
    theme,
    '',
    {},
    { '&::before': { top: -1, height: '1px' } },
    undefined,
    {
      ...panel,
      ancestors: [rule(outerPrepared, outer).cascade(panel.classes, [panel])],
    },
    true,
  ).prepared;
  const cases = accordionBeforeCases(theme, [rule(prepared, panel)], {}, marker);
  expect(cases.map((value) => value.top)).toEqual(Array(8).fill(-1));
});

test('sixteen parent cases replace a captured stale peer state without replaying CSS', () => {
  const source = jest.fn(() => ({
    '&::before': { height: '4px', opacity: 1 },
    '&:first-of-type::before': { display: 'none' },
    '&.Mui-expanded.Mui-nativePreviousExpanded.Mui-nativePreviousExpanded::before': {
      display: 'none',
    },
  }));
  const selector = {
    classes: [marker, 'MuiAccordion-root', 'Mui-expanded'],
    states: ['nativePreviousExpanded'],
  };
  const prepared = prepare(source, selector);
  const evaluate = jest.spyOn(preparedStyles, 'componentStyle');
  try {
    const cases = accordionBeforeCases(theme, [rule(prepared, selector)], {}, marker, true);
    expect(cases).toHaveLength(16);
    expect(cases.slice(0, 8).map((value) => value.display)).toEqual([
      undefined,
      undefined,
      'none',
      'none',
      undefined,
      undefined,
      'none',
      'none',
    ]);
    expect(cases.slice(8).map((value) => value.display)).toEqual(Array(8).fill('none'));
    expect(source).toHaveBeenCalledTimes(1);
    expect(evaluate).toHaveBeenCalledTimes(4);
  } finally {
    evaluate.mockRestore();
  }
});

test('peer projection leaves an outer ancestor state intact', () => {
  const outer = { classes: ['outer', 'Mui-nativePreviousExpanded'] };
  const panel = { classes: [marker, 'MuiAccordion-root'], states: ['nativePreviousExpanded'] };
  const outerStyle = prepare(
    { '&.Mui-nativePreviousExpanded': { '& .MuiAccordion-root': { '&::before': { height: 9 } } } },
    outer,
  );
  const innerStyle = prepare(
    {
      '&::before': { height: 1, opacity: 1 },
      '&.Mui-nativePreviousExpanded::before': { opacity: 0.25 },
    },
    panel,
  );
  const cases = accordionBeforeCases(
    theme,
    [rule(outerStyle, outer), rule(innerStyle, panel)],
    {},
    marker,
    true,
  );
  expect(cases).toHaveLength(16);
  expect(cases.every((value) => value.height === 9)).toBe(true);
  expect(cases.slice(0, 8).map((value) => value.opacity)).toEqual(Array(8).fill(1));
  expect(cases.slice(8).map((value) => value.opacity)).toEqual(Array(8).fill(0.25));
});

test('Accordion separator evaluates only the two distinct native paint cases', () => {
  const source = jest.fn(() => ({
    '&::before': { height: '1px' },
    '&:first-of-type::before': { height: 3 },
  }));
  const selector = { classes: [marker, 'MuiAccordion-root'] };
  const prepared = prepare(source, selector);
  const evaluate = jest.spyOn(preparedStyles, 'componentStyle');
  try {
    const cases = accordionBeforeCases(theme, [rule(prepared, selector)], {}, marker, true);
    expect(cases.map(({ height }) => height)).toEqual([
      1, 1, 3, 3, 1, 1, 3, 3, 1, 1, 3, 3, 1, 1, 3, 3,
    ]);
    expect(source).toHaveBeenCalledTimes(1);
    expect(evaluate).toHaveBeenCalledTimes(2);
  } finally {
    evaluate.mockRestore();
  }
});

test('separator projection preserves evaluations for an unprepared ancestor', () => {
  const selector = { classes: [marker, 'MuiAccordion-root'] };
  const source = jest.fn(() => ({
    '&::before': { height: '1px' },
    '&.Mui-nativePreviousExpanded:first-of-type::before': { height: 3 },
  }));
  const ancestor: NativeButtonGroupRule = {
    selector,
    cascade(classes, path) {
      return {
        theme,
        name: '',
        props: {},
        sx: source,
        context: {
          ...selector,
          descendantOnly: true,
          descendantClasses: classes,
          descendantPath: path,
        },
      };
    },
  };
  const cases = accordionBeforeCases(theme, [ancestor], {}, marker, true);
  expect(cases.map(({ height }) => height)).toEqual([
    1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 3, 3, 1, 1, 3, 3,
  ]);
  expect(source).toHaveBeenCalledTimes(16);
});

test('separator paint keeps repeated root specificity with a native positional fact', () => {
  const selector = { classes: [marker, 'MuiAccordion-root'] };
  const prepared = prepare(
    {
      '&::before': { opacity: 1 },
      '&&:first-of-type::before': { opacity: 0.2 },
      '&:first-of-type::before': { opacity: 0.8 },
    },
    selector,
  );
  const cases = accordionBeforeCases(theme, [rule(prepared, selector)], {}, marker, true);
  expect(cases.map(({ opacity }) => opacity)).toEqual([
    1, 1, 0.2, 0.2, 1, 1, 0.2, 0.2, 1, 1, 0.2, 0.2, 1, 1, 0.2, 0.2,
  ]);
});
