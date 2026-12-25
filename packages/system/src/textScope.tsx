// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
import {
  nativeFontPlan,
  nativeFontStep,
  nativeFontPresentation,
  retainNativeFontScope,
  retainNativeFontBinding,
} from './nativeFontSources';
import React, { createContext, useContext, useId, useMemo, useRef } from 'react';
import {
  Text,
  View,
  Platform,
  StyleSheet,
  unstable_TextAncestorContext as TextAncestorContext,
  type StyleProp,
  type TextStyle,
} from 'react-native';
import {
  setNativeTextScopeParent,
  useNativeTextScopeRoot,
  equalNativeTextScopeValue,
  useNativeTextChildRoots,
  type NativeTextChildRootTracker,
} from './nativeTextRegistry';
import type { Theme } from './theme';
import {
  decorateNativeText,
  nativeTextDecorationBinding,
  retainStructuralDecorationCases,
  type ScopedDecoration,
} from './nativeDecorationSources';
import { nativeTextShadowBinding, retainStructuralShadowCases } from './nativeShadowSources';
import { resolvedNativeCssTextShadowOffset } from './shadows';
import type { NativeShadowBinding } from '@altroo/mui-native-host/internal/structural-root';
import {
  NativeTextColorMarker,
  supportsNativeTextColors,
  supportsNativeTextMetrics,
  type NativeMetricBinding,
  type NativeTextColorBinding,
} from '@altroo/mui-native-host/internal/structural-root';
import {
  nativeMetricBinding,
  retainNativeMetricBinding,
  retainNativeMetricScope,
  nativeMetricPresentation,
} from './nativeMetricSources';
import {
  inheritNativeTextColorBinding,
  retainNativeTextColorBinding,
  nativeTextColorBinding,
  nativeColorLayer,
} from './nativeColorSources';
import {
  trackNativeTextContext,
  finishNativeTextProvenance,
  sealNativeTextElement,
  bindNativeTextEmission,
  sealNativeTextEmission,
  type NativeTextProvenance,
} from './nativeTextProvenance';
import { GENERATED_TEXT_ORIGIN_CONTRACT } from './generatedParagraphOrigin';
import {
  flattenNativeTextInput,
  nativeTextInputSources,
  retainNativeTextInputContext,
} from './nativeTextInputProvenance';
import {
  nativeStyleBorderDeclarations,
  inheritedGeometryDirection,
  applyNativeBorderStyle,
  copyNativeBorderStyle,
} from './borders';
import type { NativeStyle } from './sx';
import {
  inheritedTextStyle,
  isNativeTextStyleProperty,
  nativeStyleTextMetrics,
  normalizeTextStyle,
  nativeMetricPlan,
  applyNativeTextMetrics,
  getTextStyleInheritance,
  nativeTextAlignmentStyle,
  nativeTextShadowPresentation,
  nativeAlignmentIsInherited,
  nativeTextParagraphDirection,
  type NativeCssTextAlign,
} from './nativeText';
import {
  nativeCssDecoration,
  nativeCssDecorationValues,
  type NativeCssDecoration,
  type NativeCssDecorationValues,
} from './textDecoration';

export interface NativeTextScopeValue {
  style: TextStyle;
  literalStyle?: TextStyle;
  lineHeight?: number;
  /** Known native layout direction, preserved across physical Portal destinations. */
  direction?: 'ltr' | 'rtl' | undefined;
  /** An explicit ancestor direction can match the device and still override the theme. */
  authoredDirection?: 'ltr' | 'rtl' | undefined;
  /** CSS physical/logical alignment stays distinct from genuine native inline values. */
  textAlign?: NativeCssTextAlign | undefined;
  decoration?: NativeCssDecoration | undefined;
  decorationValues?: NativeCssDecorationValues | undefined;
  /** Actual emitting paragraph; virtual Text has no independent Yoga direction. */
  paragraphDirection?: 'ltr' | 'rtl' | undefined;
  nativeText: boolean;
}
export const NativeTextStyleContext = createContext<NativeTextScopeValue | undefined>(undefined);
export const useNativeTextContext = () => useContext(NativeTextStyleContext);
export function nativeTextStyleContext(
  parent: NativeTextScopeValue | undefined,
  style?: StyleProp<NativeStyle>,
  theme?: Theme,
) {
  const context = {
    parentTextStyle:
      parent?.style ?? (theme ? { fontSize: theme.cssRootFontSize ?? 16 } : undefined),
    parentLineHeight: parent?.lineHeight,
    parentDirection: nativeTextParagraphDirection(parent?.direction, undefined, false),
    parentTextAlign: parent?.textAlign,
    parentTextDecoration: parent?.decoration,
    parentDecorationValues: parent?.decorationValues,
    nativeStyle: flattenNativeTextInput(style, StyleSheet.flatten) ?? undefined,
    nativeTextMetrics: nativeStyleTextMetrics(style),
    inheritOnly: true,
    deferTextShadowColor: true,
    captureMetricPlan: supportsNativeTextMetrics && !!nativeMetricBinding(parent),
  };
  retainNativeTextInputContext(context, style);
  return context;
}
function ownText(style: TextStyle): TextStyle {
  return Object.fromEntries(
    Object.entries(inheritedTextStyle(style)).filter(
      ([, value]) => value != null && value !== 'inherit' && value !== 'unset',
    ),
  ) as TextStyle;
}
function resolveScope(
  theme: Theme,
  parent: NativeTextScopeValue | undefined,
  style: StyleProp<NativeStyle>,
  kind: 'view' | 'text',
  owningParagraph?: 'ltr' | 'rtl',
  structuralDecoration?: ScopedDecoration,
  structuralShadow?: NativeShadowBinding,
) {
  const flat = nativeStyleBorderDeclarations(style);
  const text = { ...inheritedTextStyle(flat) };
  const metrics = nativeStyleTextMetrics(style);
  // Literal RN lineHeight is an absolute length, unlike a CSS unitless ratio.
  if (!Object.hasOwn(metrics, 'lineHeight')) delete text.lineHeight;
  // Flattening exposes inherited physical alignment as a value, not a declaration.
  if (nativeAlignmentIsInherited(metrics)) delete text.textAlign;
  const context = trackNativeTextContext(nativeTextStyleContext(parent, style, theme));
  const normalized = normalizeTextStyle(
    text as Record<string, unknown>,
    theme,
    context,
  ) as TextStyle;
  const adjusted = applyNativeTextMetrics(flat, normalized, metrics) ?? {};
  let defaults: Record<string, unknown> | undefined;
  const base =
    parent?.style ??
    (kind === 'view'
      ? (normalizeTextStyle(
          (defaults = {
            fontFamily: theme.typography.fontFamily,
            fontSize: theme.cssRootFontSize ?? 16,
            color: theme.palette.text.primary,
          }),
          theme,
        ) as TextStyle)
      : {});
  const own = { ...flat, ...ownText(normalized), ...ownText(adjusted) };
  // Fabric processes an explicitly cleared transform before sending the reset.
  // Use the identity array, preserving the last style layer's reset semantics;
  // leave absent keys absent so they do not override another owner's transform.
  if (Object.hasOwn(own, 'transform') && own.transform == null) own.transform = [];
  for (const key of Object.keys(own))
    if (
      isNativeTextStyleProperty(key) &&
      (own[key as keyof typeof own] == null ||
        own[key as keyof typeof own] === 'inherit' ||
        own[key as keyof typeof own] === 'unset')
    )
      delete own[key as keyof typeof own];
  const explicit =
    flat.direction === 'ltr' || flat.direction === 'rtl' ? flat.direction : undefined;
  const direction = explicit ?? nativeTextParagraphDirection(parent?.direction, undefined, false);
  const authoredDirection =
    explicit && !inheritedGeometryDirection.has(flat) ? explicit : parent?.authoredDirection;
  // RN View resets TextAncestorContext (View.js:125-128). Preserve CSS
  // inheritance across Views, but only Text can retain an owning paragraph.
  const paragraphDirection = kind === 'text' ? (owningParagraph ?? direction) : undefined;
  const inheritance = getTextStyleInheritance(normalized, undefined, adjusted);
  const decoration = Object.hasOwn(flat, 'textDecorationLine')
    ? nativeCssDecoration(flat)
    : parent?.decoration;
  // Materialized Text draws the originating stroke even if its own foreground differs.
  const inherited = {
    ...base,
    ...decoration?.stroke,
    ...ownText(normalized),
    ...ownText(adjusted),
  };
  // A genuine native undefined/null reset clears this property, including a
  // synthetic parent CSS value. It must not turn back into CSS inheritance.
  if (
    Object.hasOwn(flat, 'textAlign') &&
    flat.textAlign == null &&
    !Object.hasOwn(metrics, 'textAlign')
  ) {
    delete own.textAlign;
    delete inherited.textAlign;
  }
  const value: NativeTextScopeValue = {
    ...(decoration ? { decoration } : {}),
    decorationValues: nativeCssDecorationValues(flat),
    style: inherited,
    lineHeight: inheritance.lineHeight,
    nativeText: kind === 'text',
    direction,
    ...(authoredDirection ? { authoredDirection } : {}),
    ...(paragraphDirection ? { paragraphDirection } : {}),
    ...(inheritance.textAlign ? { textAlign: inheritance.textAlign } : {}),
  };
  const fontPlan = nativeFontPlan(normalized);
  retainNativeFontScope(
    value,
    parent,
    inherited,
    fontPlan
      ? [
          fontPlan,
          nativeFontStep(adjusted, false, {
            cssValue: metrics.textAlign,
            captureReset: true,
            inherited: nativeAlignmentIsInherited(metrics),
          }),
        ]
      : [],
  );
  const metricPlan = nativeMetricPlan(normalized);
  retainNativeMetricScope(
    value,
    parent,
    inherited,
    value.lineHeight,
    metricPlan ? [metricPlan] : undefined,
  );
  setNativeTextScopeParent(value, parent);
  inheritNativeTextColorBinding(value, parent, flat, true);
  retainStructuralDecorationCases(value, parent, flat, inherited.color, structuralDecoration);
  retainStructuralShadowCases(value, parent, own, inherited, structuralShadow);
  const inheritable = inheritedTextStyle(flat);
  value.literalStyle = {
    ...value.style,
    ...Object.fromEntries(
      Object.entries(flat).filter(
        ([key]) => isNativeTextStyleProperty(key) && !Object.hasOwn(inheritable, key),
      ),
    ),
  };
  const materializeParent = kind !== 'view' && parent && !parent.nativeText;
  const native =
    kind === 'view'
      ? Object.fromEntries(Object.entries(own).filter(([key]) => !isNativeTextStyleProperty(key)))
      : { ...(materializeParent ? value.style : {}), ...own };
  const presentation = applyNativeBorderStyle(
    copyNativeBorderStyle(
      flat,
      kind === 'text'
        ? nativeTextShadowPresentation(
            nativeTextAlignmentStyle(native, value.textAlign, paragraphDirection ?? direction),
            value.style,
            theme.palette.text.primary,
          )
        : native,
    ),
  );
  return {
    value,
    native: presentation,
    provenance: finishNativeTextProvenance(
      normalized,
      presentation,
      value.literalStyle,
      metrics,
      defaults,
      nativeTextInputSources(flat, kind, context),
      {
        scopeKind: kind,
        materializesParentTextStyle: !!materializeParent,
        paragraphDirection: paragraphDirection ?? direction,
        cssTextAlign: value.textAlign,
      },
      context,
      defaults ? base : undefined,
    ),
  };
}
export interface NativeTextScopeProps {
  theme: Theme;
  style?: StyleProp<NativeStyle>;
  kind?: 'view' | 'text';
  reset?: boolean;
  /** First-party finite color source; never forwarded to the native host. */
  colorBinding?: NativeTextColorBinding | undefined;
  /** Finite metric source at the actual cooperating root. */
  metricBinding?: NativeMetricBinding | undefined;
  /** Owned primitive font source, omitted for older native binaries. */
  fontBinding?:
    | import('@altroo/mui-native-host/internal/structural-root').NativeFontBinding
    | undefined;
  /** Finite decoration source selected with the owning native root. */
  structuralDecoration?: ScopedDecoration | undefined;
  structuralShadow?: NativeShadowBinding | undefined;
  /** Native root owned by this scope; used for physical Portal inheritance. */
  rootRef?: React.RefObject<object | null>;
  content?: React.ReactNode;
  children: (
    style: NativeStyle,
    content: React.ReactNode,
    scope: NativeTextScopeValue,
  ) => React.ReactNode;
}
// React-only boundary: refs, hit testing and view geometry stay on the caller's root.
export function NativeTextScope({
  theme,
  style,
  kind = 'view',
  reset = false,
  colorBinding,
  metricBinding,
  fontBinding,
  structuralDecoration,
  structuralShadow,
  rootRef,
  content,
  children,
}: NativeTextScopeProps) {
  const outer = useNativeTextContext();
  const parent = reset ? undefined : outer;
  const hasTextAncestor = useContext(TextAncestorContext);
  const owningParagraph =
    kind === 'text' && hasTextAncestor
      ? nativeTextParagraphDirection(undefined, parent?.paragraphDirection, true)
      : undefined;
  const resolved = useMemo(
    () =>
      resolveScope(
        theme,
        parent,
        style,
        kind,
        owningParagraph,
        structuralDecoration,
        structuralShadow,
      ),
    [
      theme,
      parent,
      style,
      kind,
      owningParagraph,
      colorBinding,
      metricBinding,
      fontBinding,
      structuralDecoration,
      structuralShadow,
    ],
  );
  if (colorBinding) retainNativeTextColorBinding(resolved.value, colorBinding);
  if (metricBinding) retainNativeMetricBinding(resolved.value, metricBinding);
  if (fontBinding) retainNativeFontBinding(resolved.value, fontBinding);
  // Equivalent style arrays must not broadcast a fresh inheritance context.
  // Nested groups inside a custom Portal otherwise feed their own publications.
  const stable = useRef(resolved.value);
  if (!equalNativeTextScopeValue(stable.current, resolved.value)) stable.current = resolved.value;
  setNativeTextScopeParent(stable.current, parent);
  useNativeTextScopeRoot(rootRef, stable.current);
  const trackChildren = useNativeTextChildRoots();
  return (
    <NativeTextStyleContext.Provider value={stable.current}>
      {children(
        resolved.native,
        renderNativeTextChildren(
          content,
          theme,
          stable.current,
          trackChildren,
          '',
          resolved.provenance,
        ),
        stable.current,
      )}
    </NativeTextStyleContext.Provider>
  );
}
// An outer wrapper can prepare children before its selected native root renders.
// Keep only our own cloned props so the nearest scope can rebind inheritance;
// a consumer clone or changed style/children remains an authored native layer.
type EmittedStyle = {
  prototype: object | null;
  descriptors: PropertyDescriptorMap;
  keys: readonly (string | symbol)[];
};
function snapshotEmission(style: unknown): EmittedStyle | undefined {
  if (!style || typeof style !== 'object') return undefined;
  const prototype = Object.getPrototypeOf(style) as object | null;
  if (prototype !== Object.prototype && prototype !== null) return undefined;
  const descriptors = Object.getOwnPropertyDescriptors(style);
  const keys = Reflect.ownKeys(descriptors);
  if (
    keys.some((key) => !Object.hasOwn(Reflect.get(descriptors, key) as PropertyDescriptor, 'value'))
  )
    return undefined;
  return { prototype, descriptors, keys };
}
function unchangedEmission(
  props: object,
  style: unknown,
  content: React.ReactNode,
  saved: EmittedStyle | undefined,
) {
  if (
    !saved ||
    !style ||
    typeof style !== 'object' ||
    Object.getPrototypeOf(style) !== saved.prototype
  )
    return false;
  const propStyle = Object.getOwnPropertyDescriptor(props, 'style');
  const propChildren = Object.getOwnPropertyDescriptor(props, 'children');
  if (
    !propStyle ||
    !Object.hasOwn(propStyle, 'value') ||
    propStyle.value !== style ||
    !propChildren ||
    !Object.hasOwn(propChildren, 'value') ||
    propChildren.value !== content
  )
    return false;
  const current = Object.getOwnPropertyDescriptors(style),
    keys = Reflect.ownKeys(current);
  return (
    keys.length === saved.keys.length &&
    keys.every((key, index) => {
      if (key !== saved.keys[index]) return false;
      const before = Reflect.get(saved.descriptors, key) as PropertyDescriptor;
      const after = Reflect.get(current, key) as PropertyDescriptor;
      return (
        Object.hasOwn(after, 'value') &&
        Object.is(after.value, before.value) &&
        after.enumerable === before.enumerable &&
        after.configurable === before.configurable &&
        after.writable === before.writable
      );
    })
  );
}
const childInputs = new WeakMap<
  object,
  {
    style: StyleProp<NativeStyle>;
    content: React.ReactNode;
    emittedStyle: StyleProp<NativeStyle>;
    emittedContent: React.ReactNode;
    emission: EmittedStyle | undefined;
  }
>();
// A consumer clone can retain our children while reauthoring style. Rebase
// from original content so stale providers/markers cannot be nested twice.
const emittedTextContents = new WeakMap<object, { source: React.ReactNode }>();
const literalInputs = new WeakMap<
  object,
  {
    style: StyleProp<TextStyle>;
    content: string;
    emission: EmittedStyle | undefined;
    shadowForegroundFallback: TextStyle['color'];
  }
>();
function originalChildInput(props: object) {
  const saved = childInputs.get(props);
  return saved && unchangedEmission(props, saved.emittedStyle, saved.emittedContent, saved.emission)
    ? saved
    : undefined;
}

// Only library-created literal runs use this wrapper. Explicit consumer Text
// keeps its own nativeID/id, refs and props. The namespace identifies origin;
// it does not authenticate callers or add another native host.
export function nativeTextColorChildren(
  content: React.ReactNode,
  scope: NativeTextScopeValue,
  style: TextStyle,
  shadowForegroundFallback?: TextStyle['color'],
): React.ReactNode {
  // Older binaries keep the exact ordinary children shape, including scalar
  // receipt strings. A null JSX sibling would silently turn those into arrays.
  return supportsNativeTextColors ? (
    <>
      {content}
      <NativeTextColorMarker
        binding={nativeTextColorBinding(scope)}
        color={style.color}
        fonts={nativeFontPresentation(scope, style)}
        metrics={nativeMetricPresentation(scope, style)}
        decoration={decorateNativeText(scope.decoration)}
        decorationBinding={nativeTextDecorationBinding(scope)}
        decorationStyle={style}
        shadowBinding={nativeTextShadowBinding(scope)}
        shadowUsesForeground={scope.style.textShadowColor === 'currentColor'}
        shadowForegroundFallback={shadowForegroundFallback}
        shadowOffset={resolvedNativeCssTextShadowOffset(style.textShadowOffset)}
      />
    </>
  ) : (
    content
  );
}
function GeneratedParagraph(props: { children: string; style: StyleProp<TextStyle> }) {
  const { children, style } = props;
  const scope = useNativeTextContext();
  const saved = literalInputs.get(props);
  const original = !!saved && unchangedEmission(props, style, children, saved.emission);
  // Flatten a reauthored array into an owned map once. The ordinary native
  // processor then reads that map, rather than observing caller getters twice.
  const nativeStyle =
    supportsNativeTextColors && !original
      ? nativeStyleBorderDeclarations(style as StyleProp<NativeStyle>)
      : style;
  // An unconditional hook keeps identity stable across updates and StrictMode.
  const id = useId();
  const mobile = Platform.OS === 'ios' || Platform.OS === 'android';
  return sealNativeTextEmission(
    <Text
      style={nativeStyle}
      {...(mobile ? { nativeID: GENERATED_TEXT_ORIGIN_CONTRACT.nativeIDPrefix + id } : {})}
    >
      {supportsNativeTextColors ? (
        <>
          {children}
          <NativeTextColorMarker
            binding={original && scope ? nativeTextColorBinding(scope) : undefined}
            color={(nativeStyle as TextStyle).color}
            decoration={original ? decorateNativeText(scope?.decoration) : undefined}
            decorationBinding={original ? nativeTextDecorationBinding(scope) : undefined}
            decorationStyle={nativeStyle as TextStyle}
            shadowBinding={original ? nativeTextShadowBinding(scope) : undefined}
            shadowUsesForeground={original && scope?.style.textShadowColor === 'currentColor'}
            shadowForegroundFallback={original ? saved.shadowForegroundFallback : undefined}
            shadowOffset={resolvedNativeCssTextShadowOffset(
              (nativeStyle as TextStyle).textShadowOffset,
            )}
            fonts={nativeFontPresentation(original ? scope : undefined, nativeStyle as TextStyle)}
            metrics={nativeMetricPresentation(
              original ? scope : undefined,
              nativeStyle as TextStyle,
            )}
          />
        </>
      ) : (
        children
      )}
    </Text>,
    style,
    props,
  );
}
export function renderNativeTextChildren(
  content: React.ReactNode,
  theme: Theme,
  scope: NativeTextScopeValue,
  track?: NativeTextChildRootTracker,
  parentKey = '',
  provenance?: NativeTextProvenance,
): React.ReactNode {
  const items = React.Children.toArray(content),
    result: React.ReactNode[] = [];
  let run: string[] = [];
  const flush = () => {
    if (run.length) {
      const style = nativeTextShadowPresentation(
        nativeTextAlignmentStyle(
          scope.literalStyle ?? scope.style,
          scope.textAlign,
          scope.paragraphDirection ??
            scope.direction ??
            nativeTextParagraphDirection(undefined, undefined, false),
        ),
        scope.style,
        theme.palette.text.primary,
      );
      const element = (
        <GeneratedParagraph key={'native-text:' + result.length} style={style}>
          {run.join('')}
        </GeneratedParagraph>
      );
      literalInputs.set(element.props, {
        style,
        content: run.join(''),
        emission: snapshotEmission(style),
        shadowForegroundFallback: theme.palette.text.primary,
      });
      bindNativeTextEmission(element.props, style, provenance);
      result.push(element);
      run = [];
    }
  };
  for (const [index, child] of items.entries()) {
    // React.Children.toArray has already traversed caller arrays. Its element
    // key clones keep the exact props identity of our owned provider receipt.
    const emittedContent = React.isValidElement<object>(child)
      ? emittedTextContents.get(child.props)
      : undefined;
    if (emittedContent) {
      flush();
      result.push(
        renderNativeTextChildren(emittedContent.source, theme, scope, track, parentKey, provenance),
      );
      continue;
    }

    // JSON string segments preserve arbitrary React keys, including lone UTF16
    // surrogates, without allowing a child key to impersonate a path separator.
    const segment = React.isValidElement(child) ? (child.key ?? index) : index;
    const key = parentKey + '/' + JSON.stringify(String(segment));
    const literal =
      React.isValidElement<{ style?: StyleProp<TextStyle>; children?: React.ReactNode }>(child) &&
      child.type === GeneratedParagraph
        ? literalInputs.get(child.props)
        : undefined;
    if (
      literal &&
      React.isValidElement<{ style?: StyleProp<TextStyle>; children?: React.ReactNode }>(child) &&
      unchangedEmission(child.props, literal.style, literal.content, literal.emission)
    ) {
      if (scope.nativeText) result.push(literal.content);
      else if (literal.content) run.push(literal.content);
      continue;
    }
    if (typeof child === 'string' || typeof child === 'number' || typeof child === 'bigint') {
      if (scope.nativeText) {
        result.push(child);
        continue;
      }
      if (String(child)) run.push(String(child));
      continue;
    }
    flush();
    if (
      React.isValidElement<{
        children?: React.ReactNode;
        style?: StyleProp<NativeStyle>;
        ref?: React.Ref<object>;
      }>(child)
    ) {
      if (child.type === React.Fragment)
        result.push(
          React.cloneElement(
            child,
            {},
            renderNativeTextChildren(child.props.children, theme, scope, track, key, provenance),
          ),
        );
      else if (child.type === Text || child.type === View) {
        const input = originalChildInput(child.props);
        const sourceStyle = input ? input.style : child.props.style;
        const resolved = resolveScope(
          theme,
          scope,
          input ? sourceStyle : nativeColorLayer(sourceStyle, 'authored'),
          child.type === Text ? 'text' : 'view',
          child.type === Text ? scope.paragraphDirection : undefined,
        );
        const authoredContent = input ? input.content : child.props.children;
        const sourceContent = authoredContent;
        const element = React.cloneElement(
          child,
          {
            style: resolved.native,
            ...(track ? { ref: track(key, child.props.ref, resolved.value) } : {}),
          },
          <NativeTextStyleContext.Provider value={resolved.value}>
            {child.type === Text
              ? nativeTextColorChildren(
                  renderNativeTextChildren(
                    sourceContent,
                    theme,
                    resolved.value,
                    track,
                    key,
                    resolved.provenance,
                  ),
                  resolved.value,
                  resolved.native,
                  theme.palette.text.primary,
                )
              : renderNativeTextChildren(
                  sourceContent,
                  theme,
                  resolved.value,
                  track,
                  key,
                  resolved.provenance,
                )}
          </NativeTextStyleContext.Provider>,
        );
        if (React.isValidElement<object>(element.props.children))
          emittedTextContents.set(element.props.children.props, { source: sourceContent });
        childInputs.set(element.props, {
          style: sourceStyle,
          content: sourceContent,
          emittedStyle: resolved.native,
          emittedContent: element.props.children,
          emission: snapshotEmission(resolved.native),
        });
        result.push(
          child.type === Text
            ? sealNativeTextElement(element, resolved.native, resolved.provenance)
            : element,
        );
      } else result.push(child);
    } else result.push(child);
  }
  flush();
  return result.length === 1 ? result[0] : result;
}
