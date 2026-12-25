/* Accordion composition, event ordering and slots adapt MIT-licensed Material UI 9.5.0.
 * Copyright (c) MUI contributors. See NOTICE and upstream/accordion.json.
 * Native layout and interaction: Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
 * Details contract observations: upstream/accordion-details.json. */
import React, { createContext, forwardRef, useContext, useId, useMemo, useState } from 'react';
import {
  Pressable,
  Text,
  View,
  StyleSheet,
  useWindowDimensions,
  type ViewInstance,
  type StyleProp,
} from 'react-native';
import { NativePressable } from '@altroo/mui-native-host';
import {
  NativeTextScope,
  NativeTextStyleContext,
  useNativeTextRootRef,
  useNativeTextContext,
  nativeTextStyleContext,
  useNativeRootProps,
  separateNativeRootProps,
  restoreNativeRootStyle,
  joinClassNames,
  applyNativeTextMetrics,
  nativeStyleTextMetrics,
  nativeStyleBorderDeclarations,
  copyNativeBorderStyle,
  resolveSlotProps,
  componentRootStyle,
  componentStyle,
  type NativeTextScopeValue,
  type NativeStyle,
  type NativePreparedStyle,
  type Theme,
  type SxProps,
} from '@altroo/mui-native-system';
import {
  NativeCssInsertionScope,
  NativeCssPeerView,
  nativeStyledStyles,
  nativeAlternateDirectionStyle,
  flattenNativeStyleWithDeclarations,
  NativeCssRootBoundary,
  retainNativeStyleTransform,
  nativeCooperatingRootTarget,
  nativeMemoType,
  retainNativeRootCss,
  refreshNativeStyle,
  prepareNativeCompositeSource,
  nativeInlineStyle,
  useNativeStyleCache,
  useNativeStyleCacheRevision,
  useNativeDefaultPropsSource,
} from '@altroo/mui-native-system/internal/prepared-style';
import { NativeStructuralFactsContext } from '@altroo/mui-native-system/internal/prepared-style';
import {
  useAccordionStructure,
  accordionBeforeOrigin,
  AccordionPeerObservationContext,
  type AccordionStructure,
} from './accordionStructure';
import { useAccordionMotion } from './accordionMotion';
import { accordionBeforeStyle, accordionBeforeCases } from './accordionBeforeStyles';
import { ownedStructuralCases } from '@altroo/mui-native-host/internal/structural-root';
import {
  nativePressableDirection,
  retainNativePressableDirection,
} from '@altroo/mui-native-host/internal/pressable-presentation';
import { bindNativePressableDirection } from './nativePressableDirection';
import {
  AccordionStructuralRootContext,
  AccordionDirectionOwnerContext,
  AccordionStructuralView,
  AccordionRootTextScope,
  useAccordionStructuralRootMarker,
  prepareAccordionStructuralCases,
  prepareAccordionSlotDirection,
  snapshotAccordionSlotInline,
  hasAccordionParentSelectors,
} from './accordionStructuralRoot';
import {
  accordionConstructorCss,
  accordionOverrideCss,
  accordionMotionTiming,
} from './nativeAccordionCss';
import {
  AccordionRootMotionScope,
  AccordionRootMotionBoundary,
  useAccordionRootMotion,
} from './accordionRootMotion';
import { nativeButtonModality } from './nativeButtonModality';
import { NativeButtonGroupRules } from './buttonGroupContext';
import { NativeStyleScope, nativeStyleAncestors, useNativeStyleRef } from './nativeStyleScope';
import { Paper } from './layout';
import { NativeRootTextBoundary } from './nativeRootTextBoundary';
import {
  ButtonBase,
  type ButtonBaseState,
  type NativeButtonBaseStyleSheet,
  type ButtonBaseActivationEvent,
} from './buttonBase';
import { Collapse } from './collapse';
import { useControlled } from './formState';
import { useTheme, useNativeStyledTheme } from './themeProvider';
import { useForkRef } from './utils';
import {
  accordionClasses,
  getAccordionActionsUtilityClass,
  getAccordionUtilityClass,
  getAccordionSummaryUtilityClass,
  getAccordionDetailsUtilityClass,
} from './accordionClasses';
import { mergeNativeRootStyle, nativeRootStylePainter } from './nativeControlStyles';
import { directionStyleKeys } from './nativeInlineBorders';
import type {
  AccordionProps,
  NativeAccordionComponent,
  NativeAccordionSummaryComponent,
  AccordionRootSlotProps,
  AccordionOwnerState,
  AccordionSummaryProps,
  AccordionSummaryOwnerState,
  AccordionSummaryRootSlotProps,
  NativeAccordionSlotProps,
  AccordionInnerSlotProps,
  AccordionDetailsProps,
  AccordionActionsProps,
} from './accordionTypes';
export * from './accordionTypes';
export * from './accordionClasses';

interface ExpansionContext {
  expanded: boolean;
  disabled: boolean;
  disableGutters: boolean;
  toggle: (event: ButtonBaseActivationEvent) => void;
}
// Only the summary receives this scope. A nested body accordion owns its own state.
const AccordionContext = createContext<ExpansionContext | null>(null);
// Preserve source slot order and the two reads of a truthy authored class getter.
function slotClasses<Slots extends Record<string, readonly (string | false | undefined)[]>>(
  slots: Slots,
  utility: (slot: string) => string,
  supplied?: object,
): Record<keyof Slots, string> {
  const custom = supplied as Record<string, string | undefined> | undefined;
  return Object.fromEntries(
    Object.entries(slots).map(([key, names]) => [
      key,
      names
        .filter((name): name is string => !!name)
        .map((name) => {
          const generated = utility(name);
          return custom?.[name] ? generated + ' ' + custom[name] : generated;
        })
        .join(' '),
    ]),
  ) as Record<keyof Slots, string>;
}
// Adapt useSlot's layout-only merge order. className is read before copying;
// style may be read again for the optional shallow merge, and ref is read last.
// All other accessors are observed only by the copy, keeping callback inputs and
// the selected native presentation on the same authored values.
function mergeLayoutSlot<
  P extends {
    className?: string | undefined;
    style?: StyleProp<NativeStyle>;
    ref?: React.Ref<ViewInstance> | undefined;
  },
>(slot: P, externalStyle?: StyleProp<NativeStyle>) {
  const className = slot.className;
  const props = { ...slot };
  let inline = props.style;
  let css: StyleProp<NativeStyle> = undefined;
  if (externalStyle || slot.style) {
    const slotStyle = slot.style;
    // Prepared classes travel separately from the native declarations spread by
    // useSlot. Flattening their eager fallback would turn CSS into stale inline paint.
    const preparation = separateNativeRootProps<{ style?: StyleProp<NativeStyle> | undefined }>({
      style: slotStyle,
    });
    const nativeSlotStyle = preparation.props.style;
    if (preparation.prepared) css = restoreNativeRootStyle(preparation, {});
    // Source spreads native declarations once. Keep the selected slot layer
    // as owned data, so later text/border normalization cannot replay getters.
    let snapshot: NativeStyle | undefined;
    if (Array.isArray(nativeSlotStyle)) snapshot = nativeStyleBorderDeclarations(nativeSlotStyle);
    else {
      const flat = StyleSheet.flatten(nativeSlotStyle);
      if (flat) snapshot = copyNativeBorderStyle(flat, { ...flat });
    }
    const selected = applyNativeTextMetrics(
      snapshot,
      snapshot ?? {},
      nativeStyleTextMetrics(nativeSlotStyle),
    );
    const merged = externalStyle
      ? { ...StyleSheet.flatten(externalStyle), ...selected }
      : (selected ?? {});
    if (Object.keys(merged).length || preparation.prepared) {
      props.style = restoreNativeRootStyle(preparation, { style: merged });
      inline = selected;
    }
  }
  return { props, className, inline, css, ref: slot.ref };
}
function frameSlot<P extends Parameters<typeof mergeLayoutSlot>[0]>(
  slot: P,
  generatedClass = true,
) {
  const merged = mergeLayoutSlot(slot);
  return {
    ...merged.props,
    // Transition has no generated class. An empty first getter read must not
    // replace the copied value or introduce an absent className property.
    ...(generatedClass || joinClassNames(merged.className) ? { className: merged.className } : {}),
    ref: merged.ref,
  };
}
// Physical selector rebinding changes presentation, not the classes already
// emitted by the source root. Keep foreign classes through the Paper boundary.
function retainAccordionSourceClasses(
  programme: StyleProp<NativeStyle>,
  source: NativePreparedStyle,
): StyleProp<NativeStyle> {
  if (!source.classTokens) return programme;
  const descriptor =
    programme && typeof programme === 'object' ? nativeStyledStyles.get(programme) : undefined;
  if (!descriptor) throw Error('Expected rebound Accordion CSS');
  const carrier = [programme];
  nativeStyledStyles.set(
    carrier,
    Object.freeze({ ...descriptor, classTokens: source.classTokens }),
  );
  return carrier;
}

interface FrameProps {
  name: string;
  className?: string;
  slot?: string;
  ownerState: object;
  resolved?: AccordionInnerSlotProps<any>;
  component?: React.ComponentType<any> | 'div';
  base?: SxProps;
  states?: string[];
  overrideKeys?: string[];
  children?: React.ReactNode;
}
const EMPTY_SLOT_PROPS: NonNullable<FrameProps['resolved']> = Object.freeze({});
const Frame = forwardRef<ViewInstance, FrameProps>(function Frame(
  {
    name,
    className,
    slot = 'root',
    ownerState: canonicalOwner,
    resolved = EMPTY_SLOT_PROPS,
    component: Component,
    base,
    states,
    overrideKeys,
    children,
  },
  forwarded,
) {
  const parent = useNativeTextContext();
  const {
    sx,
    style,
    className: slotClassName,
    component,
    as,
    ownerState: suppliedOwner,
    ref: slotRef,
    children: _children,
    id,
    ...native
  } = resolved;
  const hostProps: Record<string, unknown> = { ...native };
  const theme = useNativeStyledTheme(resolved.theme);
  const owner = useMemo(
    () => ({ ...suppliedOwner, ...canonicalOwner }),
    [suppliedOwner, canonicalOwner],
  );
  const ref = useForkRef(slotRef, forwarded);
  const { root: scopeRoot, ref: scopeRef } = useNativeTextRootRef(ref);
  const nativeRef = useNativeStyleRef(scopeRoot, scopeRef);
  const styledSlot = !Component;
  const terminal = component || as;
  const selected = Component || terminal || View;
  const Element = typeof selected === 'string' ? View : selected;
  const Host = Element as React.ComponentType<any>;
  const directionOwner = useContext(AccordionDirectionOwnerContext);
  const cooperatingRoot = Element === Paper || nativeCooperatingRootTarget(Element) !== undefined;
  const rootId = useId();
  const forwardedRootClass =
    styledSlot && !cooperatingRoot && Element !== View && Element !== Text
      ? `altroo-accordion-scope-${rootId}`
      : undefined;
  const fullClassName = joinClassNames(className, slotClassName);
  // A terminal that forwards the class and style binds this scope to its own host.
  const scopeClassName = joinClassNames(fullClassName, forwardedRootClass);
  const ancestry = useContext(NativeButtonGroupRules);
  const styleCache = useNativeStyleCache();
  const { width } = useWindowDimensions();
  useNativeStyleCacheRevision();
  // A custom slot replaces the named constructor; as/component only replace
  // its terminal host. Keep raw sx for custom slots and run named CSS solely
  // for the default constructor, preserving useSlot's ownership boundary.
  const arguments_ = {
    ...resolved,
    ...(component ? { as: component } : {}),
    className: fullClassName,
    ref: nativeRef,
    ownerState: owner,
    children,
    theme,
  };
  delete arguments_.component;
  const source = useMemo(
    () =>
      componentRootStyle(
        theme,
        styledSlot ? name : '',
        owner,
        styledSlot ? sx : undefined,
        style,
        {
          styleCache,
          sourceClass: Element === View,
          slot,
          rootSlot: slot,
          width,
          classes: fullClassName.split(/\s+/).filter(Boolean),
          styledProps: arguments_,
          skipVariants: slot !== 'root',
          states,
          overrideKeys: styledSlot ? overrideKeys : [],
          baseStyle: styledSlot ? (typeof base === 'function' ? base(theme) : base) : undefined,
        },
        true,
      ),
    [
      theme,
      styledSlot,
      name,
      owner,
      sx,
      style,
      styleCache,
      slot,
      width,
      fullClassName,
      cooperatingRoot,
      Element,
      states,
      overrideKeys,
      base,
      resolved,
      nativeRef,
      children,
      component,
    ],
  );
  const classes = fullClassName.split(/\s+/).filter(Boolean);
  const parentDirection = parent?.direction ?? theme.direction;
  const styleContext = {
    styleCache,
    width,
    classes,
    ancestors: nativeStyleAncestors(ancestry, { classes }),
    states,
    ...nativeTextStyleContext(parent, source.authored, theme),
    parentDirection,
  };
  const computed = componentStyle(theme, styledSlot ? name : '', owner, undefined, {
    ...styleContext,
    preparedRoot: source.prepared,
  });
  const slotDirection =
    Element === View &&
    directionOwner &&
    ownedStructuralCases?.inheritedDirection &&
    directionStyleKeys.some((key) => key !== 'direction' && Object.hasOwn(computed, key))
      ? prepareAccordionSlotDirection(
          directionOwner,
          theme,
          source.programme,
          styleContext,
          snapshotAccordionSlotInline(source.authored),
        )
      : undefined;
  const motionProperty =
    styledSlot && name === 'MuiAccordionSummary'
      ? slot === 'expandIconWrapper'
        ? 'transform'
        : slot === 'content'
          ? 'margin'
          : undefined
      : undefined;
  const motionDisabled = slot === 'content' && 'disableGutters' in owner && owner.disableGutters;
  // Resolve presentation on the final physical host, including styling-aware
  // terminals hidden behind memo/forwardRef wrappers. The outer boundary is
  // only a fallback when no deeper Box/Paper claims that same element.
  const terminalTiming = useMemo(
    () =>
      motionProperty
        ? {
            // Keep the host eligible for authored timing when gutters remove
            // the default margin transition. Longhands then use CSS initial values.
            declaration: motionDisabled
              ? undefined
              : theme.transitions.create(
                  motionProperty === 'margin' ? ['margin'] : motionProperty,
                  {
                    duration: theme.transitions.duration.shortest,
                  },
                ),
          }
        : undefined,
    [theme, motionProperty, motionDisabled],
  );
  const renderElement = (
    viewStyle: StyleProp<NativeStyle>,
    fallback?: NativeTextScopeValue,
    presentation?: NativeStyle,
  ) => {
    const content = fallback ? (
      <NativeRootTextBoundary parent={parent} fallback={fallback} rootRef={scopeRoot} theme={theme}>
        {children}
      </NativeRootTextBoundary>
    ) : (
      children
    );
    if (Element === View)
      return (
        <AccordionStructuralView
          {...hostProps}
          nativeID={id ?? native.nativeID}
          nativeRef={nativeRef}
          prepared={source.prepared}
          classNames={classes}
          inheritedDirection={slotDirection?.presentation}
          presentation={presentation}
          style={viewStyle}
        >
          {content}
        </AccordionStructuralView>
      );
    return (
      <Host
        {...hostProps}
        nativeID={id ?? native.nativeID}
        ref={cooperatingRoot ? scopeRef : nativeRef}
        {...(Element === Text ? {} : { className: scopeClassName })}
        {...(!styledSlot && Element !== Text
          ? {
              ownerState: owner,
              ...(Object.hasOwn(resolved, 'sx') ? { sx } : {}),
              // Custom replacements receive a native component for the div alias.
              ...(terminal || Object.hasOwn(resolved, 'as')
                ? { as: terminal === 'div' ? View : terminal }
                : {}),
            }
          : {})}
        style={viewStyle}
      >
        {content}
      </Host>
    );
  };
  if (styledSlot || Component === 'div') {
    delete hostProps.theme;
    // Non-root styled slots forward classes to authored terminals. Physical
    // View/Text hosts consume that metadata locally rather than receiving it.
    if (slot === 'root' || Element === View || Element === Text) delete hostProps.classes;
  }
  // Cooperating roots evaluate retained CSS on their own host. Opaque wrappers
  // start from the physical parent's text context and publish their own result
  // when available; the fallback boundary covers a plain native View wrapper.
  const renderResult = (viewStyle: StyleProp<NativeStyle>, presentation?: NativeStyle) =>
    cooperatingRoot ? (
      renderElement(source.programme)
    ) : (
      <NativeStyleScope
        root={scopeRoot}
        theme={theme}
        classes={scopeClassName.split(/\s+/).filter(Boolean)}
        prepared={source.prepared}
        forwardedRootClass={forwardedRootClass}
      >
        <NativeTextScope theme={theme} style={viewStyle}>
          {(viewStyle, _content, fallback) => (
            <NativeTextStyleContext.Provider value={parent}>
              {renderElement(
                retainNativeRootCss(
                  source.authored,
                  source.programme,
                  Object.hasOwn(resolved, 'style'),
                  viewStyle,
                ),
                fallback,
                presentation,
              )}
            </NativeTextStyleContext.Provider>
          )}
        </NativeTextScope>
      </NativeStyleScope>
    );
  const css = slotDirection?.computed ?? computed;
  const merged =
    slotDirection?.style ?? mergeNativeRootStyle(parentDirection, css, source.authored);
  const frameStyle =
    applyNativeTextMetrics(merged, css, nativeStyleTextMetrics([css, source.authored])) ?? merged;
  return (
    <NativeCssInsertionScope
      style={source.computed}
      registerClass={Element !== View && Element !== Text}
    >
      {motionProperty ? (
        <AccordionRootMotionScope
          root={scopeRoot}
          theme={theme}
          ready
          timing={terminalTiming}
          property={motionProperty}
        >
          {(motion) => (
            <AccordionRootMotionBoundary scope={motion} root={scopeRoot} style={frameStyle}>
              {renderResult}
            </AccordionRootMotionBoundary>
          )}
        </AccordionRootMotionScope>
      ) : (
        renderResult(frameStyle)
      )}
    </NativeCssInsertionScope>
  );
});

// Native has no browser pseudo-elements. This ornament consumes retained
// ancestor CSS, including Paper/custom-root overrides, while taking no layout,
// pointer, or accessibility space. Its reserved origin is not a source sibling.
function AccordionBefore({
  sourceTheme,
  timing,
}: {
  sourceTheme: Theme;
  timing: Readonly<{ declaration: unknown }> | undefined;
}) {
  const theme = useTheme();
  const parent = useNativeTextContext();
  const rules = useContext(NativeButtonGroupRules);
  const styleCache = useNativeStyleCache();
  const { width } = useWindowDimensions();
  useNativeStyleCacheRevision();
  const marker = useContext(AccordionStructuralRootContext);
  const observation = useContext(AccordionPeerObservationContext);
  const context = { styleCache, width, ...nativeTextStyleContext(parent, undefined, theme) };
  const style = accordionBeforeStyle(theme, rules, context);
  const cases =
    hasAccordionParentSelectors && marker
      ? accordionBeforeCases(
          theme,
          rules,
          context,
          marker,
          ownedStructuralCases?.peerSelectors === true,
        )
      : undefined;
  // CSS cancels transitions under display:none. A later structural reveal
  // starts at its current endpoint instead of exposing a hidden stale sample.
  const presentation = useAccordionMotion(
    style,
    sourceTheme,
    !timing || style.display === 'none' || !Object.keys(style).length ? undefined : 'before',
    undefined,
    timing,
  );
  if (!Object.keys(style).length && !cases?.some((value) => Object.keys(value).length)) return null;
  const native = {
    nativeID: accordionBeforeOrigin,
    testID: 'mui-accordion-before',
    pointerEvents: 'none' as const,
    accessible: false,
    accessibilityElementsHidden: true,
    importantForAccessibility: 'no-hide-descendants' as const,
  };
  return cases ? (
    <AccordionStructuralView
      {...native}
      nativeRef={null}
      cases={cases}
      basis="parent"
      observation={observation}
      style={[style, presentation]}
      presentation={presentation}
    >
      {null}
    </AccordionStructuralView>
  ) : (
    <View {...native} style={[style, presentation]} />
  );
}

// Cache readiness is separate from physical text handoff registration. Only
// canonical memo metadata reveals Paper here; opaque roots are never executed.
function hasPaperCacheBoundary(root: unknown): boolean {
  let candidate = root;
  const seen = new Set<object>();
  for (let depth = 0; depth < 128; depth++) {
    if (candidate === Paper) return true;
    if (!candidate || (typeof candidate !== 'object' && typeof candidate !== 'function'))
      return false;
    if (seen.has(candidate)) return false;
    seen.add(candidate);
    candidate = nativeMemoType(candidate);
  }
  return false;
}

// Structural notifications repaint retained CSS in this small boundary. They
// must not rerun caller slot getters, owner callbacks, or recreate body children.
function AccordionStructureBoundary({
  root,
  expanded,
  sourceCss,
  observeCache,
  children,
}: {
  root: React.RefObject<ViewInstance | null>;
  expanded: boolean;
  sourceCss: string | undefined;
  observeCache: boolean;
  children(structure: AccordionStructure): React.ReactNode;
}) {
  // Rebind accepted CSS here, without replaying the outer caller's preparation.
  // Direct/opaque View roots lack Paper/Box's boundary. Subscribing known
  // cooperating roots here would replay their own source style callbacks.
  useNativeStyleCacheRevision(observeCache);
  const structure = useAccordionStructure(root, expanded, sourceCss);
  return (
    <NativeStructuralFactsContext.Provider value={structure}>
      <AccordionPeerObservationContext.Provider value={structure.peerObservation ?? null}>
        {children(structure)}
      </AccordionPeerObservationContext.Provider>
    </NativeStructuralFactsContext.Provider>
  );
}

// A native event consumer can retain its first handler. Limit that handler's
// environment to expansion inputs, never the render's complete owner/child tree.
function createAccordionToggle(
  expanded: boolean,
  setExpanded: (value: boolean) => void,
  onChange: AccordionProps['onChange'],
) {
  return (event: ButtonBaseActivationEvent) => {
    setExpanded(!expanded);
    onChange?.(event, !expanded);
  };
}
const AccordionImpl: React.ForwardRefExoticComponent<
  React.PropsWithoutRef<AccordionProps> & React.RefAttributes<ViewInstance>
> = forwardRef<ViewInstance, AccordionProps>(function Accordion(inProps, forwarded) {
  const { props, style: preparedStyle } = useNativeRootProps({
    props: inProps,
    name: 'MuiAccordion',
  });
  const {
    children,
    defaultExpanded = false,
    disabled = false,
    disableGutters = false,
    expanded: expandedProp,
    onChange,
    slots = {},
    slotProps = {},
    component,
    sx,
    style,
    classes,
    className,
    ...other
  } = props;
  const [expanded, setExpanded] = useControlled(expandedProp, defaultExpanded);
  const toggle = useMemo(
    () => createAccordionToggle(expanded, setExpanded, onChange),
    [expanded, onChange, setExpanded],
  );
  const context = useMemo(
    () => ({ expanded, disabled, disableGutters, toggle }),
    [expanded, disabled, disableGutters, toggle],
  );
  const owner: AccordionOwnerState = { ...props, expanded, disabled, disableGutters };
  const composed = slotClasses(
    {
      root: [
        'root',
        !props.square && 'rounded',
        expanded && 'expanded',
        disabled && 'disabled',
        !disableGutters && 'gutters',
      ],
      heading: ['heading'],
      region: ['region'],
    },
    getAccordionUtilityClass,
    classes,
  );
  const mergedRoot = mergeLayoutSlot(resolveSlotProps(slotProps.root, owner) ?? {}, style);
  const root = mergedRoot.props;
  const rootStyle = mergedRoot.inline;
  const rootSlotClass = mergedRoot.className;
  const slotRef = mergedRoot.ref;
  const heading = frameSlot(resolveSlotProps(slotProps.heading, owner) ?? {});
  const { component: transitionTerminal, ...transition } = frameSlot(
    resolveSlotProps(slotProps.transition, owner) ?? {},
    false,
  );
  const region = frameSlot(resolveSlotProps(slotProps.region, owner) ?? {});
  const {
    sx: rootSx,
    style: _mergedRootStyle,
    className: _copiedRootClass,
    component: rootComponent,
    as: rootAs,
    ref: _copiedSlotRef,
    ownerState: suppliedOwner,
    children: _rootChildren,
    ...rootNative
  } = root;
  const ref = useForkRef(slotRef, forwarded);
  const { root: scopeRoot, ref: scopeRef } = useNativeTextRootRef(ref);
  const nativeRef = useNativeStyleRef(scopeRoot, scopeRef);
  const ancestry = useContext(NativeButtonGroupRules);
  const styleCache = useNativeStyleCache();
  const rootNativeProps: Record<string, unknown> = { ...other, ...rootNative };
  const selectedAs = Object.hasOwn(root, 'as') ? rootAs : rootNativeProps.as;
  // An as override replaces the named styled Paper base. A custom root slot
  // owns its own constructor and receives as unchanged, just like useSlot.
  const styledRoot = !slots.root;
  const divRoot = slots.root === 'div';
  const rootSlot = divRoot ? View : slots.root;
  const Root = (rootSlot ??
    (typeof selectedAs === 'string'
      ? View
      : selectedAs || Paper)) as React.ComponentType<AccordionRootSlotProps>;
  const cooperatingRoot = Root === Paper || nativeCooperatingRootTarget(Root) !== undefined;
  const theme = useNativeStyledTheme(rootNativeProps.theme as Theme | undefined),
    parent = useNativeTextContext(),
    { width } = useWindowDimensions();
  if (styledRoot || divRoot) {
    for (const reserved of ['as', 'theme', 'ownerState']) delete rootNativeProps[reserved];
  } else {
    if (Object.hasOwn(root, 'as')) rootNativeProps.as = rootAs;
    if (Object.hasOwn(root, 'sx') || Object.hasOwn(props, 'sx'))
      rootNativeProps.sx = Object.hasOwn(root, 'sx') ? rootSx : sx;
  }
  if (divRoot) {
    // The plain slot owns only the View props. Paper's configuration stays in ownerState.
    rootNativeProps.nativeID = rootNativeProps.id ?? rootNativeProps.nativeID;
    for (const reserved of ['id', 'elevation', 'square', 'variant'])
      delete rootNativeProps[reserved];
  }
  const [summary, ...body] = React.Children.toArray(children);
  if (
    !React.isValidElement<{ id?: string; 'aria-controls'?: string }>(summary) ||
    summary.type === React.Fragment
  )
    throw new Error(
      'MUI Native: Accordion requires a summary element as its first child; use AccordionSummary directly rather than a Fragment.',
    );
  const Transition = slots.transition ?? Collapse;
  const leaf = rootComponent || component;
  const rootChildren = [
    <Frame
      key="heading"
      name="MuiAccordion"
      slot="heading"
      className={composed.heading}
      ownerState={owner}
      resolved={{ accessibilityRole: 'header', ...heading }}
      component={slots.heading}
    >
      <AccordionContext.Provider value={context}>{summary}</AccordionContext.Provider>
    </Frame>,
    <Transition
      key="transition"
      in={expanded}
      timeout="auto"
      {...transition}
      {...(transitionTerminal ? { as: transitionTerminal } : {})}
      {...(Transition === Collapse ? { muiInheritAccordionDirection: true } : {})}
      ownerState={{ ...transition.ownerState, ...owner }}
    >
      <Frame
        name="MuiAccordion"
        slot="region"
        className={composed.region}
        ownerState={owner}
        component={slots.region}
        resolved={{
          role: 'region',
          'aria-labelledby': summary.props.id,
          id: summary.props['aria-controls'],
          ...region,
        }}
      >
        {body}
      </Frame>
    </Transition>,
  ];
  // useSlot forwards unconsumed authored props, then root slot props. Controls
  // stay in ownerState and generated heading/transition children replace input.
  // Preserve explicit undefined and merge native style arrays like source style
  // objects, without exposing the prepared programme to contributor callbacks.
  const rootOwner = { ...suppliedOwner, ...owner };
  const rootArguments: Record<string, unknown> = {
    ...other,
    ...(Object.hasOwn(props, 'classes') ? { classes } : {}),
    ...(Object.hasOwn(props, 'style') ? { style } : {}),
    ...(Object.hasOwn(props, 'sx') ? { sx } : {}),
    ...root,
    className: joinClassNames(composed.root, className, rootSlotClass),
    ref: nativeRef,
    ownerState: rootOwner,
    children: rootChildren,
  };
  delete rootArguments.component;
  if (leaf) rootArguments.component = leaf;
  // The default named styled root consumes classes before Paper. An authored
  // root slot receives them directly and owns its own forwarding policy.
  if (!styledRoot && (Object.hasOwn(root, 'classes') || Object.hasOwn(props, 'classes')))
    rootNativeProps.classes = Object.hasOwn(root, 'classes') ? root.classes : classes;
  if (styledRoot || Root === View) delete rootNativeProps.classes;
  const structuralMarker = useAccordionStructuralRootMarker();
  const rootId = useId();
  const forwardedRootClass =
    styledRoot && !cooperatingRoot && Root !== View
      ? `altroo-accordion-scope-${rootId}`
      : undefined;
  const states = [...(expanded ? ['expanded'] : []), ...(disabled ? ['disabled'] : [])];
  const rootClass = joinClassNames(
    composed.root,
    className,
    rootSlotClass,
    structuralMarker,
    forwardedRootClass,
  );
  const source = componentRootStyle(
    theme,
    styledRoot ? 'MuiAccordion' : '',
    rootOwner,
    styledRoot ? (Object.hasOwn(root, 'sx') ? rootSx : sx) : undefined,
    [preparedStyle, mergedRoot.css],
    {
      styleCache,
      sourceClass: styledRoot,
      classes: rootClass.split(/\s+/).filter(Boolean),
      ...(!cooperatingRoot
        ? {
            ancestors: nativeStyleAncestors(ancestry, {
              classes: rootClass.split(/\s+/).filter(Boolean),
            }),
          }
        : {}),
      protectPhysicalGeometry: true,
      ...(styledRoot ? { overrideSelectors: { region: `& .${accordionClasses.region}` } } : {}),
      styledProps: { ...rootArguments, theme },
      width,
      ...nativeTextStyleContext(parent, [style, rootStyle], theme),
      states,
      overrideKeys: styledRoot
        ? [...(!props.square ? ['rounded'] : []), ...(!disableGutters ? ['gutters'] : [])]
        : [],
      // Bind identity to the accepted source programme, not a newer render's CSS.
      selectorOwner: styledRoot ? structuralMarker : undefined,
      baseProgramme: styledRoot ? accordionConstructorCss(theme, rootOwner) : undefined,
      overrideProgramme: styledRoot ? accordionOverrideCss : undefined,
      baseStyle: styledRoot
        ? {
            position: 'relative',
            direction: parent?.direction ?? theme.direction,
            '&::before': {
              position: 'absolute',
              left: 0,
              right: 0,
              top: -1,
              height: 1,
              opacity: 1,
              backgroundColor: theme.palette.divider,
            },
            '&:first-of-type': { '&::before': { display: 'none' } },
            '&.Mui-expanded': {
              '&::before': { opacity: 0 },
              '&:first-of-type': { marginTop: 0 },
              '&:last-of-type': { marginBottom: 0 },
              ...(!disableGutters ? { margin: '16px 0' } : {}),
            },
            '&.Mui-disabled': { backgroundColor: theme.palette.action.disabledBackground },
            // The original nested & + & rule requires both panels expanded.
            // Its two source classes plus two expanded states have specificity
            // four; the private peer fact supplies the missing adjacent target.
            '&.Mui-expanded.Mui-nativePreviousExpanded.Mui-nativePreviousExpanded::before': {
              display: 'none',
            },
            ...(!props.square
              ? {
                  borderRadius: 0,
                  '&:first-of-type': {
                    '&::before': { display: 'none' },
                    borderTopLeftRadius: theme.shape.borderRadius,
                    borderTopRightRadius: theme.shape.borderRadius,
                  },
                  '&:last-of-type': {
                    borderBottomLeftRadius: theme.shape.borderRadius,
                    borderBottomRightRadius: theme.shape.borderRadius,
                  },
                }
              : {}),
          }
        : undefined,
    },
    true,
  );
  const rootTiming = styledRoot ? accordionMotionTiming(theme, 'root') : undefined;
  const nativeChildren = [
    ...rootChildren,
    <AccordionBefore
      key="native-before"
      sourceTheme={theme}
      timing={styledRoot ? accordionMotionTiming(theme, 'before') : undefined}
    />,
  ];
  // Paper binds retained selectors to the final shared host, including its own classes.
  const rootInline = [source.authored, rootStyle];
  return (
    <NativeCssInsertionScope style={source.computed} registerClass={styledRoot}>
      <AccordionStructureBoundary
        observeCache={!(cooperatingRoot || hasPaperCacheBoundary(Root))}
        root={scopeRoot}
        expanded={expanded}
        sourceCss={
          styledRoot
            ? source.prepared.sheets.find((sheet) => !sheet.ancestor && !sheet.emissionForeign)
                ?.emissionOwner?.css
            : undefined
        }
      >
        {(structure) => {
          const {
            computed,
            programme: reboundProgramme,
            prepared: reboundPrepared,
          } = componentRootStyle(
            theme,
            styledRoot ? 'MuiAccordion' : '',
            rootOwner,
            undefined,
            rootInline,
            {
              preparedRoot: source.prepared,
              styleCache,
              classes: rootClass.split(/\s+/).filter(Boolean),
              ...structure.facts,
              ...(!cooperatingRoot
                ? {
                    ancestors: nativeStyleAncestors(ancestry, {
                      classes: rootClass.split(/\s+/).filter(Boolean),
                      ...structure.facts,
                    }),
                  }
                : {}),
              ...nativeTextStyleContext(parent, rootInline, theme),
              width,
              states: [...states, ...(structure.facts.states ?? [])],
              protectPhysicalGeometry: true,
            },
            true,
          );
          const programme = retainAccordionSourceClasses(reboundProgramme, source.prepared);
          const prepared = source.prepared.classTokens
            ? { ...reboundPrepared, classTokens: source.prepared.classTokens }
            : reboundPrepared;
          const rootMerged = mergeNativeRootStyle(
            parent?.direction ?? theme.direction,
            computed,
            rootInline,
          );
          const rootStyleResult =
            applyNativeTextMetrics(
              rootMerged,
              computed,
              nativeStyleTextMetrics([computed, rootInline]),
            ) ?? rootMerged;
          const structuralCases =
            structuralMarker && Root === View
              ? prepareAccordionStructuralCases({
                  theme,
                  parent,
                  programme,
                  direction: parent?.direction ?? theme.direction,
                  context: {
                    styleCache,
                    width,
                    classes: rootClass.split(/\s+/).filter(Boolean),
                    ...nativeTextStyleContext(parent, rootInline, theme),
                    ...structure.facts,
                    states: [...states, ...(structure.facts.states ?? [])],
                    protectPhysicalGeometry: true,
                  },
                })
              : undefined;
          const renderRoot = (
            viewStyle: StyleProp<NativeStyle>,
            fallback?: NativeTextScopeValue,
            presentation?: NativeStyle,
          ) => (
            <AccordionStructuralRootContext.Provider value={structuralMarker ?? null}>
              {structuralCases ? (
                <AccordionStructuralView
                  {...rootNativeProps}
                  cases={structuralCases}
                  prepared={prepared}
                  classNames={rootClass.split(/\s+/).filter(Boolean)}
                  nativeRef={nativeRef}
                  presentation={presentation}
                  style={viewStyle}
                >
                  {fallback ? (
                    <NativeRootTextBoundary
                      parent={parent}
                      fallback={fallback}
                      rootRef={scopeRoot}
                      theme={theme}
                    >
                      {nativeChildren}
                    </NativeRootTextBoundary>
                  ) : (
                    nativeChildren
                  )}
                </AccordionStructuralView>
              ) : (
                <Root
                  {...rootNativeProps}
                  ref={cooperatingRoot ? scopeRef : nativeRef}
                  {...(leaf && !divRoot && (!styledRoot || Root !== View)
                    ? { component: leaf }
                    : {})}
                  {...(Root === View ? {} : { className: rootClass })}
                  {...(styledRoot || Root === Paper || Root === View
                    ? {}
                    : { ownerState: rootOwner })}
                  style={viewStyle}
                >
                  {fallback ? (
                    <NativeRootTextBoundary
                      parent={parent}
                      fallback={fallback}
                      rootRef={scopeRoot}
                      theme={theme}
                    >
                      {nativeChildren}
                    </NativeRootTextBoundary>
                  ) : (
                    nativeChildren
                  )}
                </Root>
              )}
            </AccordionStructuralRootContext.Provider>
          );
          // First-party roots bind the retained programme to their own physical host.
          // A second text scope here would resolve the same em/% declaration twice.
          return (
            <AccordionRootMotionScope
              root={scopeRoot}
              theme={theme}
              timing={rootTiming}
              ready={
                styledRoot && structure.element !== null && structure.element === scopeRoot.current
              }
            >
              {(motion) => (
                <AccordionRootMotionBoundary
                  scope={motion}
                  root={scopeRoot}
                  style={rootStyleResult}
                >
                  {(presented, presentation) =>
                    cooperatingRoot ? (
                      renderRoot([programme, rootStyle])
                    ) : (
                      <NativeStyleScope
                        root={scopeRoot}
                        theme={theme}
                        classes={rootClass.split(/\s+/).filter(Boolean)}
                        prepared={prepared}
                        forwardedRootClass={forwardedRootClass}
                      >
                        <AccordionRootTextScope
                          owner={structuralMarker}
                          cases={structuralCases}
                          theme={theme}
                          style={presented}
                        >
                          {(viewStyle, _content, fallback) => (
                            <NativeTextStyleContext.Provider value={parent}>
                              {renderRoot(
                                retainNativeRootCss(
                                  rootInline,
                                  programme,
                                  Object.hasOwn(props, 'style') || Object.hasOwn(root, 'style'),
                                  viewStyle,
                                ),
                                fallback,
                                presentation,
                              )}
                            </NativeTextStyleContext.Provider>
                          )}
                        </AccordionRootTextScope>
                      </NativeStyleScope>
                    )
                  }
                </AccordionRootMotionBoundary>
              )}
            </AccordionRootMotionScope>
          );
        }}
      </AccordionStructureBoundary>
    </NativeCssInsertionScope>
  );
});

export const Accordion: NativeAccordionComponent = AccordionImpl as NativeAccordionComponent;

/** Render the named Summary styles on the selected terminal, without constructing ButtonBase. */
function SummaryTerminal({
  component: Terminal,
  host,
  root,
  rootRef,
  theme,
  cooperating,
  hasAuthoredStyle,
  resolveStyle,
  children,
}: {
  component: React.ComponentType<AccordionSummaryRootSlotProps>;
  host: AccordionSummaryRootSlotProps;
  root: React.RefObject<ViewInstance | null>;
  rootRef: React.RefCallback<ViewInstance>;
  theme: Theme;
  cooperating: boolean;
  hasAuthoredStyle: boolean;
  resolveStyle(
    state: ButtonBaseState,
    hovered: boolean,
  ): {
    style: StyleProp<NativeStyle>;
    authored: StyleProp<NativeStyle>;
    programme?: StyleProp<NativeStyle>;
    prepared: NativePreparedStyle;
  };
  children: React.ReactNode;
}) {
  const [pressed, setPressed] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focusVisible, setFocusVisible] = useState(false);
  const motion = useAccordionRootMotion();
  const parent = useNativeTextContext();
  useNativeStyleCacheRevision(!cooperating);
  const ref = useNativeStyleRef(root, rootRef);
  const {
    className,
    component,
    focusVisibleClassName,
    onFocusVisible,
    onClick,
    ownerState: _ownerState,
    ...native
  } = host;
  const disabled = host.disabled === true;
  const suppressFocus = disabled || host.suppressFocusVisible === true;
  if (suppressFocus && focusVisible) setFocusVisible(false);
  if (disabled && pressed) setPressed(false);
  const visible = focusVisible && !suppressFocus;
  const active = !disabled && (pressed || host.testOnly_pressed === true);
  const pointerOver = hovered && !disabled;
  const rootId = useId();
  const forwardedRootClass =
    !cooperating && Terminal !== NativePressable ? `altroo-summary-root-${rootId}` : undefined;
  const classes = joinClassNames(
    className,
    forwardedRootClass,
    visible && focusVisibleClassName,
    active && 'Mui-active',
    pointerOver && 'Mui-hover',
  );
  const { style, authored, programme, prepared } = resolveStyle(
    { pressed: active, focusVisible: visible, disabled },
    pointerOver,
  );
  // The final host style is a new carrier after the text scope has removed
  // text-only properties. Keep the prepared native pair on that exact carrier.
  const direction = Terminal === NativePressable ? nativePressableDirection(style) : undefined;
  const renderHost = (presentation: StyleProp<NativeStyle>, fallback?: NativeTextScopeValue) => {
    const carrier = retainNativeRootCss(authored, programme, hasAuthoredStyle, presentation);
    if (direction && carrier && typeof carrier === 'object')
      retainNativePressableDirection(carrier, direction);
    return (
      <Terminal
        {...native}
        {...(Terminal === NativePressable
          ? {}
          : { className: classes, onClick, ...(component ? { component } : {}) })}
        ref={cooperating ? rootRef : ref}
        style={carrier}
        accessibilityRole={host.accessibilityRole ?? 'button'}
        onPress={onClick}
        onPointerDownCapture={(event) => {
          nativeButtonModality.pointer();
          host.onPointerDownCapture?.(event);
        }}
        onTouchStart={(event) => {
          nativeButtonModality.pointer();
          host.onTouchStart?.(event);
        }}
        onPressIn={(event) => {
          nativeButtonModality.pointer();
          setPressed(!disabled);
          host.onPressIn?.(event);
        }}
        onPressOut={(event) => {
          setPressed(false);
          host.onPressOut?.(event);
        }}
        onHoverIn={(event) => {
          setHovered(true);
          host.onHoverIn?.(event);
        }}
        onHoverOut={(event) => {
          setHovered(false);
          host.onHoverOut?.(event);
        }}
        onFocus={(event) => {
          const visible = !suppressFocus && nativeButtonModality.isKeyboard();
          setFocusVisible(visible);
          if (visible) onFocusVisible?.(event);
          host.onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocusVisible(false);
          host.onBlur?.(event);
        }}
      >
        {fallback ? (
          <NativeRootTextBoundary parent={parent} fallback={fallback} rootRef={root} theme={theme}>
            {children}
          </NativeRootTextBoundary>
        ) : (
          children
        )}
      </Terminal>
    );
  };
  // A cooperating terminal binds the retained CSS to the same native view and owns its scope.
  if (cooperating) return renderHost(style);
  const render = (presentation: StyleProp<NativeStyle>) => (
    <NativeTextScope rootRef={root} theme={theme} style={presentation}>
      {(hostStyle, _content, fallback) => (
        <NativeTextStyleContext.Provider value={parent}>
          {renderHost(hostStyle, fallback)}
        </NativeTextStyleContext.Provider>
      )}
    </NativeTextScope>
  );
  return (
    <NativeStyleScope
      root={root}
      theme={theme}
      classes={classes.split(/\s+/).filter(Boolean)}
      prepared={prepared}
      forwardedRootClass={forwardedRootClass}
    >
      {motion && Terminal !== NativePressable ? (
        <AccordionRootMotionBoundary scope={motion} root={root} style={style}>
          {render}
        </AccordionRootMotionBoundary>
      ) : (
        render(style)
      )}
    </NativeStyleScope>
  );
}

const AccordionSummaryImpl: React.ForwardRefExoticComponent<
  React.PropsWithoutRef<AccordionSummaryProps> & React.RefAttributes<ViewInstance>
> = forwardRef<ViewInstance, AccordionSummaryProps>(function AccordionSummary(inProps, forwarded) {
  const { props, style: preparedStyle } = useNativeRootProps({
    props: inProps,
    name: 'MuiAccordionSummary',
  });
  const {
    children,
    expandIcon,
    slots = {},
    slotProps = {},
    sx,
    style,
    classes,
    className,
    focusVisibleClassName,
    onClick,
    onPress,
    as: explicitAs,
    theme: explicitTheme,
    ...other
  } = props;
  const context = useContext(AccordionContext);
  const ancestry = useContext(NativeButtonGroupRules);
  const owner: AccordionSummaryOwnerState = {
    ...props,
    expanded: context?.expanded,
    disabled: context?.disabled ?? false,
    disableGutters: context?.disableGutters,
  };
  const composed = slotClasses(
    {
      root: [
        'root',
        owner.expanded && 'expanded',
        owner.disabled && 'disabled',
        !owner.disableGutters && 'gutters',
      ],
      focusVisible: ['focusVisible'],
      content: ['content', owner.expanded && 'expanded'],
      expandIconWrapper: ['expandIconWrapper', owner.expanded && 'expanded'],
    },
    getAccordionSummaryUtilityClass,
    classes,
  );
  const root = resolveSlotProps(slotProps.root, owner) ?? {};
  const content = frameSlot(resolveSlotProps(slotProps.content, owner) ?? {});
  const icon = frameSlot(resolveSlotProps(slotProps.expandIconWrapper, owner) ?? {});
  const {
    sx: rootSx,
    style: rootStyle,
    className: rootSlotClass,
    focusVisibleClassName: rootFocusClass,
    ownerState: _ownerState,
    ref: slotRef,
    onClick: rootClick,
    onPress: rootPress,
    children: _rootChildren,
    as: rootAs,
    component: rootComponent,
    theme: slotTheme,
    ...rootNative
  } = root;
  const styledRoot = !slots.root;
  const divRoot = slots.root === 'div';
  const hasSlotAs = Object.hasOwn(root, 'as');
  const rootTarget = hasSlotAs ? rootAs : explicitAs;
  const Terminal = (
    divRoot
      ? NativePressable
      : styledRoot && rootTarget
        ? rootTarget === 'div' || rootTarget === View || rootTarget === Pressable
          ? NativePressable
          : rootTarget
        : undefined
  ) as React.ComponentType<AccordionSummaryRootSlotProps> | undefined;
  const terminalCooperates =
    Terminal && (Terminal === Paper || nativeCooperatingRootTarget(Terminal) !== undefined);
  const hasSlotTheme = Object.hasOwn(root, 'theme');
  const rootTheme = hasSlotTheme ? slotTheme : explicitTheme;
  const mergedRef = useForkRef(slotRef, forwarded);
  const { root: summaryRoot, ref } = useNativeTextRootRef(mergedRef);
  const theme = useNativeStyledTheme(styledRoot ? rootTheme : undefined),
    parent = useNativeTextContext(),
    { width } = useWindowDimensions();
  // Presence matters: an explicit undefined replaces generated additional props upstream.
  const merged = {
    disabled: owner.disabled,
    'aria-expanded': owner.expanded,
    ...other,
    ...rootNative,
  };
  if (divRoot) {
    // Plain replacements enter keyboard navigation only when configured to do so.
    const allowFocus = !merged.disabled || merged.focusableWhenDisabled === true;
    merged.focusable = allowFocus && (merged.focusable ?? merged.tabIndex != null);
    merged.tabIndex = allowFocus ? (merged.tabIndex ?? (merged.focusable ? 0 : -1)) : -1;
    // A literal replacement has no ButtonBase constructor or link selection.
    for (const key of [
      'action',
      'autoFocus',
      'LinkComponent',
      'href',
      'to',
      'disableRipple',
      'disableTouchRipple',
      'focusRipple',
      'focusableWhenDisabled',
    ])
      Reflect.deleteProperty(merged, key);
  }
  const disabled = merged.disabled;
  const ariaExpanded = merged['aria-expanded'];
  const expanded = owner.expanded,
    gutters = !owner.disableGutters;
  const structuralMarker = useAccordionStructuralRootMarker();
  const states = [...(expanded ? ['expanded'] : []), ...(owner.disabled ? ['disabled'] : [])];
  const rootClass = joinClassNames(composed.root, className, rootSlotClass, structuralMarker);
  const focusClass = Object.hasOwn(root, 'focusVisibleClassName')
    ? rootFocusClass
    : joinClassNames(composed.focusVisible, focusVisibleClassName);
  const Root =
    (slots.root === 'div' ? undefined : slots.root) ??
    (ButtonBase as React.ComponentType<AccordionSummaryRootSlotProps>);
  const buttonBaseClass = !Terminal && Root === ButtonBase && 'MuiButtonBase-root';
  const directionOwner = useContext(AccordionDirectionOwnerContext);
  const inheritedDirection =
    ownedStructuralCases?.directionDescendants &&
    directionOwner &&
    (Terminal === NativePressable || (Terminal ? styledRoot : Root === ButtonBase))
      ? { owner: directionOwner, ordinary: parent?.direction ?? theme.direction }
      : undefined;
  // Replacing the slot transfers sx/style ownership to the new constructor.
  // Keep native callback styles composable without resolving its sx here.
  const replacementStyle =
    typeof preparedStyle === 'function' || typeof rootStyle === 'function'
      ? (state: ButtonBaseState) => [
          typeof preparedStyle === 'function' ? preparedStyle(state) : preparedStyle,
          typeof rootStyle === 'function' ? rootStyle(state) : rootStyle,
        ]
      : rootStyle === undefined
        ? preparedStyle
        : preparedStyle === undefined
          ? rootStyle
          : [preparedStyle, rootStyle];
  const summaryTiming = useMemo(
    () =>
      slots.root
        ? undefined
        : {
            declaration: theme.transitions.create(['min-height', 'background-color'], {
              duration: theme.transitions.duration.shortest,
            }),
          },
    [theme, slots.root],
  );
  const styleCache = useNativeStyleCache();
  const defaultsSource = useNativeDefaultPropsSource();
  const source = useMemo(
    () =>
      componentRootStyle(
        theme,
        styledRoot ? 'MuiAccordionSummary' : '',
        { ...owner },
        styledRoot ? (Object.hasOwn(root, 'sx') ? rootSx : sx) : undefined,
        [
          typeof preparedStyle === 'function' ? undefined : preparedStyle,
          typeof rootStyle === 'function' ? undefined : rootStyle,
        ],
        {
          sourceClass: true,
          styleCache,
          classes: joinClassNames(rootClass, buttonBaseClass).split(/\s+/).filter(Boolean),
          rootProps: {
            ...props,
            ...root,
            className: rootClass,
            focusVisibleClassName: focusClass,
            disabled,
            'aria-expanded': ariaExpanded,
            ownerState: owner,
          },
          ...nativeTextStyleContext(parent, typeof style === 'function' ? undefined : style, theme),
          width,
          states,
          overrideKeys: styledRoot && gutters ? ['gutters'] : [],
          baseStyle: styledRoot
            ? {
                width: '100%',
                minHeight: expanded && gutters ? 64 : 48,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'flex-start',
                padding: theme.spacing(0, 2),
                ...(inheritedDirection ? {} : { direction: parent?.direction ?? theme.direction }),
                ...(owner.disabled || disabled
                  ? { opacity: theme.palette.action.disabledOpacity }
                  : {}),
                ...(!theme.focusVisible
                  ? { '&.Mui-focusVisible': { backgroundColor: theme.palette.action.focus } }
                  : {}),
              }
            : undefined,
        },
      ),
    [inProps, context, theme, parent, width, styleCache, defaultsSource, inheritedDirection?.owner],
  );
  const frame = (
    state: ButtonBaseState,
    sheet: NativeButtonBaseStyleSheet | undefined,
    inline: StyleProp<NativeStyle>,
    hovered = false,
  ) =>
    componentRootStyle(
      theme,
      styledRoot ? 'MuiAccordionSummary' : '',
      { ...owner },
      undefined,
      inline,
      {
        preparedRoot: sheet?.sourcePrepared ?? source.prepared,
        styleCache,
        classes: joinClassNames(
          rootClass,
          buttonBaseClass,
          state.focusVisible && focusClass,
          state.pressed && 'Mui-active',
          hovered && !state.disabled && 'Mui-hover',
        )
          .split(/\s+/)
          .filter(Boolean),
        ancestors: terminalCooperates
          ? undefined
          : [
              ...(sheet && !sheet.sourcePrepared ? [sheet] : []),
              ...nativeStyleAncestors(ancestry, {
                classes: joinClassNames(
                  rootClass,
                  buttonBaseClass,
                  state.focusVisible && focusClass,
                  state.pressed && 'Mui-active',
                  hovered && !state.disabled && 'Mui-hover',
                )
                  .split(/\s+/)
                  .filter(Boolean),
              }),
            ],
        ...nativeTextStyleContext(parent, inline, theme),
        ...(inheritedDirection &&
        (!Terminal || Terminal === NativePressable) &&
        ownedStructuralCases?.interactiveDirectionStyles
          ? {
              protectPhysicalGeometry: true,
              alternateParentDirection: inheritedDirection.ordinary === 'rtl' ? 'ltr' : 'rtl',
            }
          : {}),
        width,
        states: [
          ...states,
          ...(state.disabled ? ['disabled'] : []),
          ...(state.focusVisible ? ['focusVisible'] : []),
          ...(state.pressed ? ['active'] : []),
          ...(hovered && !state.disabled ? ['hover'] : []),
        ],
      },
      Boolean(Terminal),
    );
  const sourceFor = useMemo(
    () => (sheet: NativeButtonBaseStyleSheet) =>
      prepareNativeCompositeSource(sheet.prepared!, source.prepared, styleCache),
    [source],
  );
  let nativeHovered = false;
  let baseSheet: NativeButtonBaseStyleSheet | undefined;
  const nativeStyle = (computed: NativeStyle, inline: StyleProp<NativeStyle>) => {
    const ordinaryDirection = parent?.direction ?? theme.direction;
    const terminalDirection = Terminal && inheritedDirection;
    const syntheticDirection = terminalDirection && !Object.hasOwn(computed, 'direction');
    // Preserve the eager style on opaque hosts. A cooperating host reads the
    // retained CSS, which omits this ordinary physical fallback.
    const ordinary = syntheticDirection
      ? copyNativeBorderStyle(computed, { ...computed, direction: ordinaryDirection })
      : computed;
    const bindDirection = Terminal === NativePressable && terminalDirection;
    // Both physical directions must see the same inline aliases from this render.
    const directionInline = bindDirection ? flattenNativeStyleWithDeclarations(inline) : undefined;
    const merged = mergeNativeRootStyle(
      ordinaryDirection,
      ordinary,
      bindDirection ? directionInline : inline,
    );
    const result =
      applyNativeTextMetrics(merged, computed, nativeStyleTextMetrics([computed, inline])) ??
      merged;
    if (bindDirection) {
      const alternate = nativeAlternateDirectionStyle(computed);
      if ((syntheticDirection || alternate) && !Object.hasOwn(directionInline ?? {}, 'direction')) {
        const oppositeDirection = ordinaryDirection === 'rtl' ? 'ltr' : 'rtl';
        const base = alternate ?? ordinary;
        const opposite = copyNativeBorderStyle<NativeStyle>(base, {
          ...base,
          direction: oppositeDirection,
        });
        bindNativePressableDirection(
          result,
          bindDirection,
          mergeNativeRootStyle(oppositeDirection, opposite, directionInline),
        );
      }
    }
    return result;
  };
  let cache:
    | {
        pressed: boolean;
        focused: boolean;
        disabled: boolean;
        hovered: boolean;
        sheet?: NativeButtonBaseStyleSheet;
        style: StyleProp<NativeStyle>;
        computed: NativeStyle;
        authored: StyleProp<NativeStyle>;
        programme?: StyleProp<NativeStyle>;
        prepared: NativePreparedStyle;
      }
    | undefined;
  const styled = (
    state: ButtonBaseState,
    sheet = baseSheet,
    hovered = nativeHovered,
  ): StyleProp<NativeStyle> => {
    baseSheet = sheet;
    nativeHovered = hovered;
    if (
      cache &&
      cache.pressed === state.pressed &&
      cache.focused === state.focusVisible &&
      cache.disabled === state.disabled &&
      cache.hovered === hovered &&
      cache.sheet === sheet
    ) {
      const computed = refreshNativeStyle(cache.computed);
      if (computed !== cache.computed) {
        cache.computed = computed;
        cache.style = nativeStyle(computed, cache.authored);
      }
      return cache.style;
    }
    const authored =
      typeof preparedStyle === 'function' ? preparedStyle(state) : nativeInlineStyle(preparedStyle);
    const slotInline =
      typeof rootStyle === 'function' ? rootStyle(state) : nativeInlineStyle(rootStyle);
    const inline = [authored, slotInline];
    const result = frame(state, sheet, inline, hovered);
    const output = nativeStyle(result.computed, inline);
    cache = {
      pressed: state.pressed,
      focused: state.focusVisible,
      disabled: state.disabled,
      hovered,
      sheet,
      style: output,
      computed: result.computed,
      authored: inline,
      programme: Terminal
        ? retainAccordionSourceClasses(result.programme, source.prepared)
        : result.programme,
      prepared:
        Terminal && source.prepared.classTokens
          ? { ...result.prepared, classTokens: source.prepared.classTokens }
          : result.prepared,
    };
    return output;
  };
  if (typeof Terminal === 'string')
    throw new TypeError('AccordionSummary as expects a native component or the div alias.');
  const accessibilityState = {
    ...other.accessibilityState,
    ...rootNative.accessibilityState,
    ...(ariaExpanded !== undefined ? { expanded: ariaExpanded } : {}),
    ...(disabled !== undefined ? { disabled } : {}),
  };
  const activate = (event: ButtonBaseActivationEvent) => {
    if (disabled) return;
    // Slot callbacks precede expansion and authored callbacks, including when prevented.
    (rootPress ?? rootClick)?.(event);
    context?.toggle(event);
    (onPress ?? onClick)?.(event);
  };
  const summaryContent = (
    <Frame
      name="MuiAccordionSummary"
      slot="content"
      className={composed.content}
      ownerState={owner}
      resolved={content}
      component={slots.content}
      states={states}
      base={{
        textAlign: 'start',
        flexDirection: 'row',
        flexGrow: 1,
        flexShrink: 1,
        minWidth: 0,
        marginTop: expanded && gutters ? 20 : 12,
        marginBottom: expanded && gutters ? 20 : 12,
      }}
    >
      {children}
    </Frame>
  );
  const summaryIcon = expandIcon && (
    <Frame
      name="MuiAccordionSummary"
      slot="expandIconWrapper"
      className={composed.expandIconWrapper}
      ownerState={owner}
      resolved={icon}
      component={slots.expandIconWrapper}
      states={states}
      base={(iconTheme) => ({
        flexShrink: 0,
        color: iconTheme.palette.action.active,
        transform: [{ rotate: expanded ? '180deg' : '0deg' }],
      })}
    >
      {expandIcon}
    </Frame>
  );
  return (
    <NativeCssInsertionScope style={source.computed}>
      <AccordionRootMotionScope
        root={summaryRoot}
        theme={theme}
        ready
        timing={summaryTiming}
        property="summary"
      >
        {() =>
          Terminal ? (
            <SummaryTerminal
              component={Terminal}
              host={{
                ...merged,
                component: rootComponent ?? other.component,
                className: rootClass,
                focusVisibleClassName: focusClass,
                disabled,
                'aria-expanded': ariaExpanded,
                accessibilityState,
                onClick: activate,
              }}
              root={summaryRoot}
              rootRef={ref}
              theme={theme}
              cooperating={Boolean(terminalCooperates)}
              hasAuthoredStyle={Object.hasOwn(props, 'style') || Object.hasOwn(root, 'style')}
              resolveStyle={(state, hovered) => {
                styled(state, undefined, hovered);
                return cache!;
              }}
            >
              {summaryContent}
              {summaryIcon}
            </SummaryTerminal>
          ) : (
            <Root
              focusRipple={false}
              disableRipple
              {...other}
              {...rootNative}
              {...(!styledRoot && (hasSlotTheme || Object.hasOwn(props, 'theme'))
                ? { theme: rootTheme }
                : {})}
              ref={ref}
              component={rootComponent ?? other.component}
              {...(!styledRoot && (hasSlotAs || Object.hasOwn(props, 'as'))
                ? { as: rootTarget }
                : {})}
              className={rootClass}
              {...(Root === ButtonBase && inheritedDirection
                ? { _muiNativeInheritedDirection: inheritedDirection }
                : {})}
              {...(styledRoot && Root === ButtonBase
                ? {
                    _muiNativeSourceStyle: sourceFor,
                    _muiNativeStyle: (
                      state: ButtonBaseState,
                      sheet: NativeButtonBaseStyleSheet,
                      hovered?: boolean,
                    ) => {
                      styled(state, sheet, hovered);
                      return { computed: cache!.computed, authored: cache!.authored };
                    },
                    _muiNativeClassName: rootClass,
                    _muiNativeClassMetadata: { root: rootClass, focusVisible: focusClass },
                  }
                : { focusVisibleClassName: focusClass })}
              {...(styledRoot && Root === ButtonBase ? {} : { ownerState: owner })}
              {...(!styledRoot && (Object.hasOwn(root, 'sx') || Object.hasOwn(props, 'sx'))
                ? { sx: Object.hasOwn(root, 'sx') ? rootSx : sx }
                : {})}
              disabled={disabled}
              aria-expanded={ariaExpanded}
              accessibilityState={accessibilityState}
              {...(styledRoot
                ? { style: styled }
                : Object.hasOwn(root, 'style') ||
                    Object.hasOwn(props, 'style') ||
                    replacementStyle !== undefined
                  ? { style: replacementStyle }
                  : {})}
              onClick={activate}
            >
              {summaryContent}
              {summaryIcon}
            </Root>
          )
        }
      </AccordionRootMotionScope>
    </NativeCssInsertionScope>
  );
});

export const AccordionSummary = AccordionSummaryImpl as NativeAccordionSummaryComponent;

interface NativeAccordionDetailsComponent
  extends Omit<
    React.ForwardRefExoticComponent<
      React.PropsWithoutRef<AccordionDetailsProps> & React.RefAttributes<ViewInstance>
    >,
    never
  > {
  (props: AccordionDetailsProps & React.RefAttributes<ViewInstance>): React.JSX.Element;
}
export const AccordionDetails: NativeAccordionDetailsComponent = forwardRef<
  ViewInstance,
  AccordionDetailsProps
>(function AccordionDetails(inProps, ref) {
  const { root: scopeRoot, ref: scopeRef } = useNativeTextRootRef(ref);
  const styleRef = useNativeStyleRef(scopeRoot, scopeRef);
  const { props, style: preparedStyle } = useNativeRootProps({
    props: inProps,
    name: 'MuiAccordionDetails',
  });
  const {
    classes,
    className,
    component: Component = View,
    as,
    theme: explicitTheme,
    ownerState: _ownerState,
    children,
    sx,
    style,
    ...native
  } = props as AccordionDetailsProps & Pick<NativeAccordionSlotProps, 'ownerState'>;
  const selected = Component === View && as ? as : Component;
  const Root = selected === 'div' ? View : selected;
  const Host = (Root === View ? NativeCssPeerView : Root) as React.ComponentType<any>;
  const styleCache = useNativeStyleCache();
  const ancestry = useContext(NativeButtonGroupRules);
  const theme = useNativeStyledTheme(explicitTheme),
    parent = useNativeTextContext(),
    { width } = useWindowDimensions();
  const utility = getAccordionDetailsUtilityClass('root');
  // composeClasses intentionally reads an active custom class accessor twice.
  const rootClass = joinClassNames(
    classes?.root ? `${utility} ${classes.root}` : utility,
    className,
  );
  const tokens = rootClass.split(/\s+/).filter(Boolean);
  const {
    computed: resolved,
    authored,
    prepared,
  } = componentRootStyle(
    theme,
    'MuiAccordionDetails',
    props as unknown as Record<string, unknown>,
    sx,
    preparedStyle,
    {
      width,
      styleCache,
      sourceClass: Root === View,
      ...nativeTextStyleContext(parent, style, theme),
      classes: tokens,
      ancestors: nativeStyleAncestors(ancestry, { classes: tokens }),
      rootProps: {
        ...props,
        ...(props.component && !as ? { as: Component } : {}),
        className: rootClass,
      },
      baseStyle: { padding: theme.spacing(1, 2, 2) },
    },
  );
  const paint = nativeRootStylePainter(parent?.direction ?? theme.direction, authored);
  const computed = retainNativeStyleTransform(paint(resolved), resolved, paint);
  return (
    <NativeCssRootBoundary style={resolved} registerClass={false}>
      {() => (
        <NativeStyleScope root={scopeRoot} theme={theme} classes={tokens} prepared={prepared}>
          <NativeTextScope
            rootRef={scopeRoot}
            theme={theme}
            style={refreshNativeStyle(computed)}
            content={children}
          >
            {(style, content) => (
              <Host
                {...native}
                {...(Root === View ? { prepared, classNames: tokens } : { className: rootClass })}
                {...(Component !== View && as ? { as } : {})}
                ref={styleRef}
                style={style}
              >
                {content}
              </Host>
            )}
          </NativeTextScope>
        </NativeStyleScope>
      )}
    </NativeCssRootBoundary>
  );
}) as NativeAccordionDetailsComponent;
interface NativeAccordionActionsComponent
  extends React.ForwardRefExoticComponent<
    React.PropsWithoutRef<AccordionActionsProps> & React.RefAttributes<ViewInstance>
  > {
  (props: AccordionActionsProps & React.RefAttributes<ViewInstance>): React.JSX.Element;
}
export const AccordionActions: NativeAccordionActionsComponent = forwardRef<
  ViewInstance,
  AccordionActionsProps
>(function AccordionActions(inProps, ref) {
  const { props, style: preparedStyle } = useNativeRootProps({
    props: inProps,
    name: 'MuiAccordionActions',
  });
  const {
    classes,
    className,
    component: Component = View,
    as,
    theme: explicitTheme,
    ref: slotRef,
    ownerState: _ownerState,
    children,
    disableSpacing = false,
    id,
    sx,
    style,
    ...native
  } = props as AccordionActionsProps & Pick<NativeAccordionSlotProps, 'ownerState'>;
  const selected = Component === View && as ? as : Component;
  const Root = selected === 'div' ? View : selected;
  const Host = (Root === View ? NativeCssPeerView : Root) as React.ComponentType<any>;
  const styleCache = useNativeStyleCache();
  const ancestry = useContext(NativeButtonGroupRules);
  const mergedRef = useForkRef(ref, slotRef);
  const { root: scopeRoot, ref: scopeRef } = useNativeTextRootRef(mergedRef);
  const styleRef = useNativeStyleRef(scopeRoot, scopeRef);
  const theme = useNativeStyledTheme(explicitTheme),
    parent = useNativeTextContext(),
    { width } = useWindowDimensions();
  const token = (slot: 'root' | 'spacing') => {
    let value = getAccordionActionsUtilityClass(slot);
    // Match composeClasses: a truthy active entry is read once again when appended.
    if (classes && classes[slot]) value += ' ' + classes[slot];
    return value;
  };
  const rootClass = joinClassNames(token('root'), !disableSpacing && token('spacing'), className);
  const owner = { ...props, disableSpacing };
  const { disableSpacing: _disableSpacing, ...styledProps } = props;
  const tokens = rootClass.split(/\s+/).filter(Boolean);
  const {
    computed: resolved,
    authored,
    prepared,
  } = componentRootStyle(theme, 'MuiAccordionActions', owner, sx, preparedStyle, {
    width,
    styleCache,
    sourceClass: Root === View,
    ...nativeTextStyleContext(parent, style, theme),
    slot: 'root',
    overrideKeys: disableSpacing ? [] : ['spacing'],
    classes: tokens,
    ancestors: nativeStyleAncestors(ancestry, { classes: tokens }),
    rootProps: {
      ...styledProps,
      ...(as || Component !== View ? { as: as ?? Component } : {}),
      className: rootClass,
    },
    baseStyle: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      padding: 8,
      // Yoga gap preserves caller-owned children and mirrors with the native row direction.
      columnGap: disableSpacing ? 0 : 8,
    },
  });
  // Keep native array precedence: an inline gap does not erase a named columnGap.
  return (
    <NativeCssRootBoundary style={resolved} registerClass={false}>
      {() => (
        <NativeStyleScope root={scopeRoot} theme={theme} classes={tokens} prepared={prepared}>
          <NativeTextScope
            rootRef={scopeRoot}
            theme={theme}
            style={[refreshNativeStyle(resolved), authored]}
            content={children}
          >
            {(rootStyle, content) => (
              <Host
                {...native}
                nativeID={id ?? native.nativeID}
                {...(Root === View
                  ? { prepared, classNames: tokens }
                  : { className: rootClass, ...(Component !== View ? { ownerState: owner } : {}) })}
                {...(Component !== View && as ? { as } : {})}
                ref={styleRef}
                style={rootStyle}
              >
                {content}
              </Host>
            )}
          </NativeTextScope>
        </NativeStyleScope>
      )}
    </NativeCssRootBoundary>
  );
}) as NativeAccordionActionsComponent;
