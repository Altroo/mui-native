// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
// Finite root selectors use retained CSS and the incoming native candidate.
// No callback replay or mutable latest-render data crosses an opaque wrapper.
import {
  createContext,
  useContext,
  useId,
  useMemo,
  type ReactNode,
  type Ref,
  type ComponentProps,
} from 'react';
import { Platform, View, type StyleProp, type ViewInstance, type ViewProps } from 'react-native';
import {
  NativeTextScope,
  diagnostic,
  applyNativeTextMetrics,
  isNativeTextStyleProperty,
  nativeStyleTextMetrics,
  copyNativeBorderStyle,
  type NativeStyle,
  type StyleContext,
  type Theme,
  type NativePreparedStyle,
  type NativeTextScopeValue,
} from '@altroo/mui-native-system';
import {
  OwnedStructuralHost,
  NativeDirectionOwnerContext as AccordionDirectionOwnerContext,
  ownedStructuralCases,
  prepareNativeTextColorBank,
  supportsNativeTextColors,
  supportsNativeStructuralTextDecoration,
  supportsNativeCurrentColorShadow,
  encodeShadowForegroundFallback,
  supportsNativeTextMetrics,
  supportsNativeTextFonts,
  nativeTextTransportKeys,
  prepareNativeFontBank,
  encodeNativeFontBank,
  type NativeFontBank,
  type NativeFontState,
  prepareNativeMetricBank,
  type OwnedMetricBank,
  type NativeMetricStep,
  type OwnedTextColorBank,
} from '@altroo/mui-native-host/internal/structural-root';
import {
  supportsCSSPeerView,
  type CSSPeerObservation,
  type OwnedProgramme,
} from '@altroo/mui-native-host/internal/css-peer';
import {
  directionOf,
  mergeNativeRootStyle,
  stabilizeAndroidBorderPaint,
} from './nativeControlStyles';
import {
  captureForwardedViewComposition,
  forwardedViewMergeKeys,
  type ForwardedViewComposition,
} from './accordionForwardedViewStyle';
import { directionStyleKeys } from './nativeInlineBorders';
import { snapshotNativeStyleProgramme } from './cardContentCandidates';
import {
  NativeCssPeerView,
  nativeColorSource,
  nativeCssDecorationPlan,
  nativeTextColorBinding,
  retainNativeRootPreparation,
  retainNativeRootCss,
  nativeStyledStyles,
  nativeMetricViewPlan,
  nativeMetricBasis,
  nativeMetricBinding,
  nativeMetricState,
  nativeFontStep,
  nativeAlignmentIsInherited,
  nativeFontBinding,
  nativeFontState,
  prepareNativeRootStyleProjection,
  flattenNativeStyleWithDeclarations,
  sameNativeCssTextShadowOffset,
  prepareStructuralDecorationCases,
  prepareStructuralShadowCases,
  nativeShadowKeys,
  type StructuralShadowCases,
  type StructuralDecorationCases,
} from '@altroo/mui-native-system/internal/prepared-style';

const reportRuntimeError: Parameters<
  NonNullable<typeof ownedStructuralCases>['activation']['acquire']
>[0] = (error) =>
  diagnostic(
    'structural-resolver',
    `Structural resolver failed in generation ${error.generation} (${error.code}): ${error.lastError}. Original candidate retained; runtime status is degraded.`,
  );
const runtime = ownedStructuralCases;
const activation = runtime
  ? Object.freeze({ acquire: () => runtime.activation.acquire(reportRuntimeError) })
  : undefined;

export const AccordionStructuralRootContext = createContext<string | null>(null);
export { AccordionDirectionOwnerContext };
/** Stable identity only. All style input stays bound to the actual forwarded props. */
export function useAccordionStructuralRootMarker(): string | undefined {
  const id = useId();
  return ownedStructuralCases
    ? 'altroo-accordion-root-' +
        Array.from(id, (char) => char.codePointAt(0)!.toString(16)).join('_')
    : undefined;
}
export function useAccordionStructuralRoot(className: unknown): boolean {
  const marker = useContext(AccordionStructuralRootContext);
  return (
    !!ownedStructuralCases &&
    marker !== null &&
    typeof className === 'string' &&
    className.split(/\s+/).includes(marker)
  );
}
type Input = Readonly<{
  theme: Theme;
  programme: StyleProp<NativeStyle>;
  context: StyleContext;
  direction: 'ltr' | 'rtl';
  parent?: NativeTextScopeValue | undefined;
}>;
function textFacet(style: NativeStyle, metrics: Record<string, unknown>) {
  return {
    style: Object.fromEntries(
      // Color stays in the text scope but cannot invalidate View layout cases.
      Object.entries(style).filter(([key]) => key !== 'color' && isNativeTextStyleProperty(key)),
    ),
    metrics,
    direction: style.direction,
  };
}
function sameFacet(
  a: Record<string, unknown>,
  b: Record<string, unknown>,
  hasLiveFontSize = false,
): boolean {
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every(
      (key) =>
        Object.hasOwn(b, key) &&
        (Object.is(a[key], b[key]) ||
          (key === 'textShadowOffset' &&
            sameNativeCssTextShadowOffset(a[key], b[key], hasLiveFontSize))),
    )
  );
}
const directionSources = new WeakSet<object>();
const colorBanks = new WeakMap<object, OwnedTextColorBank>();
const metricBanks = new WeakMap<object, OwnedMetricBank>();
const fontBanks = new WeakMap<object, NativeFontBank>();
const decorationBanks = new WeakMap<object, StructuralDecorationCases>();
const shadowBanks = new WeakMap<object, StructuralShadowCases>();
const shadowKeys = new Set<string>(nativeShadowKeys);
const decorationKeys = new Set([
  'textDecorationLine',
  'textDecorationColor',
  'textDecorationStyle',
]);
const unknownFontBase: NativeFontState = Object.freeze({
  values: Object.freeze(nativeTextTransportKeys.map(() => null)) as NativeFontState['values'],
  blocked: (1 << nativeTextTransportKeys.length) - 1,
});
const metricKeys = new Set(['fontSize', 'lineHeight', 'letterSpacing']);
function withoutMetrics(value: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(value).filter(([key]) => !metricKeys.has(key)));
}
function onlyMetrics(value: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(value).filter(([key]) => metricKeys.has(key)));
}
const colorBarriers = new WeakMap<object, number>();
const factBits = [
  ['lastChild', 1],
  ['firstOfType', 2],
  ['lastOfType', 4],
] as const;
function captureStructuralInput(input: Input): Input {
  const { baseStyle: _base, rootProps: _props, ancestors: _ancestors, ...context } = input.context;
  return {
    theme: input.theme,
    parent: input.parent,
    direction: input.direction,
    context,
    programme: snapshotNativeStyleProgramme(input.programme),
  };
}

/** Only evaluate prepared declarations. Genuine native inline values remain last. */
export function prepareAccordionStructuralCases(input: Input): readonly NativeStyle[] {
  return projectStructuralCases(captureStructuralInput(input));
}

function projectStructuralCases(input: Input): readonly NativeStyle[] {
  const { context, programme } = input;
  // Match NativeTextScope's View inheritance basis, including a colorless
  // explicit parent versus the default scope at the top of the tree.
  const inheritedColor = input.parent ? input.parent.style.color : input.theme.palette.text.primary;
  const projection = prepareNativeRootStyleProjection(input.theme, programme, {
    ...context,
    captureMetricPlan: supportsNativeTextMetrics,
  });
  const { authored } = projection;
  const resolve = (facts?: number) => {
    let observedFacts = 0;
    let computed = projection.ordinary;
    if (facts !== undefined) {
      const read = (bit: number) => {
        observedFacts |= bit;
        return (facts & bit) !== 0;
      };
      computed = projection.resolve({
        get lastChild() {
          return read(1);
        },
        get firstOfType() {
          return read(2);
        },
        get lastOfType() {
          return read(4);
        },
      });
    }
    const merged = mergeNativeRootStyle(input.direction, computed, authored);
    const metrics = nativeStyleTextMetrics([computed, authored]);
    const presentation = applyNativeTextMetrics(merged, computed, metrics) ?? merged;
    const basis = nativeMetricBasis(computed);
    return {
      observedFacts,
      metricBasis: basis,
      metricInput: { presentation, metrics },
      color: presentation.color ?? inheritedColor,
      colorBarrier: nativeColorSource(presentation) === 'authored' && presentation.color != null,
      text: textFacet(presentation, metrics),
      view: Object.fromEntries(
        Object.entries(presentation).filter(([key]) => !isNativeTextStyleProperty(key)),
      ),
    };
  };
  const ordinary = resolve();
  const evaluated: { facts: number; result: ReturnType<typeof resolve> }[] = [];
  const ordinaryFacts = projection.ordinaryFacts;
  let ordinaryCase: (typeof evaluated)[number] | undefined;
  if (ordinaryFacts) {
    let facts = 0;
    let observedFacts = 0;
    for (const [key, bit] of factBits) {
      const value = ordinaryFacts[key];
      if (value === undefined) continue;
      observedFacts |= bit;
      if (value) facts |= bit;
    }
    ordinaryCase = { facts, result: { ...ordinary, observedFacts } };
    evaluated.push(ordinaryCase);
  }
  const physicalCases = Array.from({ length: 8 }, (_, facts) => {
    // If the consulted facts agree, the same prepared rules match. Retain
    // all eight native indices while sharing their equivalent evaluations.
    // A prior case can change cache order through a diagnostic handler.
    const existing = evaluated.find(
      (entry) =>
        ((entry.facts ^ facts) & entry.result.observedFacts) === 0 &&
        (entry !== ordinaryCase || projection.ordinaryFacts === ordinaryFacts),
    );
    if (existing) return existing.result;
    const result = resolve(facts);
    evaluated.push({ facts, result });
    return result;
  });

  // Older native hosts lack direction-safe line measurement. They can
  // still select every case whose inherited direction stays the same.
  const changesDirection = (result: typeof ordinary) =>
    result.text.direction !== ordinary.text.direction;
  const hasDirectionChange = evaluated.some(({ result }) => changesDirection(result));
  const keepsOrdinaryDirection =
    hasDirectionChange && !ownedStructuralCases?.synchronizedDirectionCases;
  const cases = keepsOrdinaryDirection
    ? physicalCases.map((result) => (changesDirection(result) ? ordinary : result))
    : physicalCases;
  const retained = keepsOrdinaryDirection
    ? Array.from(new Set(cases), (result) => ({ result }))
    : evaluated;
  let differentMetrics = false;
  if (supportsNativeTextMetrics) {
    const ordinaryStyles = onlyMetrics(ordinary.text.style);
    const ordinaryMetrics = onlyMetrics(ordinary.text.metrics);
    differentMetrics = retained.some(
      ({ result }) =>
        !sameFacet(ordinaryStyles, onlyMetrics(result.text.style)) ||
        !sameFacet(ordinaryMetrics, onlyMetrics(result.text.metrics)),
    );
  }
  const parentMetrics = nativeMetricBinding(input.parent);
  const baseMetrics = input.parent
    ? nativeMetricState(input.parent)
    : ordinary.metricBasis
      ? ([ordinary.metricBasis.rootSize, null, null, null] as const)
      : undefined;
  const metricPlan = (value: typeof ordinary) =>
    value.metricBasis
      ? nativeMetricViewPlan(
          value.metricInput.presentation,
          value.metricInput.metrics,
          value.metricBasis,
        )
      : undefined;
  const plans =
    supportsNativeTextMetrics && (differentMetrics || parentMetrics)
      ? [ordinary, ...cases].map(metricPlan)
      : undefined;
  const metricsBank =
    supportsNativeTextMetrics &&
    (differentMetrics || parentMetrics) &&
    baseMetrics &&
    plans?.[0] &&
    plans.every((value) => value)
      ? prepareNativeMetricBank(
          plans.slice(1) as NativeMetricStep[],
          plans[0],
          baseMetrics,
          parentMetrics,
        )
      : undefined;
  const parentFonts = nativeFontBinding(input.parent);
  const differentFonts =
    supportsNativeTextFonts &&
    retained.some(({ result }) =>
      nativeTextTransportKeys.some(
        (key) =>
          !Object.is(ordinary.text.style[key], result.text.style[key]) ||
          !Object.is(ordinary.text.metrics[key], result.text.metrics[key]),
      ),
    );
  let fontBank: NativeFontBank | undefined;
  let fontFields: Set<string> | undefined;
  if (supportsNativeTextFonts && (differentFonts || parentFonts)) {
    // Default font inheritance is already present in each real Text's ordinary
    // emission. Unknown base fields use that packet without rereading the theme.
    const fontBase = nativeFontState(input.parent) ?? unknownFontBase;
    const fontStep = ({ metricInput }: typeof ordinary) =>
      nativeFontStep(metricInput.presentation, false, {
        cssValue: metricInput.metrics.textAlign,
        inherited: nativeAlignmentIsInherited(metricInput.metrics),
        captureReset: true,
      });
    const fontOrdinary = fontStep(ordinary);
    const fontCases = cases.map(fontStep);
    fontBank = prepareNativeFontBank(fontCases, fontOrdinary, fontBase, parentFonts);
    if (fontBank) {
      // An authored opaque value cannot be recreated from the native bank.
      const blocked = fontCases.reduce((mask, step) => mask | step.blocked, fontOrdinary.blocked);
      fontFields = new Set(
        nativeTextTransportKeys.filter((_key, index) => !(blocked & (1 << index))),
      );
    }
  }
  const parentColor = nativeTextColorBinding(input.parent);
  // A live parent foreground cannot be sampled to resolve currentColor.
  const needsDecorationSource =
    supportsNativeStructuralTextDecoration &&
    !parentColor &&
    retained.some(({ result }) => {
      const plan = nativeCssDecorationPlan(result.metricInput.presentation);
      return !!plan && Object.keys(plan.declarations).length > 0;
    });
  const decorationData = needsDecorationSource
    ? prepareStructuralDecorationCases(
        cases.map(({ metricInput, color }) => ({ style: metricInput.presentation, color })),
        { style: ordinary.metricInput.presentation, color: ordinary.color },
        input.parent,
      )
    : undefined;
  const inheritedShadowColor = input.parent?.style.textShadowColor;
  const ownOrdinaryShadowColor = ordinary.text.style.textShadowColor;
  function inheritsForegroundShadow(color: unknown) {
    return (
      color === 'currentColor' ||
      ((color == null || color === 'inherit' || color === 'unset') &&
        inheritedShadowColor === 'currentColor')
    );
  }
  const ordinaryShadowUsesForeground = inheritsForegroundShadow(ownOrdinaryShadowColor);
  const usesCurrentColorShadow =
    ordinaryShadowUsesForeground ||
    retained.some(({ result }) => inheritsForegroundShadow(result.text.style.textShadowColor));
  const allowCurrentColorShadow =
    usesCurrentColorShadow &&
    supportsNativeCurrentColorShadow &&
    encodeShadowForegroundFallback(input.theme.palette.text.primary) !== undefined;
  const shadowData = prepareStructuralShadowCases(
    cases.map(({ metricInput }) => metricInput.presentation),
    ordinary.metricInput.presentation,
    input.parent,
    !!parentMetrics,
    allowCurrentColorShadow,
  );
  // Compare each distinct result to ordinary and omit fields already carried
  // by native. When there is no bank, the original owned maps can be compared.
  const facet = (value: Record<string, unknown>) => {
    const metricFacet = metricsBank ? withoutMetrics(value) : value;
    return fontFields?.size || decorationData || shadowData
      ? Object.fromEntries(
          Object.entries(metricFacet).filter(
            ([key]) =>
              !fontFields?.has(key) &&
              !(decorationData && decorationKeys.has(key)) &&
              !(shadowData && shadowKeys.has(key)),
          ),
        )
      : metricFacet;
  };
  const ordinaryStyle = facet(ordinary.text.style);
  const ordinaryMetrics = facet(ordinary.text.metrics);
  const barriers = [...cases, ordinary].reduce(
    (mask, value, index) => mask | (value.colorBarrier ? 1 << index : 0),
    0,
  );
  const bank = prepareNativeTextColorBank(
    cases.map((value) => value.color),
    ordinary.color,
    barriers,
    parentColor,
  );
  const differentText = retained.some(({ result }) => {
    const usesForeground =
      ordinaryShadowUsesForeground || inheritsForegroundShadow(result.text.style.textShadowColor);
    // Geometry and a dependent shadow can use the native candidate only
    // when the changing foreground is representable on the same host.
    const blockedShadow =
      usesForeground &&
      (!allowCurrentColorShadow || !bank) &&
      (!Object.is(ordinary.color, result.color) ||
        (parentColor && ordinary.colorBarrier !== result.colorBarrier));
    return (
      blockedShadow ||
      !sameFacet(ordinaryStyle, facet(result.text.style), parentMetrics !== undefined) ||
      !sameFacet(ordinaryMetrics, facet(result.text.metrics))
    );
  });
  if (differentText) {
    // Preserve the same owned host/ref and descendant state. Ordinary text
    // scopes retain their JS behavior; no native conditional-text claim is made.
    return Array(8).fill(ordinary.view) as NativeStyle[];
  }
  const views = cases.map((value) => value.view);
  if (hasDirectionChange && ownedStructuralCases?.inheritedDirection) directionSources.add(views);
  if (metricsBank) metricBanks.set(views, metricsBank);
  if (fontBank) fontBanks.set(views, fontBank);
  if (decorationData) decorationBanks.set(views, decorationData);
  if (shadowData) shadowBanks.set(views, shadowData);
  if (supportsNativeTextColors) colorBarriers.set(views, barriers);
  if (bank) colorBanks.set(views, bank);
  return views;
}
/** Snapshot genuine inline data once; cache epochs only re-evaluate retained CSS.
 * Keep the projection outside component render closures so it cannot retain
 * children, prop callbacks or a newer render's input through a mutable channel.
 */
export function createAccordionStructuralPreparation(input: Input) {
  const captured = captureStructuralInput(input);
  const project = (): readonly NativeStyle[] =>
    retainNativeRootPreparation(Object.freeze(projectStructuralCases(captured)), project);
  return project();
}

/** Bind only at the actual cooperating root, after its final CSS/native merge. */
export function AccordionRootTextScope({
  cases,
  owner,
  ...props
}: ComponentProps<typeof NativeTextScope> & {
  cases?: readonly NativeStyle[] | undefined;
  owner?: string | undefined;
}) {
  const marker = useContext(AccordionStructuralRootContext);
  const parentDirectionOwner = useContext(AccordionDirectionOwnerContext);
  const bank = cases ? colorBanks.get(cases) : undefined;
  const metrics = cases ? metricBanks.get(cases) : undefined;
  const fonts = cases ? fontBanks.get(cases) : undefined;
  const decoration = cases ? decorationBanks.get(cases) : undefined;
  const shadow = cases ? shadowBanks.get(cases) : undefined;
  const source = owner ?? marker;
  const directionOwner =
    cases || owner ? (cases && directionSources.has(cases) ? source : null) : parentDirectionOwner;
  return (
    <AccordionDirectionOwnerContext.Provider value={directionOwner}>
      <NativeTextScope
        {...props}
        colorBinding={source && bank ? { owner: source, key: bank.key } : undefined}
        metricBinding={
          source && metrics ? { owner: source, key: metrics.key, steps: [] } : undefined
        }
        fontBinding={source && fonts ? { owner: source, key: fonts.key, steps: [] } : undefined}
        structuralShadow={source && shadow ? { owner: source, ...shadow } : undefined}
        structuralDecoration={
          source && decoration ? { owner: source, source: decoration } : undefined
        }
      />
    </AccordionDirectionOwnerContext.Provider>
  );
}

type DirectionPresentation = Readonly<{
  owner: string;
  ltr: Record<string, unknown>;
  rtl: Record<string, unknown>;
}>;

// Registration is private to the patched RN View. It does not inspect or
// mutate arbitrary style objects, and stock View ignores the optional handoff.
const forwardedViewHost = Symbol.for('altroo.mui-native.forwarded-view.v1');
// An admitted View needs the stable native peer backend even when a later
// render drops its selector. The JS patch alone cannot provide that leaf.
type RegisterForwardedView = (
  style: NativeStyle,
  host: typeof ForwardedCollapseView,
  ref: Ref<ViewInstance> | undefined,
  compose: (
    style: unknown,
    owns: (style: object) => boolean,
  ) => ForwardedViewComposition | undefined,
) => void;
const registerForwardedView = supportsCSSPeerView
  ? (Object.getOwnPropertyDescriptor(View, forwardedViewHost)?.value as
      | RegisterForwardedView
      | undefined)
  : undefined;
const emptyForwardedView: NativePreparedStyle = Object.freeze({ sheets: Object.freeze([]) });
type ForwardedView = Readonly<{
  owner: string | undefined;
  prepared: NativePreparedStyle;
  project?:
    | ((overrides?: NativeStyle) => ReturnType<typeof prepareAccordionSlotDirection>)
    | undefined;
}>;
type ForwardedInlineDirection = {
  presentation: DirectionPresentation | undefined;
  view: ForwardedView | undefined;
  ordinary: readonly unknown[];
  composedOrdinary: NativeStyle | undefined;
};
const forwardedInlineDirections = new WeakMap<object, ForwardedInlineDirection>();

function projectForwardedComposition(
  composition: ForwardedViewComposition,
  entry: ForwardedInlineDirection | undefined,
  captured?: NativeStyle,
) {
  const ordinary = entry?.composedOrdinary;
  if (!entry?.view?.project || !ordinary) return undefined;
  const { inline, before, after } = composition;
  if (captured) {
    const inputs = { ...before, ...ordinary, ...after };
    if (
      !forwardedViewMergeKeys.every(
        (key) =>
          Object.hasOwn(captured, key) === Object.hasOwn(inputs, key) &&
          Object.is(captured[key], inputs[key]),
      )
    )
      return undefined;
  }
  if (
    !forwardedViewMergeKeys.every((key) => {
      const own = Object.getOwnPropertyDescriptor(inline, key);
      return own
        ? own.enumerable &&
            Object.hasOwn(own, 'value') &&
            Object.hasOwn(ordinary, key) &&
            Object.is(own.value, ordinary[key])
        : !Object.hasOwn(ordinary, key);
    })
  )
    return undefined;

  const overrides =
    !Object.hasOwn(after, 'direction') &&
    !Object.hasOwn(inline, 'direction') &&
    Object.hasOwn(before, 'direction')
      ? { ...after, direction: before.direction }
      : after;
  const direction = overrides.direction;
  if (direction != null && direction !== 'ltr' && direction !== 'rtl' && direction !== 'inherit')
    return undefined;

  const projection = entry.view.project(overrides);
  if (!projection) return undefined;
  // A remapped edge still masks an earlier value that the original inline
  // declaration had overwritten in React Native's array.
  const maskedBefore = new Set(
    forwardedViewMergeKeys.filter(
      (key) => Object.hasOwn(inline, key) && Object.hasOwn(before, key),
    ),
  );
  const keys = forwardedViewMergeKeys.filter(
    (key) => !Object.is(inline[key], projection.style[key]),
  );
  const layer = keys.length
    ? applyForwardedDirection(
        inline,
        Object.fromEntries(keys.map((key) => [key, projection.style[key]])),
        maskedBefore,
      )
    : inline;
  const { presentation } = projection;
  const resolve = (lane: 'ltr' | 'rtl') => ({
    ...before,
    ...(presentation ? applyForwardedDirection(layer, presentation[lane], maskedBefore) : layer),
    ...after,
  });
  return { layer, resolve, owner: presentation?.owner };
}

function ForwardedCollapseView({
  altrooForwardedStyle,
  altrooForwardedComposition,
  ref,
  style,
  children,
  ...props
}: ViewProps & {
  altrooForwardedStyle?: NativeStyle | undefined;
  altrooForwardedComposition?: ForwardedViewComposition | undefined;
  ref?: Ref<ViewInstance> | undefined;
}) {
  const composition =
    style === altrooForwardedComposition?.source &&
    altrooForwardedStyle === altrooForwardedComposition?.inline
      ? altrooForwardedComposition
      : undefined;
  const inline = style === altrooForwardedStyle || composition ? altrooForwardedStyle : undefined;
  const entry = inline && forwardedInlineDirections.get(inline);
  const unchanged =
    inline &&
    entry &&
    directionStyleKeys.every((key, index) => {
      const own = Object.getOwnPropertyDescriptor(inline, key);
      return own
        ? Object.hasOwn(own, 'value') && Object.is(own.value, entry.ordinary[index])
        : entry.ordinary[index] === undefined;
    });
  const projected = useMemo(() => {
    if (composition) {
      const result = projectForwardedComposition(composition, entry);
      if (!result) return undefined;
      const { layer, resolve, owner } = result;
      return {
        style: composition.layers.map((value, index) =>
          index === composition.index ? layer : value,
        ),
        presentation: owner
          ? accordionDirectionPresentation(owner, resolve('ltr'), resolve('rtl'))
          : undefined,
      };
    }
    const projection = unchanged ? entry.view?.project?.() : undefined;
    if (!inline || !projection) return undefined;
    const keys = directionStyleKeys.filter((key) => !Object.is(inline[key], projection.style[key]));
    return {
      style: keys.length
        ? applyForwardedDirection(
            inline,
            Object.fromEntries(keys.map((key) => [key, projection.style[key]])),
          )
        : inline,
      presentation: projection.presentation,
    };
  }, [entry, unchanged, inline, composition]);
  return (
    <AccordionStructuralView
      {...props}
      nativeRef={ref ?? null}
      style={projected?.style ?? style}
      prepared={entry?.view?.prepared ?? emptyForwardedView}
      inheritedDirection={projected?.presentation}
    >
      {children}
    </AccordionStructuralView>
  );
}

export function retainAccordionInlineDirection(
  style: StyleProp<NativeStyle>,
  presentation?: DirectionPresentation,
  view?: ForwardedView,
  ref?: Ref<ViewInstance>,
): StyleProp<NativeStyle> {
  if (!presentation && !view?.project && !(view && registerForwardedView)) return style;
  const inline = flattenNativeStyleWithDeclarations([style]);
  if (!inline) return style;
  forwardedInlineDirections.set(inline, {
    presentation,
    view,
    ordinary: directionStyleKeys.map((key) => inline[key]),
    composedOrdinary: view?.project
      ? Object.fromEntries(
          forwardedViewMergeKeys
            .filter((key) => Object.hasOwn(inline, key))
            .map((key) => [key, inline[key]]),
        )
      : undefined,
  });
  if (view)
    registerForwardedView?.(inline, ForwardedCollapseView, ref, captureForwardedViewComposition);
  return inline;
}

function applyForwardedDirection(
  inline: NativeStyle,
  value: DirectionPresentation['ltr'],
  maskedBefore?: ReadonlySet<string>,
): NativeStyle {
  const projected = copyNativeBorderStyle<NativeStyle>(inline, { ...inline }) as NativeStyle &
    Record<string, unknown>;
  for (const [key, entry] of Object.entries(value)) {
    if (entry === undefined && !maskedBefore?.has(key)) delete projected[key];
    else projected[key] = entry;
  }
  return projected;
}

/** Prepare only the view edges whose final native presentation follows this owner. */
export function prepareAccordionInheritedDirection(
  owner: string | undefined,
  theme: Theme,
  programme: StyleProp<NativeStyle>,
  context: StyleContext,
  ordinary: NativeStyle,
): { style: NativeStyle; presentation?: DirectionPresentation | undefined } | undefined {
  if (
    !owner ||
    !programme ||
    typeof programme !== 'object' ||
    !ownedStructuralCases?.inheritedDirection
  )
    return undefined;
  const metadata = nativeStyledStyles.get(programme);
  const snapshot = metadata?.capturedNative;
  const layers = metadata?.authored;
  // A forwarded Collapse project can protect logical edges even when only
  // its original layer survives. Retain the existing paired path for a sole
  // marker without a protected projector.
  const soleLayer = Array.isArray(layers) && layers.length === 1 ? layers[0] : undefined;
  const forwarded =
    soleLayer && typeof soleLayer === 'object'
      ? forwardedInlineDirections.get(soleLayer)
      : undefined;
  const pair =
    snapshot &&
    forwarded &&
    !forwarded.view?.project &&
    forwarded.presentation?.owner === owner &&
    directionStyleKeys.every((key, i) => Object.is(snapshot[key], forwarded.ordinary[i]))
      ? forwarded.presentation
      : undefined;
  const prepare = (inline: NativeStyle | undefined) =>
    prepareNativeRootStyleProjection(
      theme,
      retainNativeRootCss(inline, programme, inline !== undefined),
      { ...context, protectPhysicalGeometry: true },
    );
  const baseline = prepare(snapshot);
  const resolve = (projection: ReturnType<typeof prepare>, direction: 'ltr' | 'rtl') =>
    mergeNativeRootStyle(direction, projection.resolve(undefined, direction), projection.authored);
  const before = { ltr: resolve(baseline, 'ltr'), rtl: resolve(baseline, 'rtl') };
  const parentDirection = context.parentDirection === 'rtl' ? 'rtl' : 'ltr';
  // A live inline alias can change after CSS captures it. Keep that render
  // ordinary unless the prepared edges match the emitted native style.
  if (directionStyleKeys.some((key) => !Object.is(before[parentDirection][key], ordinary[key])))
    return undefined;
  const composition =
    snapshot &&
    Array.isArray(layers) &&
    layers.some(
      (value: unknown) =>
        value !== null && typeof value === 'object' && forwardedInlineDirections.has(value),
    )
      ? captureForwardedViewComposition(layers, (value) => forwardedInlineDirections.has(value))
      : undefined;
  const composedEntry = composition && forwardedInlineDirections.get(composition.inline);
  const composed =
    composition && composedEntry?.view?.owner === owner
      ? projectForwardedComposition(composition, composedEntry, snapshot)
      : undefined;
  if ((!pair && !composed) || !snapshot) {
    const presentation = accordionDirectionPresentation(owner, before.ltr, before.rtl);
    return presentation && { style: ordinary, presentation };
  }

  const choose = (direction: 'ltr' | 'rtl') => {
    // The receiver's local direction selects the forwarded edge bank. Keep
    // its own literal direction instead of writing the donor's synthesized one.
    const local = directionOf(before[direction].direction, direction);
    if (!composed) {
      return resolve(prepare(applyForwardedDirection(snapshot, pair![local])), direction);
    }
    const values = composed.resolve(local);
    const merged = copyNativeBorderStyle(snapshot, { ...snapshot });
    for (const key of forwardedViewMergeKeys) {
      if (key === 'direction') continue;
      if (Object.hasOwn(values, key)) Reflect.set(merged, key, values[key]);
      else Reflect.deleteProperty(merged, key);
    }
    return resolve(prepare(merged), direction);
  };
  const ltr = choose('ltr');
  const rtl = choose('rtl');
  const current = parentDirection === 'rtl' ? rtl : ltr;
  const keys = composed ? forwardedViewMergeKeys : directionStyleKeys;
  const changed = keys.filter((key) => !Object.is(current[key], ordinary[key]));
  const projected = changed.length
    ? applyForwardedDirection(
        ordinary,
        Object.fromEntries(changed.map((key) => [key, current[key]])),
      )
    : ordinary;
  const style =
    projected === ordinary
      ? ordinary
      : (applyNativeTextMetrics(projected, ordinary, nativeStyleTextMetrics(ordinary)) ??
        projected);
  return { style, presentation: accordionDirectionPresentation(owner, ltr, rtl) };
}

function accordionDirectionPresentation(
  owner: string,
  ltr: NativeStyle,
  rtl: NativeStyle,
): DirectionPresentation | undefined {
  const varying = directionStyleKeys.filter((key) => !Object.is(ltr[key], rtl[key]));
  if (
    !varying.length ||
    varying.some((key) =>
      [ltr[key], rtl[key]].some(
        (value) => value != null && typeof value !== 'number' && typeof value !== 'string',
      ),
    )
  )
    return undefined;
  const project = (value: NativeStyle) =>
    Object.fromEntries(varying.map((key) => [key, value[key]]));
  return { owner, ltr: project(ltr), rtl: project(rtl) };
}

export function snapshotAccordionSlotInline(authored: StyleProp<NativeStyle>) {
  const snapshot = flattenNativeStyleWithDeclarations(authored) ?? undefined;
  return snapshot
    ? applyNativeTextMetrics(snapshot, snapshot, nativeStyleTextMetrics(authored))
    : undefined;
}

/** Evaluate the same slot cascade and inline snapshot for either inherited direction. */
export function prepareAccordionSlotDirection(
  owner: string,
  theme: Theme,
  programme: StyleProp<NativeStyle>,
  context: StyleContext,
  inline: NativeStyle | undefined,
):
  | { computed: NativeStyle; style: NativeStyle; presentation?: DirectionPresentation | undefined }
  | undefined {
  const projection = prepareNativeRootStyleProjection(
    theme,
    retainNativeRootCss(inline, programme, inline !== undefined),
    {
      ...context,
      protectPhysicalGeometry: context.protectPhysicalGeometry ?? true,
      // Stock View cannot receive the prepared cases. Protect its border
      // aliases on refresh without pinning Yoga to the preceding direction.
      protectPhysicalPaint: !registerForwardedView && Platform.OS === 'android',
    },
  );
  const resolve = (direction: 'ltr' | 'rtl'): { computed: NativeStyle; style: NativeStyle } => {
    const computed = projection.resolve(undefined, direction);
    const merged = mergeNativeRootStyle(direction, computed, inline);
    return {
      computed,
      style: stabilizeAndroidBorderPaint(merged, directionOf(merged.direction, direction)),
    };
  };
  const ltr = resolve('ltr');
  const rtl = resolve('rtl');
  const current = context.parentDirection === 'rtl' ? rtl : ltr;
  const changesEdges = directionStyleKeys.some(
    (key) => key !== 'direction' && !Object.is(ltr.style[key], rtl.style[key]),
  );
  if (!changesEdges) {
    // Keep CSS edge precedence even when both projections agree. Give Yoga
    // inheritance back when protection synthesized a direction for this slot.
    const style = current.style;
    if (
      ltr.computed.direction === rtl.computed.direction ||
      Object.hasOwn(inline ?? {}, 'direction')
    )
      return { ...current, presentation: undefined };
    const inherited = copyNativeBorderStyle<NativeStyle>(style, { ...style });
    delete (inherited as { direction?: NativeStyle['direction'] }).direction;
    return { ...current, style: inherited, presentation: undefined };
  }
  const presentation = accordionDirectionPresentation(owner, ltr.style, rtl.style);
  return presentation && { ...current, presentation };
}

export function AccordionStructuralView({
  cases,
  basis,
  inheritedDirection,
  presentation,
  style,
  nativeRef,
  children,
  prepared,
  classNames,
  observation,
  ...props
}: ViewProps & {
  cases?: readonly NativeStyle[] | undefined;
  prepared?: NativePreparedStyle | undefined;
  classNames?: readonly string[] | undefined;
  basis?: 'parent' | undefined;
  inheritedDirection?: DirectionPresentation | undefined;
  observation?: CSSPeerObservation | null | undefined;
  presentation?: NativeStyle | undefined;
  nativeRef: Ref<ViewInstance>;
  children: ReactNode;
}) {
  const marker = useContext(AccordionStructuralRootContext);
  if (cases && (!ownedStructuralCases || !activation))
    throw Error('Native Accordion selector support is unavailable');
  const owner = ownedStructuralCases?.parentSelectors && marker ? marker : undefined;
  if (basis && !owner) throw Error('Native Accordion parent selection requires its source owner');
  // The source clock owns its animated fields even at a resting endpoint.
  // Deferring them avoids a native endpoint followed by a delayed JS snap-back.
  // Non-animated structural fields remain eligible for pre-layout selection.
  const encoded =
    cases && ownedStructuralCases
      ? (cases.length === 16 ? ownedStructuralCases.encodeAdjacent : ownedStructuralCases.encode)(
          ownedStructuralCases.profile,
          cases.map((value) => ({ ...value, ...presentation })),
        )
      : undefined;
  if (cases?.length === 16 && (!owner || basis !== 'parent'))
    throw Error('Adjacent cases require their source parent');
  const directional =
    !encoded &&
    inheritedDirection &&
    ownedStructuralCases?.inheritedDirection &&
    (!presentation ||
      Object.keys(presentation).every(
        (key) =>
          !Object.hasOwn(inheritedDirection.ltr, key) &&
          !Object.hasOwn(inheritedDirection.rtl, key),
      ))
      ? ownedStructuralCases.inheritedDirection(
          ownedStructuralCases.profile,
          inheritedDirection.ltr,
          inheritedDirection.rtl,
        )
      : undefined;
  const programme: OwnedProgramme | undefined =
    encoded && ownedStructuralCases
      ? cases?.length === 16
        ? {
            schema: 3,
            profile: ownedStructuralCases.profile,
            cases: encoded,
            basis: 'parent',
            owner: owner!,
            observation: observation ?? null,
          }
        : {
            schema: 2,
            profile: ownedStructuralCases.profile,
            cases: encoded,
            ...(basis ? { basis } : {}),
            ...(owner ? { owner } : {}),
            ...(!basis && owner && cases && directionSources.has(cases)
              ? { directionSource: true }
              : {}),
            ...(!basis && owner && cases && colorBarriers.has(cases)
              ? { textColorBarriers: colorBarriers.get(cases)! }
              : {}),
            ...(!basis && owner && cases && metricBanks.has(cases)
              ? { textMetrics: metricBanks.get(cases)! }
              : {}),
            ...(!basis && owner && cases && fontBanks.has(cases)
              ? { textFonts: encodeNativeFontBank(fontBanks.get(cases)!) }
              : {}),
            ...(!basis && owner && cases && decorationBanks.has(cases)
              ? { textDecoration: decorationBanks.get(cases)!.key }
              : {}),
            ...(!basis && owner && cases && shadowBanks.has(cases)
              ? { textShadow: shadowBanks.get(cases)!.key }
              : {}),
            ...(!basis && owner && cases && colorBanks.has(cases)
              ? { textColors: colorBanks.get(cases)! }
              : {}),
          }
      : directional && inheritedDirection && ownedStructuralCases
        ? {
            schema: 5,
            profile: ownedStructuralCases.profile,
            owner: inheritedDirection.owner,
            cases: [directional.normal, directional.last],
          }
        : undefined;
  // A constant leaf component preserves body state if an opaque root changes
  // which classes it forwards. Mode changes are props on the same v2 host.
  if (prepared)
    return (
      <NativeCssPeerView
        {...props}
        ref={nativeRef}
        style={style}
        prepared={prepared}
        classNames={classNames ?? []}
        selector={
          programme && ownedStructuralCases && activation
            ? {
                Host: OwnedStructuralHost,
                Native: ownedStructuralCases.Native,
                activation,
                programme,
              }
            : undefined
        }
      >
        {children}
      </NativeCssPeerView>
    );
  if (!programme || !ownedStructuralCases || !activation)
    throw Error('A selector-only native root requires its cases');
  return (
    <OwnedStructuralHost
      {...props}
      Native={ownedStructuralCases.Native}
      activation={activation}
      ref={nativeRef}
      style={style}
      normalPaddingBottom={0}
      lastPaddingBottom={0}
      ownedProgramme={programme}
    >
      {children}
    </OwnedStructuralHost>
  );
}

/** Immutable binary readiness; an older app keeps its existing ordinary ornament. */
export const hasAccordionParentSelectors = ownedStructuralCases?.parentSelectors === true;
