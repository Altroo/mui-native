// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
// Pseudo paint consumes accepted ancestor CSS; source callbacks are already prepared.
import {
  componentStyle,
  isNativeTextStyleProperty,
  type NativeStyle,
  type NativeStyleTarget,
  type StyleContext,
  type Theme,
} from '@altroo/mui-native-system';
import type { NativePreparedSheet } from '@altroo/mui-native-system/internal/prepared-style';
import type { NativeButtonGroupRule } from './buttonGroupContext';
import { activeNativeStyleRules, nativeStyleAncestors } from './nativeStyleScope';
const previousExpandedState = 'nativePreviousExpanded';
const previousExpandedClass = `Mui-${previousExpandedState}`;
/** Rebind only the exact source root aliases identified by their forwarded marker.
 * Outer ancestor predicates keep their own facts; a path through the root gets
 * its projected facts too. No native tree or mutable registry is read here.
 */
function ancestorsAt(
  rules: readonly NativeButtonGroupRule[],
  marker: string,
  facts: PropertyDescriptorMap,
  previousExpanded?: boolean,
) {
  const target: NativeStyleTarget = { classes: [], tag: '::before' };
  const projectTarget = (value: NativeStyleTarget): NativeStyleTarget => {
    if (!value.classes.includes(marker)) return value;
    const classes =
      previousExpanded === undefined
        ? value.classes
        : [
            ...value.classes.filter((name) => name !== previousExpandedClass),
            ...(previousExpanded ? [previousExpandedClass] : []),
          ];
    return Object.defineProperties({ ...value, classes }, facts);
  };
  const projectContext = (value: StyleContext): StyleContext =>
    Object.defineProperties(
      {
        ...value,
        ...(previousExpanded === undefined
          ? {}
          : {
              states: [
                ...(value.states ?? []).filter((state) => state !== previousExpandedState),
                ...(previousExpanded ? [previousExpandedState] : []),
              ],
              ...(value.classes
                ? { classes: projectTarget({ classes: value.classes }).classes }
                : {}),
            }),
        ...(value.descendantPath
          ? { descendantPath: value.descendantPath.map(projectTarget) }
          : {}),
      },
      facts,
    );
  return rules.map((rule, index) => {
    const path = [
      ...rules
        .slice(index + 1)
        .flatMap((next) => (next.selector ? [projectTarget(next.selector)] : [])),
      target,
    ];
    const ancestor = rule.cascade(target.classes, path);
    if (!rule.selector?.classes.includes(marker)) return ancestor;
    return {
      ...ancestor,
      context: projectContext(ancestor.context),
      ...(ancestor.prepared
        ? {
            prepared: {
              ...ancestor.prepared,
              sheets: ancestor.prepared.sheets.map((sheet) => ({
                ...sheet,
                context: projectContext(sheet.context),
              })),
            },
          }
        : {}),
    };
  });
}
export function accordionBeforeStyle(
  theme: Theme,
  rules: readonly NativeButtonGroupRule[],
  context: StyleContext,
): NativeStyle {
  return componentStyle(theme, '', {}, undefined, {
    ...context,
    ancestors: nativeStyleAncestors(rules, { classes: [], tag: '::before' }),
  });
}
function usesPreviousExpanded(nodes: NativePreparedSheet['nodes']): boolean {
  return nodes.some((node) => {
    for (const [selector, branches] of node.conditions ?? []) {
      if (
        selector.includes(`.${previousExpandedClass}`) ||
        (branches && usesPreviousExpanded(branches))
      )
        return true;
    }
    return false;
  });
}

/** Keep every native structural index while sharing equivalent separator paint. */
export function accordionBeforeCases(
  theme: Theme,
  rules: readonly NativeButtonGroupRule[],
  context: StyleContext,
  marker: string,
  peerSelectors = false,
): readonly NativeStyle[] {
  const ancestry = activeNativeStyleRules(rules, []);
  const prepared = ancestry.map((rule) => rule.prepared);
  const reusable = prepared.every((style) => style !== undefined);
  // Peer state is represented by classes in the cascade. Conservatively keep
  // both peer cases when any prepared selector can test that class.
  const readsPeer =
    peerSelectors &&
    prepared.some((style) => style?.sheets.some((sheet) => usesPreviousExpanded(sheet.nodes)));
  const evaluated: { bits: number; observed: number; style: NativeStyle }[] = [];
  return Array.from({ length: peerSelectors ? 16 : 8 }, (_, bits) => {
    const existing = evaluated.find((entry) => ((entry.bits ^ bits) & entry.observed) === 0);
    if (existing) return existing.style;
    let observed = readsPeer ? 8 : 0;
    const read = (bit: number) => {
      observed |= bit;
      return (bits & bit) !== 0;
    };
    // Prepared scopes can defer reads through spread/rebind boundaries. Other
    // cascades receive the original enumerable data for each projection.
    const facts = reusable
      ? {
          lastChild: { get: () => read(1) },
          firstOfType: { get: () => read(2) },
          lastOfType: { get: () => read(4) },
        }
      : Object.getOwnPropertyDescriptors({
          lastChild: !!(bits & 1),
          firstOfType: !!(bits & 2),
          lastOfType: !!(bits & 4),
        });
    const resolved = componentStyle(theme, '', {}, undefined, {
      ...context,
      ancestors: ancestorsAt(ancestry, marker, facts, peerSelectors ? !!(bits & 8) : undefined),
    });
    const style = Object.fromEntries(
      Object.entries(resolved).filter(([key]) => !isNativeTextStyleProperty(key)),
    );
    if (reusable) evaluated.push({ bits, observed, style });
    return style;
  });
}
