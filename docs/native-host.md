# Native interaction host

`@altroo/mui-native-host` is an independent native dependency of the material package. It provides `InteractiveView` and `NativePressable` for native keyboard/focus composition, plus the separate [NativePicker anchor](native-picker.md) for platform selection surfaces. Its Fabric spec, Android manager/view and iOS component view ship in the local archive and are autolinked into the application. The interaction primitive adds no containing native View or global React Native feature-flag override. Picker presentation uses its own transparent native anchor. The [Portal host and canvas](portal.md) provide a separate in-window nonmodal rendering boundary.

Archives built from the current source require React 19.3.0 and React Native 0.88.2. The source catalog uses Expo 58.1.4. The published `0.0.8-prealpha.0` archives still require React Native 0.88.1. Use npm `latest` or explicit matching versions for that published preview. The host wire protocol remains 0.0.5; publication does not certify a broader runtime/device matrix. This nonzero host version also satisfies CocoaPods' default minimum-version constraint.

## Consumer setup

Install material, system and host archives together using the [installation guide](installation.md). Keep the host as a direct dependency of the native application so both Expo and React Native autolinking discover it. Rebuild after adding or changing native source. Expo Go does not include this component.

For Expo, use `npx expo run:ios` or `npx expo run:android` with local native prerequisites. For an existing bare React Native iOS application, run its usual CocoaPods installation and native build; Android uses its usual Gradle build. The host declares native platform dependencies through `react-native.config.js`, its podspec and Gradle configuration. Web applications continue to resolve original MUI and do not import this host.

## Custom native roots

```tsx
import React from 'react';
import { type ViewInstance } from 'react-native';
import { NativePressable, InteractiveView } from '@altroo/mui-native-host';
import ButtonBase, { type ButtonBaseRootProps } from '@mui/material/ButtonBase';

const Root = React.forwardRef<ViewInstance, ButtonBaseRootProps>((props, ref) => (
  <NativePressable {...props} ref={ref} />
));
<ButtonBase component={Root}>Action</ButtonBase>;

<InteractiveView
  focusable
  tabIndex={-1}
  managedKeys={['ArrowDown', 'ArrowUp', 'Home', 'End']}
  onKeyDown={(event) => {
    /* nativeEvent.key */
  }}
/>;
```

`focusable` controls native focus eligibility. `tabIndex={-1}` excludes the host itself from traversal while allowing explicit focus and eligible descendants. Nonnegative values participate in ordinary native traversal; positive numeric browser tab ordering is not implemented. `managedKeys` lets a composite's ancestor consume navigation keys natively before platform defaults while the private event bubbles to JavaScript. Enter/Space are always owned activation keys. JavaScript default prevention cannot retroactively cancel a native default for an unmanaged key; configure managedKeys before handling that navigation contract.

The public native ref is the actual view and retains measurement/DOM-compatible native methods. Its focus/blur methods are decorated with explicit commands during attachment and restored during cleanup. `NativePressable` composes public React Native `usePressability` with one InteractiveView, including press/long press, retention, hover delays, accessibility aliases and Android ripple options. `getNativeFocusedView()` returns the latest observed connected native target, held weakly. Focus commands do not optimistically change it; actual focus/blur and disconnection do. Same-node callback-ref replacement retains the observed target. Material overlay focus restoration uses this observation with a TextInput fallback.

`setInteractivePressed` and `setInteractiveHotspot` are lower-level feedback helpers for the same host. Stock native custom roots remain application-owned.

`onNativeFocus` and `onNativeBlur` optionally observe the standard native descendant focus channel, including TextInput. They remain separate from public `onFocus`/`onBlur`, which map the explicit host's private events. MenuList composes both channels and deduplicates the same target; these observers do not enable global View focus flags.

## Keys from native descendants

`managedDescendantKeys` declares a finite set of commands from foreign native descendants such as TextInput: `Tab`, `Escape`, `ArrowUp`, `ArrowDown`, `ArrowLeft`, `Backspace`, `PageUp`, `PageDown`, `Home`, `End` and `Enter`. For example, a composite input can declare `managedDescendantKeys={['ArrowDown', 'ArrowUp', 'Enter', 'Escape']}` before handling its popup navigation. The closest declaring host owns each command. Menu declares Tab on its presented list; Modal declares Escape on its presented top layer. Closed, unpresented and covered owners clear those declarations. Custom roots must forward the declaration and standard key callbacks as well as the private host callbacks.

Events originate at the actual React component for the focused native control. Its standard capture/bubble handlers run along the same event path as ancestor handlers; the ancestor is not substituted for the target. InteractiveView forwards only bridge-marked standard key events, keeping its existing private key channel for focused hosts. Child stopPropagation can prevent a later bubbling Menu/Modal handler. Native consumption is declared before dispatch; JavaScript cannot restore a consumed platform default.

Android checks declared commands before the input method, which can otherwise consume a press while a recently blurred editor connection remains active. Focused-host declared keys use the same early boundary. An already claimed sequence is always offered to its original window owner first, so a newly focused host cannot steal its release. Android claims the complete declared hardware sequence, including matching repeat/up after the popup closes or focus leaves its subtree. Retired owners cannot acquire a new input target. A short-lived Window callback delegates unrelated events and restores its predecessor after the last release. Activity and React Native Dialog windows are resolved directly; unknown application-owned windows are left alone. Android emits declared hardware key-down/up with native modifiers, repeat/cancellation state and `nativeEvent.muiKeySource='hardware'`. Matching descendant down/up events carry an optional opaque `muiKeySequence` token identifying their native device, key and press generation. Software-keyboard events and active composing spans are skipped. Unknown native text editors without an inspected composition API are left to the application. UIKit uses priority UIKeyCommand actions because its text/focus systems can otherwise consume Tab first. It emits key-down only with `muiKeySource='command'`, `code='Unidentified'` and no repeat bit; physical key-up and scan-code data are unavailable from that API. Marked-text composition and unknown UIKeyInput implementations are skipped. See Apple's [keyboard command priority contract](https://developer.apple.com/documentation/uikit/uikeycommand/wantspriorityoversystembehavior).

Ordinary text, nonempty text deletion and rightward editor caret movement stay native. Declared `Backspace` requires an actually empty known editor with a collapsed caret at zero; Android checks EditText length/selection and UIKit checks UITextInput text/range. A separate UIKit Backspace action prevents other eligible commands from enabling it during nil-sender validation. A delayed JS draft cannot substitute for the native emptiness check. Declared `ArrowLeft` leaves a known editor only at an actual collapsed caret start: Android checks the current EditText selection, and UIKit checks its UITextInput range. Unknown or nonempty ranges stay native. UIKit validates this boundary through a separate command action, including when validation provides no sender. This check precedes platform consumption; a delayed JS selection receipt cannot override it. Declare only the navigation that the composite currently owns; JavaScript cannot retroactively restore a consumed native default. Changing the declaration or focus retires an Android sequence permanently, even if the original owner becomes current again before release. Cross-window focus transfer still requires separate verification. Android consumes claimed descendant releases before the native Dialog listener. A window-hosted Modal closes only when an eligible Escape-down reached it and the matching release also bubbles to it. Child stopPropagation, canceled/composing releases and retired sequences cannot take that paired route. Independent native request-close and older hosts without sequence metadata retain their platform route; those requests do not carry child propagation or composition metadata. Full DOM cancellation, all foreign-control keyboard events and hardware Tab trapping are not implemented.

The private focused-host key payload includes common navigation/activation names, letter/digit physical codes, modifiers and repetition. Punctuation/keypad/layout-specific code normalization and IME are not complete browser contracts. Both backends and generated bindings have compile/link checks. Android API 37 emulator instrumentation covers the navigation commands and Autocomplete empty-editor Backspace, actual input targets/callback phases, focus departure, cancellation, a native composing span, nested owners, Portal and a separate Dialog window. iOS 27.0 simulator checks cover Down/Up/Tab, text editing, nested owners, Portal and Dialog routing. Extended iOS commands remain registered but unverified: the selected XCTest driver also fails Delete/Return positive controls in a plain React Native input. A separate plain UIKit control receives ArrowDown but neither Escape nor Backspace from this selected driver; the corresponding Autocomplete cases explicitly skip only after that control proves the missing delivery. Raw HID delivery without the registered command is a failure, not an unavailable-input skip. UIKit text API deletion is checked separately. A skipped driver gate is not a support result. Actual physical keyboards, real IMEs, focus-engine traversal, accessibility activation and keyboard layouts remain open. See [catalog checks](native-catalog-testing.md). Updating this bridge requires a native rebuild, including for existing development builds.

The extended descendant declaration is included starting with `0.0.7-prealpha.0`. Rebuild the native application from matching packages before testing it. Autocomplete composes this bridge; its complete keyboard/IME and physical-device matrices remain unfinished.

## Native text editor

Starting with `0.0.7-prealpha.0`, `NativeTextInput` is included in the host package and is used as Material InputBase/TextField's default editor. It retains React Native's text/selection event-count synchronization, shared focus registry, public input props, callbacks and native ref methods. Custom input slots remain application-owned. A stock React Native TextInput slot keeps its ordinary editing behavior but cannot supply this adapter's software deletion boundary.

An explicit native backward-delete request from an actually empty, focused, editable editor can notify its declaring composite. It does not invent hardware scan codes, repeat information or key-up. Empty `commitText`/`setComposingText` replacements remain native editing; composition cleanup is not tag-deletion intent. Retired connections, changed ownership and inactive windows cannot claim the new command. Autocomplete accepts editable deletion only from its registered input.

Android preserves the current empty native buffer for a single acknowledgement of a completed owned backward deletion. The update must match the native event counter, current buffer and connection, active Backspace declaration/window, and complete plain-text layout attributes. Only text, acknowledgement count and accessibility-state differences are eligible. Rich/unknown layout, text-editing commands, composition, batches or other prop changes retain the stock update path. This narrowly avoids an unnecessary empty-buffer reset that interrupted a rapid second Gboard key; native buffer/undo state is deliberately retained for that acknowledgement. Ordinary native editing and the stock state wrapper remain authoritative. See the [recorded validation](validation.md#2026-11-04-managed-native-editor-and-software-deletion) for the paired diagnostic controls and remaining device gates.

This adapter deliberately reuses a reviewed React Native ABI. The current source requires **React Native 0.88.2** in both JavaScript and the application binary. Android and iOS builds verify the installed peer's source fingerprints and reject a different native source root. Android also checks the application’s generated autolinking cache for the editor’s Fabric descriptor. If an existing workspace build retains older dependency registration, remove the generated cache identified by the error and rebuild. A missing required host or a mismatched React Native binary produces runtime rebuild guidance; descriptor-cache validation runs during the Android build. When upgrading React Native, update to a matching reviewed MUI Native adapter and rebuild; do not bypass the guard. [Source provenance](../upstream/native-text-input.json) and `NOTICE` retain the required React Native attribution. Other React Native versions, IMEs and device configurations need separate verification.

## Reproducible build checks

`pnpm check` includes `pnpm native-host:codegen`, which generates both platform bindings under ignored `.cache/native-host-codegen`. No native SDK is needed for that schema check. `pnpm test:consumer` verifies installed native configuration/source files and excludes native compiler output from archives.

For compile-only catalog checks, generate ignored native projects with `pnpm exec expo prebuild --no-install --platform all` from `apps/native-catalog`, then use the generated Gradle project and CocoaPods workspace. The recorded Android check assembles a debug arm64 APK; the recorded iOS checks compile the library and generic simulator app. These commands do not constitute installation or interaction evidence. See [validation](validation.md) for the actual results and remaining gates.

See [native selection](native-select.md) for NativeSelect and Select/TextField platform-picker composition, string events and native handle routing. Native-host 0.0.2-dev.0 requires rebuilding the application.

Button and IconButton now require this host through shared ButtonBase composition; see [native buttons](button.md). The earlier Button/IconButton composition change required no additional native schema/backend changes.

## Retained paragraph measurement

React Native 0.88.2 can reuse old line measurements when a mounted paragraph changes direction, writing direction, or text transform. The optional `patches/react-native-0.88.2-text-cache.patch` bundled with `@altroo/mui-native-host` includes those inputs in the native measurement key. It applies to the pinned React Native peer. The native host verifies the exact stock or patched header.

To apply the measurement fix by itself, copy the bundled patch into the workspace and add it to the existing patch settings. Run `pnpm install` to update the lockfile. [pnpm dependency patches](https://pnpm.io/cli/patch#patcheddependencies)

```yaml
patchedDependencies:
  react-native@0.88.2: patches/react-native-0.88.2-text-cache.patch
```

Build React Native from the patched sources. In Expo SDK 58, enable `buildReactNativeFromSource` for the target platform with `expo-build-properties` and regenerate the native project before rebuilding. For a bare iOS app, set `RCT_USE_PREBUILT_RNCORE=0` before installing Pods. For bare Android, use the React Native source composite. [Expo SDK 58 build properties](https://docs.expo.dev/versions/v58.0.0/sdk/build-properties/#sharedbuildconfigfields) · [React Native source builds](https://reactnative.dev/contributing/how-to-build-from-source)

The fix is compiled into the React Native renderer. A prebuilt core continues using its original cache even when the package sources have been patched. The native source verifier checks the installed peer files. The app build controls which renderer is linked.

An Android API 37 Release comparison on React Native 0.88.2 reproduced stale measurements on plain native Text. A retained 96-point Text and its fixed-LTR alignment control used the same text and font. After the parent changed to RTL, the last recorded line origin stayed at zero in all three cache-enabled runs. The control reported 46.86 points. Bypassing the Android text measurement cache in a test app restored the same 46.86-point origin and kept the native Text host mounted. Both apps contained identical native libraries and Hermes bytes. The matching renderer patch corrects the cache key and preserves cached text measurement. [Issue #153](https://github.com/Altroo/mui-native/issues/153)

Before the host separated line measurements, two Expo 58.1.4 iPhone 18 Pro Release runs used the same Hermes bundle with stock React Native 0.88.2 and a source build of 0.88.2 with the full bundled patch. Five retained Accordion paragraph origins stayed at 0 pt in RTL on stock. The patched renderer reported 26.31 pt in RTL and 0 pt when LTR returned. Both runs retained the same native identities within each trial and matched the settled layout and border controls. [Issue #153](https://github.com/Altroo/mui-native/issues/153)

The [Metro option](installation.md#forwarding-a-collapse-slot-to-view) uses the same JavaScript as the full patch, including a stable per-View ref to preserve the mounted native component. Either path lets a plain React Native View used by a Collapse slot accept the selector handoff when the wrapper forwards the original style object. A wrapper that forwards the same ref can also keep that object in a plain style array. The matching native peer backend is required for either form. Box and Paper can carry the same protected direction cases through a retained native style layer, including when that layer is the only one in use. The array keeps native layer precedence, including later border and inset overrides. If a wrapper copies the supplied style or its array cannot be resolved safely, ordinary styles still reach the chosen native leaf. The native View ref, props and children retain their place in the tree.

Rebuild the native host to use synchronized Accordion direction with prebuilt React Native 0.88.2. For paragraphs inside an active Accordion direction scope that request `onTextLayout`, the host lazily creates a text layout manager for each direction. The manager keeps the two sets of line measurements separate. A linked renderer with the measurement fix continues to use its own cache. Older hosts retain the ordinary update path for direction changes.

The scoped fix does not change the cache for unrelated native Text, independent writing-direction changes or text transforms. Without either View adaptation, a plain forwarding View can repaint its border on the following JavaScript update. The built-in slots, Box and Paper receive direction updates directly.

## Independent text decoration

The native host package includes `patches/react-native-0.88.2-text-rendering.patch` for independent underline and strike-through paint and correct text measurement after direction or case changes. The native source verifier accepts exact stock React Native 0.88.2 or one of the two bundled patch variants. The full patch already includes the measurement fix above. Select one patch for the peer version.

For pnpm, copy the bundled patch to `patches/react-native@0.88.2.patch` in the project, add the following entry to `pnpm-workspace.yaml`, and run `pnpm install` to update the lockfile.

```yaml
patchedDependencies:
  react-native@0.88.2: patches/react-native@0.88.2.patch
```

Build the iOS React Native core from source. For Expo, set `ios.buildReactNativeFromSource` in the `expo-build-properties` plugin. In a bare app, set `RCT_USE_PREBUILT_RNCORE=0` before installing pods. The host checks the linked renderer for independent paint support. Direction, writing direction and text transform participate in the measurement cache keys when the patched core is built from source. The earlier React Native 0.88.1 Release fixture on iPhone 18 Pro used stock decoration when linked with the prebuilt core, even with the patch installed.

For Android, select the installed React Native peer as a Gradle source composite so its Kotlin and C++ renderer build together. The patched renderer uses the existing native line spans. The earlier Expo SDK 58 arm64 Release fixture linked the capability with React Native 0.88.1. Mounted Android verification remains open. [React Native Android source build](https://reactnative.dev/contributing/how-to-build-from-source#update-your-project-to-build-from-source)

If the Hermes archive extracts into a nested directory, set `REACT_NATIVE_OVERRIDE_HERMES_DIR` to the pinned source directory that contains `CMakeLists.txt`. If Prefab interprets the pnpm patch hash as an option, use Gradle output paths without `=` for ReactAndroid and affected native modules. Keep those outputs outside Metro's application directory.

## Missing native components in Expo Go

If the catalog displays `UnimplementedView` for `AltrooMUIInteractiveView` or another `AltrooMUI...` component, check the running application. Expo Go does not contain this native library; JavaScript refreshes cannot add its native classes. Use a development build with `@altroo/mui-native-host` autolinked, and rebuild after native host upgrades. Do not hide the error behind stock View fallbacks, since that would remove the promised keyboard and interaction behavior.

## Native positioning observations

Host 0.0.4 adds a separate `onPortalObservation` event to the low-level Portal host. An `observationRevision` enables one native observation lease; `observedTag` selects its native anchor or zero for viewport/container-only tracking. The event includes both revision strings and the tag, window-space anchor/clipping/viewport/window rectangles, anchor availability and presentation readiness. An empty revision disables observation publication. Material's registration and stale-event handling are private; they are not additional public Portal props.

Clipping rectangles carry an explicit `present` flag and can have negative sizes after disjoint intersections. Consumers must check presentation and anchor availability, preserve those signed edges and use the revision lease to reject queued events. Native host 0.0.5 extends this transport with popup/arrow layout, actual containing-frame coordinates and explicit boundary padding boxes for [native Popper](popper.md). It requires rebuilding existing applications; 0.0.4 observation-only binaries cannot serve the new positioning protocol.

Geometry events coalesce on each platform so pending movement snapshots can be replaced by newer geometry. This is a queue safeguard, not a measured performance result. Container/eligibility invalidation renews the native observation revision, preventing pre-close snapshots from being accepted after reopening. Empty local clipping regions remain empty under rotation; affine bounds otherwise use axis-aligned rectangles, not exact rounded or rotated polygon intersections.

Android host 0.0.5-dev.1 keeps React's logical child operations in the view manager while exposing only actual physical children to Android. This corrects an accessibility traversal crash when a portal is open. Rebuild the Android application when upgrading from dev.0; a JavaScript refresh cannot replace that native implementation. The positioning protocol remains the 0.0.5 protocol.
