// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
import {
  createRef,
  forwardRef,
  type HTMLAttributes,
  type Component,
  type ComponentClass,
} from 'react';
import { View, type ViewInstance, type ViewProps } from 'react-native';
import Accordion, { type AccordionProps, type AccordionTypeMap } from '@mui/material/Accordion';
import Summary, { type AccordionSummaryProps } from '@mui/material/AccordionSummary';
import { Accordion as RootAccordion, AccordionSummary } from '@mui/material';
import Direct from '@altroo/mui-native/Accordion';
import { createTheme, styled, type ComponentsPropsList, type Theme } from '@mui/material/styles';

declare module '@mui/material/Accordion' {
  interface AccordionRootSlotPropsOverrides {
    tracking?: string | undefined;
  }
}

const Required = forwardRef<ViewInstance, ViewProps & { tracking: string }>(
  ({ tracking, ...props }, ref) => <View {...props} nativeID={tracking} ref={ref} />,
);
export const identities: [typeof Accordion, typeof Accordion] = [RootAccordion, Direct];
export const props: AccordionProps<typeof Required> = { tracking: 'panel', children: 'Body' };
export const map: AccordionTypeMap<{ tracking: string }, typeof Required> = {
  props: { tracking: 'panel', children: 'Body', elevation: 3 },
  defaultComponent: Required,
};
export const native = (
  <Accordion
    component={Required}
    tracking="panel"
    ref={createRef<ViewInstance>()}
    elevation={3}
    onChange={(event, expanded) => {
      void event.nativeEvent;
      void expanded;
    }}
  >
    <AccordionSummary>Summary</AccordionSummary>
  </Accordion>
);
export const alias = (
  <Accordion component="div" ref={createRef<ViewInstance>()}>
    Body
  </Accordion>
);
export const directAs = (
  <Accordion as={View} ref={createRef<ViewInstance>()}>
    Body
  </Accordion>
);
export const requiredAs = (
  <Accordion as={Required} tracking="terminal" component={Required} ref={createRef<ViewInstance>()}>
    Body
  </Accordion>
);
export const aliasAs = (
  <Accordion as="div" ref={createRef<ViewInstance>()}>
    Body
  </Accordion>
);
export const clearedAs = (
  <Accordion as={Required} slotProps={{ root: { as: undefined } }}>
    Body
  </Accordion>
);
export const clearedAsWithComponent = (
  <Accordion
    as={View}
    component={Required}
    tracking="cleared"
    slotProps={{ root: { as: undefined } }}
  >
    Body
  </Accordion>
);
export const callbackClearedAs = (
  <Accordion as={Required} slotProps={{ root: () => ({ as: undefined }) }}>
    Body
  </Accordion>
);
export const missingClearedComponentData = (
  // @ts-expect-error Clearing as restores the custom component and its required data.
  <Accordion as={View} component={Required} slotProps={{ root: { as: undefined } }}>
    Body
  </Accordion>
);
export const rootSlotAsWins = (
  <Accordion as={Required} slotProps={{ root: { as: View } }}>
    Body
  </Accordion>
);
export const requiredRootSlotAs = (
  <Accordion as={View} tracking="slot" slotProps={{ root: { as: Required } }}>
    Body
  </Accordion>
);
export const slotDataStaysOnRoot = (
  <Accordion slotProps={{ root: { as: Required, tracking: 'slot-only' } }}>Body</Accordion>
);
export const slotCallbackDataStaysOnRoot = (
  <Accordion
    as={View}
    slotProps={{
      root: (owner) => ({ as: Required, tracking: owner.expanded ? 'open' : 'closed' }),
    }}
  >
    Body
  </Accordion>
);
export const missingRootSlotAsData = (
  // @ts-expect-error The selected root-slot terminal requires its declared props.
  <Accordion as={View} slotProps={{ root: { as: Required } }}>
    Body
  </Accordion>
);
const optionalSlotAlias = Math.random() > 0.5 ? { as: View } : {};
export const conditionalSlotFallback = (
  <Accordion as={Required} tracking="fallback" slotProps={{ root: optionalSlotAlias }}>
    Body
  </Accordion>
);
export const missingConditionalSlotData = (
  // @ts-expect-error The slot can omit as and leave the direct terminal selected.
  <Accordion as={Required} slotProps={{ root: optionalSlotAlias }}>
    Body
  </Accordion>
);
export const missingConditionalSlotCallbackData = (
  // @ts-expect-error The callback can also omit as.
  <Accordion as={Required} slotProps={{ root: () => optionalSlotAlias }}>
    Body
  </Accordion>
);
export const wrongSlotValue = (
  // @ts-expect-error The slot overwrites the valid outer value with undefined.
  <Accordion tracking="outer" slotProps={{ root: { as: Required, tracking: undefined } }}>
    Body
  </Accordion>
);
const optionalSlotData: { as: typeof Required; tracking?: string | undefined } = {
  as: Required,
  tracking: undefined,
};
export const wrongOptionalSlotValue = (
  // @ts-expect-error The optional field can still overwrite valid top-level data.
  <Accordion tracking="outer" slotProps={{ root: optionalSlotData }}>
    Body
  </Accordion>
);
const optionalSlotTerminal: { as?: typeof Required } = { as: Required };
export const knownOptionalTerminal = (
  <Accordion as={View} tracking="optional-terminal" slotProps={{ root: optionalSlotTerminal }}>
    Body
  </Accordion>
);
export const missingKnownOptionalTerminalData = (
  // @ts-expect-error The declared optional terminal may be selected and require tracking.
  <Accordion as={View} slotProps={{ root: optionalSlotTerminal }}>
    Body
  </Accordion>
);
const optionalRootSlot: { root?: { as: typeof Required } } = {
  root: { as: Required },
};
export const knownOptionalRootSlot = (
  <Accordion tracking="optional-slot" slotProps={optionalRootSlot}>
    Body
  </Accordion>
);
export const missingOptionalRootSlotData = (
  // @ts-expect-error An optional root slot may still select a terminal that requires data.
  <Accordion slotProps={optionalRootSlot}>Body</Accordion>
);
// @ts-expect-error The selected native terminal still requires its declared props.
export const missingAsData = <Accordion as={Required}>Body</Accordion>;
// @ts-expect-error Native Accordion only accepts the div string alias.
export const unsupportedAs = <Accordion as="section">Body</Accordion>;
export const exact: AccordionProps = {
  children: 'Body',
  expanded: undefined,
  disabled: undefined,
  disableGutters: undefined,
  defaultExpanded: undefined,
  onChange: undefined,
  classes: undefined,
  className: undefined,
  component: undefined,
  as: undefined,
  elevation: undefined,
  square: undefined,
  sx: undefined,
  variant: undefined,
  style: undefined,
  ref: undefined,
};
export const defaults: Partial<ComponentsPropsList['MuiAccordion']> = {
  component: Required,
  as: View,
  expanded: true,
};
export const theme = createTheme({ components: { MuiAccordion: { defaultProps: defaults } } });
export const summaryProps: AccordionSummaryProps = {
  theme,
  slotProps: { root: { theme: undefined }, content: { theme }, expandIconWrapper: { theme } },
};
const StyledSummary = styled(Summary)({ opacity: 0.8 });
export const summarySlotThemes = <StyledSummary {...summaryProps}>Summary</StyledSummary>;
export const summaryNativeAs = <Summary as={View} ref={createRef<ViewInstance>()} />;
export const summarySlotAs = <Summary slotProps={{ root: { as: 'div' } }} />;
export const summaryClearAs = <StyledSummary as={View} slotProps={{ root: { as: undefined } }} />;
// @ts-expect-error Native Summary aliases only support a native component or div.
export const invalidSummaryAs = <Summary as="span" />;
// @ts-expect-error A Summary root theme must be a native theme.
export const invalidSummaryTheme = <Summary slotProps={{ root: { theme: { palette: {} } } }} />;
const Styled = styled(Accordion)({ opacity: 0.8 });
export const wrapped = <Styled {...exact} ref={createRef<ViewInstance>()} />;
type Union = ViewProps & ({ kind: 'a'; alpha: string } | { kind: 'b'; beta: number });
const UnionRoot = forwardRef<ViewInstance, Union>((p, r) => <View {...p} ref={r} />);
export const branch = (
  <Accordion component={UnionRoot} kind="a" alpha="yes">
    Body
  </Accordion>
);
const conditional =
  Math.random() > 0.5 ? { component: Required, tracking: 'conditional' } : { className: 'default' };
export const spread = <Accordion {...conditional}>Body</Accordion>;
const alternate =
  Math.random() > 0.5 ? { as: Required, tracking: 'conditional' } : { className: 'default' };
export const alternateSpread = <Accordion {...alternate}>Body</Accordion>;
const incompleteAlternate = Math.random() > 0.5 ? { as: Required } : { className: 'default' };
// @ts-expect-error An alternate native root still requires its props in a spread.
export const invalidAlternate = <Accordion {...incompleteAlternate}>Body</Accordion>;
export const explicitNativeAs = (
  <Accordion<typeof Required> as={Required} tracking="explicit">
    Body
  </Accordion>
);

const dom = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>((props, ref) => (
  <div {...props} ref={ref} />
));
// @ts-expect-error Custom native root data remains required.
export const missing = <Accordion component={Required}>Body</Accordion>;
export const badBranch = (
  // @ts-expect-error A union root still requires the selected branch's data.
  <Accordion component={UnionRoot} kind="a">
    Body
  </Accordion>
);
// @ts-expect-error A mobile component cannot declare a DOM root ref.
export const domRoot = <Accordion component={dom}>Body</Accordion>;
export const domAs = (
  // @ts-expect-error A selected as terminal cannot expose a browser ref.
  <Accordion as={dom} component={View}>
    Body
  </Accordion>
);

const domSpread = { component: dom, children: 'Body' };
// @ts-expect-error Spreading cannot erase the native root constraint.
export const domNode = <Accordion {...domSpread} />;
// @ts-expect-error Direct calls enforce the same native root constraint.
export const domCall = Accordion(domSpread);
// @ts-expect-error Native refs cannot target browser elements.
export const domRef = <Accordion ref={createRef<HTMLDivElement>()}>Body</Accordion>;
// @ts-expect-error Browser root aliases are limited to the supported div mapping.
export const section = <Accordion component="section">Body</Accordion>;
// @ts-expect-error Unknown root attributes cannot be inferred into the contract.
export const invented = <Accordion invented="bad">Body</Accordion>;
// @ts-expect-error Content is required for the default root.
export const noContent = <Accordion />;
// @ts-expect-error Content remains required for a custom root.
export const noCustomContent = <Accordion component={Required} tracking="id" />;

const Reserved = forwardRef<ViewInstance, ViewProps & { as?: typeof View; theme?: Theme }>(
  ({ as: _as, theme: _theme, ...props }, ref) => <View {...props} ref={ref} />,
);
export const reserved = (
  <Accordion component={Reserved} as={View} theme={theme}>
    Body
  </Accordion>
);
const BrowserAlternate = forwardRef<ViewInstance, ViewProps & { as?: typeof dom }>(
  ({ as: _as, ...props }, ref) => <View {...props} ref={ref} />,
);
export const badAlternate = (
  // @ts-expect-error Reserved alternate hosts cannot expose browser refs.
  <Accordion component={BrowserAlternate} as={dom}>
    Body
  </Accordion>
);
const IncompleteTheme = forwardRef<
  ViewInstance,
  ViewProps & { theme?: { palette: { mode: string } } }
>(({ theme: _theme, ...props }, ref) => <View {...props} ref={ref} />);
export const badTheme = (
  // @ts-expect-error A styled root requires a complete native theme.
  <Accordion component={IncompleteTheme} theme={{ palette: { mode: 'dark' } }}>
    Body
  </Accordion>
);

const spreadInput: any = { testID: 'spread' };
export const spreadCallback = (
  <Accordion
    {...spreadInput}
    onChange={(event, expanded) => {
      void event.nativeEvent;
      const result: boolean = expanded;
      void result;
    }}
  >
    Body
  </Accordion>
);

// @ts-expect-error The expanded callback value is boolean for every root.
export const wrongCallback: AccordionProps['onChange'] = (_event: unknown, expanded: string) => {
  void expanded;
};
const missingOptional: { component?: typeof Required; children: string } = {
  component: Required,
  children: 'Body',
};
// @ts-expect-error An optional known custom component still requires its own data.
export const missingOptionalData = <Accordion {...missingOptional} />;
const validOptional: AccordionProps<typeof Required> = {
  component: Required,
  tracking: 'optional',
  children: 'Body',
};
export const optionalData = <Accordion {...validOptional} />;
const invalidConditional = Math.random() > 0.5 ? { component: Required } : { className: 'default' };
// @ts-expect-error Every possible custom-root branch requires tracking.
export const invalidSpread = <Accordion {...invalidConditional}>Body</Accordion>;
const callbackProps: AccordionProps = {
  children: 'Body',
  onChange: (event, expanded) => {
    void event.nativeEvent;
    const next: boolean = expanded;
    void next;
  },
};
export const callbackObject = <Accordion {...callbackProps} />;

type NativeClassProps = ViewProps & { tracking: string };
declare const NativeClass: ComponentClass<NativeClassProps> &
  (new (props: NativeClassProps) => Component<NativeClassProps> & ViewInstance);
export const nativeClassProps: AccordionProps<typeof NativeClass> = {
  tracking: 'class',
  children: 'Body',
};
export const nativeClass = (
  <Accordion
    component={NativeClass}
    tracking="class"
    ref={createRef<Component<NativeClassProps> & ViewInstance>()}
  >
    Body
  </Accordion>
);
// @ts-expect-error Native class roots retain their required data.
export const missingClassData = <Accordion component={NativeClass}>Body</Accordion>;
declare const OrdinaryClass: ComponentClass<ViewProps>;
// @ts-expect-error React class instances without native host methods are not native refs.
export const ordinaryClass = <Accordion component={OrdinaryClass}>Body</Accordion>;
declare const DOMClass: ComponentClass<HTMLAttributes<HTMLDivElement>> &
  (new (
    props: HTMLAttributes<HTMLDivElement>,
  ) => Component<HTMLAttributes<HTMLDivElement>> & HTMLDivElement);
// @ts-expect-error A browser class instance does not implement the native View contract.
export const browserClass = <Accordion component={DOMClass}>Body</Accordion>;
const RefLess = ({ tracking, ...props }: ViewProps & { tracking: string }) => (
  <View {...props} nativeID={tracking} />
);
export const refLess = (
  <Accordion component={RefLess} tracking="wrapper">
    Body
  </Accordion>
);
// @ts-expect-error Ref-less wrappers still retain required data.
export const missingRefLessData = <Accordion component={RefLess}>Body</Accordion>;
