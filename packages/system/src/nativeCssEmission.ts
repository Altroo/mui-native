// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
import { compile, serialize, stringify, middleware } from 'stylis';

const emittedRules = new Map<string, boolean>();

/** Empty labels/selectors/media do not allocate an Emotion stylesheet block. */
export function nativeCssHasRules(css: string): boolean {
  if (!css) return false;
  const cached = emittedRules.get(css);
  if (cached !== undefined) return cached;
  const emitted =
    serialize(
      compile('.native-css-root{' + css + '}'),
      middleware([
        (element) => {
          // Labels affect identity only. The pinned Emotion parser also drops
          // empty declarations, including custom properties retained by Stylis 4.4.
          if (element.type === 'decl' && (element.props === 'label' || element.children === '')) {
            element.value = '';
            element.return = '';
          }
        },
        stringify,
      ]),
    ) !== '';
  // Reuse the parser result while a style is still being prepared. This
  // bounded cache never registers a stylesheet or changes cascade order.
  if (css.length <= 4096) {
    if (emittedRules.size >= 64) {
      const oldest = emittedRules.keys().next();
      if (!oldest.done) emittedRules.delete(oldest.value);
    }
    emittedRules.set(css, emitted);
  }
  return emitted;
}
