// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
import { createContext, type ReactNode, type RefObject } from 'react';
import type { StyleProp, ViewInstance, ViewStyle } from 'react-native';

/** Internal presentation handoff after native press state and caller styles resolve.
 * Frame updates render only the host; they never repeat consumer style callbacks.
 */
export type NativePressablePresentation = (input: {
  root: RefObject<ViewInstance | null>;
  style: StyleProp<ViewStyle>;
  children(style: StyleProp<ViewStyle>): ReactNode;
}) => ReactNode;
export const NativePressablePresentationContext = createContext<NativePressablePresentation | null>(
  null,
);

type NativeStyleMap = Record<string, unknown>;
export type NativePressableDirection = Readonly<{ owner: string; ordinary: 'ltr' | 'rtl' }>;
type NativePressableDirectionPresentation = NativePressableDirection &
  Readonly<{ styles?: Readonly<{ normal: NativeStyleMap; last: NativeStyleMap }> | undefined }>;
const directions = new WeakMap<object, NativePressableDirectionPresentation>();

export function retainNativePressableDirection(
  style: object,
  direction: NativePressableDirectionPresentation,
) {
  directions.set(style, direction);
}

export function nativePressableDirection(style: StyleProp<ViewStyle>) {
  return style && typeof style === 'object' ? directions.get(style) : undefined;
}
