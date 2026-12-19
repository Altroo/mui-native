// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
import type { TextStyle } from 'react-native';
import {
  encodeNativeTextShadowPaint,
  supportsNativeStructuralTextShadow,
  supportsNativeCurrentColorShadow,
  type NativeShadowBinding,
  type NativeShadowPaint,
} from '@altroo/mui-native-host/internal/structural-root';
import { resolvedNativeCssTextShadowOffset } from './shadows';

export const nativeShadowKeys = [
  'textShadowColor',
  'textShadowOffset',
  'textShadowRadius',
] as const;
export type StructuralShadowCases = Readonly<{
  key: string;
  cases: readonly NativeShadowPaint[];
}>;
const bindings = new WeakMap<object, NativeShadowBinding>();

function encodeStructuralShadowPaint(
  style: TextStyle,
  offset: readonly [number, number] | undefined,
  allowCurrentColor: boolean,
): NativeShadowPaint {
  const paint = encodeNativeTextShadowPaint(style, offset);
  return allowCurrentColor && style.textShadowColor === 'currentColor'
    ? ['currentColor', paint[1], paint[2]]
    : paint;
}

function casePaint(
  style: TextStyle,
  parent: TextStyle | undefined,
  hasLiveFontSize: boolean,
  allowCurrentColor: boolean,
) {
  function valueFor<Key extends (typeof nativeShadowKeys)[number]>(key: Key): TextStyle[Key] {
    const value = style[key];
    const raw: unknown = value;
    return raw == null || raw === 'inherit' || raw === 'unset' ? parent?.[key] : value;
  }
  const computed: TextStyle = {
    textShadowColor: valueFor('textShadowColor'),
    textShadowOffset: valueFor('textShadowOffset'),
    textShadowRadius: valueFor('textShadowRadius'),
  };
  const offset = resolvedNativeCssTextShadowOffset(computed.textShadowOffset, hasLiveFontSize);
  const paint = encodeStructuralShadowPaint(computed, offset, allowCurrentColor);
  if (paint.includes('native')) return;
  return paint;
}

export function prepareStructuralShadowCases(
  cases: readonly TextStyle[],
  ordinary: TextStyle,
  parent: { style: TextStyle } | undefined,
  hasLiveFontSize: boolean,
  allowCurrentColor: boolean,
): StructuralShadowCases | undefined {
  if (!supportsNativeStructuralTextShadow || (parent && bindings.has(parent))) return;
  if (
    !nativeShadowKeys.some(
      (property) =>
        Object.hasOwn(ordinary, property) || cases.some((value) => Object.hasOwn(value, property)),
    )
  )
    return;
  const base = casePaint(ordinary, parent?.style, hasLiveFontSize, allowCurrentColor);
  const paints = cases.map((value) =>
    casePaint(value, parent?.style, hasLiveFontSize, allowCurrentColor),
  );
  if (!base || !paints.every((paint) => paint !== undefined)) return;
  const ordinaryKey = JSON.stringify(base);
  if (paints.every((paint) => JSON.stringify(paint) === ordinaryKey)) return;
  return { key: JSON.stringify([base, ...paints]), cases: paints };
}

export function nativeTextShadowBinding(scope: object | undefined) {
  return scope ? bindings.get(scope) : undefined;
}

export function retainStructuralShadowCases(
  scope: object,
  parent: object | undefined,
  authored: TextStyle,
  computed: TextStyle,
  source?: NativeShadowBinding,
) {
  if (source) {
    bindings.set(scope, source);
    return;
  }
  const inherited = nativeTextShadowBinding(parent);
  if (!inherited) return;
  // A local declaration wins for its field, even when it happens to match an
  // inherited case. Native resets and unsupported native values stay ordinary.
  const owns = nativeShadowKeys.map((key) => {
    const value: unknown = authored[key];
    return Object.hasOwn(authored, key) && value !== 'inherit' && value !== 'unset';
  });
  if (owns.every(Boolean)) return;
  if (!owns.some(Boolean)) {
    bindings.set(scope, inherited);
    return;
  }
  const offset = resolvedNativeCssTextShadowOffset(computed.textShadowOffset);
  const ordinary = encodeStructuralShadowPaint(computed, offset, supportsNativeCurrentColorShadow);
  const cases = inherited.cases.map(
    ([color, offset, radius]) =>
      [
        owns[0] ? ordinary[0] : color,
        owns[1] ? ordinary[1] : offset,
        owns[2] ? ordinary[2] : radius,
      ] as const,
  );
  bindings.set(scope, { ...inherited, cases });
}

export function equalNativeShadowBindings(left: object, right: object): boolean {
  const a = bindings.get(left);
  const b = bindings.get(right);
  return (
    a === b ||
    (!!a &&
      !!b &&
      a.owner === b.owner &&
      a.key === b.key &&
      JSON.stringify(a.cases) === JSON.stringify(b.cases))
  );
}
