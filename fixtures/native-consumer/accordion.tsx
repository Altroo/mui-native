// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
import React from 'react';
import {
  Pressable,
  View,
  type PressableProps,
  type ViewInstance,
  type ViewProps,
} from 'react-native';
import {
  Accordion,
  AccordionSummary,
  AccordionDetails,
  AccordionActions,
  Button,
  type AccordionOwnerState,
  type AccordionSummaryOwnProps,
  type AccordionSummaryRootSlotProps,
  type AccordionSummaryTypeMap,
  type CollapseProps,
} from '@mui/material';
import DeepAccordion, { type AccordionProps } from '@mui/material/Accordion';
import DeepSummary, {
  type AccordionSummaryOwnProps as DeepSummaryOwnProps,
  type AccordionSummaryProps,
  type AccordionSummaryTypeMap as DeepSummaryTypeMap,
} from '@mui/material/AccordionSummary';
import DeepDetails from '@mui/material/AccordionDetails';
import { createTheme, styled, type ComponentsPropsList } from '@mui/material/styles';
import DeepActions from '@mui/material/AccordionActions';
import classes, { getAccordionUtilityClass } from '@mui/material/Accordion/accordionClasses';
import summaryClasses from '@mui/material/AccordionSummary/accordionSummaryClasses';
import detailsClasses from '@mui/material/AccordionDetails/accordionDetailsClasses';
import actionsClasses from '@mui/material/AccordionActions/accordionActionsClasses';
export const rootProps: AccordionProps = {
  children: 'Example',
  slotProps: {
    root: (owner: AccordionOwnerState) => ({ testID: owner.expanded ? 'open' : 'closed' }),
    transition: { timeout: 'auto', unmountOnExit: true },
  },
};
const ForwardingTransition = React.forwardRef<ViewInstance, CollapseProps>(
  function ForwardingTransition({ as: Root = View, children }, ref) {
    return <Root ref={ref}>{children}</Root>;
  },
);
export const customTransition = (
  <DeepAccordion
    slots={{ transition: ForwardingTransition }}
    slotProps={{ transition: { component: View, as: View } }}
  >
    <DeepSummary>Summary</DeepSummary>
    <DeepDetails>Body</DeepDetails>
  </DeepAccordion>
);
// Wrappers often expose just the Summary's own props without ButtonBase.
const summaryStyle: AccordionSummaryOwnProps = {
  sx: (theme) => ({ color: theme.palette.text.primary }),
};
const deepSummaryStyle: DeepSummaryOwnProps = { sx: { minHeight: 48 } };
// @ts-expect-error A string is not a System style expression.
export const invalidSummaryStyle: DeepSummaryOwnProps = { sx: 'red' };
export const content = (
  <Accordion
    ref={React.createRef<ViewInstance>()}
    onChange={(event, next) => {
      void event.nativeEvent;
      void next;
    }}
  >
    <AccordionSummary
      {...summaryStyle}
      id="settings"
      aria-controls="settings-body"
      expandIcon="Expand"
    >
      Settings
    </AccordionSummary>
    <AccordionDetails>Native body</AccordionDetails>
    <AccordionActions disableSpacing>
      <Button>Save</Button>
    </AccordionActions>
  </Accordion>
);
export const deep = (
  <DeepAccordion defaultExpanded>
    <DeepSummary {...deepSummaryStyle}>Details</DeepSummary>
    <DeepDetails>Body</DeepDetails>
    <DeepActions>Done</DeepActions>
  </DeepAccordion>
);
export const slot = React.forwardRef<ViewInstance, AccordionSummaryRootSlotProps>(
  function SummaryRoot({ ownerState, children }, ref) {
    return (
      <View ref={ref} accessibilityState={{ expanded: ownerState?.expanded }}>
        {children}
      </View>
    );
  },
);
export const identifiers: string[] = [
  classes.expanded,
  getAccordionUtilityClass('region'),
  summaryClasses.content,
  detailsClasses.root,
  actionsClasses.spacing,
];
// @ts-expect-error Expansion is a boolean, not a string.
export const badExpanded = <DeepAccordion expanded="yes">Body</DeepAccordion>;
const browserRef = React.createRef<HTMLDivElement>();
// @ts-expect-error Native refs cannot accept browser element refs.
export const badRef = <DeepAccordion ref={browserRef}>Body</DeepAccordion>;
// @ts-expect-error The first-level component requires content.
export const missingChildren = <Accordion />;

const TrackingRoot = React.forwardRef<ViewInstance, PressableProps & { tracking: string }>(
  ({ tracking, ...props }, ref) => <Pressable {...props} nativeID={tracking} ref={ref} />,
);
export const summaryMap: AccordionSummaryTypeMap<{ analytics: boolean }, typeof TrackingRoot> = {
  props: { analytics: true, expandIcon: 'Expand' },
  defaultComponent: TrackingRoot,
};
export const summaryDeepMap: DeepSummaryTypeMap<{ analytics: boolean }, typeof TrackingRoot> =
  summaryMap;
export const trackingProps: AccordionSummaryProps<typeof TrackingRoot> = {
  component: TrackingRoot,
  tracking: 'settings',
};
export const trackedSummary = (
  <DeepSummary component={TrackingRoot} tracking="settings" ref={React.createRef<ViewInstance>()}>
    Settings
  </DeepSummary>
);
export const trackedSummarySpread = <DeepSummary {...trackingProps}>Settings</DeepSummary>;
export const missingTracking = (
  // @ts-expect-error A custom root keeps its required native data.
  <AccordionSummary component={TrackingRoot}>Settings</AccordionSummary>
);
// @ts-expect-error Custom root data requires the associated component.
export const strayTracking = <DeepSummary tracking="settings">Settings</DeepSummary>;
export const customSummaryBrowserRef = (
  // @ts-expect-error The custom root's ref still targets a native view.
  <DeepSummary component={TrackingRoot} tracking="settings" ref={browserRef}>
    Settings
  </DeepSummary>
);

type Destination = { kind: 'account'; username: string } | { kind: 'billing'; invoice: number };
const DestinationRoot = React.forwardRef<ViewInstance, PressableProps & Destination>(
  (props, ref) => {
    const id = props.kind === 'account' ? props.username : String(props.invoice);
    return <Pressable nativeID={id} ref={ref} />;
  },
);
export const destination = (
  <DeepSummary component={DestinationRoot} kind="billing" invoice={42}>
    Billing
  </DeepSummary>
);
export const invalidDestination = (
  // @ts-expect-error The chosen native root branch requires its own data.
  <DeepSummary component={DestinationRoot} kind="billing" username="account">
    Billing
  </DeepSummary>
);
// Keep a browser-only member visible even when the native tsconfig omits lib.dom.
type BrowserSummaryHandle = HTMLDivElement & { innerHTML: string };
const BrowserRoot = React.forwardRef<BrowserSummaryHandle>((props, ref) => (
  <div {...props} ref={ref} />
));
export const invalidRoot = (
  // @ts-expect-error Browser handles cannot back the native Summary root.
  <DeepSummary component={BrowserRoot}>Browser</DeepSummary>
);

const OptionalRoot = React.forwardRef<ViewInstance, PressableProps & { tracking?: string }>(
  ({ tracking, ...props }, ref) => <Pressable {...props} nativeID={tracking} ref={ref} />,
);
const invalidOptionalProps = { component: OptionalRoot, tracking: 123 };
// @ts-expect-error Spreading props cannot bypass the declared native root type.
export const invalidOptional = <DeepSummary {...invalidOptionalProps}>Invalid</DeepSummary>;

export const extractedProps: React.ComponentProps<typeof DeepSummary> = {
  component: View,
  expandIcon: 'Expand',
};
export const divSummaryProps: AccordionSummaryProps<'div'> = {
  component: 'div',
  ref: React.createRef<ViewInstance>(),
  testID: 'div-summary',
};
export const summaryDivAlias = <DeepSummary {...divSummaryProps}>Account</DeepSummary>;
export const summaryDivTheme = createTheme({
  components: { MuiAccordionSummary: { defaultProps: { component: 'div' } } },
});
export const invalidSummaryDivRef = (
  // @ts-expect-error The div compatibility alias still requires a native ref.
  <DeepSummary component="div" ref={React.createRef<BrowserSummaryHandle>()}>
    Account
  </DeepSummary>
);
export const summarySlotDivAlias = (
  <AccordionSummary slotProps={{ root: { component: 'div' } }}>Account</AccordionSummary>
);
const innerSlotRef = React.createRef<ViewInstance>();
export const innerSlotDivAliases = (
  <DeepAccordion
    defaultExpanded
    slotProps={{
      heading: { as: 'div', ref: innerSlotRef },
      region: (owner) => ({ component: 'div', testID: owner.expanded ? 'open' : 'closed' }),
    }}
  >
    <DeepSummary
      expandIcon="Expand"
      slotProps={{
        content: { as: 'div' },
        expandIconWrapper: (owner) => ({
          component: 'div',
          testID: owner.expanded ? 'expanded-icon' : 'collapsed-icon',
        }),
      }}
    >
      Account
    </DeepSummary>
  </DeepAccordion>
);
export const innerSlotDivTheme = createTheme({
  components: {
    MuiAccordion: {
      defaultProps: {
        slotProps: { heading: { component: 'div', as: undefined }, region: { as: 'div' } },
      },
    },
    MuiAccordionSummary: {
      defaultProps: {
        slotProps: { content: { component: 'div' }, expandIconWrapper: { as: 'div' } },
      },
    },
  },
});

const InnerSlot = React.forwardRef<
  ViewInstance,
  { as?: React.ComponentType<any>; children?: React.ReactNode }
>(function InnerSlot({ as: Terminal = View, children }, ref) {
  return <Terminal ref={ref}>{children}</Terminal>;
});
export const replacementInnerSlotAliases = (
  <DeepAccordion
    slots={{ heading: InnerSlot, region: InnerSlot }}
    slotProps={{ heading: { as: 'div' }, region: { component: 'div' } }}
  >
    <DeepSummary
      slots={{ content: InnerSlot, expandIconWrapper: InnerSlot }}
      slotProps={{ content: { component: 'div' }, expandIconWrapper: { as: 'div' } }}
      expandIcon="Expand"
    >
      Account
    </DeepSummary>
  </DeepAccordion>
);

export const unsupportedHeadingTag = (
  // @ts-expect-error The native alias is limited to div.
  <DeepAccordion slotProps={{ heading: { as: 'h3' } }}>Account</DeepAccordion>
);
export const unsupportedContentTag = (
  // @ts-expect-error The native alias is limited to div.
  <DeepSummary slotProps={{ content: { component: 'span' } }}>Account</DeepSummary>
);
export const innerSlotBrowserRef = (
  // @ts-expect-error A div alias still mounts a native View.
  <DeepAccordion slotProps={{ region: { component: 'div', ref: browserRef } }}>
    Account
  </DeepAccordion>
);

export const divSlotReplacements = (
  <DeepAccordion
    defaultExpanded
    slots={{ root: 'div', heading: 'div', region: 'div' }}
    slotProps={{ root: { ref: innerSlotRef, style: { paddingTop: 7 } } }}
  >
    <DeepSummary
      expandIcon="Expand"
      slots={{ root: 'div', content: 'div', expandIconWrapper: 'div' }}
      slotProps={{
        root: (owner) => ({ ref: innerSlotRef, testID: owner.expanded ? 'open' : 'closed' }),
      }}
    >
      Account
    </DeepSummary>
  </DeepAccordion>
);
const TrackingViewRoot = React.forwardRef<ViewInstance, ViewProps & { tracking: string }>(
  ({ tracking, ...props }, ref) => <View {...props} nativeID={tracking} ref={ref} />,
);
export const divSlotSupersedesTerminal = (
  <DeepAccordion
    as={TrackingViewRoot}
    component={TrackingViewRoot}
    slots={{ root: 'div' }}
    slotProps={{ root: { as: TrackingViewRoot, component: TrackingViewRoot } }}
  >
    <DeepSummary
      as={TrackingRoot}
      component={TrackingRoot}
      slots={{ root: 'div' }}
      slotProps={{ root: { as: TrackingRoot, component: TrackingRoot } }}
    >
      Account
    </DeepSummary>
  </DeepAccordion>
);
export const divSlotDefaults = createTheme({
  components: {
    MuiAccordion: { defaultProps: { slots: { root: 'div', heading: 'div', region: 'div' } } },
    MuiAccordionSummary: {
      defaultProps: { slots: { root: 'div', content: 'div', expandIconWrapper: 'div' } },
    },
  },
});
export const invalidDivReplacementRef = (
  // @ts-expect-error A literal root replacement maps to a native pressable view.
  <DeepSummary slots={{ root: 'div' }} slotProps={{ root: { ref: browserRef } }}>
    Account
  </DeepSummary>
);
export const trackedSummaryWithInnerReplacement = (
  <DeepSummary component={TrackingRoot} tracking="settings" slots={{ content: 'div' }}>
    Account
  </DeepSummary>
);
export const missingTrackingWithInnerReplacement = (
  // @ts-expect-error An inner replacement leaves the custom Summary root active.
  <DeepSummary component={TrackingRoot} slots={{ content: 'div' }}>
    Account
  </DeepSummary>
);
export const invalidHeadingReplacement = (
  // @ts-expect-error The div alias does not accept arbitrary web element names.
  <DeepAccordion slots={{ heading: 'h3' }}>Account</DeepAccordion>
);
export const invalidTransitionReplacement = (
  // @ts-expect-error The transition slot requires a native transition component.
  <DeepAccordion slots={{ transition: 'div' }}>Account</DeepAccordion>
);

export const unsupportedSummaryTag = (
  // @ts-expect-error Only the div compatibility alias maps to a native host.
  <DeepSummary component="span">Account</DeepSummary>
);
export const summaryDefaults: Partial<ComponentsPropsList['MuiAccordionSummary']> = {
  component: View,
};
export const summaryTheme = createTheme({
  components: { MuiAccordionSummary: { defaultProps: summaryDefaults } },
});
const StyledSummary = styled(DeepSummary)({ opacity: 0.8 });
export const styledSummaryDivAlias = (
  <StyledSummary component="div" ref={React.createRef<ViewInstance>()}>
    Account
  </StyledSummary>
);
export const styledSummary = (
  <StyledSummary
    component={View}
    disabled
    expandIcon="Expand"
    ref={React.createRef<ViewInstance>()}
  >
    Settings
  </StyledSummary>
);

export const configuredStyledSummary = (
  <StyledSummary component={OptionalRoot}>Settings</StyledSummary>
);
export const invalidExtractedRoot: React.ComponentProps<typeof DeepSummary> = {
  // @ts-expect-error Extracted defaults must reject declared DOM refs as well.
  component: BrowserRoot,
};

const conditionalTracking =
  Math.random() > 0.5 ? { component: TrackingRoot, tracking: 'settings' } : {};
export const conditionalSummary = <DeepSummary {...conditionalTracking}>Settings</DeepSummary>;
const conditionalMissing = Math.random() > 0.5 ? { component: TrackingRoot } : {};
export const invalidConditionalSummary = (
  // @ts-expect-error The default branch cannot satisfy a custom root missing its required data.
  <DeepSummary {...conditionalMissing}>Settings</DeepSummary>
);

export const conditionalSummaryWithInnerReplacement = (
  <DeepSummary {...conditionalTracking} slots={{ content: 'div' }}>
    Settings
  </DeepSummary>
);
export const invalidConditionalWithInnerReplacement = (
  // @ts-expect-error An active conditional root still needs its own required props.
  <DeepSummary {...conditionalMissing} slots={{ content: 'div' }}>
    Settings
  </DeepSummary>
);
const replacementOrStyledSummary =
  Math.random() > 0.5
    ? { component: TrackingRoot, slots: { root: 'div' as const } }
    : { component: TrackingRoot, tracking: 'settings' };
export const conditionalLiteralSummaryRoot = (
  <DeepSummary {...replacementOrStyledSummary}>Settings</DeepSummary>
);

// The declared native host can expose extra imperative methods.
type TrackingHandle = ViewInstance & { reportTracking(): string };
declare const TrackingHandleRoot: React.ForwardRefExoticComponent<
  PressableProps & React.RefAttributes<TrackingHandle>
>;
export const preciseRootRef = (
  <DeepSummary
    component={TrackingHandleRoot}
    ref={(root) => {
      if (root) void root.reportTracking();
    }}
  />
);
