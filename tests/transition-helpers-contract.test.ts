// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
import * as helpers from '../packages/system/src/transitions';
import * as deepTransitions from '../packages/material/src/styles/createTransitions';
import * as deepMotion from '../packages/material/src/styles/createMotion';
import * as materialStyles from '../packages/material/src/styles';
import { configureDiagnostics } from '../packages/system/src/diagnostics';
import { compileNativeLinearEasing } from '../packages/system/src/nativeCssTransitions';
import {
  nativeMatchingPropertyTiming,
  nativePropertyTiming,
} from '../packages/material/src/nativeTransitionTiming';
import reference from './fixtures/mui-transition-helpers-9.5.0.json';
const observe = require('../scripts/reference/transition-helper-cases.cjs') as (
  helpers: typeof import('../packages/system/src/transitions'),
  mode: string,
) => unknown;
test.each(['development', 'production'] as const)(
  'timing helper boundaries match pinned MUI in %s',
  (mode) => {
    expect(observe(helpers, mode)).toEqual(reference.cases[mode]);
  },
);
test('deep/root helpers share identity and expose the original actual runtime exports', () => {
  expect(deepTransitions.default).toBe(helpers.createTransitions);
  expect(deepTransitions.createTransitions).toBe(helpers.createTransitions);
  expect(materialStyles.createTransitions).toBe(helpers.createTransitions);
  expect(deepMotion.default).toBe(helpers.createMotion);
  expect(deepMotion.createMotion).toBe(helpers.createMotion);
  expect(deepTransitions.duration).toBe(helpers.duration);
  expect(deepTransitions.easing).toBe(helpers.easing);
  expect(Object.keys(deepTransitions)).toEqual(expect.arrayContaining(reference.transitionExports));
  expect(Object.keys(deepMotion)).toEqual(expect.arrayContaining(reference.motionExports));
  expect('create' in deepTransitions).toBe(false);
  expect('getAutoHeightDuration' in deepTransitions).toBe(false);
});

test.each([
  'steps(0)',
  'steps(1, jump-none)',
  'steps(garbage)',
  'steps(4  ,  )',
  'steps(4  jump-start)',
  'linear(0)',
  'linear(0, 50% 1 80%)',
  'linear(0, 1e309)',
  'linear(0, 1.)',
])('invalid %s clauses use the complete caller timing fallback', (easing) => {
  const fallback = { duration: 150, delay: 20, easing: 'linear' };
  const diagnostic = jest.fn();
  const restore = configureDiagnostics(diagnostic);
  try {
    expect(
      nativeMatchingPropertyTiming(
        'margin 9000ms ' + easing + ' 640ms',
        () => fallback,
        'margin-top',
      ),
    ).toBe(fallback);
    expect(nativePropertyTiming('opacity 9000ms ' + easing + ' 640ms', fallback, 'opacity')).toBe(
      fallback,
    );
    expect(diagnostic).toHaveBeenCalledTimes(2);
  } finally {
    restore();
  }
});

test.each([
  ['linear(0, 0.2, 0.55, 1)', 1 / 3, 0.2],
  ['linear(0, 0.1 50%, 0.9 50%, 1)', 0.5, 0.9],
  ['linear(0 20%, 0.5 10%, 1 120%)', 0.2, 0.5],
  ['linear(0 20%, 0.5 10%, 1 120%)', 0.7, 0.75],
  ['linear(0, 42% 74% 0.35, 1)', 0.5, 0.35],
  ['linear(0 25%, 1 75%)', 0, -0.5],
  ['linear(0 25%, 1 75%)', 1, 1.5],
  ['linear(0 0%, 1e-310 1e-307%)', 0.5, 0.05],
  ['linear(1e308 0%, -1e308 90%)', 0.99, -1.2e308],
] as const)('%s maps progress %s to %s', (curve, progress, target) => {
  const output = compileNativeLinearEasing(curve)!(progress);
  expect(Number.isFinite(output)).toBe(true);
  expect(output / Math.max(1, Math.abs(target))).toBeCloseTo(
    target / Math.max(1, Math.abs(target)),
    10,
  );
});

test('shared native callers keep their timing fallback for easing that can stop short', () => {
  const fallback = { duration: 150, delay: 20, easing: 'linear' };
  const easing = 'linear(0, 0.5)';
  const diagnostic = jest.fn();
  const restore = configureDiagnostics(diagnostic);
  try {
    expect(nativePropertyTiming(`opacity 64ms ${easing}`, fallback, 'opacity')).toBe(fallback);
    expect(
      nativeMatchingPropertyTiming(`margin 64ms ${easing}`, () => fallback, 'margin-top'),
    ).toEqual({ duration: 64, delay: 0, easing });
    expect(diagnostic).toHaveBeenCalledTimes(1);
  } finally {
    restore();
  }
});
