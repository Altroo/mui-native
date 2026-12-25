// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
// Binary readiness is immutable. The marker is an empty child of actual Text;
// no wrapper, host replacement, nativeID change or late runtime discovery.
import { createContext, useContext, useRef, type ComponentType } from 'react';
import { processColor, type ColorValue, type TextStyle } from 'react-native';
import {
  nativeFontKeys,
  nativeFontAndAlignmentKeys,
  type NativeFontPresentation,
  type NativeFontState,
  type NativeFontStep,
  type NativeFontBank,
} from './nativeTextFontData';
import type { NativeMetricPresentation } from './nativeTextMetricData';
import {
  supportsAndroidStockTextMarker,
  supportsInheritedTextColors,
  supportsInheritedTextMetrics,
  supportsInheritedTextFonts,
  supportsInheritedTextAlignment,
  supportsDistinctTextDecoration,
  supportsStructuralTextDecoration,
  supportsStructuralTextShadow,
  supportsCurrentColorShadow,
  requireOwnedStyleProfile,
} from './ownedStyleBootstrap';
import { ownedStructuralCases } from './ownedStructuralCases';
import { usePrelayoutActivation } from './ownedStructuralHost';
import type { NativeTextColorBinding, OwnedTextColorBank } from './ownedStyleTypes';
import {
  currentColorShadowPaint,
  encodeNativeTextShadowPaint,
  encodeShadowForegroundFallback,
  type NativeShadowBinding,
} from './nativeTextShadowData';
type TextEffectProps = { effectName: string; effectProps: Record<string, unknown> };
function capture() {
  if (!supportsInheritedTextColors() || !ownedStructuralCases) return;
  const Native = (
    require('./AltrooMUITextColorMarkerNativeComponent') as typeof import('./AltrooMUITextColorMarkerNativeComponent')
  ).default;
  // React Native's own virtual node shares the Android renderer's type identity.
  // Earlier binaries still use the marker transport they understand.
  const AndroidTextEffect =
    typeof supportsAndroidStockTextMarker === 'function' && supportsAndroidStockTextMarker()
      ? (
          require('react-native/Libraries/Text/TextEffectNativeComponent') as {
            default: ComponentType<TextEffectProps>;
          }
        ).default
      : undefined;
  const { encodeStylePair, encodeStructuralCases, encodeNativeFontValues } =
    require('./ownedStyleEncoding') as typeof import('./ownedStyleEncoding');
  return Object.freeze({
    Native,
    AndroidTextEffect,
    encodeStylePair,
    encodeStructuralCases,
    encodeNativeFontValues,
    profile: requireOwnedStyleProfile(),
    activation: ownedStructuralCases.activation,
    directionDescendants: ownedStructuralCases.directionDescendants,
  });
}
const runtime = capture();
export const supportsNativeTextColors = !!runtime;
export const supportsNativeTextMetrics =
  !!runtime && typeof supportsInheritedTextMetrics === 'function' && supportsInheritedTextMetrics();
export const supportsNativeTextFonts =
  supportsNativeTextMetrics &&
  typeof supportsInheritedTextFonts === 'function' &&
  supportsInheritedTextFonts();
const supportsTextAlignment =
  supportsNativeTextFonts &&
  typeof supportsInheritedTextAlignment === 'function' &&
  supportsInheritedTextAlignment();
export const supportsNativeDistinctTextDecoration =
  !!runtime &&
  typeof supportsDistinctTextDecoration === 'function' &&
  supportsDistinctTextDecoration();

export const supportsNativeStructuralTextDecoration =
  !!runtime &&
  typeof supportsStructuralTextDecoration === 'function' &&
  supportsStructuralTextDecoration();

export const supportsNativeStructuralTextShadow =
  !!runtime && typeof supportsStructuralTextShadow === 'function' && supportsStructuralTextShadow();
export const supportsNativeCurrentColorShadow =
  supportsNativeStructuralTextShadow &&
  typeof supportsCurrentColorShadow === 'function' &&
  supportsCurrentColorShadow();

type DecorationStroke = Readonly<{
  textDecorationColor: ColorValue;
  textDecorationStyle: NonNullable<TextStyle['textDecorationStyle']>;
}>;
export type NativeTextDecorationPair = Readonly<{
  underline: DecorationStroke;
  'line-through': DecorationStroke;
}>;
function encodeDecorationStroke(stroke: DecorationStroke) {
  const paint = stroke.textDecorationColor;
  if (typeof paint !== 'string' && typeof paint !== 'number') return;
  const color = processColor(paint);
  if (
    typeof color !== 'number' ||
    !Number.isInteger(color) ||
    color < -0x80000000 ||
    color > 0xffffffff
  )
    return;
  // Android returns signed ARGB. The renderer protocol uses the same bits as uint32.
  return { color: color >>> 0, style: stroke.textDecorationStyle };
}
function encodeDecoration(pair: NativeTextDecorationPair | undefined) {
  if (!pair) return false;
  const underline = encodeDecorationStroke(pair.underline);
  const strike = encodeDecorationStroke(pair['line-through']);
  return underline && strike ? { underline, 'line-through': strike } : false;
}

const decorationLines = ['none', 'underline', 'line-through', 'underline line-through'] as const;
const decorationStyles = ['solid', 'double', 'dotted', 'dashed', 'wavy'] as const;

export function encodeNativeTextDecorationPaint(
  text: Pick<TextStyle, 'textDecorationLine' | 'textDecorationColor' | 'textDecorationStyle'>,
  pair?: NativeTextDecorationPair,
  ordinary = false,
) {
  const { textDecorationLine, textDecorationColor, textDecorationStyle } = text;
  const line = textDecorationLine == null ? null : decorationLines.indexOf(textDecorationLine);
  const style = textDecorationStyle == null ? null : decorationStyles.indexOf(textDecorationStyle);
  if (line === -1 || style === -1) return;
  const processed =
    typeof textDecorationColor === 'string' || typeof textDecorationColor === 'number'
      ? processColor(textDecorationColor)
      : undefined;
  const color =
    textDecorationColor == null
      ? null
      : typeof processed === 'number' && Number.isInteger(processed)
        ? processed
        : 'native';
  if (!ordinary && color === 'native') return;
  const effect = encodeDecoration(pair);
  if (!ordinary && pair && (!supportsNativeDistinctTextDecoration || effect === false)) return;
  return [line, style, color, effect] as const;
}

export type NativeDecorationPaint = NonNullable<ReturnType<typeof encodeNativeTextDecorationPaint>>;
export type NativeDecorationBinding = Readonly<{
  owner: string;
  key: string;
  cases: readonly NativeDecorationPaint[];
}>;

export const nativeTextTransportKeys = supportsTextAlignment
  ? nativeFontAndAlignmentKeys
  : nativeFontKeys;
// Opaque platform/dynamic color objects stay on their ordinary RN path. They
// are never replayed through an extra processor or treated as inheritance proof.
function scalar(value: unknown): value is string | number | null | undefined {
  return value == null || typeof value === 'string' || typeof value === 'number';
}
export function prepareNativeTextColorBank(
  colors: readonly unknown[],
  ordinary: unknown,
  barriers?: number,
  parent?: NativeTextColorBinding,
): OwnedTextColorBank | undefined {
  if (!runtime || colors.length !== 8 || !scalar(ordinary) || !colors.every(scalar)) return;
  if (
    colors.every((color) => Object.is(color, ordinary)) &&
    (barriers === undefined || barriers === 0 || barriers === 511)
  )
    return;
  const encoded = runtime.encodeStructuralCases(
    runtime.profile,
    colors.map((color) => ({ color })),
  );
  const base =
    runtime.encodeStylePair(runtime.profile, { color: ordinary }, {}).normal.color ?? null;
  const values = Object.freeze(encoded.map((value) => value.color ?? null));
  const key = JSON.stringify([
    parent?.owner ?? null,
    parent?.key ?? null,
    barriers ?? null,
    base,
    ...values,
  ]);
  if (key.length > 4096) return;
  return Object.freeze({ key, colors: values, ordinary: base, parent: parent ?? null });
}
function encodeFontState(value: NativeFontState) {
  if (!runtime) throw Error('Native font codec is unavailable');
  return {
    values: runtime.encodeNativeFontValues(runtime.profile, value.values),
    blocked: value.blocked,
  };
}
function encodeFontStep(value: NativeFontStep) {
  return { ...encodeFontState(value), owns: value.owns };
}
function encodeFontBinding(value: NonNullable<NativeFontPresentation['binding']>) {
  return { owner: value.owner, key: value.key, steps: value.steps.map(encodeFontStep) };
}
export function encodeNativeFontBank(value: NativeFontBank) {
  return {
    key: value.key,
    base: encodeFontState(value.base),
    ordinary: encodeFontStep(value.ordinary),
    cases: value.cases.map(encodeFontStep),
    parent: value.parent ? encodeFontBinding(value.parent) : null,
  };
}
// React scopes the binding to first-party Text. The commit resolver also
// requires this owner to be the nearest physical direction source.
export const NativeDirectionOwnerContext = createContext<string | null>(null);

export function NativeTextColorMarker({
  binding,
  color,
  metrics,
  fonts,
  decoration,
  decorationBinding,
  decorationStyle,
  shadowBinding,
  shadowOffset,
  shadowUsesForeground,
  shadowForegroundFallback,
}: {
  binding?: NativeTextColorBinding | undefined;
  color?: ColorValue | undefined;
  metrics?: NativeMetricPresentation | undefined;
  fonts?: NativeFontPresentation | undefined;
  decoration?: NativeTextDecorationPair | undefined;
  decorationBinding?: NativeDecorationBinding | undefined;
  decorationStyle?: TextStyle | undefined;
  shadowBinding?: NativeShadowBinding | undefined;
  shadowOffset?: readonly [number, number] | undefined;
  shadowUsesForeground?: boolean | undefined;
  shadowForegroundFallback?: ColorValue | undefined;
}) {
  // A retained Text can leave its last source root while keeping COW props.
  // Keep its reset lease through unmount, including a later inactive binding.
  const hasOwnedColor = useRef(false);
  const directionOwner = useContext(NativeDirectionOwnerContext);
  const directionalAlignment =
    runtime?.directionDescendants && directionOwner && fonts?.alignmentDirections !== undefined
      ? { owner: directionOwner, alignment: fonts.directionalAlignment ?? null }
      : undefined;
  const hadDecorationBinding = useRef(false);
  const hadShadowBinding = useRef(false);
  const tracksForeground = supportsNativeCurrentColorShadow && shadowUsesForeground;
  if (shadowBinding || tracksForeground) hadShadowBinding.current = true;
  if (decorationBinding) hadDecorationBinding.current = true;
  if (
    binding ||
    metrics?.binding ||
    fonts?.binding ||
    directionalAlignment ||
    decorationBinding ||
    shadowBinding
  )
    hasOwnedColor.current = true;
  usePrelayoutActivation(hasOwnedColor.current ? runtime?.activation : undefined);
  if (!runtime) return null;
  const ordinary = scalar(color)
    ? (runtime.encodeStylePair(runtime.profile, { color }, {}).normal.color ?? null)
    : undefined;
  const ordinaryDecoration =
    supportsNativeStructuralTextDecoration && hadDecorationBinding.current && decorationStyle
      ? encodeNativeTextDecorationPaint(decorationStyle, decoration, true)
      : undefined;
  const ordinaryShadow =
    supportsNativeStructuralTextShadow && hadShadowBinding.current && decorationStyle
      ? encodeNativeTextShadowPaint(decorationStyle, shadowOffset)
      : undefined;
  const foregroundCases =
    supportsNativeCurrentColorShadow &&
    shadowBinding?.cases.some(([color]) => color === 'currentColor');
  const shadowFallback =
    tracksForeground || foregroundCases
      ? encodeShadowForegroundFallback(
          shadowForegroundFallback ??
            (tracksForeground ? decorationStyle?.textShadowColor : undefined),
        )
      : undefined;
  const ordinaryUsesForeground = tracksForeground && shadowFallback !== undefined;
  const ordinaryShadowColor = ordinaryShadow?.[0] ?? null;
  const ownsShadowColor = ordinaryUsesForeground || ordinaryShadowColor !== 'native';
  const usesForeground = ownsShadowColor && shadowFallback !== undefined;
  const shadowCases =
    !ownsShadowColor || foregroundCases
      ? shadowBinding?.cases.map((paint) => {
          // The resolver may only replace a field when it can also restore
          // its ordinary value. In particular, a fixed case cannot overwrite
          // an opaque color that a later case would have to inherit from RN.
          if (!ownsShadowColor) return ['native', paint[1], paint[2]] as const;
          if (paint[0] !== 'currentColor') return paint;
          return shadowFallback === undefined
            ? ([ordinaryShadowColor, paint[1], paint[2]] as const)
            : currentColorShadowPaint(paint, shadowFallback);
        })
      : shadowBinding?.cases;
  const programmes = {
    ...(ordinaryShadow
      ? {
          shadowProgramme: {
            schema: usesForeground ? 2 : 1,
            profile: runtime.profile,
            owner: shadowBinding?.owner ?? '',
            key: shadowBinding?.key ?? '',
            ordinary:
              ordinaryUsesForeground && shadowFallback !== undefined
                ? currentColorShadowPaint(ordinaryShadow, shadowFallback)
                : ordinaryShadow,
            cases: shadowCases ?? [],
          },
        }
      : {}),
    ...(ordinaryDecoration
      ? {
          decorationProgramme: {
            schema: 2,
            profile: runtime.profile,
            owner: decorationBinding?.owner ?? '',
            key: decorationBinding?.key ?? '',
            ordinary: ordinaryDecoration,
            cases: decorationBinding?.cases ?? [],
          },
        }
      : supportsNativeDistinctTextDecoration
        ? { decorationProgramme: encodeDecoration(decoration) }
        : {}),
    ...(supportsNativeTextFonts
      ? {
          fontProgramme: fonts
            ? {
                schema: 1,
                profile: runtime.profile,
                owner: fonts.binding?.owner ?? '',
                key: fonts.binding?.key ?? '',
                steps: fonts.binding?.steps.map(encodeFontStep) ?? [],
                ordinary: encodeFontState(fonts.ordinary),
                ...(fonts.alignmentDirections === undefined
                  ? {}
                  : { alignmentDirections: fonts.alignmentDirections }),
                ...(directionalAlignment ? { directionalAlignment } : {}),
              }
            : null,
        }
      : {}),
    ...(supportsNativeTextMetrics
      ? {
          metricProgramme: metrics
            ? {
                schema: 1,
                profile: runtime.profile,
                owner: metrics.binding?.owner ?? '',
                key: metrics.binding?.key ?? '',
                steps: metrics.binding?.steps ?? [],
                ordinary: metrics.ordinary,
                resets: metrics.resets,
              }
            : null,
        }
      : {}),
    colorProgramme:
      ordinary === undefined
        ? null
        : {
            schema: 1,
            profile: runtime.profile,
            owner: binding?.owner ?? '',
            key: binding?.key ?? '',
            ordinary,
          },
  };
  if (runtime.AndroidTextEffect) {
    return (
      <runtime.AndroidTextEffect
        effectName="AltrooMUITextPresentationV1"
        effectProps={{
          ...programmes,
          paint: supportsNativeDistinctTextDecoration ? encodeDecoration(decoration) : false,
        }}
      />
    );
  }
  return <runtime.Native {...programmes} />;
}
export type { NativeTextColorBinding, OwnedTextColorBank } from './ownedStyleTypes';
