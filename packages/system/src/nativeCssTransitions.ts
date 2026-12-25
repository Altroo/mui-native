// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
import { StyleSheet, type StyleProp } from 'react-native';
import type { NativeStyle } from './sx';

const fields = [
  'transitionProperty',
  'transitionDuration',
  'transitionTimingFunction',
  'transitionDelay',
] as const;
type Field = (typeof fields)[number];
export type NativeCssTransitions = Readonly<{
  transitionProperty?: readonly string[];
  transitionDuration?: readonly number[];
  transitionTimingFunction?: readonly string[];
  transitionDelay?: readonly number[];
}>;

export const initialNativeCssTransitions: Required<NativeCssTransitions> = {
  transitionProperty: ['all'],
  transitionDuration: [0],
  transitionTimingFunction: ['ease'],
  transitionDelay: [0],
};

const styles = new WeakMap<object, NativeCssTransitions>();
const comma = /,(?![^()]*\))/;
const number = '[+-]?(?:\\d+(?:\\.\\d+)?|\\.\\d+)(?:e[+-]?\\d+)?';
const time = new RegExp('^(' + number + ')(ms|s)$');
const numericToken = new RegExp('^' + number + '$');
const percentageToken = new RegExp('^(' + number + ')%$');
const cubicBezier = new RegExp(
  '^cubic-bezier\\(\\s*(' +
    number +
    ')\\s*,\\s*(' +
    number +
    ')\\s*,\\s*(' +
    number +
    ')\\s*,\\s*(' +
    number +
    ')\\s*\\)$',
);
const keywords = new Set(['linear', 'ease', 'ease-in', 'ease-out', 'ease-in-out']);
const reserved = new Set([
  'none',
  'initial',
  'unset',
  'inherit',
  'revert',
  'revert-layer',
  'default',
]);
const identifier = /^-?[_a-z][-\w]*$/;

export function parseNativeStepEasing(input: string | undefined) {
  // Keep trailing whitespace inside the optional position clause. Without
  // a comma, only the count can consume the space before the closing bracket.
  const match = input
    ?.trim()
    .match(
      /^step(?:-(start|end)|s\(\s*([+-]?\d+)\s*(?:,\s*((?:jump-)?(?:start|end)|jump-(?:none|both))\s*)?\))$/i,
    );
  if (!match) return;
  const count = match[2] === undefined ? 1 : Number(match[2]);
  const position = (match[1] ?? match[3] ?? 'end').toLowerCase();
  const jumps = position === 'jump-both' ? count + 1 : position === 'jump-none' ? count - 1 : count;
  if (!Number.isSafeInteger(count) || count < 1 || !Number.isSafeInteger(jumps) || jumps < 1)
    return;
  return {
    count,
    jumps,
    initialJump: position === 'start' || position === 'jump-start' || position === 'jump-both',
  };
}

function parseTime(input: string) {
  const parts = input.match(time);
  if (!parts) return;
  const milliseconds = Number(parts[1]) * (parts[2] === 's' ? 1000 : 1);
  return Number.isFinite(milliseconds) ? milliseconds : undefined;
}
export function parseNativeCubicBezier(input: string | undefined) {
  const match = input?.trim().toLowerCase().match(cubicBezier);
  if (!match) return;
  const x1 = Number(match[1]),
    y1 = Number(match[2]),
    x2 = Number(match[3]),
    y2 = Number(match[4]);
  if (![x1, y1, x2, y2].every(Number.isFinite) || x1 < 0 || x1 > 1 || x2 < 0 || x2 > 1) return;
  return [x1, y1, x2, y2] as const;
}
/** Resolve CSS linear() stops once, then evaluate the enclosing segment per frame. */
export function compileNativeLinearEasing(value: string | undefined) {
  const body = value
    ?.trim()
    .toLowerCase()
    .match(/^linear\(([^()]*)\)$/)?.[1];
  if (!body) return;
  const stops = body.split(',');
  if (stops.length < 2) return;

  const points: { input?: number; output: number }[] = [];
  let largestInput = -Infinity;
  for (const [index, stop] of stops.entries()) {
    const tokens = stop.trim().split(/\s+/);
    if (tokens.length > 3) return;
    // The output number can appear before or after the group of percentages.
    const [outputToken] = tokens.splice(tokens[0].endsWith('%') ? tokens.length - 1 : 0, 1);
    const output = Number(outputToken);
    if (!numericToken.test(outputToken) || !Number.isFinite(output)) return;
    if (tokens.length) {
      for (const token of tokens) {
        const percentage = token.match(percentageToken)?.[1];
        const input = Number(percentage) / 100;
        if (!Number.isFinite(input)) return;
        largestInput = Math.max(largestInput, input);
        points.push({ input: largestInput, output });
      }
    } else if (index === 0) {
      largestInput = 0;
      points.push({ input: 0, output });
    } else if (index === stops.length - 1) {
      points.push({ input: Math.max(largestInput, 1), output });
    } else {
      points.push({ output });
    }
  }

  // The first and last points always have inputs. Space each run of omitted
  // positions between its adjacent specified neighbors.
  let left = 0;
  for (let right = 1; right < points.length; right++) {
    const end = points[right].input;
    if (end === undefined) continue;
    const start = points[left].input!;
    const step = (end - start) / (right - left);
    for (let middle = left + 1; middle < right; middle++)
      points[middle].input = start + step * (middle - left);
    left = right;
  }

  return (progress: number) => {
    let lower = 1;
    let upper = points.length - 1;
    while (lower < upper) {
      const middle = Math.floor((lower + upper) / 2);
      if (points[middle].input! > progress) upper = middle;
      else lower = middle + 1;
    }
    const before = points[lower - 1];
    const after = points[lower];
    const range = after.input! - before.input!;
    if (!range || before.output === after.output) return after.output;
    const fraction = (progress - before.input!) / range;
    if (fraction >= 0 && fraction <= 1)
      return before.output * (1 - fraction) + after.output * fraction;

    const edge = progress < before.input! ? before : after;
    const distance = progress - edge.input!;
    const rise = after.output - before.output;
    if (!Number.isFinite(rise)) {
      const scale = Math.max(Math.abs(before.output), Math.abs(after.output));
      const scaledRise = after.output / scale - before.output / scale;
      return (edge.output / scale + scaledRise * (distance / range)) * scale;
    }
    // Divide in the order that keeps the intermediate product representable.
    const scaled = rise * (distance / range);
    if (Number.isFinite(scaled) && scaled !== 0) return edge.output + scaled;
    return edge.output + (rise / range) * distance;
  };
}

function isEasing(input: string) {
  return (
    keywords.has(input) ||
    !!parseNativeStepEasing(input) ||
    !!parseNativeCubicBezier(input) ||
    !!compileNativeLinearEasing(input)
  );
}
function isProperty(input: string) {
  return (
    input === 'none' ||
    (!reserved.has(input) && (identifier.test(input) || /^--[-\w]+$/.test(input)))
  );
}

/** Expanded longhands let the ordinary cascade resolve shorthands and individual lists. */
export function parseNativeCssTransition(
  input: string,
): Required<NativeCssTransitions> | undefined {
  const property: string[] = [],
    duration: number[] = [],
    easing: string[] = [],
    delay: number[] = [];
  for (const clause of input.trim().toLowerCase().split(comma)) {
    const tokens = clause.match(/[^\s(]+(?:\([^()]*\))?|\S+/g);
    if (!tokens) return;
    let name: string | undefined, curve: string | undefined;
    let first: number | undefined, second: number | undefined;
    for (const token of tokens) {
      const milliseconds = parseTime(token);
      if (milliseconds !== undefined) {
        if (first === undefined && milliseconds >= 0) first = milliseconds;
        else if (first !== undefined && second === undefined) second = milliseconds;
        else return;
      } else if (isEasing(token)) {
        if (curve !== undefined) return;
        curve = token;
      } else if (name === undefined && isProperty(token)) {
        name = token;
      } else return;
    }
    property.push(name ?? 'all');
    duration.push(first ?? 0);
    easing.push(curve ?? 'ease');
    delay.push(second ?? 0);
  }
  if (property.length > 1 && property.includes('none')) return;
  return {
    transitionProperty: property,
    transitionDuration: duration,
    transitionTimingFunction: easing,
    transitionDelay: delay,
  };
}

export function isNativeCssTransitionDeclaration(
  property: string,
): property is 'transition' | Field {
  return property === 'transition' || fields.includes(property as Field);
}

export function parseNativeCssTransitionDeclaration(
  property: 'transition' | Field,
  value: unknown,
): NativeCssTransitions | undefined {
  if (typeof value !== 'string') return;
  const input = value.trim().toLowerCase();
  if (input === 'initial' || input === 'unset')
    return property === 'transition'
      ? initialNativeCssTransitions
      : { [property]: initialNativeCssTransitions[property] };
  if (property === 'transition') return parseNativeCssTransition(input);
  const tokens = input.split(comma).map((item) => item.trim());
  if (property === 'transitionProperty') {
    if (!tokens.every(isProperty) || (tokens.length > 1 && tokens.includes('none'))) return;
    return { transitionProperty: tokens };
  }
  if (property === 'transitionTimingFunction')
    return tokens.every(isEasing) ? { transitionTimingFunction: tokens } : undefined;
  const times = tokens.map(parseTime);
  if (
    !times.every(
      (value): value is number =>
        value !== undefined && (property === 'transitionDelay' || value >= 0),
    )
  )
    return;
  return { [property]: times };
}

/** Motion-only CSS is never an enumerable React Native style property. */
export function extractNativeCssTransitions(
  style: Record<string, unknown>,
): NativeCssTransitions | undefined {
  let result: NativeCssTransitions | undefined;
  for (const key of fields) {
    if (!Object.hasOwn(style, key)) continue;
    result = { ...result, [key]: style[key] };
    delete style[key];
  }
  return result;
}

export function retainNativeCssTransitions(style: object, value: NativeCssTransitions | undefined) {
  if (value) styles.set(style, value);
}

function visitStyleLayers(style: StyleProp<NativeStyle>, visit: (layer: object) => void) {
  if (Array.isArray(style)) {
    for (let index = 0, length = style.length; index < length; index++)
      visitStyleLayers(style[index], visit);
  } else if (style && typeof style === 'object') visit(style);
}

function mergeLayerTiming(previous: NativeCssTransitions | undefined, layer: object) {
  const next = styles.get(layer);
  if (!next) return previous;
  return previous ? { ...previous, ...next } : next;
}

export function nativeStyleTransitions(
  style: StyleProp<NativeStyle>,
): NativeCssTransitions | undefined {
  if (!Array.isArray(style))
    return style && typeof style === 'object' ? styles.get(style) : undefined;
  let result: NativeCssTransitions | undefined;
  visitStyleLayers(style, (layer) => {
    result = mergeLayerTiming(result, layer);
  });
  return result;
}

/** Collect timing as layers are flattened so authored accessors are read in native order. */
export function flattenNativeStyleWithTransitions(
  style: StyleProp<NativeStyle>,
): NativeStyle | null | undefined {
  if (!Array.isArray(style)) return StyleSheet.flatten(style);
  const flattened: Record<string, unknown> = {};
  let timing: NativeCssTransitions | undefined;
  visitStyleLayers(style, (layer) => {
    const declarations = layer as Record<string, unknown>;
    for (const key in declarations) flattened[key] = declarations[key];
    timing = mergeLayerTiming(timing, layer);
  });
  retainNativeCssTransitions(flattened, timing);
  return flattened as NativeStyle;
}
