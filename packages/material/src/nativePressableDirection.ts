// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
import type { NativeStyle } from '@altroo/mui-native-system';
import {
  retainNativePressableDirection,
  type NativePressableDirection,
} from '@altroo/mui-native-host/internal/pressable-presentation';
import { ownedStructuralCases } from '@altroo/mui-native-host/internal/structural-root';
import { directionStyleKeys } from './nativeInlineBorders';

/** Bind a prepared pair on the exact style emitted for the physical pressable. */
export function bindNativePressableDirection(
  ordinary: NativeStyle,
  direction: NativePressableDirection,
  alternate?: NativeStyle,
) {
  const keys = alternate
    ? directionStyleKeys.filter(
        (key) => key !== 'direction' && !Object.is(ordinary[key], alternate[key]),
      )
    : [];
  if (!keys.length) {
    retainNativePressableDirection(ordinary, direction);
    return;
  }
  if (
    !alternate ||
    !ownedStructuralCases?.interactiveDirectionStyles ||
    keys.some((key) =>
      [ordinary[key], alternate[key]].some(
        (value) => value != null && typeof value !== 'number' && typeof value !== 'string',
      ),
    )
  )
    return;
  // A native reset must clear the old physical edge across a retained switch.
  const project = (style: NativeStyle) => ({
    ...Object.fromEntries(keys.map((key) => [key, style[key]])),
    direction: style.direction,
  });
  const styles = ownedStructuralCases.interactiveDirectionStyles(
    ownedStructuralCases.profile,
    project(ordinary),
    project(alternate),
  );
  retainNativePressableDirection(ordinary, { ...direction, styles });
}
