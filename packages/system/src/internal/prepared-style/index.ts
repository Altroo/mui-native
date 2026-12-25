// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
// Canonical metadata identity for first-party candidate compilation. No new map.
export {
  nativeStyledStyles,
  nativeInlineStyle,
  retainNativeRootCss,
  sameNativeRootCss,
  snapshotNativeRootCss,
} from '../../nativeStyledMetadata';
export type { NativePreparedSheet } from '../../nativeStyledMetadata';

export {
  NativeRootHandoffContext,
  NativeRootStyleForwardContext,
  useNativeRootStyleForward,
  clearNativeRootStyleForward,
  registerNativeRoot,
  isNativeCooperatingRoot,
  nativeCooperatingRootTarget,
  useNativeRootHandoff,
  useNativeRootHandoffForward,
  retainNativeRootPreparation,
  refreshNativeRootPreparation,
} from '../../nativeRootHandoff';
export type {
  NativeRootHandoff,
  NativeRootHandoffSource,
  NativeRootHandoffSnapshot,
  NativeRootStyleInput,
  NativeRootPreparation,
  NativeRootOutput,
} from '../../nativeRootHandoff';

export {
  useNativeRootSnapshotScope,
  retainNativeRootSnapshotProps,
  retainNativeRootSnapshotElement,
  nativeRootSnapshotClassName,
} from '../../nativeRootStyleSnapshots';

export { nativeTextIntentStyleServices } from '../../nativeTextConditions';
export { normalizeTextStyle } from '../../nativeText';
export { useNativeTextScopeRoot } from '../../nativeTextRegistry';
export { nativeTextElementProvenance } from '../../nativeTextProvenance';
export type { NativeTextProvenance, NativeTextNormalization } from '../../nativeTextProvenance';

export {
  rebaseNativeComponentStyle,
  prepareNativeCompositeSource,
} from '../../nativePreparedComponent';

export {
  nativeCssProgram,
  serializeNativeCss,
  nativeCssProgramTree,
  retainNativeCssProgram,
} from '../../nativeCssProgram';

export { nativeAlternateDirectionStyle, prepareNativeRootStyleProjection } from '../../sx';

export {
  reevaluateNativeStyle,
  refreshNativeStyle,
  retainNativeStyleTransform,
  nativeStyleInsertions,
} from '../../nativeStyleEvaluation';

export {
  NativeCssRootBoundary,
  NativeCssInsertionScope,
  useNativeStyleCache,
  useNativeStyleCacheRevision,
} from '../../nativeStyleCacheScope';

export { useNativeDefaultPropsSource, useNativeSourceDefaultProps } from '../../defaultProps';

export {
  NativeStructuralFactsContext,
  useNativeStructuralFacts,
} from '../../nativeStructuralFacts';
export type { NativeStructuralFacts } from '../../nativeStructuralFacts';

export { nativeMemoType } from '../../nativeMemoInterop';

export { nativeCssClassIdentities } from '../../nativeCssPeerIdentity';
export type { NativeStyleClassIdentity } from '../../nativeCssPeerIdentity';

export { NativeCssPeerView } from '../../nativeCssPeerView';

export { nativeColorLayer, nativeColorSource } from '../../nativeColorSources';

export { inheritNativeTextColorBinding, nativeTextColorBinding } from '../../nativeColorSources';
export { nativeTextColorChildren } from '../../textScope';

export {
  nativeMetricPlan,
  nativeMetricBasis,
  nativeMetricViewPlan,
  nativeAlignmentIsInherited,
} from '../../nativeText';
export {
  nativeMetricBinding,
  nativeMetricState,
  nativeMetricTypographyTail,
  retainNativeMetricScope,
} from '../../nativeMetricSources';

export {
  nativeFontPlan,
  nativeFontStep,
  nativeFontBinding,
  nativeFontState,
  retainNativeFontScope,
} from '../../nativeFontSources';

export { nativeTextShadowPresentation } from '../../nativeText';
export { sameNativeCssTextShadowOffset } from '../../shadows';

export {
  nativeCssDecoration,
  nativeCssDecorationValues,
  nativeCssDecorationPlan,
} from '../../textDecoration';

export {
  compileNativeLinearEasing,
  flattenNativeStyleWithTransitions,
  initialNativeCssTransitions,
  nativeStyleTransitions,
  parseNativeCssTransition,
  parseNativeCubicBezier,
  parseNativeStepEasing,
  retainNativeCssTransitions,
} from '../../nativeCssTransitions';
export type { NativeCssTransitions } from '../../nativeCssTransitions';
export { flattenNativeStyleWithDeclarations } from '../../borders';

export {
  prepareStructuralDecorationCases,
  retainStructuralDecorationCases,
  type StructuralDecorationCases,
} from '../../nativeDecorationSources';

export {
  nativeShadowKeys,
  prepareStructuralShadowCases,
  retainStructuralShadowCases,
  type StructuralShadowCases,
} from '../../nativeShadowSources';
