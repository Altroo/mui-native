// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
import { processColor, type ColorValue, type TextStyle } from 'react-native';

type NativeField = 'native';
type FixedNativeShadowPaint = readonly [
  color: number | null | NativeField,
  offset: readonly [number, number] | null | NativeField,
  radius: number | null | NativeField,
];
export type NativeShadowPaint = readonly [
  color: FixedNativeShadowPaint[0] | 'currentColor',
  offset: FixedNativeShadowPaint[1],
  radius: FixedNativeShadowPaint[2],
];
export type NativeShadowBinding = Readonly<{
  owner: string;
  key: string;
  cases: readonly NativeShadowPaint[];
}>;

function finiteFloat(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(Math.fround(value));
}

export function encodeNativeTextShadowPaint(
  style: TextStyle,
  trustedOffset?: readonly [number, number],
): FixedNativeShadowPaint {
  const { textShadowColor, textShadowOffset, textShadowRadius } = style;
  const processed =
    typeof textShadowColor === 'string' || typeof textShadowColor === 'number'
      ? processColor(textShadowColor)
      : undefined;
  const color =
    textShadowColor == null
      ? null
      : typeof processed === 'number' && Number.isInteger(processed)
        ? processed
        : 'native';
  // RN retains ownership of an opaque native offset. Only a CSS offset
  // captured by the System evaluator may be replayed here.
  const offset =
    textShadowOffset == null
      ? null
      : trustedOffset && trustedOffset.every(finiteFloat)
        ? ([Math.fround(trustedOffset[0]), Math.fround(trustedOffset[1])] as const)
        : 'native';
  const radius =
    textShadowRadius == null
      ? null
      : finiteFloat(textShadowRadius) && textShadowRadius >= 0
        ? Math.fround(textShadowRadius)
        : 'native';
  return [color, offset, radius];
}

/** Resolve the expression against the effective Fabric Text foreground.
 * The preprocessed fallback handles a paragraph with no native foreground. */
export function currentColorShadowPaint(paint: NativeShadowPaint, fallback: number) {
  return [{ foreground: fallback }, paint[1], paint[2]] as const;
}

export function encodeShadowForegroundFallback(color: ColorValue | undefined) {
  if (typeof color !== 'number' && typeof color !== 'string') return;
  const processed = processColor(color);
  return typeof processed === 'number' && Number.isInteger(processed) ? processed : undefined;
}
