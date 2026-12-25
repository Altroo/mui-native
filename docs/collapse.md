# Native Collapse

`Collapse` changes the height or width of one retained native subtree. Root and `@mui/material/Collapse` imports resolve through the native compatibility layer; web applications retain original MUI. It is included starting with `0.0.7-prealpha.0`; use matching package versions and the native build described in [installation](installation.md).

```tsx
import { Button, Collapse, Typography } from '@mui/material';

<Button onClick={() => setOpen((value) => !value)}>Details</Button>
<Collapse in={open} timeout="auto">
  <Typography>Retained content</Typography>
</Collapse>
```

Source implements both orientations, numeric/phase/auto timeouts, appear/enter/exit controls, mount/unmount policy, all six lifecycle callbacks, custom end listeners, reduced motion, collapsed sizes, defaults, sx, theme overrides and three named slots. Refs and callback nodes are native `ViewInstance` handles. The `muiSupportAuto` marker and utility-name helpers are exported. React 19 callback-ref cleanup composes across root and wrapper slots.

## Layout and slots

The Collapse surface inherits direction from its parent style scope. Without a parent scope, it uses the theme direction. Explicit styles can override this default. When Accordion supplies a retained direction on a compatible native host, its Collapse transition follows the actual native parent through the default root or a ref-forwarding root. Preserve `style`, `ref`, and `onLayout` when replacing the animated root. Native inline declarations take precedence over the matching CSS edges on the surface, wrapper and wrapperInner. On a compatible Accordion host, those slots can use the inherited native direction to update their paint before the JavaScript refresh. This includes the built-in Views and replacements that keep the supplied style as a layer when forwarding to Box or Paper. Both components keep their own explicit direction and apply later native overrides. The same rules apply when the forwarded style is the only effective layer. With a matching host and either [`forwardedView`](installation.md#forwarding-a-collapse-slot-to-view) or the full React Native patch, a slot can forward the original style directly to React Native View or retain it as a layer in a plain style array. Forward the same ref for an array. Styles after the forwarded layer can override the selector’s generated edges, and a remapped edge still masks any earlier value it replaced. Copied styles and arrays with opaque direction fields use the ordinary native cascade. The View keeps its native ref and children through style changes. With the stock or earlier View implementation, a plain forwarded View inherits Yoga layout direction and repaints mixed borders on the ordinary style update.

While clipped, one absolute wrapper supplies natural content measurements. It returns to normal layout when expanded so content can grow naturally. Initial native appearance waits for layout. Auto duration uses the measured height or width and the theme's `getAutoHeightDuration`. No second offscreen content tree is mounted. Horizontal content needs an intrinsic or explicit width; percentage collapsed sizing requires a measurable containing block.

Use `slots.root`, `slots.wrapper` and `slots.wrapperInner` with corresponding `slotProps`. Custom slots must forward their native ref, style and layout callback. A ref-only wrapper can also supply public geometry through the root layout event. Custom slot elements receive the current transition ownerState. As in the pinned MUI implementation, slot-prop callbacks receive the base owner state before transition state is added. Use state theme overrides or the custom slot's ownerState for phase styling.

Numeric sizes are native points. Strings use the native length resolver, including px/rem and supported percentages. CSS selectors and DOM component strings require native styles, sx, theme overrides and native ref-forwarding components. Utility names identify slots. Callback nodes cannot mutate `HTMLElement.style`.

A Collapse that finishes closing to `0` or `'0px'` releases focus from an editor inside its native root. Retained editors keep their values when reopened, and an editor outside the collapsed root keeps its current focus. A Release check on the iPhone 18 Pro simulator also verified that an interrupted close keeps focus and a forwarded panel configured to collapse to 44 points still accepts typing in its visible editor. [Accordion focus evidence](accordion.md#expansion-and-events)

## Motion and validation

Use `style.transitionDuration`, `style.transitionDelay` and `style.transitionTimingFunction` for visual timing. The `timeout` prop still controls lifecycle callbacks. With `timeout="auto"`, the measured size determines the duration. For example, `timeout={100}` with `style={{ transitionDuration: 0, transitionDelay: '40ms' }}` holds the starting size for 40 ms before jumping to the target.

Collapse commits the final dimension directly for reduced motion or zero duration without a delay. Animated height and width use the JavaScript driver and retain their progress on reversal. Turning on reduced motion stops an active animation. Physical devices, screen readers, complete font/RTL combinations and calibrated release performance remain validation gates.

`node scripts/reference/collapse.mjs --check` reproduces integrity-checked MUI 9.5 lifecycle, ref, deadline, auto-size, slot/default, class and reduced-motion observations. Native contract tests separately cover measurement, hidden interaction/accessibility, interruption, ref cleanup and slot replacement. Device and installed-consumer evidence belongs in [validation](validation.md) after verification. [Source provenance](../upstream/collapse.json) preserves the licensed reference.
