/* Public contracts adapt MIT-licensed Material UI 9.5.0.
 * Copyright (c) MUI contributors. See NOTICE and upstream/accordion.json.
 * Native contracts: Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT */
import type React from 'react';
import type { Pressable, View, ViewInstance, ViewProps } from 'react-native';
import type { SxProps, SlotProps, Theme } from '@altroo/mui-native-system';
import type { BoxProps } from './layout';
import type { PaperProps, PaperOwnProps, PaperTypeMap } from './paperTypes';
import type { CollapseProps } from './collapse';
import type { ButtonBaseProps, ButtonBaseActivationEvent } from './buttonBase';
import type {
  AccordionClasses,
  AccordionSummaryClasses,
  AccordionDetailsClasses,
  AccordionActionsClasses,
} from './accordionClasses';

export interface NativeAccordionSlotProps<Owner = AccordionOwnerState>
  extends Omit<BoxProps, 'component'>,
    React.RefAttributes<ViewInstance> {
  component?: React.ComponentType<any>;
  as?: React.ComponentType<any>;
  ownerState?: Owner;
  theme?: Theme | undefined;
}

/** Configures an inner slot. A div alias resolves to a native View terminal. */
export interface AccordionInnerSlotProps<Owner = AccordionOwnerState>
  extends Omit<NativeAccordionSlotProps<Owner>, 'component' | 'as'> {
  component?: React.ComponentType<any> | 'div' | undefined;
  as?: React.ComponentType<any> | 'div' | undefined;
}
export interface AccordionRootSlotPropsOverrides {}
export interface AccordionHeadingSlotPropsOverrides {}
export interface AccordionTransitionSlotPropsOverrides {}
export interface AccordionRegionSlotPropsOverrides {}
export interface AccordionRootSlotProps
  extends Omit<PaperProps, 'component'>,
    React.RefAttributes<ViewInstance> {
  component?: ConfiguredAccordionRoot | undefined;
  as?: ConfiguredAccordionRoot | undefined;
  ownerState?: AccordionOwnerState;
}
export interface AccordionSlots {
  root?: React.ComponentType<AccordionRootSlotProps> | 'div';
  heading?: React.ComponentType<NativeAccordionSlotProps> | 'div';
  transition?: React.ComponentType<CollapseProps & { ownerState?: AccordionOwnerState }>;
  region?: React.ComponentType<NativeAccordionSlotProps> | 'div';
}
export interface AccordionSlotsAndSlotProps {
  slots?: AccordionSlots;
  slotProps?: {
    root?: SlotProps<AccordionRootSlotProps & AccordionRootSlotPropsOverrides, AccordionOwnerState>;
    heading?: SlotProps<
      AccordionInnerSlotProps & AccordionHeadingSlotPropsOverrides,
      AccordionOwnerState
    >;
    transition?: SlotProps<
      CollapseProps & { ownerState?: AccordionOwnerState } & AccordionTransitionSlotPropsOverrides,
      AccordionOwnerState
    >;
    region?: SlotProps<
      AccordionInnerSlotProps & AccordionRegionSlotPropsOverrides,
      AccordionOwnerState
    >;
  };
}
export interface AccordionOwnProps
  extends Omit<PaperOwnProps, 'children' | 'classes'>,
    AccordionSlotsAndSlotProps {
  as?: ConfiguredAccordionRoot | undefined;
  children: NonNullable<React.ReactNode>;
  classes?: Partial<AccordionClasses> | undefined;
  className?: string | undefined;
  defaultExpanded?: boolean | undefined;
  disabled?: boolean | undefined;
  disableGutters?: boolean | undefined;
  expanded?: boolean | undefined;
  onChange?: ((event: ButtonBaseActivationEvent, expanded: boolean) => void) | undefined;
  theme?: Theme | undefined;
}
type AccordionRoot = React.ComponentType<any> | 'div';
type ConfiguredAccordionRoot =
  | Extract<NonNullable<PaperProps['component']>, AccordionRoot>
  | (React.ComponentClass<any> & (new (props: any) => ViewInstance));
// Paper defines the shared native-host boundary, including the supported div
// alias. Reuse it so Accordion cannot accept roots that Paper would reject.
type NativeRoot<R extends AccordionRoot> = PaperTypeMap<{}, R>['defaultComponent'];
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
type RawRootProps<R extends AccordionRoot> = R extends 'div'
  ? React.ComponentPropsWithRef<typeof View>
  : R extends React.ComponentType<any>
    ? React.ComponentPropsWithRef<R>
    : never;
// The named styled root consumes reserved props before reaching the selected
// host. Keep optionality while checking native themes and alternate hosts.
type ReservedRootProps<P> = {
  [K in keyof P]: K extends 'theme'
    ? Extract<P[K], Theme | undefined>
    : K extends 'as'
      ? Required<P>[K] extends infer R
        ? R extends AccordionRoot
          ? NativeRoot<R>
          : R extends null | undefined
            ? R
            : never
        : never
      : P[K];
};
type RootProps<R extends AccordionRoot> = ReservedRootProps<RawRootProps<R>>;
export interface AccordionTypeMap<
  AdditionalProps = {},
  RootComponent extends AccordionRoot = typeof View,
> {
  props: AdditionalProps & AccordionOwnProps;
  defaultComponent: NativeRoot<RootComponent>;
}
export type AccordionProps<R extends AccordionRoot = typeof View, AdditionalProps = {}> = [
  NativeRoot<R>,
] extends [never]
  ? never
  : AccordionOwnProps &
      AdditionalProps &
      DistributiveOmit<
        RootProps<R>,
        keyof AccordionOwnProps | keyof AdditionalProps | 'component'
      > & {
        component?: (typeof View extends R ? ConfiguredAccordionRoot : R) | undefined;
      };
type AccordionNativeProps<R extends AccordionRoot> = [NativeRoot<R>] extends [never]
  ? never
  : DistributiveOmit<RootProps<R>, keyof AccordionOwnProps | 'component'> &
      React.RefAttributes<ViewInstance>;
type AccordionPropsForRoot<Value> = [NonNullable<Value>] extends [never]
  ? AccordionNativeProps<typeof View>
  : NonNullable<Value> extends infer R extends AccordionRoot
    ? AccordionNativeProps<R>
    : never;
type AccordionSlotOptions = AccordionSlotsAndSlotProps['slotProps'];
// A computed slot name is not evidence that an option exists on the root.
type AccordionDeclaredKeys<T> = keyof {
  [K in keyof T as string extends K
    ? never
    : number extends K
      ? never
      : symbol extends K
        ? never
        : K]: T[K];
};
// An optional field can override an outer value when it is present.
type AccordionPresentSlotValue<Slot, K extends keyof Slot> =
  | Required<Pick<Slot, K>>[K]
  | (Record<K, undefined> extends Pick<Slot, K> ? undefined : never);
type AccordionResolveSlot<S> = S extends (ownerState: AccordionOwnerState) => infer Props
  ? Props
  : S;
// The full slot schema describes possibilities rather than a supplied root.
type AccordionRootSlot<S> = 0 extends 1 & S
  ? undefined
  : S extends unknown
    ? 'root' extends keyof S & AccordionDeclaredKeys<S>
      ? NonNullable<AccordionSlotOptions> extends S
        ? undefined
        :
            | AccordionResolveSlot<AccordionPresentSlotValue<S, 'root'>>
            | ({} extends Pick<S, 'root'> ? undefined : never)
      : undefined
    : never;
type AccordionSlotTerminal<Slot> = 'as' extends keyof Slot & AccordionDeclaredKeys<Slot>
  ? Extract<AccordionPresentSlotValue<Slot, 'as'>, AccordionRoot | undefined>
  : never;
type AccordionSlotMayOmitAs<Slot> = 'as' extends keyof Slot & AccordionDeclaredKeys<Slot>
  ? {} extends Pick<Slot, 'as'>
    ? true
    : false
  : true;
// Slot data replaces outer values. Refs are composed independently.
type AccordionSlotDataKeys<Props, Slot> = Exclude<
  keyof Props & keyof Slot & AccordionDeclaredKeys<Slot>,
  'ref' | 'key'
>;
type AccordionInvalidSlotKeys<Props, Slot> = {
  [K in AccordionSlotDataKeys<Props, Slot>]: AccordionPresentSlotValue<Slot, K> extends Props[K]
    ? never
    : K;
}[AccordionSlotDataKeys<Props, Slot>];
type AccordionSuppliedSlotKeys<Props, Slot> = {
  [K in AccordionSlotDataKeys<Props, Slot>]: Slot extends Record<K, unknown> ? K : never;
}[AccordionSlotDataKeys<Props, Slot>];
type AccordionMissingNativeProps<Props, Slot> = Props extends unknown
  ? [AccordionInvalidSlotKeys<Props, Slot>] extends [never]
    ? Omit<Props, AccordionSuppliedSlotKeys<Props, Slot>>
    : never
  : never;
type AccordionSelectedProps<As, Component> = [NonNullable<As>] extends [never]
  ? AccordionPropsForRoot<Component>
  : AccordionPropsForRoot<As> & (undefined extends As ? AccordionPropsForRoot<Component> : unknown);
// Caller props must work for every root a conditional slot can select.
type AccordionPropsAcrossSlots<Routes> = [Routes] extends [(props: infer Props) => void]
  ? Props
  : never;
type AccordionCallerPropsForSlot<P extends AccordionProps, Slot> = [
  AccordionSlotTerminal<Slot>,
] extends [never]
  ? AccordionMissingNativeProps<AccordionSelectedProps<P['as'], P['component']>, Slot>
  : AccordionMissingNativeProps<
      AccordionSelectedProps<AccordionSlotTerminal<Slot>, P['component']>,
      Slot
    > &
      (AccordionSlotMayOmitAs<Slot> extends true
        ? AccordionMissingNativeProps<AccordionSelectedProps<P['as'], P['component']>, Slot>
        : unknown);
type AccordionNativePropsFromSlot<P extends AccordionProps, Slot> = AccordionPropsAcrossSlots<
  Slot extends unknown ? (props: AccordionCallerPropsForSlot<P, Slot>) => void : never
>;
type InferredAccordionNativeProps<P extends AccordionProps> = P extends unknown
  ? Pick<P, 'as' | 'component' | 'slotProps'> &
      AccordionNativePropsFromSlot<P, AccordionRootSlot<P['slotProps']>>
  : never;
type AccordionRootKeys<T> = T extends unknown ? keyof T : never;
type AccordionPaperRoute<R extends AccordionRoot, Slot> =
  | (AccordionMissingNativeProps<AccordionNativeProps<R>, Slot> & { component?: R | undefined })
  | (AccordionNativeProps<typeof View> & { component?: undefined });
type AccordionOrdinaryRoute<R extends AccordionRoot, A extends AccordionRoot, Slot> =
  | (AccordionMissingNativeProps<AccordionNativeProps<NoInfer<A>>, Slot> & {
      as: A & NativeRoot<NoInfer<A>>;
    })
  | (AccordionPaperRoute<R, Slot> & { as?: undefined });
type AccordionSelectedSlotRoute<R extends AccordionRoot, As, Slot> = [NonNullable<As>] extends [
  never,
]
  ? AccordionPaperRoute<R, Slot>
  : AccordionMissingNativeProps<AccordionPropsForRoot<As>, Slot> &
      (undefined extends As ? AccordionPaperRoute<R, Slot> : unknown);
type AccordionRouteForSlot<R extends AccordionRoot, A extends AccordionRoot, Slot> = [
  AccordionSlotTerminal<Slot>,
] extends [never]
  ? AccordionOrdinaryRoute<R, A, Slot>
  : AccordionSelectedSlotRoute<R, AccordionSlotTerminal<Slot>, Slot> &
      (AccordionSlotMayOmitAs<Slot> extends true ? AccordionOrdinaryRoute<R, A, Slot> : unknown);
type AccordionRootRoute<
  R extends AccordionRoot,
  A extends AccordionRoot,
  Slot,
> = AccordionPropsAcrossSlots<
  Slot extends unknown ? (props: AccordionRouteForSlot<R, A, Slot>) => void : never
>;

export interface NativeAccordionComponent {
  // A literal slot owns its native View regardless of configured terminal props.
  (props: AccordionProps & { slots: AccordionSlots & { root: 'div' } }): React.JSX.Element;
  // An explicit root-slot as selects the terminal or restores the Paper route.
  <
    R extends ConfiguredAccordionRoot = typeof View,
    A extends AccordionRoot = R,
    S extends AccordionSlotOptions = AccordionSlotOptions,
  >(
    props: AccordionOwnProps & {
      component?: R | undefined;
      as?: A | undefined;
      slotProps?: S;
    } & AccordionRootRoute<NoInfer<R>, A, AccordionRootSlot<NoInfer<S>>>,
  ): React.JSX.Element;
  // A spread can carry a conditional selection. Check each branch and keep
  // custom props required when that branch can render the matching root.
  <P extends AccordionProps>(
    props: P &
      NoInfer<InferredAccordionNativeProps<P>> &
      Record<
        Exclude<
          keyof P,
          | keyof AccordionOwnProps
          | 'component'
          | NoInfer<AccordionRootKeys<InferredAccordionNativeProps<P>>>
        >,
        never
      >,
  ): React.JSX.Element;
  displayName?: string | undefined;
}
export interface AccordionOwnerState extends AccordionProps {
  expanded: boolean;
  disabled: boolean;
  disableGutters: boolean;
}
export interface AccordionSummaryRootSlotPropsOverrides {}
export interface AccordionSummaryContentSlotPropsOverrides {}
export interface AccordionSummaryExpandIconWrapperSlotPropsOverrides {}
export interface AccordionSummaryRootSlotProps extends Omit<ButtonBaseProps, 'children'> {
  className?: string | undefined;
  focusVisibleClassName?: string | undefined;
  children?: React.ReactNode;
  ownerState?: AccordionSummaryOwnerState;
  as?: React.ComponentType<any> | 'div' | undefined;
  theme?: Theme | undefined;
}
export interface AccordionSummarySlots {
  root?: React.ComponentType<AccordionSummaryRootSlotProps> | 'div';
  content?: React.ComponentType<NativeAccordionSlotProps<AccordionSummaryOwnerState>> | 'div';
  expandIconWrapper?:
    | React.ComponentType<NativeAccordionSlotProps<AccordionSummaryOwnerState>>
    | 'div';
}
export interface AccordionSummarySlotsAndSlotProps {
  slots?: AccordionSummarySlots;
  slotProps?: {
    root?: SlotProps<
      AccordionSummaryRootSlotProps & AccordionSummaryRootSlotPropsOverrides,
      AccordionSummaryOwnerState
    >;
    content?: SlotProps<
      AccordionInnerSlotProps<AccordionSummaryOwnerState> &
        AccordionSummaryContentSlotPropsOverrides,
      AccordionSummaryOwnerState
    >;
    expandIconWrapper?: SlotProps<
      AccordionInnerSlotProps<AccordionSummaryOwnerState> &
        AccordionSummaryExpandIconWrapperSlotPropsOverrides,
      AccordionSummaryOwnerState
    >;
  };
}
export interface AccordionSummaryOwnProps extends AccordionSummarySlotsAndSlotProps {
  as?: AccordionWrapperRoot | 'div' | undefined;
  classes?: Partial<AccordionSummaryClasses> | undefined;
  className?: string | undefined;
  focusVisibleClassName?: string | undefined;
  expandIcon?: React.ReactNode;
  sx?: SxProps | undefined;
  'aria-controls'?: string | undefined;
  theme?: Theme | undefined;
}
type ConfiguredSummaryRoot =
  | ConfiguredAccordionRoot
  | { call(props: React.RefAttributes<ViewInstance>): React.ReactNode }['call'];
type AccordionSummaryBaseProps = AccordionSummaryOwnProps &
  Omit<ButtonBaseProps, keyof AccordionSummaryOwnProps | 'children' | 'component' | 'ref'> & {
    children?: React.ReactNode;
  };
export interface AccordionSummaryTypeMap<
  AdditionalProps = {},
  RootComponent extends AccordionRoot = typeof Pressable,
> {
  props: AdditionalProps & AccordionSummaryBaseProps;
  defaultComponent: NativeRoot<RootComponent>;
}
export type AccordionSummaryProps<
  R extends AccordionRoot = typeof Pressable,
  AdditionalProps = {},
> = [NativeRoot<R>] extends [never]
  ? never
  : AccordionSummaryBaseProps &
      AdditionalProps &
      DistributiveOmit<
        RootProps<R>,
        keyof AccordionSummaryBaseProps | keyof AdditionalProps | 'component'
      > & {
        component?: (typeof Pressable extends R ? ConfiguredSummaryRoot : R) | undefined;
      };

type AccordionSummaryDivSlotProps = Omit<AccordionSummaryProps, 'as' | 'slotProps'> & {
  as?: ConfiguredSummaryRoot | undefined;
  slots: AccordionSummarySlots & { root: 'div' };
  slotProps?: Omit<NonNullable<AccordionSummarySlotsAndSlotProps['slotProps']>, 'root'> & {
    root?: SlotProps<
      Omit<AccordionSummaryRootSlotProps, 'component'> &
        AccordionSummaryRootSlotPropsOverrides & {
          component?: ConfiguredSummaryRoot | undefined;
        },
      AccordionSummaryOwnerState
    >;
  };
};
type OrdinarySummaryProps = Omit<AccordionSummaryProps, 'component'> & { component?: undefined };
// An ordinary branch of a conditional spread cannot satisfy a custom root's props.
type InferredSummaryProps<P extends AccordionSummaryProps> = P extends unknown
  ? P extends { slots: { root: 'div' } }
    ? AccordionSummaryDivSlotProps
    : [NonNullable<P['component']>] extends [never]
      ? OrdinarySummaryProps
      : NonNullable<P['component']> extends infer R extends AccordionRoot
        ? AccordionSummaryProps<R>
        : never
  : never;
// An inline slot literal can widen inference to the full public props type.
// Only that fallback needs a second check of the independently inferred component.
type ContextualSummaryRootProps<P, C> = AccordionSummaryProps extends P
  ? C extends AccordionRoot
    ? AccordionSummaryProps<C> | OrdinarySummaryProps
    : unknown
  : unknown;
type KeysOf<T> = T extends unknown ? keyof T : never;
type InferredSummaryKeys<P extends AccordionSummaryProps> = P extends unknown
  ? KeysOf<InferredSummaryProps<P>>
  : never;

export interface NativeAccordionSummaryComponent
  extends Omit<React.ForwardRefExoticComponent<AccordionSummaryProps>, never> {
  // Selecting a literal slot keeps the Summary view even when terminal options are present.
  (props: AccordionSummaryDivSlotProps): React.JSX.Element;
  // Infer the selected root from component and preserve its required native props.
  <R extends AccordionRoot = typeof Pressable>(
    props: AccordionSummaryProps<NoInfer<R>> & {
      component?: (R & NativeRoot<NoInfer<R>>) | undefined;
    },
  ): React.JSX.Element;
  (props: OrdinarySummaryProps): React.JSX.Element;
  // Infer the configured component separately so contextual slot literals cannot
  // widen the props object enough to lose the component's required data.
  <P extends AccordionSummaryProps, C extends ConfiguredSummaryRoot | undefined>(
    props: P & { component?: C | P['component'] } & NoInfer<InferredSummaryProps<P>> &
      NoInfer<ContextualSummaryRootProps<P, C>> &
      Record<Exclude<keyof P, NoInfer<InferredSummaryKeys<P>>>, never>,
  ): React.JSX.Element;
}
export interface AccordionSummaryOwnerState
  extends Omit<AccordionSummaryProps, 'slots' | 'slotProps'> {
  expanded?: boolean | undefined;
  disabled: boolean;
  disableGutters?: boolean | undefined;
}
type AccordionWrapperRoot = React.ComponentType<
  ViewProps & { className?: string | undefined } & React.RefAttributes<ViewInstance>
>;
export interface AccordionDetailsProps extends Omit<BoxProps, 'sx' | 'component'> {
  classes?: Partial<AccordionDetailsClasses> | undefined;
  className?: string | undefined;
  sx?: SxProps | undefined;
  component?: AccordionWrapperRoot | undefined;
  as?: AccordionWrapperRoot | 'div' | undefined;
  theme?: Theme | undefined;
}
export interface AccordionActionsProps extends Omit<BoxProps, 'component'> {
  component?: React.ComponentType<any> | undefined;
  as?: AccordionWrapperRoot | 'div' | undefined;
  theme?: Theme | undefined;
  classes?: Partial<AccordionActionsClasses> | undefined;
  className?: string | undefined;
  disableSpacing?: boolean | undefined;
}
