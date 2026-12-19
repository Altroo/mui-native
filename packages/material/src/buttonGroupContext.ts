/* Context/default contracts adapt MIT-licensed Material UI 9.5.0.
 * Copyright (c) MUI contributors. See NOTICE and upstream/button-group.json.
 * Native implementation: Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT */
import React from 'react';
import type { ButtonGroupOwnProps } from './buttonGroupTypes';
import type { ViewInstance } from 'react-native';
import type { NativeStyleClassIdentity } from '@altroo/mui-native-system/internal/prepared-style';
import type {
  NativePreparedStyle,
  StyleContext,
  NativeStyleTarget,
} from '@altroo/mui-native-system';
export interface ButtonGroupContextValue
  extends Pick<
    ButtonGroupOwnProps,
    | 'className'
    | 'color'
    | 'disabled'
    | 'disableElevation'
    | 'disableFocusRipple'
    | 'disableRipple'
    | 'fullWidth'
    | 'size'
    | 'variant'
  > {}
export const ButtonGroupContext = React.createContext<ButtonGroupContextValue>({});
export const ButtonGroupButtonContext = React.createContext<string | undefined>(undefined);
if (process.env.NODE_ENV !== 'production') {
  ButtonGroupContext.displayName = 'ButtonGroupContext';
  ButtonGroupButtonContext.displayName = 'ButtonGroupButtonContext';
}
export type { NativeStyleClassIdentity } from '@altroo/mui-native-system/internal/prepared-style';
export interface NativeButtonGroupRule {
  /** Actual participating native root, used only for physical styling ownership. */
  readonly element?: ViewInstance | null;
  /** Committed source classes on this exact host, independent of native paint. */
  readonly sourceClasses?: readonly NativeStyleClassIdentity[];
  readonly scopeDepth?: number;
  /** Private class shared only with a transparent terminal forwarding this physical root. */
  readonly forwardedRootClass?: string | undefined;
  readonly selector?: NativeStyleTarget | undefined;
  /** Owning CSS shared by every projection of this rule's physical path. */
  readonly prepared?: NativePreparedStyle | undefined;
  cascade: (
    classes: readonly string[],
    path?: readonly NativeStyleTarget[],
  ) => NonNullable<StyleContext['ancestors']>[number];
}
// Styling ancestry stays separate from the two source-facing public contexts.
export const NativeButtonGroupRules = React.createContext<readonly NativeButtonGroupRule[]>([]);
export function resolveButtonGroupDefaults<P extends object>(
  context: ButtonGroupContextValue,
  props: P,
): P {
  const output = { ...props } as Record<string, unknown>;
  for (const [key, value] of Object.entries(context))
    if (output[key] === undefined) output[key] = value;
  return output as P;
}
