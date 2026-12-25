// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
import type { NativeStyle } from '@altroo/mui-native-system';
import { directionStyleKeys } from './nativeInlineBorders';

// Native shorthands can suppress generated physical longhands on either axis.
export const forwardedViewMergeKeys = [
  ...directionStyleKeys,
  'color',
  'borderColor',
  'borderWidth',
  'borderStyle',
  'borderRadius',
  'borderTopColor',
  'borderTopWidth',
  'borderBottomColor',
  'borderBottomWidth',
  ...(['margin', 'padding'] as const).flatMap((kind) =>
    (
      [
        '',
        'Horizontal',
        'Vertical',
        'Inline',
        'Block',
        'Top',
        'Bottom',
        'BlockStart',
        'BlockEnd',
      ] as const
    ).map((side) => `${kind}${side}` as const),
  ),
] as const satisfies readonly (keyof NativeStyle)[];

export type ForwardedViewComposition = Readonly<{
  source: object;
  inline: NativeStyle;
  index: number;
  layers: readonly NativeStyle[];
  before: NativeStyle;
  after: NativeStyle;
}>;

/** Inspect only arrays offered by a ref-forwarding Collapse slot. Keep native
 * layer order and leave unrelated style fields for the ordinary RN renderer.
 */
export function captureForwardedViewComposition(
  source: unknown,
  owns: (style: object) => boolean,
): ForwardedViewComposition | undefined {
  const layers: NativeStyle[] = [];
  const before: Record<string, unknown> = {};
  const after: Record<string, unknown> = {};
  let index = -1;
  let remaining = 64;

  const visit = (layer: unknown, depth: number): boolean => {
    if (--remaining < 0 || depth > 8) return false;
    if (layer === null || typeof layer !== 'object') return true;
    if (Array.isArray(layer)) {
      const length = Object.getOwnPropertyDescriptor(layer, 'length')?.value;
      if (
        !Number.isSafeInteger(length) ||
        length < 0 ||
        length > remaining ||
        layer.length !== length
      )
        return false;
      for (let i = 0; i < length; i++) {
        const entry = Object.getOwnPropertyDescriptor(layer, i);
        if (
          !entry ||
          !Object.hasOwn(entry, 'value') ||
          !Object.is(layer[i], entry.value) ||
          !visit(entry.value, depth + 1)
        )
          return false;
      }
      return true;
    }
    if (owns(layer)) {
      if (index !== -1) return false;
      index = layers.length;
    }
    layers.push(layer as NativeStyle);
    return true;
  };

  try {
    if (!Array.isArray(source) || !visit(source, 0) || index === -1) return undefined;
    for (const [position, layer] of layers.entries()) {
      if (position === index) continue;
      const prototype = Object.getPrototypeOf(layer);
      if (prototype !== Object.prototype && prototype !== null) return undefined;
      const enumerable = new Set(Object.keys(layer));
      const edges = position < index ? before : after;
      for (const key of forwardedViewMergeKeys) {
        const prop = Object.getOwnPropertyDescriptor(layer, key);
        if (!prop && prototype && Object.prototype.propertyIsEnumerable.call(prototype, key))
          return undefined;
        if (enumerable.has(key) !== Boolean(prop?.enumerable)) return undefined;
        if (!prop?.enumerable) continue;
        // Fabric reads the property. A Proxy with a divergent value cannot
        // supply the source for a prepared native direction case.
        if (!Object.hasOwn(prop, 'value') || !Object.is(layer[key], prop.value)) return undefined;
        edges[key] = prop.value;
      }
    }
    return { source, inline: layers[index]!, index, layers, before, after };
  } catch {
    // An opaque caller layer remains an ordinary RN style input.
    return undefined;
  }
}
