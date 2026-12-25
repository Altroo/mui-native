// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
// Style/variant processing adapts MIT MUI System 9.5.0. See NOTICE and upstream/reuse.json.
import {
  I18nManager,
  Platform,
  StyleSheet,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import type {
  Theme,
  Breakpoint,
  SharedComponentStyleArgs,
  ComponentVariant,
  ComponentVariantArgs,
} from './theme';
export type ResponsiveStyleValue<T> = T | readonly (T | null)[] | { [key: string]: T | null };
import { diagnostic } from './diagnostics';
import {
  extractNativeCssTransitions,
  isNativeCssTransitionDeclaration,
  parseNativeCssTransitionDeclaration,
  retainNativeCssTransitions,
} from './nativeCssTransitions';
import {
  nativeTextIntentStyleServices,
  nativeRelativeLength,
  numberPattern,
} from './nativeTextConditions';
const {
  parseSelectors: parseSelectorSyntax,
  matchesMedia,
  allowedCSS: allowed,
} = nativeTextIntentStyleServices;
import {
  retainNativeTextWinner,
  retainNativeTextStyleInputs,
  simpleNativeTextInput,
} from './nativeTextInputProvenance';
import { nativeTextEmissionKeys } from './nativeTextProvenance';
import { retainNativeComponentBase, nativeComponentBaseRange } from './nativePreparedComponent';
import {
  createNativeCssOwner,
  snapshotNativeCssValue,
  nativeCssProgramTree,
  nativeCssSequence,
  nativeCssRegistered,
  retainNativeCssProgram,
  type NativeCssProgramNode,
} from './nativeCssProgram';
import {
  nativeStyleCacheRegistry,
  defaultNativeStyleCache,
  type NativeStyleCache,
  type NativeCssInsertion,
} from './nativeStyleCache';
import { nativePreprocessedCss } from './nativeStyledPreprocessing';
import { retainNativeStyleEvaluation } from './nativeStyleEvaluation';
import { cssBorder, finishCssBorderStyle, inheritedGeometryDirection } from './borders';
import { retainNativeColorSource } from './nativeColorSources';
import {
  normalizeTextStyle,
  copyNativeMetricPlan,
  textMetricKeys,
  nativeStyleTextMetrics,
  applyNativeTextMetrics,
  type NativeTextContext,
} from './nativeText';
import { nativeBoxShadow, bindShadowColor, nativeTextShadow } from './shadows';
import {
  applyCssDecoration,
  nativeDecorationColor,
  nativeDecorationLine,
  nativeDecorationStyle,
  nativeTextDecoration,
  retainNativeCssDecoration,
} from './textDecoration';
import {
  nativeStyledStyles,
  registeredNativeCssProgrammes,
  nativeStyleClassTokens,
  nativeStyleClassReferences,
  nativeStyleInput,
  type NativePreparedNode as PreparedNode,
  type NativeSelectorContext as SelectorContext,
  type NativePreparedSheet as PreparedSheet,
} from './nativeStyledMetadata';
export type SxObject = { [key: string]: unknown };
export type SxProps<T extends Theme = Theme> =
  | null
  | SxObject
  | ((theme: T) => SxObject | null)
  | readonly (false | null | undefined | SxObject | ((theme: T) => SxObject | null))[];
export type NativeStyle = ViewStyle & TextStyle;
export interface NativeStyleTarget {
  readonly classes: readonly string[];
  readonly tag?: string | undefined;
  /** @internal A verified structural fact for this physical target. */
  readonly lastChild?: boolean | undefined;
  readonly firstOfType?: boolean | undefined;
  readonly lastOfType?: boolean | undefined;
  /** @internal Accepted source classes on a participating physical host. */
  readonly sourceClasses?: readonly {
    cacheKey: string;
    css: string;
  }[];
}
export type { NativePreparedStyle } from './nativeStyledMetadata';
export type StyleContext = NativeTextContext & {
  /** @internal Keep a CSS foreground reference until the actual Text emits its style. */
  deferTextShadowColor?: boolean;
  /** @internal Complete source constructor CSS, independent of native geometry. */
  baseProgramme?: string;
  /** @internal This preparation owns an actual styled source class. */
  sourceClass?: boolean;
  /** @internal Source occurrence metadata; never serialized into CSS or native style. */
  selectorOwner?: string | undefined;
  /** @internal Low-priority Yoga defaults are independent of source CSS identity. */
  nativeLayout?: Pick<ViewStyle, 'alignSelf' | 'flexShrink'>;
  /** @internal Source-owned root CSS; interaction frames only rebind its selectors. */
  preparedRoot?: import('./nativeStyledMetadata').NativePreparedStyle;
  /** @internal Stylesheet ownership is independent of theme and physical ancestry. */
  styleCache?: NativeStyleCache;
  /** @internal Genuine styled props, including its supplied ownerState. */
  styledProps?: SharedComponentStyleArgs;
  /** @internal First-party CSS class carriers consumed by this styled root. */
  registeredStyles?: StyleProp<NativeStyle>;
  /** @internal Pinned resolver output shape over already-resolved owned CSS. */
  overrideProgramme?: (
    owner: Record<string, unknown>,
    styles: Readonly<Record<string, unknown>>,
  ) => unknown;
  baseStyle?: SxProps;
  /** @internal Deferred selection runs once after slots resolve, only for configured overrides. */
  overrideKeys?: readonly string[] | (() => readonly string[]);
  /** @internal Scope resolved named slots before selecting root overrides. */
  overrideSelectors?: Readonly<Record<string, string>>;
  width?: number;
  states?: readonly string[];
  slot?: string;
  rootSlot?: string;
  skipVariants?: boolean;
  /** @internal This renderer has no own native pseudo target; retain explicit diagnostics. */
  rejectPseudoElements?: boolean;
  /** SVG-backed components bind paint declarations as SVG props, never View styles. */
  svg?: boolean;
  /** Final root props may match a source variant independently of owner state. */
  rootProps?: Record<string, unknown>;
  /** Participating native descendants expose finite class tokens to their owning component. */
  descendantClasses?: readonly string[];
  /** @internal Participating physical roots between the owning sheet and its target. */
  descendantPath?: readonly NativeStyleTarget[];
  /** Resolve only descendant branches, leaving root declarations on the actual root. */
  descendantOnly?: boolean;
  /** Internal: keep participating physical joins stable under RN's RTL layout/paint swaps. */
  protectPhysicalGeometry?: boolean | undefined;
  /** @internal Project CSS border paint while letting an opaque View inherit Yoga direction. */
  protectPhysicalPaint?: boolean | undefined;
  /** @internal Evaluate the same prepared root declarations for a second inherited direction. */
  alternateParentDirection?: 'ltr' | 'rtl' | undefined;
  /** Class tokens for this styled root; descendants use their participating token list. */
  classes?: readonly string[];
  /** @internal Unknown is unmatched; native structure must supply this fact. */
  lastChild?: boolean | undefined;
  /** @internal Verified physical root-type facts. Unknown predicates do not match. */
  firstOfType?: boolean | undefined;
  lastOfType?: boolean | undefined;
  /** Ancestor component sheets precede this component in the same specificity cascade. */
  ancestors?: readonly {
    theme: Theme;
    name: string;
    props: Record<string, unknown>;
    sx?: SxProps;
    context: Omit<StyleContext, 'ancestors'>;
    /** @internal Recollect retained CSS without rerunning owning callbacks. */
    prepared?: import('./nativeStyledMetadata').NativePreparedStyle;
    /** @internal A composed implementation sheet shares this physical root. */
    sameRoot?: boolean;
  }[];
  logicalInsets?: {
    parentDirection: 'ltr' | 'rtl';
    direction?: 'ltr' | 'rtl' | 'inherit';
  };
  mode?: 'sx' | 'css';
};
const aliases: Record<string, string[]> = {
  m: ['margin'],
  mt: ['marginTop'],
  mr: ['marginRight'],
  mb: ['marginBottom'],
  ml: ['marginLeft'],
  mx: ['marginLeft', 'marginRight'],
  my: ['marginTop', 'marginBottom'],
  p: ['padding'],
  pt: ['paddingTop'],
  pr: ['paddingRight'],
  pb: ['paddingBottom'],
  pl: ['paddingLeft'],
  px: ['paddingLeft', 'paddingRight'],
  py: ['paddingTop', 'paddingBottom'],
  bgcolor: ['backgroundColor'],
};

const svgProperties = new Set(
  'fill fillOpacity fillRule stroke strokeOpacity strokeWidth strokeDasharray strokeDashoffset strokeLinecap strokeLinejoin strokeMiterlimit clipRule clipPath mask vectorEffect'.split(
    ' ',
  ),
);
const spacing = /^(margin|padding)|^(gap|rowGap|columnGap)$/;
const sizing = /^(width|height|minWidth|maxWidth|minHeight|maxHeight)$/;
function path(object: unknown, key: string): unknown {
  return key
    .split('.')
    .reduce<unknown>(
      (value, k) =>
        value && typeof value === 'object' && !['__proto__', 'constructor', 'prototype'].includes(k)
          ? (value as Record<string, unknown>)[k]
          : undefined,
      object,
    );
}

const literalLength = new RegExp(`^(${numberPattern})(px|rem)?$`, 'i');
const multipliedLength = new RegExp(
  `^calc\\(\\s*(${numberPattern})\\s*\\*\\s*(${numberPattern})(px|rem|%)\\s*\\)$`,
  'i',
);

function length(value: unknown, theme: Theme): unknown {
  if (typeof value !== 'string') return value;
  const literal = value.match(literalLength);
  if (literal)
    return (
      Number(literal[1]) * (literal[2]?.toLowerCase() === 'rem' ? (theme.cssRootFontSize ?? 16) : 1)
    );
  const multiplied = value.match(multipliedLength);
  if (multiplied) {
    const result = Number(multiplied[1]) * Number(multiplied[2]);
    return multiplied[3] === '%'
      ? `${result}%`
      : result * (multiplied[3].toLowerCase() === 'rem' ? (theme.cssRootFontSize ?? 16) : 1);
  }
  if (/\b(calc|var)\(|\d(em|vh|vw|pt)\b/.test(value)) {
    diagnostic('css-unit', `Unsupported native length: ${value}`);
    return undefined;
  }
  return value;
}

const edges = ['Top', 'Right', 'Bottom', 'Left'] as const;
function setStyle(target: Record<string, unknown>, key: string, value: unknown) {
  // Replacing a transformed CSS key retains its insertion order, as upstream does.
  target[key] = value;
}
function mergeStyles(target: Record<string, unknown>, ...sources: object[]) {
  for (const source of sources)
    for (const [key, value] of Object.entries(source)) setStyle(target, key, value);
  return target;
}
function isSpacingLength(value: unknown, property: string): boolean {
  return (
    (typeof value === 'number' && Number.isFinite(value)) ||
    (typeof value === 'string' &&
      (/^[+-]?(?:\d+\.?\d*|\.\d+)%$/.test(value) ||
        (property.startsWith('margin') && value === 'auto')))
  );
}
type StyleRule = {
  style: Readonly<Record<string, unknown>>;
  specificity: number;
  typeSpecificity?: number;
  cssOrder?: readonly [block: number, programme: number, owner: number];
  protectPhysicalGeometry?: boolean;
};
type StyleNode = {
  base: Record<string, unknown>;
  conditions?: Map<string, StyleNode[] | undefined>;
};
// Match against reusable syntax. Viewport and host facts are still read
// for each evaluation, and authored callbacks are always resolved first.
const selectorSyntax = new Map<string, ReturnType<typeof parseSelectorSyntax> | null>();
function parseSelectors(key: string) {
  const cached = selectorSyntax.get(key);
  if (cached !== undefined) return cached ?? undefined;
  const parsed = parseSelectorSyntax(key);
  if (key.length <= 512) {
    if (selectorSyntax.size >= 128) {
      const oldest = selectorSyntax.keys().next();
      if (!oldest.done) selectorSyntax.delete(oldest.value);
    }
    selectorSyntax.set(key, parsed ?? null);
  }
  return parsed;
}

function prepareStyle(
  input: SxProps | undefined,
  theme: Theme,
  context: StyleContext,
  capture?: (value: unknown) => void,
): StyleNode[] {
  const objects = new WeakMap<StyleNode, SxObject>();
  const arrays = new WeakMap<StyleNode[], unknown>();
  const source = (node: StyleNode): SxObject => {
    let value = objects.get(node);
    if (!value) {
      value = Object.create(null) as SxObject;
      objects.set(node, value);
    }
    return value;
  };
  const emit = (node: StyleNode, key: string, value: unknown, mode = context.mode) => {
    if (capture && mode !== 'css') source(node)[key] = snapshotNativeCssValue(value);
  };
  const assign = (node: StyleNode, key: string, value: unknown, mode = context.mode) => {
    const target = node.base;
    if (capture && value && typeof value === 'object') value = snapshotNativeCssValue(value);
    if (value == null) {
      for (const cssKey of aliases[key] ?? [key]) emit(node, cssKey, value, mode);
      // A responsive hole replaces declarations in this media branch only.
      // Retain its key position, then omit it when applying native rules.
      for (const nativeKey of aliases[key] ?? [key]) setStyle(target, nativeKey, value);
      return;
    }
    if (isNativeCssTransitionDeclaration(key)) {
      emit(node, key, value, mode);
      const transition = parseNativeCssTransitionDeclaration(key, value);
      if (transition)
        for (const [property, declaration] of Object.entries(transition))
          setStyle(target, property, declaration);
      else diagnostic('style', `Unsupported CSS ${key}: ${String(value)}`);
      return;
    }
    if (key === 'typography') {
      const style = theme.typography[value as keyof Theme['typography']];
      if (style && typeof style === 'object')
        for (const expanded of build(style, 'css')) mergeNode(node, expanded);
      else diagnostic('typography', `Unknown typography ${String(value)}`);
      return;
    }
    if (key === 'boxShadow') {
      // CSS literals do not use the theme token table. Keep default/SX reads
      // and the existing numeric CSS extension, including numeric strings.
      const shadows =
        mode !== 'css' ||
        typeof value === 'number' ||
        (typeof value === 'string' && /^(0|[1-9]\d*)$/.test(value))
          ? theme.shadows
          : undefined;
      const shadow = nativeBoxShadow(value, shadows, theme.cssRootFontSize ?? 16, (resolved) => {
        emit(node, key, resolved || value, mode);
      });
      if (shadow) setStyle(target, 'boxShadow', shadow);
      return;
    }
    if (key === 'textShadow') {
      emit(node, key, value, mode);
      const shadow = nativeTextShadow(value, theme.cssRootFontSize ?? 16);
      if (shadow) setStyle(target, key, shadow);
      return;
    }
    if (key === 'textDecoration') {
      emit(node, key, value, mode);
      const decoration = nativeTextDecoration(value);
      if (decoration) setStyle(target, key, decoration);
      else diagnostic('text-decoration', `Unsupported CSS textDecoration: ${String(value)}`);
      return;
    }
    if (key === 'border') {
      emit(node, key, typeof value === 'number' ? `${value}px solid` : value, mode);
      const declaration = cssBorder(value);
      if (!declaration) diagnostic('border', `Unsupported CSS border: ${String(value)}`);
      else {
        const border: StyleNode = { base: {} };
        assign(border, 'borderWidth', declaration.borderWidth, 'css');
        assign(border, 'borderStyle', declaration.borderStyle, 'css');
        // A shorthand color is literal CSS, not a palette token. In particular,
        // keep currentColor deferred even if a custom palette shares its name.
        border.base.borderColor = declaration.borderColor;
        setStyle(target, 'border', border.base);
      }
      return;
    }
    for (const nativeKey of aliases[key] ?? [key]) {
      if (!allowed.has(nativeKey) && !(context.svg && svgProperties.has(nativeKey))) {
        emit(node, key, value, mode);
        diagnostic('style', `Unsupported native style ${key}`);
        continue;
      }
      let next: unknown = value;
      if (
        mode !== 'css' &&
        typeof next === 'string' &&
        next !== 'inherit' &&
        ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle'].includes(nativeKey)
      ) {
        const parts = next.split('.');
        const last = parts.pop()!;
        const alternate = [
          ...parts,
          nativeKey + (last === 'default' ? '' : last[0]?.toUpperCase() + last.slice(1)),
        ].join('.');
        next = path(theme.typography, next) || path(theme.typography, alternate) || next;
      }
      if (typeof next === 'string' && /color$/i.test(nativeKey))
        next =
          nativeKey === 'textDecorationColor' && next.trim().toLowerCase() === 'currentcolor'
            ? 'currentColor'
            : (path(theme.palette, next) ?? next);
      if (mode !== 'css' && typeof next === 'number') {
        if (spacing.test(nativeKey)) next = theme.spacing(next);
        else if (nativeKey === 'borderRadius') {
          const radius = theme.shape.borderRadius;
          next =
            typeof radius === 'string'
              ? radius.startsWith('var(') && next === 0
                ? 0
                : radius.startsWith('var(') && next === 1
                  ? radius
                  : `calc(${next} * ${radius})`
              : next * radius;
        } else if (sizing.test(nativeKey) && next > 0 && next <= 1) next = `${next * 100}%`;
      }
      emit(node, nativeKey, next, mode);
      if (
        nativeKey === 'textDecorationLine' ||
        nativeKey === 'textDecorationStyle' ||
        nativeKey === 'textDecorationColor'
      ) {
        const decoration =
          nativeKey === 'textDecorationLine'
            ? nativeDecorationLine(next)
            : nativeKey === 'textDecorationStyle'
              ? nativeDecorationStyle(next)
              : nativeDecorationColor(next);
        if (decoration === undefined)
          diagnostic('text-decoration', `Unsupported CSS ${nativeKey}: ${String(next)}`);
        else setStyle(target, nativeKey, decoration);
        continue;
      }
      if (typeof next === 'string' && (nativeKey === 'margin' || nativeKey === 'padding')) {
        const tokens = next.trim().match(/calc\([^)]*\)|[^\s]+/g) ?? [];
        if (tokens.length > 1 && tokens.length <= 4) {
          const values = tokens.map((token) => length(token, theme));
          if (values.every((item) => isSpacingLength(item, nativeKey))) {
            const [top, right = top, bottom = top, left = right] = values;
            target[nativeKey] = [top, right, bottom, left];
          } else diagnostic('spacing-value', `Unsupported native ${nativeKey}: ${next}`);
          continue;
        }
      }
      if (textMetricKeys.has(nativeKey)) {
        // rem belongs to the sheet's theme calibration. Keep em, percentages and
        // unitless line height deferred until the complete root font cascade.
        if (typeof next === 'string' && /rem\s*\)?$/i.test(next)) {
          const absolute = length(next.trim(), theme);
          if (typeof absolute === 'number') next = `${absolute}px`;
        }
        setStyle(target, nativeKey, next);
        continue;
      }
      const em =
        typeof next === 'string' ? next.match(new RegExp(`^(${numberPattern})em$`, 'i')) : null;
      if (em) {
        setStyle(target, nativeKey, nativeRelativeLength(Number(em[1])));
        continue;
      }
      next = length(next, theme);
      if (next === undefined) continue;
      if (
        (nativeKey === 'outlineWidth' || nativeKey === 'outlineOffset') &&
        (typeof next !== 'number' ||
          !Number.isFinite(next) ||
          (nativeKey === 'outlineWidth' && next < 0))
      ) {
        diagnostic('outline', `Unsupported native ${nativeKey}: ${String(next)}`);
        continue;
      }
      if (
        nativeKey === 'outlineStyle' &&
        !['solid', 'dotted', 'dashed', 'none'].includes(String(next))
      ) {
        diagnostic('outline', `Unsupported native outlineStyle: ${String(next)}`);
        continue;
      }
      if (spacing.test(nativeKey) && !isSpacingLength(next, nativeKey)) {
        diagnostic('spacing-value', `Unsupported native ${nativeKey}: ${String(next)}`);
        continue;
      }
      setStyle(target, nativeKey, next);
    }
  };
  const conditions = (node: StyleNode) =>
    (node.conditions ??= new Map(
      theme.breakpoints.internal_mediaKeys.map((query) => [query, undefined]),
    ));
  const mergeNode = (target: StyleNode, incoming: StyleNode) => {
    if (capture) mergeStyles(source(target), source(incoming));
    mergeStyles(target.base, incoming.base);
    for (const [query, branches] of incoming.conditions ?? []) {
      if (branches === undefined) continue;
      const previous = conditions(target).get(query);
      if (!branches.length || !previous?.length) conditions(target).set(query, branches);
      else for (const branch of branches) mergeNode(previous[previous.length - 1], branch);
    }
  };
  const build = (raw: unknown, mode = context.mode): StyleNode[] => {
    if (!raw) {
      const empty: StyleNode[] = [];
      if (capture) arrays.set(empty, raw);
      return empty;
    }
    if (typeof raw === 'function') return build(raw(theme), mode);
    if (Array.isArray(raw)) {
      const children = raw.map((item) => build(item, mode));
      const nodes = children.flat();
      if (capture)
        arrays.set(
          nodes,
          children.map((child) => arrays.get(child)),
        );
      return nodes;
    }
    const node: StyleNode = { base: {} };
    for (const key in raw as SxObject) {
      const entry = (raw as SxObject)[key];
      let original = typeof entry === 'function' ? entry(theme) : entry;
      if (original == null) continue;
      if (capture && mode === 'css' && !key.startsWith('@media') && !key.startsWith('&')) {
        original = snapshotNativeCssValue(original);
        source(node)[key] = original;
      }
      if (key.startsWith('@media') || key.startsWith('&')) {
        const branches = build(original, mode);
        if (capture) source(node)[key] = arrays.get(branches);
        // Validate once while preparing the sheet. Rebinding a supported root
        // selector later must not evaluate callbacks or duplicate diagnostics.
        const selectors = key.startsWith('&') ? parseSelectors(key) : undefined;
        if (key.startsWith('&') && !selectors) {
          diagnostic(
            'selector',
            `Unsupported selector ${key}; use native slots or supported Mui state selectors.`,
          );
        } else if (!key.startsWith('@media') || matchesMedia(key, context.width ?? 0)) {
          conditions(node).set(key, branches);
        }
        continue;
      }
      const responsive =
        key !== 'transform' &&
        key !== 'shadowOffset' &&
        key !== 'backgroundImage' &&
        key !== 'experimental_backgroundImage' &&
        (Array.isArray(original) ||
          (typeof original === 'object' &&
            Object.keys(original).some((name) => Object.hasOwn(theme.breakpoints.values, name))));
      if (!responsive) {
        assign(node, key, original, mode);
        continue;
      }
      const pairs = Array.isArray(original)
        ? Array.from(original, (value, index) => [theme.breakpoints.keys[index], value] as const)
        : Object.entries(original as SxObject);
      for (const [name, value] of pairs) {
        if (!name || !Object.hasOwn(theme.breakpoints.values, name)) {
          diagnostic('breakpoint', `Unknown responsive breakpoint ${String(name)}`);
          continue;
        }
        const query = theme.breakpoints.up(name as Breakpoint);
        const branches = conditions(node).get(query) ?? [];
        if (!branches.length) branches.push({ base: {} });
        assign(branches[branches.length - 1], key, value, mode);
        if (capture && mode !== 'css') source(node)[query] = source(branches[branches.length - 1]);
        conditions(node).set(query, branches);
      }
    }
    const nodes = [node];
    if (capture) arrays.set(nodes, source(node));
    return nodes;
  };
  const nodes = build(input);
  capture?.(arrays.get(nodes));
  return nodes;
}
// Owned cells expose only cache DATA to prepared-style equality. A shared getter
// avoids callback-identity churn; its source/reader stays private in the WeakMap.
const structuralKeys = ['lastChild', 'firstOfType', 'lastOfType'] as const;
type StructuralKey = (typeof structuralKeys)[number];
type StructuralCell = { resolved: boolean; value: boolean | undefined };
type StructuralReader = {
  read(key: StructuralKey): boolean | undefined;
  readonly cells: Record<StructuralKey, StructuralCell>;
  captureCopied(copy: Pick<StyleContext, StructuralKey>): void;
  release(): void;
};
const structuralCells = Symbol('nativeStructuralCells');
const structuralReaders = new WeakMap<object, StructuralReader>();
function readBoundLastChild(this: SelectorContext) {
  return structuralReaders.get(this)?.read('lastChild');
}
function readBoundFirstOfType(this: SelectorContext) {
  return structuralReaders.get(this)?.read('firstOfType');
}
function readBoundLastOfType(this: SelectorContext) {
  return structuralReaders.get(this)?.read('lastOfType');
}
// A physical predicate is snapshotted only if matching needs it, or a normal
// context spread already copied it. Other facts remain unobserved. Once a sheet
// has been evaluated, release the caller without discarding resolved values.
function deferredStructure(
  source: Pick<StyleContext, StructuralKey> | undefined,
): StructuralReader {
  const cells = Object.fromEntries(
    structuralKeys.map((key) => [key, { resolved: false, value: undefined }]),
  ) as Record<StructuralKey, StructuralCell>;
  return {
    cells,
    read(key) {
      const cell = cells[key];
      if (!cell.resolved && source !== undefined) {
        cell.value = source[key];
        cell.resolved = true;
      }
      return cell.value;
    },
    release() {
      source = undefined;
    },
    captureCopied(copy) {
      for (const key of structuralKeys) {
        const cell = cells[key];
        const descriptor = Object.getOwnPropertyDescriptor(copy, key);
        if (!cell.resolved && descriptor && 'value' in descriptor) {
          cell.value = descriptor.value;
          cell.resolved = true;
        }
      }
    },
  };
}
function bindStructure<T extends SelectorContext>(context: T, read: StructuralReader): T {
  structuralReaders.set(context, read);
  Object.defineProperties(context, {
    lastChild: { get: readBoundLastChild, enumerable: false },
    firstOfType: { get: readBoundFirstOfType, enumerable: false },
    lastOfType: { get: readBoundLastOfType, enumerable: false },
    [structuralCells]: { value: read.cells, enumerable: false },
  });
  return context;
}

type StructuralPredicate = NonNullable<
  ReturnType<typeof parseSelectors>
>[number]['predicates'][number];
type SelectorCompound = {
  classes: readonly string[];
  predicates?: readonly StructuralPredicate[];
  tag?: string;
  owner?: true;
};
const structuralPredicateKeys = {
  'last-child': 'lastChild',
  'first-of-type': 'firstOfType',
  'last-of-type': 'lastOfType',
} as const;
const sourceCompound: SelectorCompound = { classes: [], owner: true };
const repeatedSelectorNodes = new WeakMap<readonly PreparedNode[], boolean>();
function hasRepeatedSelector(nodes: readonly PreparedNode[]): boolean {
  const known = repeatedSelectorNodes.get(nodes);
  if (known !== undefined) return known;
  const repeated = nodes.some((node) => {
    for (const [key, branches] of node.conditions ?? []) {
      if (branches && (key.includes('&&') || hasRepeatedSelector(branches))) return true;
    }
    return false;
  });
  repeatedSelectorNodes.set(nodes, repeated);
  return repeated;
}
function joinSelectorCompounds(left: SelectorCompound, right: SelectorCompound): SelectorCompound {
  return {
    ...left,
    ...right,
    classes: [...left.classes, ...right.classes],
    predicates: [...(left.predicates ?? []), ...(right.predicates ?? [])],
  };
}
function collectRules(
  nodes: readonly PreparedNode[],
  context: SelectorContext,
  owner?: NativeCssInsertion,
  facts?: Record<StructuralKey, boolean>,
  observeRootFact?: (key: StructuralKey, value: boolean) => void,
): StyleRule[] {
  const path = context.descendantPath;
  const rootFacts = facts ?? context;
  const root = [
    ...(context.classes ?? []),
    ...(context.states ?? []).map((state) => `Mui-${state}`),
  ];
  // Empty sheets and unconditional own rules have no match order to restore.
  if (!nodes.length) return [];
  if (!path && nodes.length === 1 && !nodes[0].conditions) {
    const node = nodes[0];
    if (context.descendantOnly || !Object.keys(node.base).length) return [];
    return [
      {
        style: node.base,
        specificity: 0,
        typeSpecificity: 0,
        protectPhysicalGeometry: context.protectPhysicalGeometry,
      },
    ];
  }
  const tracesNesting = hasRepeatedSelector(nodes);
  const hasPredicates = (
    target: Pick<SelectorContext, StructuralKey> | undefined,
    predicates: readonly StructuralPredicate[],
  ) =>
    predicates.every((predicate) => {
      const key = structuralPredicateKeys[predicate];
      const value = target?.[key] === true;
      if (observeRootFact && target === rootFacts) observeRootFact(key, value);
      return value;
    });
  const matchesSelf = (
    selector: NonNullable<ReturnType<typeof parseSelectors>>[number],
    index: number,
    descendant: boolean,
  ) => {
    const available = path
      ? index < 0
        ? root
        : path[index].classes
      : descendant
        ? [
            ...(context.descendantClasses ?? []),
            ...(context.states ?? []).map((state) => `Mui-${state}`),
          ]
        : root;
    const target = path
      ? index >= 0
        ? path[index]
        : rootFacts
      : descendant
        ? undefined
        : rootFacts;
    return (
      selector.self.every((name) => available.includes(name)) &&
      hasPredicates(target, selector.predicates)
    );
  };
  if (
    (facts || observeRootFact) &&
    !path &&
    !context.descendantOnly &&
    !context.descendantClasses &&
    !context.slot &&
    !tracesNesting
  ) {
    const rules: StyleRule[] = [];
    // Every matching selector ends at this root. Resolve a selector list
    // once at its highest specificity, then emit declarations in source order.
    const collectRoot = (branch: readonly PreparedNode[], specificity: number) => {
      for (const node of branch) {
        if (Object.keys(node.base).length)
          rules.push({
            style: node.base,
            specificity,
            typeSpecificity: 0,
            protectPhysicalGeometry: context.protectPhysicalGeometry,
          });
        for (const [key, children] of node.conditions ?? []) {
          if (!children) continue;
          if (key.startsWith('@media')) {
            if (matchesMedia(key, context.width ?? 0)) collectRoot(children, specificity);
            continue;
          }
          let best = -1;
          for (const selector of parseSelectors(key) ?? []) {
            if (!matchesSelf(selector, -1, false) || selector.atoms.length) continue;
            best = Math.max(best, specificity + selector.self.length + selector.predicates.length);
          }
          if (best >= 0) collectRoot(children, best);
        }
      }
    };
    collectRoot(nodes, 0);
    return rules;
  }
  // Physical path embeddings discover matches in a different order from CSS.
  // Keep each prepared occurrence once, with its greatest matched specificity,
  // then restore declaration order before the stable cascade sort.
  const rules = new Map<string, { order: readonly number[]; rule: StyleRule }>();
  const matchesCompound = (compound: SelectorCompound, target: NativeStyleTarget) =>
    (!compound.tag || compound.tag === target.tag) &&
    (!compound.owner ||
      (owner !== undefined &&
        target.sourceClasses?.some(
          (source) => source.cacheKey === owner.cache.key && source.css === owner.css,
        ))) &&
    compound.classes.every((name) => target.classes.includes(name)) &&
    (!compound.predicates || hasPredicates(target, compound.predicates));
  const advance = (positions: number[], atoms: readonly SelectorCompound[]) => {
    const targets = path!;
    for (const atom of atoms) {
      const matched: number[] = [];
      for (const previous of positions) {
        const start = previous + 1;
        // A pseudo-element belongs to its selected host and checks only
        // the next target. A descendant searches the remaining path.
        const end = atom.tag === '::before' ? Math.min(start + 1, targets.length) : targets.length;
        for (let index = start; index < end; index++)
          if (matchesCompound(atom, targets[index])) matched.push(index);
      }
      positions = matched;
    }
    return positions;
  };
  const collect = (
    nodes: readonly PreparedNode[],
    specificity: number,
    typeSpecificity: number,
    position = -1,
    descendant = false,
    parentOrder: readonly number[] = [],
    parentSelector?: readonly SelectorCompound[],
  ) => {
    for (const [nodeIndex, node] of nodes.entries()) {
      const order = [...parentOrder, nodeIndex];
      const targetMatched = path
        ? path.length > 0 && position === path.length - 1
        : !context.descendantOnly || descendant;
      if (targetMatched && Object.keys(node.base).length) {
        const key = order.join('.');
        const previous = rules.get(key)?.rule;
        if (
          !previous ||
          specificity > previous.specificity ||
          (specificity === previous.specificity &&
            typeSpecificity > (previous.typeSpecificity ?? 0))
        )
          rules.set(key, {
            order,
            rule: {
              style: node.base,
              specificity,
              typeSpecificity,
              protectPhysicalGeometry: context.protectPhysicalGeometry,
            },
          });
      }
      let conditionIndex = 0;
      for (const [key, branches] of node.conditions ?? []) {
        const branchIndex = conditionIndex++;
        if (!branches) continue;
        const traceBranch = parentSelector !== undefined && hasRepeatedSelector(branches);
        if (key.startsWith('@media')) {
          if (matchesMedia(key, context.width ?? 0))
            collect(
              branches,
              specificity,
              typeSpecificity,
              position,
              descendant,
              [...order, branchIndex],
              traceBranch ? parentSelector : undefined,
            );
          continue;
        }
        const selectors = parseSelectors(key);
        if (!selectors) continue;
        let matches: Map<number, { classes: number; tags: number }> | undefined;
        let branchOrder: readonly number[] | undefined;
        for (const selector of selectors) {
          let positions = [position];
          if (
            selector.repetitions > 1 &&
            parentSelector?.some((compound) => compound.tag === '::before')
          )
            continue;
          if (selector.repetitions > 1 && parentSelector && parentSelector.length > 1) {
            // Stylis joins the last and first compounds at each repetition.
            // A repeated owning class needs its accepted identity on that host.
            if (!path || !owner) continue;
            for (let i = 1; i < selector.repetitions && positions.length; i++) {
              positions = advance(
                positions.filter((index) => matchesCompound(parentSelector[0], path[index])),
                parentSelector.slice(1),
              );
            }
          }
          if (positions.length === 1) {
            if (!matchesSelf(selector, positions[0], descendant)) continue;
          } else {
            positions = positions.filter((index) => matchesSelf(selector, index, descendant));
            if (!positions.length) continue;
          }
          if (path) positions = advance(positions, selector.atoms);
          else {
            // Nonparticipating components retain their finite single-class slot contract.
            if (selector.atoms.length > 1 || selector.atoms.some((atom) => atom.tag)) continue;
            const atom = selector.atoms[0];
            if (
              atom &&
              !atom.classes.every((name) =>
                (context.descendantClasses ?? (context.slot ? [context.slot] : [])).includes(name),
              )
            )
              continue;
            positions = atom ? [0] : positions;
          }
          if (!positions.length) continue;
          // The original owning class is the implicit baseline for a native
          // rule. Each extra copy contributes it and the entire parent selector.
          let classes =
            (specificity + 1) * selector.repetitions -
            1 +
            selector.self.length +
            selector.predicates.length;
          let tags = typeSpecificity * selector.repetitions;
          for (const atom of selector.atoms) {
            classes += atom.classes.length;
            if (atom.tag) tags++;
          }
          if (traceBranch) {
            const next = [...parentSelector];
            if (parentSelector.length > 1) {
              for (let i = 1; i < selector.repetitions; i++) {
                next[next.length - 1] = joinSelectorCompounds(
                  next[next.length - 1],
                  parentSelector[0],
                );
                next.push(...parentSelector.slice(1));
              }
            }
            next[next.length - 1] = joinSelectorCompounds(next[next.length - 1], {
              classes: selector.self,
              predicates: selector.predicates,
            });
            next.push(...selector.atoms);
            // Distinct selector-list branches may end on the same host but
            // match differently when a deeper selector repeats their prefix.
            branchOrder ??= [...order, branchIndex];
            for (const index of new Set(positions))
              collect(branches, classes, tags, index, descendant || index >= 0, branchOrder, next);
          } else {
            matches ??= new Map();
            for (const index of positions) {
              const old = matches.get(index);
              if (!old || classes > old.classes || (classes === old.classes && tags > old.tags))
                matches.set(index, { classes, tags });
            }
          }
        }
        if (!matches) continue;
        branchOrder ??= [...order, branchIndex];
        for (const [index, match] of matches)
          collect(
            branches,
            match.classes,
            match.tags,
            index,
            descendant || index >= 0,
            branchOrder,
          );
      }
    }
  };
  collect(nodes, 0, 0, -1, false, [], tracesNesting ? [sourceCompound] : undefined);
  return [...rules.values()]
    .sort((a, b) => {
      for (let index = 0; index < Math.min(a.order.length, b.order.length); index++) {
        const difference = a.order[index] - b.order[index];
        if (difference) return difference;
      }
      return a.order.length - b.order.length;
    })
    .map(({ rule }) => rule);
}
function resolveRules(input: SxProps | undefined, theme: Theme, context: StyleContext) {
  return collectRules(prepareStyle(input, theme, context), context);
}
// Warning history belongs only to our retained prepared declaration records,
// never a global message or caller style. New root-owned sheets remain untracked.
const preparedTextDiagnostics = new WeakMap<object, Set<string>>();
function isInheritedColorKeyword(value: unknown): boolean {
  return value === 'inherit' || value === 'unset' || value === 'currentColor';
}

function finishRules(
  rules: StyleRule[],
  theme: Theme,
  context: StyleContext = {},
  retainTextInputs = false,
): NativeStyle {
  const result: Record<string, unknown> = { ...context.nativeLayout };
  const textOwners: Record<string, Readonly<Record<string, unknown>>> = {};
  // Stable sorting preserves upstream rule order within equal specificity.
  const ordered = rules.sort(
    (a, b) =>
      a.specificity - b.specificity ||
      (a.typeSpecificity ?? 0) - (b.typeSpecificity ?? 0) ||
      (a.cssOrder && b.cssOrder
        ? a.cssOrder[0] - b.cssOrder[0] ||
          a.cssOrder[1] - b.cssOrder[1] ||
          a.cssOrder[2] - b.cssOrder[2]
        : 0),
  );
  const protectGeometry =
    context.protectPhysicalGeometry || ordered.some((rule) => rule.protectPhysicalGeometry);
  const inheritedDirection =
    context.logicalInsets?.parentDirection ?? context.parentDirection ?? theme.direction;
  let cssDirection: unknown;
  const protectPaint = protectGeometry || context.protectPhysicalPaint;
  if (context.logicalInsets || protectPaint)
    for (const rule of ordered)
      if (rule.style.direction != null) cssDirection = rule.style.direction;
  // An authored nullish direction resets Yoga to its inherited direction.
  // Absence keeps the computed CSS direction; optional logicalInsets hints
  // retain their established non-nullish caller priority.
  const nativeDirection =
    protectPaint && Object.hasOwn(context.nativeStyle ?? {}, 'direction')
      ? (context.nativeStyle?.direction ?? 'inherit')
      : undefined;
  const direction = context.logicalInsets?.direction ?? nativeDirection ?? cssDirection;
  const rtl =
    (direction === 'inherit' || direction == null ? inheritedDirection : direction) === 'rtl';
  for (const rule of ordered) {
    for (const [rawKey, value] of Object.entries(rule.style)) {
      let key = rawKey;
      const logical =
        context.logicalInsets || protectGeometry
          ? key.match(/^(margin|padding)(Start|End)$/)
          : null;
      if (logical) key = logical[1] + ((logical[2] === 'Start') !== rtl ? 'Left' : 'Right');
      if (protectGeometry && (key === 'start' || key === 'end'))
        key = (key === 'start') !== rtl ? 'left' : 'right';
      if (value == null) continue;
      if (
        key === 'boxShadow' ||
        key === 'border' ||
        key === 'textShadow' ||
        key === 'textDecoration'
      ) {
        if (key === 'border')
          for (const expanded of Object.keys(value as Record<string, unknown>))
            for (const edge of edges) delete result['border' + edge + expanded.slice(6)];
        mergeStyles(result, value as Record<string, unknown>);
        continue;
      }
      if (key === 'margin' || key === 'padding') {
        for (const edge of edges) delete result[key + edge];
        if (Array.isArray(value)) {
          delete result[key];
          for (const [index, edge] of edges.entries()) result[key + edge] = value[index];
          continue;
        }
      }
      // CSS border shorthands replace previously authored individual edges.
      if (key === 'borderColor' || key === 'borderWidth' || key === 'borderStyle')
        for (const edge of edges) delete result['border' + edge + key.slice(6)];
      if (key === 'borderRadius')
        for (const corner of ['TopLeft', 'TopRight', 'BottomLeft', 'BottomRight'])
          delete result['border' + corner + 'Radius'];
      if (key === 'gap') {
        delete result.rowGap;
        delete result.columnGap;
      }
      // Reinsert overridden shorthands after old declarations in the computed result.
      delete result[key];
      result[key] = value;
      if (textMetricKeys.has(key)) textOwners[key] = rule.style;
    }
  }
  const transitions = extractNativeCssTransitions(result);
  const normalized = normalizeTextStyle(result, theme, context, (code, message, property) => {
    // Native metric overrides do not belong to a prepared CSS declaration.
    const owner = Object.hasOwn(context.nativeTextMetrics ?? {}, property)
      ? undefined
      : textOwners[property];
    const previous = owner && preparedTextDiagnostics.get(owner);
    if (previous) {
      const key = JSON.stringify([code, property, message]);
      if (previous.has(key)) return;
      previous.add(key);
    }
    diagnostic(code, message);
  });
  // CSS currentColor on color itself inherits the parent's effective color.
  // Resolve it before native encoding; an unresolved keyword must not become
  // a null color branch. SVG keeps its separate presentation-attribute policy.
  if (
    !context.svg &&
    typeof result.color === 'string' &&
    result.color.toLowerCase() === 'currentcolor'
  ) {
    const parentColor = context.parentTextStyle?.color;
    if (parentColor != null) normalized.color = parentColor;
    else delete normalized.color;
  }
  // CSS border shorthands reset paint to currentColor. Bind after the complete
  // cascade and authored native foreground, never while a parent rule is built.
  // An owned native reset clears CSS foreground and inherits the text scope's
  // parent/default color. An absent native color keeps the computed CSS color.
  const foreground =
    context.nativeStyle && Object.hasOwn(context.nativeStyle, 'color')
      ? (context.nativeStyle.color ?? context.parentTextStyle?.color)
      : (normalized.color ?? context.parentTextStyle?.color);
  const borderPaint =
    foreground == null || isInheritedColorKeyword(foreground)
      ? theme.palette.text.primary
      : foreground;
  if (result.textDecorationLine === 'inherit')
    normalized.textDecorationLine = context.parentDecorationValues?.textDecorationLine ?? 'none';
  if (result.textDecorationColor === 'inherit')
    normalized.textDecorationColor =
      context.parentDecorationValues?.textDecorationColor ?? 'currentColor';
  if (result.textDecorationStyle === 'inherit')
    normalized.textDecorationStyle = context.parentDecorationValues?.textDecorationStyle ?? 'solid';
  for (const key of [
    'borderColor',
    'outlineColor',
    ...edges.map((edge) => 'border' + edge + 'Color'),
  ])
    if (normalized[key] === 'currentColor') normalized[key] = borderPaint;
  if (!context.deferTextShadowColor && normalized.textShadowColor === 'currentColor')
    normalized.textShadowColor = borderPaint;
  normalized.boxShadow = bindShadowColor(
    normalized.boxShadow as ViewStyle['boxShadow'],
    borderPaint as NonNullable<TextStyle['color']>,
  );
  if (normalized.boxShadow === undefined) delete normalized.boxShadow;
  if (normalized.outlineStyle === 'none') {
    delete normalized.outlineStyle;
    normalized.outlineWidth = 0;
  }
  // SVG presentation attributes sit below CSS. Preserve an explicit reset so
  // the SVG boundary can inherit color instead of resurrecting an attribute.
  if (context.svg && isInheritedColorKeyword(result.color)) normalized.color = result.color;
  if (protectGeometry) normalized.direction = rtl ? 'rtl' : 'ltr';
  const globalSwap = I18nManager.isRTL && I18nManager.doLeftAndRightSwapInRTL;
  const paintSwap =
    globalSwap || (Platform.OS === 'android' && I18nManager.doLeftAndRightSwapInRTL);
  if (protectPaint && paintSwap) {
    // Fabric logicalizes physical paint for a globally RTL app. Android also
    // mirrors physical border fallbacks for a locally RTL view. Use the same
    // logical keys in both directions so a native case change never clears a
    // physical key while writing its alias. Native inline styles still apply last.
    const start = rtl ? 'Right' : 'Left';
    const end = rtl ? 'Left' : 'Right';
    const stabilizeLtr = !globalSwap && !rtl;
    const authored = context.nativeStyle as Record<string, unknown> | undefined;
    const resets = (style: Record<string, unknown> | undefined, key: string) =>
      style != null && Object.hasOwn(style, key) && style[key] == null;
    const movePaint = (key: string, alias: string) => {
      if (!Object.hasOwn(normalized, key)) return;
      // Preserve the physical fallback beside a native LTR reset. RN applies
      // the reset to the exact key before choosing the first defined alias.
      if (
        stabilizeLtr &&
        (resets(authored, key) || resets(authored, alias) || resets(normalized, alias))
      )
        return;
      if (!stabilizeLtr || !Object.hasOwn(normalized, alias)) normalized[alias] = normalized[key];
      delete normalized[key];
    };
    for (const [physical, logical] of [
      [start, 'Start'],
      [end, 'End'],
    ] as const) {
      for (const row of ['Top', 'Bottom'] as const)
        movePaint(`border${row}${physical}Radius`, `border${row}${logical}Radius`);
      for (const channel of ['Color', 'Width'] as const)
        movePaint(`border${physical}${channel}`, `border${logical}${channel}`);
      // Yoga logicalizes physical layout fields only for the global Fabric
      // swap. A locally RTL Android border-paint swap must not affect them.
      // See the pinned YogaLayoutableShadowNode.cpp swapStyleLeftAndRight.
      if (protectGeometry && globalSwap) {
        for (const kind of ['margin', 'padding']) {
          const key = `${kind}${physical}`;
          if (Object.hasOwn(normalized, key)) {
            normalized[`${kind}${logical}`] = normalized[key];
            delete normalized[key];
          }
        }
        const position = physical.toLowerCase();
        if (Object.hasOwn(normalized, position)) {
          normalized[logical.toLowerCase()] = normalized[position];
          delete normalized[position];
        }
      }
    }
  }
  const decoration = applyCssDecoration(
    normalized,
    context.parentTextDecoration,
    borderPaint as NonNullable<TextStyle['color']>,
    result,
  );
  const finished = retainNativeCssDecoration(
    finishCssBorderStyle(normalized as NativeStyle),
    decoration,
  );
  if (protectGeometry && direction !== 'ltr' && direction !== 'rtl')
    inheritedGeometryDirection.add(finished);
  copyNativeMetricPlan(normalized, finished);
  const colorInherits =
    !Object.hasOwn(result, 'color') ||
    (typeof result.color === 'string' &&
      ['inherit', 'unset', 'currentcolor'].includes(result.color.toLowerCase()));
  retainNativeColorSource(finished, colorInherits ? 'inherited' : 'authored');
  retainNativeCssTransitions(finished, transitions);
  if (retainTextInputs) retainNativeTextWinner(finished, result, nativeTextEmissionKeys);
  return finished;
}
export function resolveSx(
  input: SxProps | undefined,
  theme: Theme,
  context: StyleContext = {},
): NativeStyle {
  return finishRules(resolveRules(input, theme, context), theme, context);
}
function componentSheets(
  theme: Theme,
  name: string,
  props: Record<string, unknown>,
  sx?: SxProps,
  context: StyleContext = {},
): PreparedSheet[] {
  const readLastChild = deferredStructure(context);
  const snapshots = new WeakMap<readonly PreparedSheet[], unknown>();
  const prepare = (input: SxProps | undefined, context: StyleContext): PreparedSheet[] => {
    let snapshot: unknown;
    const sheets: PreparedSheet[] = [
      {
        nodes: prepareStyle(input, theme, context, (value) => {
          snapshot = value;
        }),
        context: bindStructure(
          {
            classes: context.classes?.slice(),
            states: context.states?.slice(),
            descendantClasses: context.descendantClasses?.slice(),
            descendantPath: context.descendantPath,
            descendantOnly: context.descendantOnly,
            slot: context.slot,
            width: context.width,
            protectPhysicalGeometry: context.protectPhysicalGeometry,
          },
          readLastChild,
        ),
      },
    ];
    snapshots.set(sheets, snapshot);
    return sheets;
  };
  const prepareCss = (input: SxProps) => {
    const copy = {
      ...context,
      mode: 'css' as const,
    };
    readLastChild.captureCopied(copy);
    return prepare(input, copy);
  };
  type ResolvedLayer = {
    input: unknown;
    // Native callback members of variant arrays are an existing extension.
    // Keep them deferred until selected, with their original merged arguments.
    variantState?: () => ComponentVariantArgs;
    callbackState?: () => SharedComponentStyleArgs;
  };
  const arrayResults = new WeakSet<readonly ResolvedLayer[]>();
  const snapshotOf = (sheets: readonly PreparedSheet[], selector?: string): unknown => {
    const unwrap = (value: unknown): unknown => {
      if (Array.isArray(value)) return value.map(unwrap);
      return selector && value && typeof value === 'object'
        ? (value as Record<string, unknown>)[selector]
        : value;
    };
    return unwrap(snapshots.get(sheets));
  };
  const preparedLayer = (
    input: unknown,
    callbackState?: () => SharedComponentStyleArgs | ComponentVariantArgs,
    selector?: string,
    resolveNamedVariants = false,
  ): PreparedSheet[] => {
    if (input && typeof input === 'object' && nativePreprocessedCss.has(input)) {
      const sheets = prepareCss(
        selector === undefined
          ? (nativePreprocessedCss.get(input) as SxProps)
          : { [selector]: nativePreprocessedCss.get(input) },
      );
      snapshots.set(sheets, selector ? { [selector]: input } : input);
      return sheets;
    }
    if (callbackState && typeof input === 'function') {
      const state = callbackState();
      const resolved = input(state);
      // The established named-slot extension resolves embedded variants.
      // Source-facing root and variant-array results are already CSS here.
      return resolveNamedVariants
        ? prepareLayers(processStyle(resolved, state), selector)
        : preparedLayer(resolved, callbackState, selector);
    }
    if (callbackState && Array.isArray(input)) {
      const children = input.map((style) =>
        preparedLayer(style, callbackState, selector, resolveNamedVariants),
      );
      const sheets = children.flat();
      const values = children.map((child) => snapshotOf(child, selector));
      snapshots.set(sheets, selector ? { [selector]: values } : values);
      return sheets;
    }
    return prepareCss(selector === undefined ? (input as SxProps) : { [selector]: input });
  };
  const prepareLayers = (layers: readonly ResolvedLayer[], selector?: string): PreparedSheet[] => {
    const children = layers.map(({ input, variantState, callbackState }) =>
      preparedLayer(
        input,
        variantState ?? callbackState,
        selector,
        selector !== undefined && variantState === undefined,
      ),
    );
    const sheets = children.flat();
    const values = children.map((child) => snapshotOf(child, selector));
    const value = arrayResults.has(layers) ? values : values[0];
    snapshots.set(sheets, selector ? { [selector]: value } : value);
    return sheets;
  };
  // Adapted from MIT System 9.5.0 processStyleVariants. Resolution must finish
  // for every override slot before the selected output is prepared as CSS.
  const variants = (
    entries: readonly ComponentVariant[],
    callbackProps: SharedComponentStyleArgs,
    results: ResolvedLayer[] = [],
  ): ResolvedLayer[] => {
    let mergedVariantState: ComponentVariantArgs | undefined;
    const variantState = () =>
      (mergedVariantState ??= {
        // Genuine styled arguments match upstream props. Direct theme fields
        // remain available only to the existing native component extension.
        ...(context.styledProps ? {} : theme),
        ...callbackProps,
        ...Object(callbackProps.ownerState),
        ownerState: callbackProps.ownerState,
      });
    variantLoop: for (let i = 0; i < entries.length; i += 1) {
      const variant = entries[i];
      if (typeof variant.props === 'function') {
        if (!variant.props(variantState())) continue;
      } else {
        for (const key in variant.props)
          if (
            callbackProps[key] !== variant.props[key] &&
            (callbackProps.ownerState as Record<string, unknown> | null | undefined)?.[key] !==
              variant.props[key]
          )
            continue variantLoop;
      }
      // Preserve the source getter reads and variant method receiver. Do not
      // recursively process an array returned by a variant before selection.
      results.push({
        input: typeof variant.style === 'function' ? variant.style(variantState()) : variant.style,
        variantState,
      });
    }
    arrayResults.add(results);
    return results;
  };
  // Source processStyle resolves functions/arrays and embedded variants. It
  // does not traverse ordinary CSS objects until its resolver selects them.
  const processStyle = (
    input: unknown,
    callbackProps: SharedComponentStyleArgs,
    baseCallbackProps?: () => SharedComponentStyleArgs,
  ): ResolvedLayer[] => {
    const resolved =
      typeof input === 'function' ? input(baseCallbackProps?.() ?? callbackProps) : input;
    if (Array.isArray(resolved)) {
      const layers = resolved.flatMap((style) =>
        processStyle(style, callbackProps, baseCallbackProps),
      );
      arrayResults.add(layers);
      return layers;
    }
    if (Array.isArray(resolved?.variants)) {
      const variantProps = baseCallbackProps?.() ?? callbackProps;
      let rootStyle;
      if (resolved.isProcessed) rootStyle = resolved.style;
      else {
        const { variants: _variants, ...otherStyles } = resolved;
        rootStyle = otherStyles;
      }
      return variants(resolved.variants, variantProps, [{ input: rootStyle }]);
    }
    const value = resolved?.isProcessed ? resolved.style : resolved;
    return [
      {
        input: value,
        ...(typeof value === 'function'
          ? { callbackState: baseCallbackProps ?? (() => callbackProps) }
          : {}),
      },
    ];
  };
  const overrideProps = context.styledProps ?? { ...context.rootProps, theme, ownerState: props };
  const baseStyle = context.baseStyle;
  // Preserve the native direct-theme snapshot for function/array bases. Static
  // bases only need arguments after processStyle's existing variants read has
  // selected that path; do not add observable Proxy presence/descriptor traps.
  let baseCallbackProps: SharedComponentStyleArgs | undefined;
  const resolveBaseCallbackProps = () =>
    (baseCallbackProps ??= context.styledProps ? overrideProps : { ...theme, ...overrideProps });
  const eagerBase = typeof baseStyle === 'function' || Array.isArray(baseStyle);
  const baseRules = prepareLayers(
    processStyle(
      baseStyle,
      eagerBase ? resolveBaseCallbackProps() : overrideProps,
      eagerBase ? undefined : resolveBaseCallbackProps,
    ),
  );
  const componentConfig = () => {
    // Anonymous styled roots (including Box) have no component theme contract.
    if (!name) return undefined;
    const entry = theme.components[name];
    return entry && typeof entry === 'object' ? entry : undefined;
  };
  const styleOverrides = componentConfig()?.styleOverrides;
  const resolvedOverrides = new Map<string, ResolvedLayer[]>();
  if (styleOverrides) {
    // for-in is intentional: the original includes inherited enumerable slots
    // and interleaves each slot getter with its callback/variant resolution.
    for (const key in styleOverrides)
      resolvedOverrides.set(key, processStyle(styleOverrides[key], overrideProps));
  }
  const scopedLayers = Object.entries(context.overrideSelectors ?? {}).map(([key, selector]) =>
    prepareLayers(resolvedOverrides.get(key) ?? [], selector),
  );
  const selection = context.overrideKeys;
  const selectedKeys =
    typeof selection === 'function' ? (styleOverrides ? selection() : []) : (selection ?? []);
  const rootLayers = [context.rootSlot ?? 'root', ...selectedKeys].map((key) =>
    prepareLayers(resolvedOverrides.get(key) ?? []),
  );
  const scopedOverrides = scopedLayers.flat();
  const bases = rootLayers.flat();
  const componentVariants = context.skipVariants ? [] : (componentConfig()?.variants ?? []);
  const variantLayers = prepareLayers(variants(componentVariants, overrideProps));
  const sxLayers = prepare(sx, context);
  // A custom variant can select the same slot twice (for example "root").
  // Each occurrence has already observed its CSS getters exactly once. Keep
  // those separate snapshots when the pinned resolver reads that slot again.
  const selectedOccurrences = new Map<string, unknown[]>();
  const selectOccurrence = (key: string, value: unknown) => {
    const queue = selectedOccurrences.get(key) ?? [];
    queue.push(value);
    selectedOccurrences.set(key, queue);
  };
  Object.entries(context.overrideSelectors ?? {}).forEach(([key, selector], index) => {
    selectOccurrence(key, snapshotOf(scopedLayers[index], selector));
  });
  [context.rootSlot ?? 'root', ...selectedKeys].forEach((key, index) => {
    selectOccurrence(key, snapshots.get(rootLayers[index]));
  });
  const selectedOverrides: Record<string, unknown> = Object.create(null);
  for (const [key, occurrences] of selectedOccurrences) {
    let next = 0;
    Object.defineProperty(selectedOverrides, key, {
      enumerable: true,
      get: () => occurrences[next++],
    });
  }
  const overrideSnapshot = !styleOverrides
    ? null
    : context.overrideProgramme
      ? context.overrideProgramme(props, selectedOverrides)
      : [...scopedLayers, ...rootLayers].map((layer) => snapshots.get(layer));
  const owner = createNativeCssOwner(
    name,
    context.baseProgramme ?? snapshots.get(baseRules),
    [overrideSnapshot, snapshots.get(variantLayers), snapshots.get(sxLayers)],
    context.selectorOwner,
  );
  const sheets = [...baseRules, ...scopedOverrides, ...bases, ...variantLayers, ...sxLayers].map(
    (sheet, index) => ({ ...sheet, emissionOwner: owner, emissionStart: index === 0 }),
  );
  return retainNativeComponentBase(sheets, 0, baseRules.length);
}

/** Keep a retained ancestor's lazy structural reader when rebinding its target. */
function retainedAncestorContext<T extends SelectorContext>(
  original: T,
  target: SelectorContext,
): T {
  const clone = Object.create(Object.getPrototypeOf(original), {
    ...Object.getOwnPropertyDescriptors(original),
    descendantOnly: { value: true, enumerable: true, configurable: true, writable: true },
    ...(target.descendantPath === undefined
      ? {}
      : {
          descendantPath: {
            value: target.descendantPath,
            enumerable: true,
            configurable: true,
            writable: true,
          },
        }),
    ...(target.descendantClasses === undefined
      ? {}
      : {
          descendantClasses: {
            value: target.descendantClasses,
            enumerable: true,
            configurable: true,
            writable: true,
          },
        }),
  }) as T;
  const reader = structuralReaders.get(original);
  if (reader) structuralReaders.set(clone, reader);
  return clone;
}
function bindPreparedRoot(
  prepared: import('./nativeStyledMetadata').NativePreparedStyle,
  context: StyleContext,
): PreparedSheet[] {
  const read = deferredStructure(context);
  const sheets = prepared.sheets.map((sheet) => ({
    ...sheet,
    context: bindStructure(
      {
        ...sheet.context,
        classes: sheet.retainSourceContext
          ? [...new Set([...(sheet.context.classes ?? []), ...(context.classes ?? [])])]
          : context.classes,
        states: sheet.retainSourceContext
          ? [...new Set([...(sheet.context.states ?? []), ...(context.states ?? [])])]
          : context.states,
        ...(context.descendantClasses === undefined
          ? {}
          : { descendantClasses: context.descendantClasses }),
        ...(context.descendantPath === undefined ? {} : { descendantPath: context.descendantPath }),
      },
      read,
    ),
  }));
  const base = nativeComponentBaseRange(prepared.sheets);
  return retainNativeComponentBase(sheets, base.start, base.end);
}
function prepareComponent(
  theme: Theme,
  name: string,
  props: Record<string, unknown>,
  sx: SxProps | undefined,
  context: StyleContext,
  registered: readonly NativeCssProgramNode[] = [],
): PreparedSheet[] {
  const prefixes: NativeCssProgramNode[] = [];
  const ancestors = (context.ancestors ?? []).flatMap((sheet) => {
    const readLastChild = deferredStructure(sheet.context);
    if (sheet.sameRoot && sheet.prepared)
      prefixes.push(nativeCssProgramTree(sheet.prepared.sheets));
    const prepareAncestor = () => {
      const prepared = componentSheets(
        sheet.theme,
        sheet.name,
        sheet.props,
        sheet.sx,
        sheet.context,
      );
      if (sheet.sameRoot) prefixes.push(nativeCssProgramTree(prepared));
      return retainNativeCssProgram(
        prepared,
        nativeCssProgramTree(prepared),
        sheet.context.styleCache ?? defaultNativeStyleCache,
      );
    };
    return (
      sheet.prepared
        ? sheet.prepared.sheets.map((prepared) =>
            sheet.sameRoot && prepared.ancestor
              ? {
                  ...prepared,
                  context: retainedAncestorContext(prepared.context, sheet.context),
                }
              : {
                  ...prepared,
                  context: bindStructure(
                    {
                      ...prepared.context,
                      ...(sheet.sameRoot && !prepared.ancestor
                        ? {
                            // Implementation sheets share the final host's class/state
                            // vocabulary while retaining aliases supplied by Base.
                            classes: [
                              ...new Set([
                                ...(prepared.context.classes ?? []),
                                ...(context.classes ?? []),
                              ]),
                            ],
                            states: [
                              ...new Set([
                                ...(prepared.context.states ?? []),
                                ...(context.states ?? []),
                              ]),
                            ],
                            descendantOnly: prepared.context.descendantOnly,
                          }
                        : {
                            descendantOnly: true,
                            descendantPath: sheet.context.descendantPath,
                            descendantClasses: sheet.context.descendantClasses,
                          }),
                    },
                    readLastChild,
                  ),
                },
          )
        : prepareAncestor()
    ).map((prepared) => ({ ...prepared, ancestor: prepared.ancestor || !sheet.sameRoot }));
  });
  const own = context.preparedRoot
    ? bindPreparedRoot(context.preparedRoot, context)
    : componentSheets(theme, name, props, sx, context);
  const base = nativeComponentBaseRange(own);
  let programme = nativeCssRegistered(nativeCssProgramTree(own), [
    ...registeredNativeCssProgrammes(
      context.registeredStyles,
      context.styleCache ?? defaultNativeStyleCache,
    ),
    ...registered,
  ]);
  for (const prefix of prefixes.reverse()) programme = nativeCssRegistered(prefix, [programme]);
  return retainNativeComponentBase(
    retainNativeCssProgram(
      [...ancestors, ...own],
      programme,
      context.styleCache ?? defaultNativeStyleCache,
    ),
    ancestors.length + base.start,
    ancestors.length + base.end,
  );
}
// A precompiled styled wrapper can reach a renderer that does not paint its
// own pseudo target. Filter owned data at that boundary, retaining child-target
// rules and the original source CSS identity. Never replay caller callbacks or
// mutate a shared wrapper's prepared nodes.
function withoutOwnPseudos(sheets: readonly PreparedSheet[]): PreparedSheet[] {
  const empty = Object.freeze({});
  const filter = (nodes: readonly PreparedNode[], descendant: boolean): readonly PreparedNode[] => {
    let changed = false;
    const next: PreparedNode[] = [];
    for (const node of nodes) {
      if (!node.conditions) {
        next.push(node);
        continue;
      }
      let updated = false;
      const fragments: PreparedNode[] = [];
      const emit = (key: string, branches: readonly PreparedNode[] | undefined) => {
        // Separate occurrences preserve cascade order when a split selector
        // repeats an authored key elsewhere in this same condition list.
        fragments.push(Object.freeze({ base: empty, conditions: new Map([[key, branches]]) }));
      };
      for (const [key, branches] of node.conditions) {
        const selectors = key.startsWith('&') ? parseSelectors(key) : undefined;
        if (!selectors) {
          const value = branches ? filter(branches, descendant) : branches;
          if (value !== branches) updated = true;
          emit(key, value);
          continue;
        }
        const clauses = key.split(',').map((clause) => clause.trim());
        const groups = new Map<boolean, string[]>();
        let rejected = false;
        selectors.forEach((selector, index) => {
          if (!descendant && selector.atoms.some((atom) => atom.tag === '::before')) {
            rejected = true;
            return;
          }
          const nested = descendant || selector.atoms.some((atom) => atom.tag !== '::before');
          const list = groups.get(nested) ?? [];
          list.push(clauses[index]);
          groups.set(nested, list);
        });
        if (rejected) {
          diagnostic(
            'selector',
            `Unsupported selector ${key}; use native slots or supported Mui state selectors.`,
          );
          updated = true;
        }
        if (groups.size > 1) updated = true;
        for (const [nested, list] of groups) {
          const value = branches ? filter(branches, nested) : branches;
          if (value !== branches) updated = true;
          emit(!rejected && groups.size === 1 ? key : list.join(', '), value);
        }
      }
      if (!updated) {
        next.push(node);
        continue;
      }
      changed = true;
      next.push(Object.freeze({ base: node.base }), ...fragments);
    }
    return changed ? Object.freeze(next) : nodes;
  };
  return sheets.map((sheet) => {
    if (sheet.ancestor) return sheet;
    const nodes = filter(sheet.nodes, false);
    return nodes === sheet.nodes ? sheet : { ...sheet, nodes };
  });
}

function collectSheets(
  sheets: readonly PreparedSheet[],
  facts?: Record<StructuralKey, boolean>,
  observeRootFact?: (key: StructuralKey, value: boolean) => void,
): StyleRule[] {
  try {
    return sheets.flatMap((sheet) => {
      const order =
        sheet.emissionProgramme &&
        (sheet.emissionForeign
          ? nativeStyleCacheRegistry.committedOrder(sheet.emissionProgramme.insertion)
          : nativeStyleCacheRegistry.order(sheet.emissionProgramme.insertion));
      if (sheet.emissionForeign && !order) return [];
      const matched = collectRules(
        sheet.nodes,
        sheet.context,
        sheet.emissionProgramme?.insertion,
        // A case changes only the native host being projected. Ancestors keep
        // their own physical facts, including when they target this host.
        facts && !sheet.ancestor ? facts : undefined,
        observeRootFact && !sheet.ancestor ? observeRootFact : undefined,
      );
      if (order && matched.length) {
        // The rule objects are fresh, and every declaration in this sheet
        // has the same rank within its emitted stylesheet occurrence.
        const rank = [order[0], order[1], sheet.emissionPosition ?? 0] as const;
        for (const rule of matched) rule.cssOrder = rank;
      }
      return matched;
    });
  } finally {
    // Retained wrappers/ancestors rebind to their current owner before reuse.
    // Unused predicates must not retain the original caller subtree either.
    for (const sheet of sheets) structuralReaders.get(sheet.context)?.release();
  }
}

const alternateDirectionStyles = new WeakMap<NativeStyle, NativeStyle>();
export function nativeAlternateDirectionStyle(style: NativeStyle): NativeStyle | undefined {
  return alternateDirectionStyles.get(style);
}

function withParentDirection(context: StyleContext, parentDirection: 'ltr' | 'rtl'): StyleContext {
  return {
    ...context,
    parentDirection,
    ...(context.logicalInsets && { logicalInsets: { ...context.logicalInsets, parentDirection } }),
  };
}

function evaluatePrepared(
  sheets: readonly PreparedSheet[],
  theme: Theme,
  context: StyleContext,
  retainTextInputs = false,
): NativeStyle {
  const rules = collectSheets(sheets);
  const computed = finishRules(rules, theme, context, retainTextInputs);
  const alternate = context.alternateParentDirection;
  if (
    alternate &&
    !rules.some((rule) => rule.style.direction != null) &&
    !Object.hasOwn(context.nativeStyle ?? {}, 'direction')
  ) {
    alternateDirectionStyles.set(
      computed,
      finishRules(rules, theme, withParentDirection(context, alternate)),
    );
  }
  return retainNativeStyleEvaluation(
    computed,
    () => evaluatePrepared(sheets, theme, context, retainTextInputs),
    sheets,
  );
}
export function componentStyle(
  theme: Theme,
  name: string,
  props: Record<string, unknown>,
  sx?: SxProps,
  context: StyleContext = {},
): NativeStyle {
  return evaluatePrepared(prepareComponent(theme, name, props, sx, context), theme, context);
}
function retainPreparedNodes(nodes: readonly PreparedNode[]) {
  for (const node of nodes) {
    if (!preparedTextDiagnostics.has(node.base)) preparedTextDiagnostics.set(node.base, new Set());
    for (const branches of node.conditions?.values() ?? [])
      if (branches) retainPreparedNodes(branches);
    // These records/arrays belong to preparation. Do not freeze nested values
    // supplied by callers (for example an authored transform array).
    Object.freeze(node.base);
    Object.freeze(node);
  }
  Object.freeze(nodes);
}
/** @internal Eager native fallback plus prepared CSS for participating library roots. */
export function createNativeStyledStyle(
  theme: Theme,
  name: string,
  props: Record<string, unknown>,
  sx: SxProps | undefined,
  context: StyleContext,
  authored: StyleProp<NativeStyle>,
  // A selected owner state may differ from the original prop style presence.
  suppliedStyle?: boolean,
  // First-party construction recipes and prepared CSS only. Ordinary calls keep
  // their original preparation path and one metadata registration.
  composition?: Readonly<{
    layers?: readonly (() => Readonly<{
      theme: Theme;
      name: string;
      props: Record<string, unknown>;
      sx: SxProps | undefined;
      context: StyleContext;
    }>)[];
    forwarded?: StyleProp<NativeStyle>;
    renderedClass?: boolean;
  }>,
): StyleProp<NativeStyle> {
  const programmes: NativeCssProgramNode[] = [];
  let sheets = composition?.layers
    ? composition.layers.flatMap((prepare) => {
        const layer = prepare();
        const prepared = prepareComponent(
          layer.theme,
          layer.name,
          layer.props,
          layer.sx,
          layer.context,
        );
        // Each deferred constructor owns its theme attachment and text inputs.
        // Final native projection uses the last prepared layer without reading
        // the caller's raw scoped theme or replaying any source callback.
        theme = layer.theme;
        context = { ...context, ...layer.context };
        programmes.push(nativeCssProgramTree(prepared));
        return prepared;
      })
    : prepareComponent(theme, name, props, sx, context);
  if (!composition?.layers) programmes.push(nativeCssProgramTree(sheets));
  const sourceSupplied = suppliedStyle ?? (Object.hasOwn(props, 'style') || authored !== undefined);
  const authoredInput = nativeStyleInput(authored, sourceSupplied);
  const hasIncomingClasses = nativeStyleClassTokens(authored).length > 0;
  if (hasIncomingClasses)
    sheets.push(
      ...authoredInput.sheets.map((sheet) =>
        sheet.ancestor
          ? sheet
          : {
              ...sheet,
              context: { ...sheet.context, classes: context.classes, states: context.states },
            },
      ),
    );
  const registrations = registeredNativeCssProgrammes(
    authored,
    context.styleCache ?? defaultNativeStyleCache,
  );
  if (composition?.forwarded) {
    const forwarded = nativeStyledStyles.get(composition.forwarded as object);
    if (!forwarded) throw Error('Expected first-party prepared root CSS');
    sheets.push(...forwarded.sheets);
    for (const programme of registeredNativeCssProgrammes(
      composition.forwarded,
      context.styleCache ?? defaultNativeStyleCache,
    ))
      if (!registrations.includes(programme)) registrations.push(programme);
  }
  sheets = retainNativeCssProgram(
    sheets,
    nativeCssRegistered(nativeCssSequence(programmes), registrations),
    context.styleCache ?? defaultNativeStyleCache,
  );
  for (const sheet of sheets) {
    retainPreparedNodes(sheet.nodes);
    Object.freeze(sheet.context.classes);
    Object.freeze(sheet.context.states);
    Object.freeze(sheet.context.descendantClasses);
    Object.freeze(sheet.context);
    Object.freeze(sheet);
  }
  const computed = evaluatePrepared(sheets, theme, context, true);
  const nativeAuthored = hasIncomingClasses
    ? (authoredInput.style as StyleProp<NativeStyle>)
    : authored;
  const native = StyleSheet.flatten(nativeAuthored) ?? undefined;
  const adjusted = applyNativeTextMetrics(native, computed, nativeStyleTextMetrics(nativeAuthored));
  const finalStyle = [computed, adjusted];
  // Composite/adjusted inputs need their own pre-adjusted source binder.
  retainNativeTextStyleInputs(
    finalStyle,
    computed,
    adjusted,
    native === adjusted && simpleNativeTextInput(authored),
    sheets,
    nativeTextEmissionKeys,
  );
  nativeStyledStyles.set(
    finalStyle,
    Object.freeze({
      sheets: Object.freeze(sheets),
      ...(composition?.renderedClass
        ? {
            classTokens: nativeStyleClassReferences(
              sheets,
              [authored, composition.forwarded],
              context.styleCache ?? defaultNativeStyleCache,
            ),
          }
        : {}),
      authored: nativeAuthored,
      hasAuthoredStyle: hasIncomingClasses ? authoredInput.supplied : sourceSupplied,
    }),
  );
  return finalStyle;
}
/** @internal The genuine native layers remain separate from the complete CSS cascade. */
export interface NativeRootStyleResult {
  /** @internal Retained full programme from this single resolution. */
  programme?: StyleProp<NativeStyle>;
  computed: NativeStyle;
  authored: StyleProp<NativeStyle>;
  /** @internal Only this physical root's CSS, without inherited sheets. */
  prepared: import('./nativeStyledMetadata').NativePreparedStyle;
}
function prepareComponentRoot(
  theme: Theme,
  name: string,
  props: Record<string, unknown>,
  sx: SxProps | undefined,
  authored: StyleProp<NativeStyle>,
  context: StyleContext,
) {
  const wrappers: PreparedSheet[] = [];
  const native: StyleProp<NativeStyle>[] = [];
  const readLastChild = deferredStructure(context);
  const visit = (style: StyleProp<NativeStyle>) => {
    const descriptor =
      style && typeof style === 'object' ? nativeStyledStyles.get(style) : undefined;
    if (descriptor) {
      wrappers.push(
        ...descriptor.sheets.map((sheet) =>
          sheet.ancestor
            ? sheet
            : {
                ...sheet,
                context: bindStructure(
                  {
                    ...sheet.context,
                    classes: context.classes,
                    states: context.states,
                  },
                  readLastChild,
                ),
              },
        ),
      );
      visit(descriptor.authored);
    } else if (Array.isArray(style)) {
      for (const layer of style) visit(layer);
    } else if (style) native.push(style);
  };
  visit(authored);
  const copiedContext = {
    ...context,
    nativeStyle: StyleSheet.flatten(native) ?? undefined,
    nativeTextMetrics: nativeStyleTextMetrics(native),
  };
  readLastChild.captureCopied(copiedContext);
  const finalContext = bindStructure(copiedContext, readLastChild);
  const component = prepareComponent(
    theme,
    name,
    props,
    sx,
    finalContext,
    registeredNativeCssProgrammes(authored, context.styleCache ?? defaultNativeStyleCache),
  );
  // Preparation has consumed prop/variant callbacks. The retained evaluator
  // needs only selector and native normalization data, never caller children,
  // callbacks, or the original ancestor prop records. This is our owned copy.
  for (const key of [
    'rootProps',
    'styledProps',
    'baseStyle',
    'overrideKeys',
    'overrideProgramme',
    'ancestors',
    'preparedRoot',
    'registeredStyles',
  ])
    Reflect.deleteProperty(finalContext, key);
  const base = nativeComponentBaseRange(component);
  const sheets = retainNativeCssProgram(
    context.rejectPseudoElements
      ? withoutOwnPseudos([...component, ...wrappers])
      : [...component, ...wrappers],
    nativeCssProgramTree(component),
    context.styleCache ?? defaultNativeStyleCache,
  );
  return { native, component, base, sheets, finalContext, readLastChild };
}

/** Resolve a retained style programme for another native sibling or direction state. */
export function prepareNativeRootStyleProjection(
  theme: Theme,
  programme: StyleProp<NativeStyle>,
  context: StyleContext,
) {
  const { native, sheets, finalContext, readLastChild } = prepareComponentRoot(
    theme,
    '',
    {},
    undefined,
    programme,
    context,
  );
  // Empty own sheets still participate in stylesheet preparation above.
  // Reuse the full sequence if no paint sheet checks the root cache. An
  // ancestor can use a different cache, so keep its existing checks.
  const nonemptySheets = sheets.filter((sheet) => sheet.ancestor || sheet.nodes.length !== 0);
  const paintSheets = nonemptySheets.some(
    (sheet) => !sheet.ancestor && !sheet.emissionForeign && sheet.emissionProgramme !== undefined,
  )
    ? nonemptySheets
    : sheets;
  for (const sheet of paintSheets) if (!sheet.ancestor) retainPreparedNodes(sheet.nodes);
  const ordinaryFacts: Partial<Record<StructuralKey, boolean>> = {};
  const ordinaryRevision = nativeStyleCacheRegistry.snapshot();
  let ordinary: NativeStyle;
  try {
    const rules = collectSheets(paintSheets, undefined, (key, value) => {
      ordinaryFacts[key] = value;
    });
    ordinary = finishRules(rules, theme, finalContext);
  } finally {
    // An empty wrapper can share its reader with a nonempty sheet. Release
    // it after the ordinary case has read the actual root's facts.
    if (paintSheets !== sheets)
      for (const sheet of sheets)
        if (!sheet.ancestor && !sheet.nodes.length) structuralReaders.get(sheet.context)?.release();
    readLastChild.release();
  }
  // Registry rank is read when each cascade is evaluated. The bound sheets
  // are reused because only selectors on this physical host vary by case.
  return {
    authored: native,
    ordinary,
    get ordinaryFacts() {
      return ordinaryRevision === nativeStyleCacheRegistry.snapshot() ? ordinaryFacts : undefined;
    },
    resolve(facts: Record<StructuralKey, boolean> | undefined, parentDirection?: 'ltr' | 'rtl') {
      const rules = collectSheets(paintSheets, facts);
      if (parentDirection === undefined) return finishRules(rules, theme, finalContext);
      // The same cascade supplies logical and physical declarations. Refinish
      // those rules together so an authored edge still wins on the correct side.
      return finishRules(rules, theme, withParentDirection(finalContext, parentDirection));
    },
  };
}

/**
 * @internal Resolve styles once the participating component knows its final root
 * classes. Outer callbacks keep their original arguments; only selectors bind
 * to this root. Native inline declarations keep RN semantics and apply last.
 */
export function componentRootStyle(
  theme: Theme,
  name: string,
  props: Record<string, unknown>,
  sx: SxProps | undefined,
  authored: StyleProp<NativeStyle>,
  context: StyleContext = {},
  retainProgramme = false,
): NativeRootStyleResult {
  const { native, component, base, sheets, finalContext, readLastChild } = prepareComponentRoot(
    theme,
    name,
    props,
    sx,
    authored,
    context,
  );
  const ownSheets = sheets.filter((sheet) => !sheet.ancestor);
  let ownBaseStart = 0;
  for (let i = 0; i < base.start; i++) if (!component[i].ancestor) ownBaseStart++;
  retainNativeComponentBase(ownSheets, ownBaseStart, ownBaseStart + base.end - base.start);
  for (const sheet of ownSheets) retainPreparedNodes(sheet.nodes);
  let computed: NativeStyle;
  try {
    computed = evaluatePrepared(sheets, theme, finalContext);
  } finally {
    // This outer reader belongs to finalContext, not a collected sheet. The
    // sheet readers have released their sources; release its original caller
    // too, including when no structural predicate was ever requested.
    readLastChild.release();
  }
  const result: NativeRootStyleResult = {
    computed,
    authored: native,
    prepared: Object.freeze({
      sheets: Object.freeze(ownSheets),
      ...(context.sourceClass
        ? {
            classTokens: nativeStyleClassReferences(
              ownSheets,
              authored,
              context.styleCache ?? defaultNativeStyleCache,
            ),
          }
        : {}),
    }),
  };
  if (!retainProgramme) return result;
  const programme = [result.computed, ...native];
  nativeStyledStyles.set(
    programme,
    Object.freeze({
      sheets: Object.freeze([...sheets]),
      authored: native,
      hasAuthoredStyle: native.length > 0,
      capturedNative: finalContext.nativeStyle,
      ...(result.prepared.classTokens ? { classTokens: result.prepared.classTokens } : {}),
    }),
  );
  return { ...result, programme };
}
