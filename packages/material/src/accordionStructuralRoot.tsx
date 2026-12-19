// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
// Finite root selectors use retained CSS and the incoming native candidate.
// No callback replay or mutable latest-render data crosses an opaque wrapper.
import {
  createContext,
  useContext,
  useId,
  type ReactNode,
  type Ref,
  type ComponentProps,
} from 'react';
import { type StyleProp, type ViewInstance, type ViewProps } from 'react-native';
import {
  NativeTextScope,
  diagnostic,
  applyNativeTextMetrics,
  isNativeTextStyleProperty,
  nativeStyleTextMetrics,
  type NativeStyle,
  type StyleContext,
  type Theme,
  type NativePreparedStyle,
  type NativeTextScopeValue,
} from '@altroo/mui-native-system';
import {
  OwnedStructuralHost,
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
import type { CSSPeerObservation, OwnedProgramme } from '@altroo/mui-native-host/internal/css-peer';
import { mergeNativeRootStyle } from './nativeControlStyles';
import { snapshotNativeStyleProgramme } from './cardContentCandidates';
import {
  NativeCssPeerView,
  nativeColorSource,
  nativeCssDecorationPlan,
  nativeTextColorBinding,
  retainNativeRootPreparation,
  nativeMetricViewPlan,
  nativeMetricBasis,
  nativeMetricBinding,
  nativeMetricState,
  nativeFontStep,
  nativeAlignmentIsInherited,
  nativeFontBinding,
  nativeFontState,
  prepareNativeRootStyleProjection,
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

  // Live direction still belongs to the ordinary text and layout update.
  // Keep the other selector cases eligible, including their text banks.
  const changesDirection = (result: typeof ordinary) =>
    result.text.direction !== ordinary.text.direction;
  const hasDirectionChange = evaluated.some(({ result }) => changesDirection(result));
  const cases = hasDirectionChange
    ? physicalCases.map((result) => (changesDirection(result) ? ordinary : result))
    : physicalCases;
  const retained = hasDirectionChange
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
  const bank = cases ? colorBanks.get(cases) : undefined;
  const metrics = cases ? metricBanks.get(cases) : undefined;
  const fonts = cases ? fontBanks.get(cases) : undefined;
  const decoration = cases ? decorationBanks.get(cases) : undefined;
  const shadow = cases ? shadowBanks.get(cases) : undefined;
  const source = owner ?? marker;
  return (
    <NativeTextScope
      {...props}
      colorBinding={source && bank ? { owner: source, key: bank.key } : undefined}
      metricBinding={source && metrics ? { owner: source, key: metrics.key, steps: [] } : undefined}
      fontBinding={source && fonts ? { owner: source, key: fonts.key, steps: [] } : undefined}
      structuralShadow={source && shadow ? { owner: source, ...shadow } : undefined}
      structuralDecoration={
        source && decoration ? { owner: source, source: decoration } : undefined
      }
    />
  );
}

export function AccordionStructuralView({
  cases,
  basis,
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
