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
  root?: React.ComponentType<AccordionRootSlotProps>;
  heading?: React.ComponentType<NativeAccordionSlotProps>;
  transition?: React.ComponentType<CollapseProps & { ownerState?: AccordionOwnerState }>;
  region?: React.ComponentType<NativeAccordionSlotProps>;
}
export interface AccordionSlotsAndSlotProps {
  slots?: AccordionSlots;
  slotProps?: {
    root?: SlotProps<AccordionRootSlotProps & AccordionRootSlotPropsOverrides, AccordionOwnerState>;
    heading?: SlotProps<
      NativeAccordionSlotProps & AccordionHeadingSlotPropsOverrides,
      AccordionOwnerState
    >;
    transition?: SlotProps<
      CollapseProps & { ownerState?: AccordionOwnerState } & AccordionTransitionSlotPropsOverrides,
      AccordionOwnerState
    >;
    region?: SlotProps<
      NativeAccordionSlotProps & AccordionRegionSlotPropsOverrides,
      AccordionOwnerState
    >;
  };
}
export interface AccordionOwnProps
  extends Omit<PaperOwnProps, 'children' | 'classes'>,
    AccordionSlotsAndSlotProps {
  children: NonNullable<React.ReactNode>;
  classes?: Partial<AccordionClasses> | undefined;
  className?: string | undefined;
  defaultExpanded?: boolean | undefined;
  disabled?: boolean | undefined;
  disableGutters?: boolean | undefined;
  expanded?: boolean | undefined;
  onChange?: ((event: ButtonBaseActivationEvent, expanded: boolean) => void) | undefined;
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
// The bivariant native-root constraint accepts wrappers with required data
// without admitting declared browser refs. Infer R from component itself.
export interface NativeAccordionComponent {
  <R extends ConfiguredAccordionRoot = typeof View>(
    props: AccordionOwnProps &
      (
        | (DistributiveOmit<RootProps<R>, keyof AccordionOwnProps | 'component'> & {
            component?: R | undefined;
          })
        | (DistributiveOmit<RootProps<typeof View>, keyof AccordionOwnProps | 'component'> & {
            component?: undefined;
          })
      ),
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
  root?: React.ComponentType<AccordionSummaryRootSlotProps>;
  content?: React.ComponentType<NativeAccordionSlotProps<AccordionSummaryOwnerState>>;
  expandIconWrapper?: React.ComponentType<NativeAccordionSlotProps<AccordionSummaryOwnerState>>;
}
export interface AccordionSummarySlotsAndSlotProps {
  slots?: AccordionSummarySlots;
  slotProps?: {
    root?: SlotProps<
      AccordionSummaryRootSlotProps & AccordionSummaryRootSlotPropsOverrides,
      AccordionSummaryOwnerState
    >;
    content?: SlotProps<
      NativeAccordionSlotProps<AccordionSummaryOwnerState> &
        AccordionSummaryContentSlotPropsOverrides,
      AccordionSummaryOwnerState
    >;
    expandIconWrapper?: SlotProps<
      NativeAccordionSlotProps<AccordionSummaryOwnerState> &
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

type OrdinarySummaryProps = Omit<AccordionSummaryProps, 'component'> & { component?: undefined };
// An ordinary branch of a conditional spread cannot satisfy a custom root's props.
type InferredSummaryProps<P extends AccordionSummaryProps> = P extends unknown
  ? [NonNullable<P['component']>] extends [never]
    ? OrdinarySummaryProps
    : NonNullable<P['component']> extends infer R extends AccordionRoot
      ? AccordionSummaryProps<R>
      : never
  : never;
type KeysOf<T> = T extends unknown ? keyof T : never;
type InferredSummaryKeys<P extends AccordionSummaryProps> = P extends unknown
  ? KeysOf<InferredSummaryProps<P>>
  : never;

export interface NativeAccordionSummaryComponent
  extends Omit<React.ForwardRefExoticComponent<AccordionSummaryProps>, never> {
  // Infer the selected root from component and preserve its required native props.
  <R extends AccordionRoot = typeof Pressable>(
    props: AccordionSummaryProps<NoInfer<R>> & {
      component?: (R & NativeRoot<NoInfer<R>>) | undefined;
    },
  ): React.JSX.Element;
  (props: OrdinarySummaryProps): React.JSX.Element;
  // Expose native configured roots to theme and styled props extraction without
  // a broad callable fallback that could ignore a root-specific prop on a spread.
  <P extends AccordionSummaryProps>(
    props: P &
      NoInfer<InferredSummaryProps<P>> &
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
