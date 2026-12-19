// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
import { processColor, type TextStyle } from 'react-native';

type NativeField = 'native';
export type NativeShadowPaint = readonly [
  color: number | null | NativeField,
  offset: readonly [number, number] | null | NativeField,
  radius: number | null | NativeField,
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
): NativeShadowPaint {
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
