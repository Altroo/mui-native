// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
import { processColor, type ColorValue, type TextStyle } from 'react-native';
import {
  encodeNativeTextDecorationPaint,
  supportsNativeDistinctTextDecoration,
  supportsNativeStructuralTextDecoration,
  type NativeDecorationBinding,
  type NativeDecorationPaint,
  type NativeTextDecorationPair,
} from '@altroo/mui-native-host/internal/structural-root';
import { nativeColorSource } from './nativeColorSources';
import {
  nativeCssDecorationPlan,
  nativeCssDecorationValues,
  rebaseNativeCssDecorationPlan,
  type NativeCssDecoration,
  type NativeCssDecorationValues,
} from './textDecoration';

type DecorationState = Readonly<{
  foreground: string | number | undefined;
  decoration: NativeCssDecoration | undefined;
  values: NativeCssDecorationValues | undefined;
}>;

export type StructuralDecorationCases = Readonly<{
  key: string;
  signature: string;
  states: readonly DecorationState[];
  paints: readonly NativeDecorationPaint[];
}>;

export type ScopedDecoration = Readonly<{
  owner: string;
  source: StructuralDecorationCases;
}>;
const retained = new WeakMap<object, ScopedDecoration>();

export function decorateNativeText(
  decoration: NativeCssDecoration | undefined,
): NativeTextDecorationPair | undefined {
  if (!supportsNativeDistinctTextDecoration || !decoration?.additionalStroke) return;
  const { stroke, additionalStroke } = decoration;
  return stroke.textDecorationLine === 'underline'
    ? { underline: stroke, 'line-through': additionalStroke }
    : { underline: additionalStroke, 'line-through': stroke };
}

function scalar(color: ColorValue | undefined): color is string | number | undefined {
  return color == null || typeof color === 'string' || typeof color === 'number';
}

function makeState(
  foreground: ColorValue | undefined,
  decoration: NativeCssDecoration | undefined,
  values: NativeCssDecorationValues | undefined,
): DecorationState | undefined {
  if (
    !scalar(foreground) ||
    !scalar(decoration?.stroke.textDecorationColor) ||
    !scalar(decoration?.additionalStroke?.textDecorationColor) ||
    !scalar(values?.textDecorationColor)
  )
    return;
  return { foreground, decoration, values };
}

function decorationColorIdentity(color: ColorValue | undefined) {
  if (color == null) return null;
  if (color === 'currentColor') return color;
  if (typeof color !== 'string' && typeof color !== 'number') return;
  const processed = processColor(color);
  if (typeof processed === 'number' && Number.isInteger(processed)) return processed;
}

function finish(
  states: readonly DecorationState[],
  sourceKey?: string,
): StructuralDecorationCases | undefined {
  const paints = states.map(({ decoration }) => {
    if (decoration?.additionalStroke && !supportsNativeDistinctTextDecoration) return;
    return encodeNativeTextDecorationPaint(
      decoration?.stroke ?? { textDecorationLine: 'none' },
      decorateNativeText(decoration),
    );
  });
  if (!paints.every((paint) => paint != null)) return;
  // The native key is byte-bounded. Normalize authored color strings so even
  // valid CSS with multi-byte spacing has a bounded, canonical identity.
  const identities = states.map(({ values, foreground }, index) => {
    const color = decorationColorIdentity(values?.textDecorationColor);
    const inherited = decorationColorIdentity(foreground);
    if (color === undefined || inherited === undefined) return;
    return [
      inherited,
      values?.textDecorationLine,
      color,
      values?.textDecorationStyle,
      paints[index],
    ];
  });
  if (identities.some((identity) => identity === undefined)) return;
  const signature = JSON.stringify(identities);
  const key = sourceKey ?? signature;
  if (key.length > 4096) return;
  return { key, signature, states, paints };
}

function ownsNativeDecoration(style: TextStyle): boolean {
  return (
    Object.hasOwn(style, 'textDecorationLine') ||
    Object.hasOwn(style, 'textDecorationColor') ||
    Object.hasOwn(style, 'textDecorationStyle')
  );
}

export function prepareStructuralDecorationCases(
  cases: readonly { style: TextStyle; color: ColorValue | undefined }[],
  ordinary: { style: TextStyle; color: ColorValue | undefined },
  parent: object | undefined,
): StructuralDecorationCases | undefined {
  if (!supportsNativeStructuralTextDecoration || (parent && retained.has(parent))) return;
  let owned = false;
  const stateFor = ({ style, color }: (typeof cases)[number]) => {
    const plan = nativeCssDecorationPlan(style);
    if (plan) owned ||= Object.keys(plan.declarations).length > 0;
    else if (ownsNativeDecoration(style)) return;
    return makeState(
      color,
      plan?.decoration,
      plan ? plan.values : nativeCssDecorationValues(style),
    );
  };
  const base = stateFor(ordinary);
  const states = cases.map(stateFor);
  if (!owned || !base || !states.every((state) => state != null)) return;
  // Only decoration changes need a source. Foreground alone has its own channel.
  const signature = JSON.stringify([base.decoration, base.values]);
  if (states.every((state) => JSON.stringify([state.decoration, state.values]) === signature))
    return;
  return finish(states);
}

export function retainStructuralDecorationCases(
  scope: object,
  parent: object | undefined,
  flat: TextStyle,
  foreground: ColorValue | undefined,
  root?: ScopedDecoration,
) {
  if (root) {
    retained.set(scope, root);
    return;
  }
  const inherited = parent ? retained.get(parent) : undefined;
  if (!inherited) return;
  const plan = nativeCssDecorationPlan(flat);
  if (!plan && ownsNativeDecoration(flat)) return;
  const ownsColor = nativeColorSource(flat) === 'authored' && flat.color != null;
  // A passive scope keeps the existing paint packets when its computed
  // decoration values and foreground are already the same in every case.
  if (
    !ownsColor &&
    (!plan || Object.keys(plan.declarations).length === 0) &&
    inherited.source.states.every((state) => {
      const values = plan?.values;
      return (
        (state.foreground != null || foreground == null) &&
        (values === state.values ||
          (!!values &&
            !!state.values &&
            values.textDecorationLine === state.values.textDecorationLine &&
            values.textDecorationStyle === state.values.textDecorationStyle &&
            values.textDecorationColor === state.values.textDecorationColor))
      );
    })
  ) {
    retained.set(scope, inherited);
    return;
  }
  const states = inherited.source.states.map((state) => {
    const color = (ownsColor ? foreground : state.foreground) ?? foreground;
    const selected =
      plan && color != null
        ? rebaseNativeCssDecorationPlan(plan, state.decoration, state.values, color)
        : undefined;
    return makeState(color, selected?.decoration ?? state.decoration, selected?.values);
  });
  if (!states.every((state) => state != null)) return;
  const source = finish(states, inherited.source.key);
  if (source) retained.set(scope, { owner: inherited.owner, source });
}

export function nativeTextDecorationBinding(
  scope: object | undefined,
): NativeDecorationBinding | undefined {
  const value = scope ? retained.get(scope) : undefined;
  if (value) return { owner: value.owner, key: value.source.key, cases: value.source.paints };
}

export function equalNativeDecorationBindings(a: object, b: object): boolean {
  const left = retained.get(a);
  const right = retained.get(b);
  return (
    left === right ||
    (!!left &&
      !!right &&
      left.owner === right.owner &&
      left.source.key === right.source.key &&
      left.source.signature === right.source.signature)
  );
}
