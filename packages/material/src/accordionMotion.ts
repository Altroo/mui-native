// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
// Finite Accordion presentation clock. Keep caller callbacks and prepared CSS
// outside frame updates; this hook changes only finite native presentation.
import { useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Easing, processColor } from 'react-native';
import type { NativeStyle, Theme } from '@altroo/mui-native-system';
import {
  compileNativeLinearEasing,
  initialNativeCssTransitions,
  nativeStyleTransitions,
  parseNativeCssTransition,
  parseNativeCubicBezier,
  parseNativeStepEasing,
} from '@altroo/mui-native-system/internal/prepared-style';
import { useNativeReducedMotion } from './motionPreference';
import {
  nativeCssPropertyTiming,
  nativeEasing,
  nativeMatchingPropertyTiming,
  type NativeOpacityTiming,
} from './nativeTransitionTiming';

export type AccordionMotionProperty = 'margin' | 'root' | 'transform' | 'before' | 'summary';
type Property = AccordionMotionProperty;
type Coordinate =
  | 'minHeight'
  | 'marginTop'
  | 'marginBottom'
  | 'rotate'
  | 'opacity'
  | 'red'
  | 'green'
  | 'blue'
  | 'alpha';
type Vector = Partial<Record<Coordinate, number>>;
type RunningTrack = {
  endKey: string;
  reverseKey: string;
  shortening: number;
  easedProgress: number;
};
const colorCoordinates = ['red', 'green', 'blue', 'alpha'] as const;
function colorVector(color: NativeStyle['backgroundColor']): Vector {
  const packed = processColor(color ?? 'transparent');
  if (typeof packed !== 'number') return {};
  const value = packed >>> 0;
  const alpha = (value >>> 24) / 255;
  // CSS color transitions interpolate premultiplied sRGB, including transparent
  // endpoints. Native dynamic/platform colors remain discrete native values.
  return {
    red: ((value >>> 16) & 255) * alpha,
    green: ((value >>> 8) & 255) * alpha,
    blue: (value & 255) * alpha,
    alpha,
  };
}
function rotation(style: NativeStyle) {
  if (!Array.isArray(style.transform)) return;
  for (const [index, transform] of style.transform.entries()) {
    if (!('rotate' in transform)) continue;
    if (typeof transform.rotate !== 'string') return;
    const match = transform.rotate.match(/^([+-]?(?:\d+\.?\d*|\.\d+))(deg|rad)$/);
    if (!match) return;
    return { index, degrees: Number(match[1]) * (match[2] === 'rad' ? 180 / Math.PI : 1) };
  }
}
function vector(style: NativeStyle, property: Property | undefined): Vector {
  if (property === 'transform') {
    const value = rotation(style);
    return value ? { rotate: value.degrees } : {};
  }
  if (property === 'summary')
    return {
      ...(typeof style.minHeight === 'number' && Number.isFinite(style.minHeight)
        ? { minHeight: style.minHeight }
        : {}),
      ...colorVector(style.backgroundColor),
    };
  if (property === 'before')
    return {
      ...(typeof style.opacity === 'number' && Number.isFinite(style.opacity)
        ? { opacity: style.opacity }
        : {}),
      ...colorVector(style.backgroundColor),
    };
  if (property !== 'margin' && property !== 'root') return {};
  const top =
    style.marginTop ??
    style.marginVertical ??
    style.margin ??
    (property === 'root' ? 0 : undefined);
  const bottom =
    style.marginBottom ??
    style.marginVertical ??
    style.margin ??
    (property === 'root' ? 0 : undefined);
  return {
    ...(typeof top === 'number' && Number.isFinite(top) ? { marginTop: top } : {}),
    ...(typeof bottom === 'number' && Number.isFinite(bottom) ? { marginBottom: bottom } : {}),
  };
}
function accordionEasing(value: string) {
  const linear = compileNativeLinearEasing(value);
  if (linear) return linear;
  const cubic = parseNativeCubicBezier(value);
  if (cubic) return Easing.bezier(...cubic);
  const stepped = parseNativeStepEasing(value);
  if (!stepped) return nativeEasing(value);
  // The track starts sampling at its delay boundary. CSS then uses the top of the active step.
  const { count, jumps, initialJump } = stepped;
  return (input: number) =>
    Math.min(jumps, Math.floor(input * count) + (initialJump ? 1 : 0)) / jumps;
}

// Each source property group owns its clock. Changing opacity must not delay
// a color transition already in flight, and a discrete color change must not
// finish an unrelated opacity fade.
function useMotionTrack(
  target: Vector,
  timing: NativeOpacityTiming | undefined,
  reduced: boolean,
  resetKey: object | null | undefined,
): Vector {
  const key = JSON.stringify(target);
  const hasTiming = timing !== undefined;
  // Only a new target reads new timing. Committed timing changes leave the
  // running clock alone as long as its property still has a matching clause.
  const readTiming = useEffectEvent(() => timing);
  const current = useRef(target);
  const running = useRef<RunningTrack | null>(null);
  const mounted = useRef(false);
  const identity = useRef(resetKey);
  const [presentation, setPresentation] = useState(target);
  useLayoutEffect(() => {
    const endpoint = JSON.parse(key) as Vector;
    const track = readTiming();
    const from = current.current;
    const same = JSON.stringify(from) === key;
    if (
      !mounted.current ||
      identity.current !== resetKey ||
      !track ||
      reduced ||
      same ||
      !Object.keys(endpoint).length
    ) {
      running.current = null;
      identity.current = resetKey;
      mounted.current = true;
      current.current = endpoint;
      if (!same) setPresentation(endpoint);
      return;
    }
    const keys = Object.keys(endpoint) as Coordinate[];
    // A declaration entering/leaving the finite numeric domain has no prior
    // interpolable sample. Apply that change directly, including native resets.
    if (keys.some((name) => from[name] === undefined)) {
      running.current = null;
      current.current = endpoint;
      setPresentation(endpoint);
      return;
    }
    let active = true;
    let frame: number | undefined;
    const previous = running.current;
    const reversing = previous?.reverseKey === key ? previous : undefined;
    // CSS shortens an interrupted return trip by the distance already covered.
    // Use the eased progress of the same sample from which we resume.
    const shortening = reversing
      ? Math.min(1, Math.abs(1 + (reversing.easedProgress - 1) * reversing.shortening))
      : 1;
    const motion: RunningTrack = {
      endKey: key,
      reverseKey: reversing?.endKey ?? JSON.stringify(from),
      shortening,
      easedProgress: 0,
    };
    const duration = track.duration * shortening;
    running.current = motion;
    // Reversal scales a negative delay along with duration. A positive delay
    // remains an authored wait before presenting the first moving sample.
    const delay = track.delay < 0 ? track.delay * shortening : track.delay;
    const now = performance.now();
    const start = now + delay;
    const easing = accordionEasing(track.easing);
    const tick = (now: number) => {
      if (!active) return;
      const elapsed = now - start;
      // Keep the last rendered sample until the authored delay expires.
      if (elapsed < 0) {
        frame = requestAnimationFrame(tick);
        return;
      }
      const progress = duration > 0 ? Math.min(1, elapsed / duration) : 1;
      const easedValue = easing(progress);
      const value = Number.isFinite(easedValue) ? easedValue : progress;
      // A stepped curve can hold the same value across several display frames.
      if (progress === 1 || value !== motion.easedProgress) {
        motion.easedProgress = value;
        const next =
          progress === 1
            ? endpoint
            : (Object.fromEntries(
                keys.map((name) => {
                  const start = from[name]!;
                  const end = endpoint[name]!;
                  const sample = start + (end - start) * value;
                  return [name, Number.isFinite(sample) ? sample : end];
                }),
              ) as Vector);
        current.current = next;
        if (progress === 1) running.current = null;
        setPresentation(next);
      }
      if (progress < 1 && active) frame = requestAnimationFrame(tick);
    };
    if (duration + delay <= 0) {
      running.current = null;
      current.current = endpoint;
      setPresentation(endpoint);
    } else if (delay <= 0) tick(now);
    else frame = requestAnimationFrame(tick);
    return () => {
      active = false;
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, [key, hasTiming, reduced, resetKey]);
  // A new physical element starts at its own endpoint. Keep body components
  // mounted; only this presentation cell changes ownership.
  if (!hasTiming) return {};
  return identity.current === resetKey ? presentation : target;
}
/** Cancel/reverse from the latest presented sample, never from an old endpoint.
 * Layout needs JS frames. Using ordinary style props also preserves a custom
 * terminal's own later native inline declarations instead of patching its host.
 */
export function useAccordionMotion(
  style: NativeStyle,
  theme: Theme,
  property: Property | undefined,
  resetKey?: object | null,
  sourceTiming?: Readonly<{ declaration: unknown }>,
): NativeStyle | undefined {
  const authoredTiming = nativeStyleTransitions(style);
  const reduced = useNativeReducedMotion(theme.motion?.reducedMotion, property === undefined);
  const target = vector(style, property);
  const timing = useMemo(() => {
    if (!property) return;
    let duration: number | undefined;
    const properties =
      property === 'before'
        ? (['opacity', 'background-color'] as const)
        : property === 'summary'
          ? (['min-height', 'background-color'] as const)
          : undefined;
    const declaration = sourceTiming
      ? sourceTiming.declaration
      : theme.transitions.create(
          properties
            ? [...properties]
            : property === 'margin' || property === 'root'
              ? ['margin']
              : property,
          { duration: (duration = theme.transitions.duration.shortest) },
        );
    // Complete captured declarations need no more observable theme reads.
    const fallback = () => ({
      duration: duration ?? theme.transitions.duration.shortest,
      delay: 0,
      easing: theme.transitions.easing.easeInOut,
    });
    const declared =
      typeof declaration === 'string' ? parseNativeCssTransition(declaration) : undefined;
    const css = authoredTiming
      ? { ...initialNativeCssTransitions, ...declared, ...authoredTiming }
      : declared;
    const timing = (name: Parameters<typeof nativeMatchingPropertyTiming>[2]) => {
      if (css) return nativeCssPropertyTiming(css, name);
      if (typeof declaration === 'string')
        return nativeMatchingPropertyTiming(declaration, fallback, name);
    };
    if (property === 'before')
      return { primary: timing('opacity'), secondary: timing('background-color') };
    if (property === 'summary')
      return { primary: timing('min-height'), secondary: timing('background-color') };
    if (property === 'transform') return { primary: timing('transform') };
    return { primary: timing('margin-top'), secondary: timing('margin-bottom') };
  }, [theme, property, sourceTiming, authoredTiming]);
  // Margin longhands can retarget or reverse independently, just like opacity and color.
  const secondaryCoordinate = (name: string) =>
    name === 'marginBottom' || colorCoordinates.includes(name as (typeof colorCoordinates)[number]);
  const primaryTarget = Object.fromEntries(
    Object.entries(target).filter(([name]) => !secondaryCoordinate(name)),
  ) as Vector;
  const secondaryTarget = Object.fromEntries(
    Object.entries(target).filter(([name]) => secondaryCoordinate(name)),
  ) as Vector;
  const primary = useMotionTrack(primaryTarget, timing?.primary, reduced, resetKey);
  const secondary = useMotionTrack(secondaryTarget, timing?.secondary, reduced, resetKey);
  const presentation = { ...primary, ...secondary };
  if (!property || reduced || (!timing?.primary && !timing?.secondary)) return;
  // Return presentation changes only. The caller keeps the original prepared text/border
  // layers intact, including relative metrics and CSS start/end provenance.
  const selected = presentation;
  if (property === 'before' || property === 'summary') {
    const color = colorCoordinates.every(
      (name) => target[name] !== undefined && selected[name] !== undefined,
    );
    const colorMoving = color && colorCoordinates.some((name) => target[name] !== selected[name]);
    const alpha = selected.alpha ?? 0;
    const channel = (name: 'red' | 'green' | 'blue') =>
      alpha > 0 ? Math.max(0, Math.min(255, selected[name]! / alpha)) : 0;
    return {
      ...(target.minHeight !== undefined && selected.minHeight !== undefined
        ? { minHeight: selected.minHeight }
        : {}),
      ...(target.opacity !== undefined && selected.opacity !== undefined
        ? { opacity: selected.opacity }
        : {}),
      ...(colorMoving
        ? {
            backgroundColor: `rgba(${channel('red')}, ${channel('green')}, ${channel('blue')}, ${alpha})`,
          }
        : {}),
    };
  }
  if (property === 'margin' || property === 'root')
    return {
      ...(target.marginTop !== undefined && selected.marginTop !== undefined
        ? { marginTop: selected.marginTop }
        : {}),
      ...(target.marginBottom !== undefined && selected.marginBottom !== undefined
        ? { marginBottom: selected.marginBottom }
        : {}),
    };
  const turn = rotation(style);
  if (turn && selected.rotate !== undefined && Array.isArray(style.transform))
    return {
      transform: style.transform.map((transform, index) =>
        index === turn.index ? { rotate: `${selected.rotate}deg` as `${number}deg` } : transform,
      ),
    };
}
