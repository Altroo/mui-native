// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
// Finite Accordion grouping reads the actual public native host tree. React
// child indices are insufficient for opaque wrappers, Fragments and portals.
import { createContext, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { findNodeHandle, type ViewInstance } from 'react-native';
import { createNativeStructuralObservation } from '@altroo/mui-native-host/internal/structural-observation';
import type { NativeStructuralFacts } from '@altroo/mui-native-system/internal/prepared-style';
import { GENERATED_TEXT_ORIGIN_CONTRACT } from '@altroo/mui-native-system/internal/generated-paragraph';
import { nativeStyleTree } from './nativeStyleAncestry';
import type { CSSPeerObservation } from '@altroo/mui-native-host/internal/css-peer';
import type { NativeStyleClassIdentity } from './buttonGroupContext';
export type AccordionHost = {
  readonly parentElement?: AccordionHost | null;
  readonly children?: ArrayLike<AccordionHost>;
  readonly tagName?: string;
  readonly id?: string;
  readonly isConnected?: boolean;
  readonly ownerDocument?: { readonly documentElement?: AccordionHost | null } | null;
};
export type AccordionStructure = Readonly<{
  element: AccordionHost | null;
  facts: NativeStructuralFacts;
  previousExpanded: boolean;
  peerObservation?: CSSPeerObservation | undefined;
}>;
export const AccordionPeerObservationContext = createContext<CSSPeerObservation | null>(null);
const unknown: AccordionStructure = Object.freeze({
  element: null,
  facts: {},
  previousExpanded: false,
});
// Reserved native ID, excluded from source element sibling classification.
export const accordionBeforeOrigin = 'altroo:accordion-before:v1:';
type Entry = {
  element: AccordionHost | null;
  expanded: boolean;
  sourceCss: string | undefined;
  snapshot: AccordionStructure;
  publish(value: AccordionStructure): void;
  readElement(): AccordionHost | null;
  stop?: (() => void) | undefined;
};
function isNativeTag(value: number | null, minimum: number): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= minimum;
}
function observedPeer(
  surfaceNode: AccordionHost | null | undefined,
  subject: AccordionHost,
  parent: AccordionHost,
  previous: AccordionHost | undefined,
  expanded: boolean,
  tag: (node: AccordionHost | undefined) => number | null,
): CSSPeerObservation | undefined {
  if (!surfaceNode) return;
  const surface = tag(surfaceNode),
    current = tag(subject),
    container = tag(parent),
    prior = tag(previous);
  if (
    !isNativeTag(surface, 1) ||
    !isNativeTag(current, 1) ||
    !isNativeTag(container, 1) ||
    !isNativeTag(prior, 0)
  )
    return;
  return Object.freeze({
    surface,
    subject: current,
    parent: container,
    previous: prior,
    expanded,
  });
}
function sameObservation(
  a: CSSPeerObservation | undefined,
  b: CSSPeerObservation | undefined,
): boolean {
  return (
    a === b ||
    (!!a &&
      !!b &&
      a.surface === b.surface &&
      a.subject === b.subject &&
      a.parent === b.parent &&
      a.previous === b.previous &&
      a.expanded === b.expanded)
  );
}
/** One physical region read per notification, independent of group size. */
function regionAt(
  parent: AccordionHost,
  expandedAt: (node: AccordionHost) => boolean | undefined,
  subjects: ReadonlySet<AccordionHost>,
  sharesSourceClass: (previous: AccordionHost, current: AccordionHost) => boolean = () => true,
) {
  const children = parent.children;
  if (!children) return new Map<AccordionHost, AccordionStructure>();
  // Snapshot the public collection before reading host properties. Compact
  // that local array so markers never need their own array or type lookup.
  const siblings = Array.from(children);
  let count = 0;
  for (let index = 0; index < siblings.length; index++) {
    const child = siblings[index];
    const id = child.id;
    if (
      id?.startsWith(GENERATED_TEXT_ORIGIN_CONTRACT.nativeIDPrefix) ||
      id?.startsWith(accordionBeforeOrigin)
    )
      continue;
    if (count !== index) siblings[count] = child;
    count++;
  }
  if (count !== siblings.length) siblings.length = count;
  type TypeBounds = { first: number; last: number };
  const byType = new Map<string, TypeBounds>();
  const boundsByIndex: (TypeBounds | undefined)[] = [];
  for (let index = 0; index < count; index++) {
    const name = siblings[index].tagName;
    // RN's public DOM prefixes actual component names with RN:. Keep the
    // legacy unprefixed model spelling equivalent without widening other hosts.
    const tag =
      name === 'RN:AltrooMUIStructuralView'
        ? 'RN:View'
        : name === 'AltrooMUIStructuralView'
          ? 'View'
          : name;
    if (!tag) {
      boundsByIndex.push(undefined);
      continue;
    }
    let bounds = byType.get(tag);
    if (bounds) {
      bounds.last = index;
    } else {
      bounds = { first: index, last: index };
      byType.set(tag, bounds);
    }
    // Every member of a type reads its final bounds after the scan completes.
    boundsByIndex.push(bounds);
  }
  // Siblings determine the geometry and predecessor even when they are not
  // Accordion roots. Only tracked subjects need a structural observation.
  const observations = new Map<AccordionHost, AccordionStructure>();
  const nativeTags = new Map<AccordionHost, number | null>();
  const readTag = (node: AccordionHost | undefined) => {
    if (!node) return 0;
    const cached = nativeTags.get(node);
    if (cached !== undefined) return cached;
    const value = findNodeHandle(node as ViewInstance) ?? null;
    nativeTags.set(node, value);
    return value;
  };
  for (let index = 0; index < count; index++) {
    const element = siblings[index];
    if (!subjects.has(element)) continue;
    const bounds = boundsByIndex[index];
    if (!bounds || element.isConnected === false) continue;
    const previous = siblings[index - 1];
    const previousExpanded =
      index > 0 && expandedAt(previous) === true && sharesSourceClass(previous, element);
    const document = element.ownerDocument;
    const facts = {
      firstOfType: bounds.first === index,
      lastOfType: bounds.last === index,
      lastChild: index === count - 1,
      states: previousExpanded ? ['nativePreviousExpanded'] : [],
    };
    observations.set(
      element,
      document
        ? {
            element,
            facts,
            previousExpanded,
            peerObservation: observedPeer(
              document.documentElement,
              element,
              parent,
              previous,
              previousExpanded,
              readTag,
            ),
          }
        : { element, facts, previousExpanded },
    );
  }
  return observations;
}
/** Pure selector facts, shared by the live registry and physical-tree fixtures. */
export function accordionStructureAt(
  element: AccordionHost | null,
  expandedAt: (node: AccordionHost) => boolean | undefined,
): AccordionStructure {
  if (!element || element.isConnected === false || !element.parentElement) return unknown;
  return regionAt(element.parentElement, expandedAt, new Set([element])).get(element) ?? unknown;
}
const entries = new Set<Entry>();
const byHost = new WeakMap<AccordionHost, Entry>();
let stopTree: (() => void) | undefined;
let nextLease = 0;
let queued = false;
function refresh() {
  if (!entries.size) return;
  const subjects = new Set<AccordionHost>();
  for (const { element } of entries) {
    if (element) subjects.add(element);
  }
  const regions = new Map<AccordionHost, ReturnType<typeof regionAt>>();
  const styles = new Map<
    AccordionHost,
    { expanded: boolean; classes: readonly NativeStyleClassIdentity[] }
  >();
  const styleAt = (host: AccordionHost) => {
    let value = styles.get(host);
    if (!value) {
      const scope = nativeStyleTree.exactHostStyle(host);
      value = {
        expanded: scope?.selector?.classes.includes('Mui-expanded') === true,
        classes: scope?.sourceClasses ?? [],
      };
      styles.set(host, value);
    }
    return value;
  };
  const sharesSourceClass = (previous: AccordionHost, current: AccordionHost) => {
    const sourceCss = byHost.get(current)?.sourceCss;
    if (!sourceCss) return false;
    const prior = styleAt(previous).classes;
    const currentClasses = styleAt(current).classes;
    return currentClasses.some(
      (token) =>
        token.sourceOwners.includes(sourceCss) &&
        prior.some((peer) => peer.cacheKey === token.cacheKey && peer.css === token.css),
    );
  };

  for (const entry of entries) {
    const element = entry.element;
    const parent = element?.isConnected !== false ? element?.parentElement : undefined;
    if (parent && !regions.has(parent))
      regions.set(
        parent,
        regionAt(parent, (host) => styleAt(host).expanded, subjects, sharesSourceClass),
      );
    const next = parent && element ? (regions.get(parent)?.get(element) ?? unknown) : unknown;
    const prior = entry.snapshot;
    if (
      next.element === prior.element &&
      next.previousExpanded === prior.previousExpanded &&
      sameObservation(next.peerObservation, prior.peerObservation) &&
      next.facts.firstOfType === prior.facts.firstOfType &&
      next.facts.lastOfType === prior.facts.lastOfType &&
      next.facts.lastChild === prior.facts.lastChild
    )
      continue;
    entry.snapshot = next;
    entry.publish(next);
  }
}
function syncRoots() {
  const errors: unknown[] = [];
  for (const entry of entries) {
    try {
      update(entry, entry.readElement(), entry.expanded, false);
    } catch (error) {
      errors.push(error);
    }
  }
  refresh();
  if (errors.length) throw new AggregateError(errors, 'Accordion root observation failed');
}
function scheduleRefresh() {
  if (queued) return;
  queued = true;
  queueMicrotask(() => {
    queued = false;
    refresh();
  });
}
function update(
  entry: Entry,
  element: AccordionHost | null,
  expanded: boolean,
  repaint = true,
  sourceCss = entry.sourceCss,
) {
  if (entry.element === element && entry.expanded === expanded && entry.sourceCss === sourceCss)
    return;
  if (entry.element !== element) {
    const stop = entry.stop;
    entry.stop = undefined;
    if (entry.element && byHost.get(entry.element) === entry) byHost.delete(entry.element);
    entry.element = null;
    stop?.();
    entry.element = element;
    if (element) {
      byHost.set(element, entry);
      const tag =
        element.isConnected === true && typeof element.tagName === 'string'
          ? findNodeHandle(element as ViewInstance)
          : null;
      if (tag != null) {
        const observer = createNativeStructuralObservation();
        if (observer) {
          const stop = observer.watch(tag, `accordion:${++nextLease}`, 'siblings', scheduleRefresh);
          entry.stop = () => {
            try {
              stop();
            } finally {
              observer.dispose();
            }
          };
        }
      }
    }
  }
  entry.expanded = expanded;
  entry.sourceCss = sourceCss;
  if (repaint) refresh();
}
/** Ref changes and library state are synchronous commit facts. Native dirty
 * hints cover host insertion/removal/reparenting outside this React subtree.
 * Hints only trigger a fresh public-tree read; they never supply guessed facts.
 */
export function useAccordionStructure(
  root: RefObject<ViewInstance | null>,
  expanded: boolean,
  sourceCss: string | undefined,
) {
  const [snapshot, setSnapshot] = useState(unknown);
  const owned = useRef<Entry | null>(null);
  if (!owned.current)
    owned.current = {
      element: null,
      expanded,
      sourceCss,
      snapshot: unknown,
      publish: setSnapshot,
      readElement: () => root.current,
    };
  const entry = owned.current;
  useLayoutEffect(() => {
    entry.readElement = () => root.current;
    entries.add(entry);
    stopTree ??= nativeStyleTree.subscribe(syncRoots);
    return () => {
      const stop = entry.stop;
      entry.stop = undefined;
      entries.delete(entry);
      if (entry.element && byHost.get(entry.element) === entry) byHost.delete(entry.element);
      entry.element = null;
      if (!entries.size) {
        stopTree?.();
        stopTree = undefined;
      }
      try {
        stop?.();
      } finally {
        refresh();
      }
    };
  }, [entry, root]);
  useLayoutEffect(() => update(entry, root.current, expanded, true, sourceCss));
  return snapshot;
}
