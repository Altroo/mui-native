// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
import { processColor, type ColorValue, type TextStyle } from 'react-native';

export function nativeDecorationLine(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const line = value.trim().toLowerCase().replace(/\s+/g, ' ');
  switch (line) {
    case 'initial':
      return 'none';
    case 'strikethrough':
      return 'line-through';
    case 'line-through underline':
    case 'underline-strikethrough':
    case 'underline line-through':
      // CSS permits either order. Fabric accepts only the canonical spelling.
      return 'underline line-through';
    case 'none':
    case 'underline':
    case 'line-through':
    case 'inherit':
    case 'unset':
      return line;
    default:
      return undefined;
  }
}

const lineTokens = new Set(['none', 'underline', 'line-through']);
const styles = new Set(['solid', 'double', 'dotted', 'dashed', 'wavy']);

type DecorationPattern = NonNullable<TextStyle['textDecorationStyle']>;
export function nativeDecorationStyle(value: unknown): DecorationPattern | 'inherit' | undefined {
  if (typeof value !== 'string') return;
  const style = value.trim().toLowerCase();
  if (style === 'initial' || style === 'unset') return 'solid';
  if (style === 'inherit') return style;
  if (styles.has(style)) return style as DecorationPattern;
}

export function nativeDecorationColor(value: unknown): ColorValue | undefined {
  // Native color objects are opaque leaves. RN will resolve them during paint.
  if (value && typeof value === 'object') return value as ColorValue;
  if (typeof value === 'number') return processColor(value) != null ? value : undefined;
  if (typeof value !== 'string') return;
  const color = value.trim();
  const keyword = color.toLowerCase();
  if (keyword === 'inherit') return 'inherit';
  if (keyword === 'currentcolor' || keyword === 'initial' || keyword === 'unset')
    return 'currentColor';
  if (processColor(color) != null) return color;
}

// A color function can contain spaces. Walk once so each token is sliced
// only after reaching a top-level boundary.
function decorationTokens(source: string): string[] | undefined {
  const tokens: string[] = [];
  let start = 0;
  let depth = 0;
  for (let index = 0; index < source.length; index++) {
    const char = source.charAt(index);
    if (char === '(') depth++;
    else if (char === ')') {
      if (depth === 0) return undefined;
      depth--;
    } else if (depth === 0 && /\s/.test(char)) {
      if (index > start) tokens.push(source.slice(start, index));
      start = index + 1;
    }
  }
  if (depth !== 0) return undefined;
  if (start < source.length) tokens.push(source.slice(start));
  return tokens;
}

// Only expand a declaration when all its fields can be represented by Text.
// Partial expansion would erase valid earlier longhands in the same cascade.
export function nativeTextDecoration(value: unknown): Record<string, string> | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  const shorthand = value.trim().toLowerCase();
  if (shorthand === 'inherit')
    return {
      textDecorationLine: 'inherit',
      textDecorationStyle: 'inherit',
      textDecorationColor: 'inherit',
    };
  const lines: string[] = [];
  let style: string | undefined;
  let color: string | undefined;
  let hasThickness = false;
  const tokens =
    shorthand === 'initial' || shorthand === 'unset' ? [] : decorationTokens(shorthand);
  if (!tokens) return undefined;
  for (const token of tokens) {
    if (lineTokens.has(token)) lines.push(token);
    else if (styles.has(token) && style === undefined) style = token;
    else if (token === 'auto' && !hasThickness) hasThickness = true;
    else if (color === undefined && (token === 'currentcolor' || processColor(token) != null))
      color = token === 'currentcolor' ? 'currentColor' : token;
    else return undefined;
  }
  const line = nativeDecorationLine(lines.join(' ') || 'none');
  if (!line) return undefined;
  return {
    textDecorationLine: line,
    textDecorationStyle: style ?? 'solid',
    textDecorationColor: color ?? 'currentColor',
  };
}

type DecorationLine = 'underline' | 'line-through' | 'underline line-through';
type DecorationStroke = Readonly<{
  textDecorationLine: DecorationLine;
  textDecorationColor: ColorValue;
  textDecorationStyle: DecorationPattern;
}>;
export interface NativeCssDecoration {
  readonly stroke: DecorationStroke;
  readonly additionalStroke?: DecorationStroke;
}
export type NativeCssDecorationValues = Readonly<{
  textDecorationLine: DecorationLine | 'none';
  textDecorationColor: ColorValue;
  textDecorationStyle: DecorationPattern;
}>;
export interface NativeCssDecorationPlan {
  readonly decoration: NativeCssDecoration | undefined;
  readonly ancestor: NativeCssDecoration | undefined;
  readonly values: NativeCssDecorationValues;
  readonly declarations: Partial<NativeCssDecorationValues>;
  readonly inheritedDeclarations: readonly (keyof NativeCssDecorationValues)[];
  readonly foreground: ColorValue;
}
const initialDecoration: NativeCssDecorationValues = {
  textDecorationLine: 'none',
  textDecorationColor: 'currentColor',
  textDecorationStyle: 'solid',
};

const cssDecorations = new WeakMap<object, NativeCssDecorationPlan>();
export function retainNativeCssDecoration<T extends object>(
  style: T,
  decoration?: NativeCssDecorationPlan,
): T {
  if (decoration) cssDecorations.set(style, decoration);
  return style;
}
export function nativeCssDecorationPlan(style: object): NativeCssDecorationPlan | undefined {
  return cssDecorations.get(style);
}
export function nativeCssDecoration(style: object): NativeCssDecoration | undefined {
  return nativeCssDecorationPlan(style)?.decoration;
}

function decorationDeclarations(
  style: Record<string, unknown>,
): Partial<NativeCssDecorationValues> | undefined {
  const hasLine = Object.hasOwn(style, 'textDecorationLine');
  const hasColor = Object.hasOwn(style, 'textDecorationColor');
  const hasPattern = Object.hasOwn(style, 'textDecorationStyle');
  if (!hasLine && !hasColor && !hasPattern) return;
  const line = nativeDecorationLine(style.textDecorationLine);
  const color = style.textDecorationColor as TextStyle['textDecorationColor'];
  const pattern = nativeDecorationStyle(style.textDecorationStyle);
  return {
    ...(hasLine
      ? {
          textDecorationLine:
            line === 'underline' || line === 'line-through' || line === 'underline line-through'
              ? line
              : 'none',
        }
      : {}),
    ...(hasColor
      ? { textDecorationColor: color == null || color === 'inherit' ? 'currentColor' : color }
      : {}),
    ...(hasPattern
      ? { textDecorationStyle: pattern === undefined || pattern === 'inherit' ? 'solid' : pattern }
      : {}),
  };
}

export function nativeCssDecorationValues(style: object): NativeCssDecorationValues | undefined {
  const plan = nativeCssDecorationPlan(style);
  if (plan) return plan.values;
  const declarations = decorationDeclarations(style as Record<string, unknown>);
  if (declarations) return { ...initialDecoration, ...declarations };
}

function sameDecorationColor(first: ColorValue, second: ColorValue): boolean {
  if (first === second) return true;
  if (
    (typeof first !== 'string' && typeof first !== 'number') ||
    (typeof second !== 'string' && typeof second !== 'number')
  )
    return false;
  const color = processColor(first);
  return typeof color === 'number' && color === processColor(second);
}

function combineDecoration(
  local: DecorationStroke,
  ancestor: NativeCssDecoration | undefined,
): NativeCssDecoration {
  if (!ancestor || local.textDecorationLine === 'underline line-through') return { stroke: local };
  const otherLine = local.textDecorationLine === 'underline' ? 'line-through' : 'underline';
  const inherited =
    ancestor.stroke.textDecorationLine === otherLine ||
    ancestor.stroke.textDecorationLine === 'underline line-through'
      ? ancestor.stroke
      : ancestor.additionalStroke;
  if (!inherited) return { stroke: local };
  // Use one stock paint when possible. Keep a different ancestor paint separate
  // from the local RN style so nested text can recover the other line later.
  if (
    inherited.textDecorationStyle === local.textDecorationStyle &&
    sameDecorationColor(local.textDecorationColor, inherited.textDecorationColor)
  )
    return { stroke: { ...local, textDecorationLine: 'underline line-through' } };
  return { stroke: local, additionalStroke: { ...inherited, textDecorationLine: otherLine } };
}

function makeDecorationPlan(
  declarations: Partial<NativeCssDecorationValues>,
  ancestor: NativeCssDecoration | undefined,
  foreground: ColorValue,
  inheritedDeclarations: readonly (keyof NativeCssDecorationValues)[] = [],
): NativeCssDecorationPlan {
  const values = { ...initialDecoration, ...declarations };
  const { textDecorationLine, textDecorationColor, textDecorationStyle } = values;
  const decoration =
    textDecorationLine === 'none'
      ? ancestor
      : combineDecoration(
          {
            textDecorationLine,
            textDecorationColor:
              textDecorationColor === 'currentColor' ? foreground : textDecorationColor,
            textDecorationStyle,
          },
          ancestor,
        );
  return { decoration, ancestor, values, declarations, foreground, inheritedDeclarations };
}

/** Composed native style arrays retain earlier declarations for omitted longhands. */
export function mergeNativeCssDecorationPlans(
  previous: NativeCssDecorationPlan | undefined,
  layer: NativeCssDecorationPlan,
  hasForeground: boolean,
): NativeCssDecorationPlan {
  if (!previous) return layer;
  return makeDecorationPlan(
    { ...previous.declarations, ...layer.declarations },
    layer.ancestor ?? previous.ancestor,
    hasForeground ? layer.foreground : previous.foreground,
    [
      ...previous.inheritedDeclarations.filter((key) => !Object.hasOwn(layer.declarations, key)),
      ...layer.inheritedDeclarations,
    ],
  );
}

/** The input is the owned copy from the normal native style composition. */
export function overrideNativeCssDecorationPaint(
  plan: NativeCssDecorationPlan,
  style: TextStyle,
): NativeCssDecorationPlan {
  const hasColor = Object.hasOwn(style, 'textDecorationColor');
  const hasPattern = Object.hasOwn(style, 'textDecorationStyle');
  if (!hasColor && !hasPattern) return plan;
  const declarations = {
    ...plan.declarations,
    ...(hasColor ? { textDecorationColor: style.textDecorationColor ?? 'currentColor' } : {}),
    ...(hasPattern ? { textDecorationStyle: style.textDecorationStyle ?? 'solid' } : {}),
  } satisfies Partial<NativeCssDecorationValues>;
  return makeDecorationPlan(
    declarations,
    plan.ancestor,
    plan.foreground,
    plan.inheritedDeclarations.filter(
      (key) =>
        (key !== 'textDecorationColor' || !hasColor) &&
        (key !== 'textDecorationStyle' || !hasPattern),
    ),
  );
}

export function finalizeNativeCssDecoration(
  plan: NativeCssDecorationPlan,
  style: TextStyle,
): NativeCssDecorationPlan {
  if (
    plan.values.textDecorationColor !== 'currentColor' ||
    style.color == null ||
    plan.foreground === style.color
  )
    return plan;
  return makeDecorationPlan(
    plan.declarations,
    plan.ancestor,
    style.color,
    plan.inheritedDeclarations,
  );
}

// Explicit inherit reads the parent's computed values. A propagated stroke
// keeps the paint of its origin, even through an undecorated intermediate box.
export function applyCssDecoration(
  style: Record<string, unknown>,
  parent: NativeCssDecoration | undefined,
  foreground: ColorValue,
  source: Record<string, unknown>,
): NativeCssDecorationPlan | undefined {
  const declarations = decorationDeclarations(style);
  if (!declarations && !parent) return;
  const inheritedDeclarations = (
    Object.keys(initialDecoration) as (keyof NativeCssDecorationValues)[]
  ).filter((key) => source[key] === 'inherit');
  const plan = makeDecorationPlan(declarations ?? {}, parent, foreground, inheritedDeclarations);
  if (plan.decoration && plan.values.textDecorationLine === 'none') {
    Object.assign(style, plan.decoration.stroke);
  } else {
    if (plan.decoration) style.textDecorationLine = plan.decoration.stroke.textDecorationLine;
    if (style.textDecorationColor === 'currentColor') style.textDecorationColor = foreground;
  }
  return plan;
}

/** Rebase the retained declaration winners against the selected parent case. */
export function rebaseNativeCssDecorationPlan(
  plan: NativeCssDecorationPlan,
  ancestor: NativeCssDecoration | undefined,
  parentValues: NativeCssDecorationValues | undefined,
  foreground: ColorValue,
): NativeCssDecorationPlan {
  const declarations = { ...plan.declarations };
  const values = parentValues ?? initialDecoration;
  for (const key of plan.inheritedDeclarations) Object.assign(declarations, { [key]: values[key] });
  return makeDecorationPlan(declarations, ancestor, foreground, plan.inheritedDeclarations);
}
