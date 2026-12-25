# Completion plan for existing modules

The active closure is Accordion, the first unfinished component in README order. Finish its complete agreed native contract before moving to another component or opening a new component pull request. The partial-row inventory retains the 7 November 2026 audit, including the merged Divider contract and finite native validation at `6e223c98`; completion priorities and theme-reading evidence were updated on 10 November 2026.

The retained audit recorded **66 rows at 50% or 75%**: 59 Material entries, six System/styling entries and the native rendering foundation. The renderless RtlProvider and both DefaultPropsProvider entries are complete within their [RTL](rtl-provider.md) and [default-prop context](default-props-provider.md) contracts. It also recorded **15 rows at 25%**: five Material entries, nine Community X entries and the cross-cutting native validation matrix. The full pinned icon artwork/import catalog is complete separately from its shared SvgIcon rendering gates. Those prototypes remain in this plan. The percentages below are the existing evidence stages, not measured fractions of code written.

## Completion rules

For each family, make the agreed native contract finite: list every eligible prop, event, slot, import, public type/augmentation and styling/default interaction against the pinned upstream declarations. Record each as implemented, missing, adapted with a documented native equivalent, or outside the agreed native contract. An unresolved inherited type or generic is still work, even when the export name matches.

Keep three independent checklists: implementation gaps, locally executable verification, and external device/release verification. Missing software behavior must be implemented now. Native emulator tests, accessibility-tree assertions, RTL/large-font checks and release-build benchmarks are local work when the available tools support them. Physical keyboard, IME and screen-reader usability evidence stays explicitly unverified until exercised; it must not conceal an implementation gap or be silently marked complete.

Finish each selected family's implementation and local checks within its workstream before moving that workstream to another family. Select one family at a time. A required dependency must be necessary for that family and have explicit exit conditions; supporting infrastructure and CI work must not displace its closure. Do not promote a row merely because it was rendered indirectly by a later component. Do not add a new zero-percent component to avoid completing an existing dependency.

## Previous wrapper validation: FormGroup

The finite source, utility/type, import, defaults/style and installed-consumer contract is documented in [FormGroup](form-group.md). Normal/enlarged native geometry and live state/ref checks pass on both simulators. Root callback dispatch and Android owned-child keyboard capture/cancellation have dedicated native evidence. Owned-child focus/blur now passes on iOS and Android with retained roots and duplicate suppression.

iOS Space/A keyboard interactions now have 30 scoped cases across all five roots and three policies. Its independent UIKit prerequisite cannot deliver raw Return/keypad Enter; that remainder stays explicitly unverified. Android editable NativeTextInput/TextField command and ordinary-event forwarding now has 54 cases in each of the default-disabled and enabled profiles, 108 total, with an independent original RN baseline; actual phase capabilities remain explicit. iOS editable descendants passed 36 ArrowDown command and ordinary A cases across the six roots/inputs and three policies. UIKit command key-up and Return/keypad Enter remain outside that evidence. The current optimized iOS FormGroup workload passed both the Native View comparison and MUI variant with 100 retained roots, sixteen acknowledged updates and three measured cohorts per mode. The iOS and Android accessibility checks each passed twelve group observations across initial, updated and restored states, with separately addressable controls and retained state. These checks cover native tree exposure and touch activation in the stated simulator profiles. Root-self hardware keys when the framework flag is disabled remain a separate runtime capability. Physical keyboard/IME, screen-reader usability and representative physical performance remain external evidence. The row stays at its existing 75% evidence stage until its remaining gates are satisfied.

## Recent wrapper validation

CircularProgress now replaces its ActivityIndicator prototype with four source-ordered styled stages, native SVG geometry/motion, determinate ranges, optional tracks, classes and a retained public View ref. Source and installed consumers pass. Normal, enlarged and restored iOS/Android checks and actual pixel comparisons pass, including correct iOS relative announcements and settled Android arcs. Its [remaining inherited styling, physical accessibility and release-performance gates](circular-progress.md) remain explicit; this is not a 100% compatibility claim.

LinearProgress now replaces its spinner prototype with four native variants, custom ranges, source-ordered slots/classes, RTL context, native motion and a retained View ref. Six normal/enlarged/restored iOS/Android profiles and 90 actual screenshot comparisons pass. Stable animation bindings preserve reduced-motion paint, and measured SVG geometry prevents stale buffer rectangles. Its [remaining shared styling, physical accessibility and release-performance gates](linear-progress.md) remain explicit.

[ListItemAvatar](list-item-avatar.md) now has separate iOS and Android checks for the inline and portaled images, a distinct button and its real touch state. Its class helper also honors the canonical class-name generator. The native observations are scoped to the tested accessibility tree and do not certify screen reader traversal.

[AccordionActions](accordion.md#accordionactions) now composes the source root and spacing classes and preserves native custom roots, refs and styles. The strict installed consumer passes. The same five layout and touch stages passed at OS text scales 1.0 and 3.571 on iOS and 1.0 and 2.0 on Android. Visual polish at the largest settings, assistive traversal and an optimized workload are still separate checks; these results do not change the coverage stage.

[ButtonGroup](button-group.md#ios-reading-matrix) now has four iOS reading profiles: normal/largest OS text in both global layout directions, with 28 retained phase records for current glyphs, stable native geometry, live policy changes and retained action counts. The [iOS optimized workload](performance-button-group.md) also has native correctness, CPU and peak-memory evidence for 100 groups and two actions per group. The Android reading matrix also passes normal/enlarged text in both global directions with 28 current glyph/layout phase records. Input/scroll latency and broader workload checks remain open; the coverage stage is unchanged.

[ButtonGroup scrolling](performance-button-group.md#scrolling-behavior-12-november-2026) now has four Release native gesture cases with retained root-ref/state and complete 200-action counter checks. The recorded simulator supplies only scroll-duration samples; missing hitch/frame telemetry and input latency remain explicit performance gaps. The report reader rejects duration-only data when hitch telemetry is required. This does not advance the evidence stage.

The existing [pure color helpers](theming.md) have source-derived calculation and boundary checks against all eighteen pinned exports, including strict optional color-space declarations, malformed-input fallback, diagnostics, getter order and HSL channel writes. This finite helper work does not close the broader createTheme/palette or native color-rendering row.

The existing [transition-timing and motion factories](transitions.md#theme-helpers-and-reduced-motion) preserve their finite calculation, diagnostic, identity, override and strict declaration contracts. Their source comparisons and installed consumers do not close Fade, Grow, Collapse or native animation/performance gates.

## Retained closure gates: ButtonGroup and required existing styling

The normal-text iOS screenshot review exposed concatenated adjacent mixed-label fragments under the global RTL host. The focused correction preserves anonymous boundary spaces while retaining independent authored text roots. The maintained native test retains mixed-label screenshots separately because frame/counter assertions alone do not establish boundary-space paint; full browser paragraph shaping remains outside this adaptation.

Source after `0.0.8-prealpha.0` corrects repeated ButtonGroup theme callback evaluation and retains owned prepared sheets across child updates. The [callback preparation reference](../upstream/button-group-preparation.json) separates original root/named callback order from the existing native recursive-slot extension. [PR #131](https://github.com/Altroo/mui-native/pull/131) closes the finite shared-cache insertion-history source contract. Component stages remain unchanged while their remaining native, accessibility and performance gates are open.

| Contract                        | Concrete work                                                                                                                                                                                                       | Current state                                                                                                                                                                                                                                                   |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Global utility states           | Match all original global state identifiers, not only disabled.                                                                                                                                                     | Implemented; original utility-state regressions pass.                                                                                                                                                                                                           |
| Public types                    | Preserve explicit undefined under exactOptionalPropertyTypes; verify native custom-root requirements and ref cleanup.                                                                                               | Implemented; strict emitted and freshly installed packed-consumer checks pass.                                                                                                                                                                                  |
| Custom roots                    | Match source prop filtering, including ownerState/sx, and correct native ref forwarding.                                                                                                                            | Original browser spy and native model regressions pass.                                                                                                                                                                                                         |
| Nested and portaled composition | Apply outer styles to nested roots; preserve public defaults/position contexts while limiting descendant styles to actual native containment. Cover inside/outside/default/nested Portal targets and stale cleanup. | Physical ownership/state/nesting regressions and both expanded native scenarios pass.                                                                                                                                                                           |
| Theme shadows and focus         | Implement source shadow tokens/custom shadows, focus theme options, grouped focus order and native focus drawing. Platform fallback must be explicit.                                                               | Implemented and source-tested; actual native focus and scoped theme/paint scenes pass.                                                                                                                                                                          |
| Embedded variants               | Resolve override-local variants/arrays/callbacks in source order while retaining existing component-level variants.                                                                                                 | Implemented; named-slot, nested callback and shared slot-adapter regressions pass.                                                                                                                                                                              |
| Local closure proof             | Live prop/theme changes, augmented values, keyboard/focus, native RTL/font scaling, accessibility tree and representative release workloads.                                                                        | Scoped theme/prop, focus and nested/Portal scenes pass. iOS normal/largest and Android normal/enlarged reading matrices pass both global directions. The iOS optimized workload has scoped CPU/memory evidence; input/scroll and broader workloads remain open. |

## Ordered completion queue

Accordion is the active selection. The dependency ordering below is a retained planning reference; it does not supersede finishing Accordion first. Its former 75% label is an evidence stage, not a calculated completion fraction. See its [acceptance status](accordion.md#completion-status).

The Release iPhone checks for Accordion apply its selected height and inherited underline together on Paper and forwarded Box during native sibling insertion and removal. Stock React Native passes the combined stroke when both colors match and honors native clears. The patched renderer also passes an inherited underline and local strike-through with independent colors. Android runtime verification remains open. [Issue #171](https://github.com/Altroo/mui-native/issues/171)

The Release iPhone checks for [Accordion text shadows](https://github.com/Altroo/mui-native/issues/172) apply the selected height, inherited shadow color, offset and blur together for default Paper and forwarded Box. The preceding sibling mounts and unmounts while the target retains its native root, Text and local state. Renderer and native resolver controls cover local overrides and stale bindings. An Android API 37 Release probe passed settled scalar shadow and height changes during the same insertion and removal on both roots. Conditional opaque colors and Android first-frame timing remain open.

The conditional `currentColor` check uses the foreground selected for actual Text in the same native update as Accordion geometry. The Release iPhone fixture covers inherited and independently authored foregrounds on Paper and forwarded Box. Finite resolver checks cover virtual Text, text effects, attachment boundaries and fallback paint. Android API 37 Release probes passed six settled stages on both roots against native Text controls for both direct and inline foreground declarations, including an explicit shadow clear. A follow-up verified one Android platform resource transitioning to a scalar foreground and back after fixing a prepared-style mount crash. Additional opaque foreground cases and Android first-frame timing remain open.

Rebuilt native hosts synchronize Accordion direction on stock and source-built React Native 0.88.2. The stock host separates line measurements by direction for retained paragraphs with an `onTextLayout` listener under a participating direction owner. A matched Release iPhone comparison verified the first qualifying recorded removal sample and settled paragraph positions. A follow-up check covers five Summary root variants, including a forwarded Box and Paper, against independent native controls with explicit direction precedence. The four built-in physical slots also passed independent edge comparisons with retained native hosts. The built-in Collapse also inherits native direction through its supported forwarded roots. Release iPhone checks verify mixed-border precedence and first-sample paint on the built-in View and cooperating Box and Paper roots. The follow-up covers the wrapper and wrapperInner slots across five settled routes and confirms first-sample paint on four routes during the held JavaScript refresh. The full renderer patch also reaches a plain React Native View that receives the unchanged Collapse style. The iPhone captures verify first-sample borders on the animated root and both wrappers during held JavaScript refresh. A second paired iPhone check verifies first-sample border paint across those same three routes when a wrapper retains the supplied layer and ref inside a native style array. It covers an earlier logical padding value, later native padding and border overrides, and independent settled controls. Two further Release pairs cover those slots with composed Box and Paper replacements and check single-layer physical padding on both hosts. All six compositions retain first-sample border and layout control matches with the JavaScript refresh held. On Android API 37, stock matched all 30 first-buffer layouts and all 30 settled borders. The optional [Metro handoff](installation.md#forwarding-a-collapse-slot-to-view) corrected the three first-buffer border misses on a plain forwarding View during sibling removal. Both gated and ungated Release replays matched all 30 first-buffer borders. Opaque style composition and calibrated Release workload measurements remain open. [Independent sibling geometry](https://github.com/Altroo/mui-native/issues/173) · [Direction acceptance](https://github.com/Altroo/mui-native/issues/174)

The Android API 37 Release direction comparison passed ten settled stages on prebuilt React Native 0.88.2 and ten on the optional source-built renderer, with identical JavaScript. It covers retained Summary layout, logical padding, logical text alignment, explicit left alignment and an explicit LTR override on default Paper and forwarded Box. [Direction acceptance](https://github.com/Altroo/mui-native/issues/174)

A Release Android API 37 Collapse wrapper comparison used independent native paint and layout controls across five routes and six settled stages. With the optional React Native 0.88.2 renderer, protected borders now retain the same logical props across changes of direction. Correct painted edges increased from 11 of 30 to 30 of 30. The built-in wrapper, a plain forwarding View, a Paper wrapper, a Box inner wrapper and a forwarded Box inner wrapper retained their refs and tap state. The probe also covered explicit LTR, an inner Box fixed to RTL, and a close and reopen from 44 to 8 to 44 points. The stock renderer baseline passed geometry and 17 of 30 paint checks. The stock wrapper fix passed all 30 settled paint and layout comparisons. The forwarded Box retained Collapse’s inline background and matched the native 16-point font control. The checks also cover a later 11-point physical border override and a receiver direction that overrides the donor. Both renderer variants retained their native refs and press state. Physical display timing remains open. [Direction acceptance](https://github.com/Altroo/mui-native/issues/174)

The pre-fix Android app-buffer replay covered three sibling removals and three insertions across five Collapse wrapper routes. The optional renderer matched the native border and layout controls in all 30 route observations of the first changed buffer. Stock matched 15 insertion observations and retained the previous layout and paint in all 15 removal observations. Ungated captures confirmed stale removal output on stock. Early direction updates also produced stale text layout metrics on stock. With the updated host, the remaining paint difference occurred only on the plain forwarding View without the handoff. Physical display timing remains open. [Direction acceptance](https://github.com/Altroo/mui-native/issues/174)

The full pinned icon catalog and the finite RtlProvider/DefaultPropsProvider contracts are complete. The existing [Material and System theme-reading hooks](theme-reading.md) are also complete within their finite native context contracts. The [theme-prop hooks](theme-props.md) complete their separate finite context/default/type contracts; the already completed direct default-resolution helpers are not counted again. Prioritize the smallest remaining existing API whose full contract can be closed now, then small existing wrappers with executable closure gates. The table below records the larger dependency order; it does not require exhausting a large styling subsystem before closing an independent small API. ButtonGroup input/scroll latency and broader optimized-workload gates remain open; they are not discarded by completing an independent renderless provider or icon catalog.

| Order | Existing family                                                                                              | Concrete exit work                                                                                                                                                                                                      |
| ----- | ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | ButtonGroup; shared shadow/focus/variant support                                                             | Close every active contract above, reconcile native/root/Portal behavior, then run strict packed consumers and both native scenarios.                                                                                   |
| 2     | Defaults/providers, spacing/breakpoints, typography; Box/Paper dependencies                                  | Audit all exported/inherited types and defaults, define native styling boundaries, finish missing utilities and text reset/font policy, then verify responsive/direction/text geometry.                                 |
| 3     | ButtonBase, Button, IconButton                                                                               | Finish inherited/native root contracts, action/focus refs, opt-in focus drawing, feedback/ripple policy, links and disabled/loading/keyboard combinations with direct family scenarios.                                 |
| 4     | SvgIcon and the complete pinned icon catalog                                                                 | Retain the completed catalog’s generation, artwork, license and import/type regressions. Finish SvgIcon renderer/type/child contracts, fill-transition policy and the remaining native rendering and performance gates. |
| 5     | Checkbox, Radio, RadioGroup, FormGroup, FormControlLabel, Switch and Chip                                    | Finish event/label/group/slot contracts, explicit form/native adaptations, Switch motion/drag policy and direct Chip state combinations; verify native interaction and geometry.                                        |
| 6     | Fade, Grow, Collapse and Accordion family                                                                    | Finish transition interoperability, interruptions/custom children and geometry; then sibling grouping, panel rounding/margins and expand-icon motion with the existing Paper dependency.                                |
| 7     | Inputs, form labels/helpers and TextField                                                                    | Complete inherited/slot/label/adornment contracts and native geometry; diagnose intermittent input omissions and retained activation/deletion failures rather than accepting retries as fixes.                          |
| 8     | Portal, Popper, Modal, Backdrop, Dialog, Popover, Menu, Lists/MenuList, Select/NativeSelect and Autocomplete | Finish physical ownership, focus/scroll/stack restoration, inherited/custom-slot contracts, direct list/picker/combobox matrices and local release benchmark tooling/repeatability.                                     |
| 9     | Remaining existing Material prototypes                                                                       | Complete the existing card/layout, dialog-content/action and feedback APIs with reference, consumer and native coverage.                                                                                                |
| 10    | Existing Community X prototypes                                                                              | Complete the eligible existing Tree View, picker, chart and grid contracts in that dependency order, including accessibility, data/identity and release workloads. No Pro/Premium source or paid-only parity.           |

## All existing partial rows

The entries below enumerate the 81 current partial status rows and the separately completed RtlProvider, two DefaultPropsProvider entries, five theme context APIs and icon-catalog scopes. Material and System DefaultPropsProvider are separate package entries; foundation rows are cross-cutting work rather than extra components. Each linked guide is evidence and a starting point for the finite contract audit, not proof that every inherited API is complete.

### Foundations

| Existing entry                | Current evidence stage | Guide                                              |
| ----------------------------- | ---------------------: | -------------------------------------------------- |
| Native rendering foundation   |                    75% | [Scope and remaining work](../docs/native-host.md) |
| Full native validation matrix |                    25% | [Scope and remaining work](../docs/validation.md)  |

### Material UI: 135 component/helper modules

| Existing entry          | Current evidence stage | Guide                                                                    |
| ----------------------- | ---------------------: | ------------------------------------------------------------------------ |
| Accordion               |            In progress | [Scope and remaining work](../docs/accordion.md)                         |
| AccordionActions        |                    75% | [Scope and remaining work](../docs/accordion.md)                         |
| AccordionDetails        |                    75% | [Scope and remaining work](../docs/accordion-details.md)                 |
| AccordionSummary        |                    75% | [Scope and remaining work](../docs/accordion.md)                         |
| Alert                   |                    25% | [Scope and remaining work](../docs/compatibility.md#currently-exercised) |
| Autocomplete            |                    75% | [Scope and remaining work](../docs/autocomplete.md)                      |
| Backdrop                |                    50% | [Scope and remaining work](../docs/modals.md)                            |
| Box                     |                    75% | [Scope and remaining work](../docs/box.md)                               |
| Button                  |                    50% | [Scope and remaining work](../docs/button.md)                            |
| ButtonBase              |                    50% | [Scope and remaining work](../docs/button-base.md)                       |
| ButtonGroup             |                    75% | [Scope and remaining work](../docs/button-group.md)                      |
| Card                    |                    75% | [Scope and remaining work](../docs/card.md)                              |
| CardActions             |                    75% | [Native contract and remaining release gates](../docs/card-actions.md)   |
| CardContent             |                    25% | [Scope and remaining work](../docs/compatibility.md#currently-exercised) |
| Checkbox                |                    50% | [Scope and remaining work](../docs/check-controls.md)                    |
| Chip                    |                    50% | [Scope and remaining work](../docs/chip.md)                              |
| CircularProgress        |                    75% | [Contract and remaining gates](../docs/circular-progress.md)             |
| LinearProgress          |                    75% | [Contract and remaining gates](../docs/linear-progress.md)               |
| Collapse                |                    75% | [Scope and remaining work](../docs/collapse.md)                          |
| DefaultPropsProvider    |                   100% | [Scope and remaining work](../docs/default-props-provider.md)            |
| Dialog                  |                    50% | [Scope and remaining work](../docs/modals.md)                            |
| DialogActions           |                    75% | [Native contract and remaining release gates](../docs/dialog-actions.md) |
| DialogContent           |                    25% | [Scope and remaining work](../docs/compatibility.md#currently-exercised) |
| DialogTitle             |                    75% | [Native contract and remaining gates](dialog-title.md)                   |
| Divider                 |                    75% | [Scope and remaining work](../docs/divider.md)                           |
| Fade                    |                    50% | [Scope and remaining work](../docs/transitions.md)                       |
| FilledInput             |                    50% | [Scope and remaining work](../docs/inputs.md)                            |
| FormControl             |                    50% | [Scope and remaining work](../docs/form-labels.md)                       |
| FormControlLabel        |                    50% | [Scope and remaining work](../docs/check-controls.md)                    |
| FormGroup               |                    75% | [Scope and remaining work](../docs/form-group.md)                        |
| FormHelperText          |                    50% | [Scope and remaining work](../docs/form-labels.md)                       |
| FormLabel               |                    50% | [Scope and remaining work](../docs/form-labels.md)                       |
| Grow                    |                    50% | [Scope and remaining work](../docs/grow.md)                              |
| IconButton              |                    50% | [Scope and remaining work](../docs/button.md)                            |
| Input                   |                    50% | [Scope and remaining work](../docs/inputs.md)                            |
| InputAdornment          |                    50% | [Scope and remaining work](../docs/inputs.md)                            |
| InputBase               |                    50% | [Scope and remaining work](../docs/inputs.md)                            |
| InputLabel              |                    50% | [Scope and remaining work](../docs/form-labels.md)                       |
| List                    |                    50% | [Scope and remaining work](../docs/lists.md)                             |
| ListItem                |                    50% | [Scope and remaining work](../docs/lists.md)                             |
| ListItemAvatar          |                    75% | [Scope and remaining work](../docs/list-item-avatar.md)                  |
| ListItemButton          |                    50% | [Scope and remaining work](../docs/lists.md)                             |
| ListItemIcon            |                    50% | [Scope and remaining work](../docs/list-item-icon.md)                    |
| ListItemSecondaryAction |                    50% | [Scope and remaining work](../docs/lists.md)                             |
| ListItemText            |                    50% | [Scope and remaining work](../docs/lists.md)                             |
| ListSubheader           |                    50% | [Scope and remaining work](../docs/lists.md)                             |
| Menu                    |                    50% | [Scope and remaining work](../docs/menu.md)                              |
| MenuItem                |                    50% | [Scope and remaining work](../docs/menu-list.md)                         |
| MenuList                |                    50% | [Scope and remaining work](../docs/menu-list.md)                         |
| Modal                   |                    50% | [Scope and remaining work](../docs/modals.md)                            |
| NativeSelect            |                    50% | [Scope and remaining work](../docs/native-select.md)                     |
| OutlinedInput           |                    50% | [Scope and remaining work](../docs/inputs.md)                            |
| Paper                   |                    75% | [Scope and remaining work](../docs/paper.md)                             |
| Popover                 |                    50% | [Scope and remaining work](../docs/popover.md)                           |
| Popper                  |                    75% | [Scope and remaining work](../docs/popper.md)                            |
| Portal                  |                    75% | [Scope and remaining work](../docs/portal.md)                            |
| Radio                   |                    50% | [Scope and remaining work](../docs/check-controls.md)                    |
| RadioGroup              |                    50% | [Scope and remaining work](../docs/check-controls.md)                    |
| Select                  |                    50% | [Scope and remaining work](../docs/select.md)                            |
| Snackbar                |                    25% | [Scope and remaining work](../docs/compatibility.md#currently-exercised) |
| Stack                   |                    25% | [Scope and remaining work](../docs/compatibility.md#currently-exercised) |
| SvgIcon                 |                    75% | [Scope and remaining work](../docs/svg-icon.md)                          |
| Switch                  |                    50% | [Scope and remaining work](../docs/switch.md)                            |
| TextField               |                    50% | [Scope and remaining work](../docs/textfield-slots.md)                   |
| Typography              |                    50% | [Scope and remaining work](../docs/typography.md)                        |

### System and styling: 9 component/provider entries plus core helpers

| Existing entry            | Current evidence stage | Guide                                                         |
| ------------------------- | ---------------------: | ------------------------------------------------------------- |
| DefaultPropsProvider      |                   100% | [Scope and remaining work](../docs/default-props-provider.md) |
| RtlProvider               |                   100% | [Complete native context contract](../docs/rtl-provider.md)   |
| ThemeProvider             |                    50% | [Scope and remaining work](../docs/theme-providers.md)        |
| createTheme / palette     |                    50% | [Scope and remaining work](../docs/theming.md)                |
| Typography theming        |                    50% | [Scope and remaining work](../docs/typography.md)             |
| Spacing / breakpoints     |                    50% | [Scope and remaining work](../docs/layout-system.md)          |
| sx evaluation             |                    50% | [Scope and remaining work](../docs/compatibility.md)          |
| styled / defaults / slots |                    50% | [Scope and remaining work](../docs/default-props.md)          |

### Community Data Grid: 1 top-level public module

| Existing entry | Current evidence stage | Guide                                                |
| -------------- | ---------------------: | ---------------------------------------------------- |
| DataGrid       |                    25% | [Scope and remaining work](../docs/adaptive-grid.md) |

### Community Tree View: 8 top-level public modules

| Existing entry | Current evidence stage | Guide                                                                    |
| -------------- | ---------------------: | ------------------------------------------------------------------------ |
| RichTreeView   |                    25% | [Scope and remaining work](../docs/compatibility.md#currently-exercised) |

### Community Charts: 34 top-level public modules

| Existing entry | Current evidence stage | Guide                                                                    |
| -------------- | ---------------------: | ------------------------------------------------------------------------ |
| BarChart       |                    25% | [Scope and remaining work](../docs/compatibility.md#currently-exercised) |
| LineChart      |                    25% | [Scope and remaining work](../docs/compatibility.md#currently-exercised) |

### Community Date/Time Pickers: 41 top-level public modules

| Existing entry       | Current evidence stage | Guide                                                                    |
| -------------------- | ---------------------: | ------------------------------------------------------------------------ |
| AdapterDayjs         |                    25% | [Scope and remaining work](../docs/compatibility.md#currently-exercised) |
| DateCalendar         |                    25% | [Scope and remaining work](../docs/compatibility.md#currently-exercised) |
| DateField            |                    25% | [Scope and remaining work](../docs/compatibility.md#currently-exercised) |
| DatePicker           |                    25% | [Scope and remaining work](../docs/compatibility.md#currently-exercised) |
| LocalizationProvider |                    25% | [Scope and remaining work](../docs/compatibility.md#currently-exercised) |

### Icons: all 10,750 pinned glyphs

The [complete catalog](material-icons.md) retains every supplied artwork/name and native import route, including all supplied Filled, Outlined, Rounded, Sharp and TwoTone modules. Artwork and import-surface work is complete. Native renderer gaps remain under the existing [SvgIcon row](svg-icon.md), rather than four prototype glyphs or thousands of duplicate status rows. Source completion does not certify every glyph on every device.

## Concrete gaps that must not be treated as hardware-only

- Shared styling still needs finite inherited/default/variant/augmentation and selector contracts. The current work specifically closes missing shadows, focus styling and embedded variants.
- Typography still has utility/font/reset and opaque native-content boundaries to audit. Browser inline formatting requires an explicit native adaptation policy.
- Accordion still needs sibling grouping/rounding, margin and expand-icon motion policies; these are software work.
- Portal/container policies, direct picker presentation/dismissal, List/MenuList geometry/navigation and Popper benchmark repeatability/iOS tooling can be exercised locally.
- Autocomplete's default ScrollView mounts all filtered options. Large-list/listbox contracts and unresolved input failures remain implementation or local verification work.
- Existing layout types still omit contracts such as Stack responsive direction/useFlexGap. CardActions now has dedicated defaults/classes/native-root typing, strict consumers and retained normal/enlarged iOS/Android checks; its native gap policy and remaining release gates are documented. Divider now has source-backed variants/text alignment, strict consumers and scoped normal/enlarged iOS/Android evidence; its wider native RTL, physical accessibility and performance gates remain explicit in the guide. DialogActions now has dedicated native props/classes, strict consumers and eight-stage retained iOS/Android checks, including both flex styling paths. Its large-text presentation and release gates remain explicit. DialogTitle now has dedicated Typography composition, classes/native Text contracts, strict consumers and normal/enlarged/restored native dialog checks; inherited Typography, full presentation and release gates remain explicit. Dialog content wrappers and feedback controls still need dedicated type/API coverage.
- Community X entries retain substantial software gaps: grid editing/sizing/virtualization/apiRef/keyboard/operators; tree APIs/loading/roles; chart axes/composition/scales/tooltips/interactions; picker sections/adapter/lifecycle/locales/timezones.

No percentage changes to 100% are made by this planning document. Completed contract items need source, consumer and runtime evidence; remaining external gates keep their own truthful status.
