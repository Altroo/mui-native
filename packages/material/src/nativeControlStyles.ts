// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
import { I18nManager, Platform, type StyleProp } from 'react-native';
import {
  nativeStyleBorderDeclarations,
  copyNativeBorderStyle,
  applyNativeBorderStyle,
  applyNativeTextMetrics,
  nativeStyleTextMetrics,
  type NativeStyle,
  type StyleContext,
  type Theme,
} from '@altroo/mui-native-system';
import { nativeInsets } from './nativeInsets';
import { captureForwardedViewComposition } from './accordionForwardedViewStyle';
import {
  flattenNativeStyleWithDeclarations,
  nativeColorLayer,
  prepareNativeRootStyleProjection,
  retainNativeRootCss,
} from '@altroo/mui-native-system/internal/prepared-style';
import {
  directionStyleKeys,
  nativeInlineBorderBase,
  nativeInlineSideMapper,
} from './nativeInlineBorders';

const horizontalInsetSides = [
  ['Left', 'Left'],
  ['Right', 'Right'],
  ['Start', 'Start'],
  ['End', 'End'],
  ['InlineStart', 'Start'],
  ['InlineEnd', 'End'],
] as const;
const verticalInsetSides = [
  ['Top', 'Top'],
  ['Bottom', 'Bottom'],
  ['BlockStart', 'Top'],
  ['BlockEnd', 'Bottom'],
] as const;
const horizontalInsetKeys = [
  ...horizontalInsetSides.map(([key]) => key),
  'Horizontal',
  'Inline',
] as const;
const verticalInsetKeys = [...verticalInsetSides.map(([key]) => key), 'Vertical', 'Block'] as const;
const insetKeys = [...horizontalInsetKeys, ...verticalInsetKeys] as const;
export function directionOf(...values: unknown[]): 'ltr' | 'rtl' {
  const fallback = values.at(-1) === 'rtl' ? 'rtl' : 'ltr';
  for (const value of values) {
    if (value === 'inherit') return fallback;
    if (value === 'ltr' || value === 'rtl') return value;
  }
  return fallback;
}
function logicalInsets(style: NativeStyle, kind: 'margin' | 'padding', direction: 'ltr' | 'rtl') {
  const all = style[`${kind}Horizontal`] ?? style[kind],
    rtl = direction === 'rtl';
  const start = style[`${kind}Start`] ?? style[`${kind}${rtl ? 'Right' : 'Left'}`] ?? all;
  const end = style[`${kind}End`] ?? style[`${kind}${rtl ? 'Left' : 'Right'}`] ?? all;
  return {
    ...(start != null ? { [`${kind}Start`]: start } : {}),
    ...(end != null ? { [`${kind}End`]: end } : {}),
  };
}
export function mergeNativeStylesAtDirection(
  layers: NativeStyle[],
  direction: 'ltr' | 'rtl',
): NativeStyle {
  return applyNativeBorderStyle(
    nativeStyleBorderDeclarations(
      layers.flatMap((style) => [
        style,
        nativeInsets(style, 'padding'),
        logicalInsets(style, 'padding', direction),
        nativeInsets(style, 'margin'),
        logicalInsets(style, 'margin', direction),
      ]),
    ),
  );
}
export function mergeNativeStyles(
  parentDirection: 'ltr' | 'rtl',
  ...input: StyleProp<NativeStyle>[]
): NativeStyle {
  const layers = input
    .map((value) => (value ? nativeStyleBorderDeclarations(value) : undefined))
    .filter((value): value is NativeStyle => Boolean(value));
  const direction = directionOf(
    ...layers
      .slice()
      .reverse()
      .map((value) => value.direction),
    parentDirection,
  );
  return mergeNativeStylesAtDirection(layers, direction);
}

type Direction = 'ltr' | 'rtl';
type InlineDirections = Readonly<{
  ltr: NativeStyle;
  rtl: NativeStyle;
  resolve: (direction: Direction, after?: NativeStyle) => NativeStyle;
}>;
const inlineDirectionKeys = directionStyleKeys.filter((key) => key !== 'direction');
const inlineDirectionOverrides = [
  ...inlineDirectionKeys,
  'margin',
  'marginHorizontal',
  'marginInline',
  'padding',
  'paddingHorizontal',
  'paddingInline',
  'borderColor',
  'borderWidth',
  'borderStyle',
  'borderRadius',
] as const satisfies readonly (keyof NativeStyle)[];
const inlineDirections = new WeakMap<
  NativeStyle,
  { current: Direction; styles: InlineDirections }
>();

function patchInlineEdges(
  style: NativeStyle,
  edges: NativeStyle,
  before?: NativeStyle,
): NativeStyle {
  const result = copyNativeBorderStyle(edges, { ...style });
  for (const key of inlineDirectionKeys) {
    if (Object.hasOwn(edges, key)) Reflect.set(result, key, edges[key]);
    else if (Object.hasOwn(style, key)) {
      // A remapped key must still mask a lower native layer's original value.
      if (before && Object.hasOwn(before, key)) Reflect.set(result, key, undefined);
      else Reflect.deleteProperty(result, key);
    }
  }
  return result;
}

const androidColorAliases = [
  ['borderStartColor', 'borderLeftColor'],
  ['borderEndColor', 'borderRightColor'],
] as const;
const androidWidthAliases = [
  ['borderStartWidth', 'borderLeftWidth'],
  ['borderEndWidth', 'borderRightWidth'],
] as const;

/** Keep Android paint keys stable when an inline physical alias wins. */
export function stabilizeAndroidBorderPaint(style: NativeStyle, direction: Direction): NativeStyle {
  if (Platform.OS !== 'android' || !I18nManager.doLeftAndRightSwapInRTL) return style;
  const aliases =
    direction === 'ltr' ? [...androidColorAliases, ...androidWidthAliases] : androidColorAliases;
  let result: NativeStyle | undefined;
  for (const [logical, physical] of aliases) {
    // An explicit null or undefined belongs to the caller.
    if (Object.hasOwn(style, logical) || style[physical] == null) continue;
    result ??= copyNativeBorderStyle(style, { ...style });
    Reflect.set(result, logical, style[physical]);
  }
  return result ?? style;
}

export function prepareInlineDirections(
  theme: Theme,
  programme: StyleProp<NativeStyle>,
  inline: NativeStyle | undefined,
  context: StyleContext,
) {
  const resolve = (direction: 'ltr' | 'rtl', after?: NativeStyle) => {
    // Direction belongs to the actual receiving root. Other native edge
    // declarations still outrank the prepared CSS in their original layers.
    const layers = [inline, after, { direction }] as const;
    const native = flattenNativeStyleWithDeclarations(layers) ?? undefined;
    const authored = applyNativeTextMetrics(native, native ?? {}, nativeStyleTextMetrics(layers));
    const projection = prepareNativeRootStyleProjection(
      theme,
      retainNativeRootCss(authored, programme, true),
      { ...context, parentDirection: direction, protectPhysicalGeometry: true },
    );
    return stabilizeAndroidBorderPaint(
      mergeNativeRootStyle(direction, projection.ordinary, authored),
      direction,
    );
  };
  return { ltr: resolve('ltr'), rtl: resolve('rtl'), resolve };
}

/** Keep the forwarded layer inline and let the receiving host select its local edges. */
export function retainInlineDirections(
  style: NativeStyle,
  styles: InlineDirections,
  current: Direction,
): NativeStyle {
  const native = patchInlineEdges(style, styles[current]);
  inlineDirections.set(native, { current, styles });
  return native;
}

function resolveInlineDirections(
  layers: StyleProp<NativeStyle>,
  computed: NativeStyle,
  parentDirection: Direction,
): StyleProp<NativeStyle> {
  const source = Array.isArray(layers) ? layers : [layers];
  // A conventional root has no forwarded layer. componentRootStyle already
  // exposes its native layers as a flat array.
  if (
    !source.some(
      (layer: unknown) => layer && typeof layer === 'object' && inlineDirections.has(layer),
    )
  )
    return layers;
  const composition = captureForwardedViewComposition(source, (layer) =>
    inlineDirections.has(layer),
  );
  if (!composition) return layers;
  const { inline, before, after, index } = composition;
  const entry = inlineDirections.get(inline)!;
  const ordinary = entry.styles[entry.current];
  // A wrapper that changed a forwarded edge keeps the ordinary RN cascade.
  if (
    inlineDirectionKeys.some((key) => {
      const field = Object.getOwnPropertyDescriptor(inline, key);
      return field
        ? !field.enumerable ||
            !Object.hasOwn(field, 'value') ||
            !Object.hasOwn(ordinary, key) ||
            !Object.is(field.value, ordinary[key])
        : Object.hasOwn(ordinary, key);
    })
  )
    return layers;
  const directionField = Object.getOwnPropertyDescriptor(inline, 'direction');
  if (directionField && (!directionField.enumerable || !Object.hasOwn(directionField, 'value')))
    return layers;
  const authoredDirection = Object.hasOwn(after, 'direction')
    ? after.direction
    : directionField
      ? directionField.value
      : before.direction;
  const authoredReset =
    authoredDirection == null &&
    (Object.hasOwn(after, 'direction') || !!directionField || Object.hasOwn(before, 'direction'));
  const direction = authoredReset
    ? parentDirection
    : directionOf(authoredDirection, computed.direction, parentDirection);
  const overrides = Object.fromEntries(
    inlineDirectionOverrides
      .filter((key) => Object.hasOwn(after, key))
      .map((key) => [key, after[key]]),
  );
  const hasOverrides = Object.keys(overrides).length > 0;
  if (!hasOverrides && direction === entry.current) return layers;
  const edges = hasOverrides ? entry.styles.resolve(direction, overrides) : entry.styles[direction];
  return composition.layers.map((layer, position) =>
    position === index ? patchInlineEdges(layer, edges, before) : layer,
  );
}

/** Keep CSS longhands below a genuine native shorthand, preserving native arrays. */
export function mergeNativeRootStyle(
  parentDirection: 'ltr' | 'rtl',
  computed: NativeStyle,
  authored: StyleProp<NativeStyle>,
): NativeStyle {
  const directed = resolveInlineDirections(authored, computed, parentDirection);
  const inline = flattenNativeStyleWithDeclarations(directed);
  const resetDirection = inline && Object.hasOwn(inline, 'direction') && inline.direction == null;
  const direction = resetDirection
    ? parentDirection
    : directionOf(inline?.direction, computed.direction, parentDirection);
  // A real native reset inherits its parent, while an absent property keeps
  // computed CSS direction. Matching must use the same final native direction.
  const matching = resetDirection
    ? nativeStyleBorderDeclarations([computed, { direction }])
    : computed;
  const base = nativeInlineBorderBase(matching, inline, direction);
  // RN prefers the modern image field over its legacy alias. A genuine
  // legacy declaration must still replace lower-priority generated CSS paint,
  // including an empty array or an explicit native reset.
  if (
    inline &&
    Object.hasOwn(inline, 'experimental_backgroundImage') &&
    !Object.hasOwn(inline, 'backgroundImage')
  )
    Reflect.deleteProperty(base, 'backgroundImage');
  if (inline?.gap != null) {
    delete base.rowGap;
    delete base.columnGap;
  }
  if (inline?.flex != null) {
    delete base.flexGrow;
    delete base.flexShrink;
    delete base.flexBasis;
  }
  if (inline) {
    const nativeSide = nativeInlineSideMapper(base, inline, direction);
    for (const kind of ['margin', 'padding'] as const) {
      if (inline[kind] != null) {
        for (const edge of insetKeys) delete base[`${kind}${edge}`];
      } else {
        if (inline[`${kind}Horizontal`] != null || inline[`${kind}Inline`] != null)
          for (const edge of horizontalInsetKeys) delete base[`${kind}${edge}`];
        if (inline[`${kind}Vertical`] != null || inline[`${kind}Block`] != null)
          for (const edge of verticalInsetKeys) delete base[`${kind}${edge}`];
        // Compare both public naming families, but leave their native priority
        // (including Inline and Block aliases) to RN's applyAliasedProps stage.
        for (const [side, semantic] of horizontalInsetSides)
          if (inline[`${kind}${side}`] != null)
            for (const [other, otherSemantic] of horizontalInsetSides)
              if (nativeSide(semantic, false) === nativeSide(otherSemantic, false))
                delete base[`${kind}${other}`];
        for (const [side, semantic] of verticalInsetSides)
          if (inline[`${kind}${side}`] != null)
            for (const [other, otherSemantic] of verticalInsetSides)
              if (semantic === otherSemantic) delete base[`${kind}${other}`];
      }
    }
  }
  // Fabric can replace logical edges with defined physical aliases during its
  // global RTL swap. Keep computed CSS protection intact and let Yoga resolve
  // the original native shorthand/specific edges instead of synthesizing sides.
  return applyNativeBorderStyle(
    nativeStyleBorderDeclarations([base, nativeColorLayer(inline, 'authored')]),
  );
}

/** Retained cache refreshes keep native direction/metrics without owning caller props. */
export function nativeRootStylePainter(direction: 'ltr' | 'rtl', inline: StyleProp<NativeStyle>) {
  return (computed: NativeStyle): NativeStyle => {
    const merged = mergeNativeRootStyle(direction, computed, inline);
    return (
      applyNativeTextMetrics(merged, computed, nativeStyleTextMetrics([computed, inline])) ?? merged
    );
  };
}
