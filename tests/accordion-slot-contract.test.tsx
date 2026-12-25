// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
import { createRef, forwardRef, type ReactNode } from 'react';
import {
  Pressable,
  View,
  StyleSheet,
  type PressableProps,
  type ViewInstance,
  type ViewProps,
} from 'react-native';
import { cleanup, fireEvent, render, screen } from '@testing-library/react-native';
import { NativePressable } from '@altroo/mui-native-host';
import {
  Accordion,
  AccordionActions,
  AccordionDetails,
  AccordionSummary,
  Button,
  ButtonBase,
  ButtonGroup,
  ThemeProvider,
  Typography,
  Box,
  Paper,
  createTheme,
  styled,
  type NativeAccordionSlotProps,
  type AccordionSummaryRootSlotProps,
  type CollapseProps,
} from '@altroo/mui-native';
import { useNativeTextContext, type NativeTextScopeValue } from '@altroo/mui-native-system';
import reference from './fixtures/mui-accordion-9.5.0.json';
import { nativeButtonModality } from '../packages/material/src/nativeButtonModality';
import { activeNativeStyleRules } from '../packages/material/src/nativeStyleScope';

afterEach(cleanup);

test.each(reference.slotConstructorContracts)(
  'matches pinned $slot constructor and terminal forwarding: $mode',
  ({ slot, mode, calls: expectedCalls, forwarded: expectedForwarded }) => {
    let calls = 0;
    let forwarded: unknown = null;
    const Leaf = forwardRef<ViewInstance, { children?: ReactNode }>(function Leaf(props, ref) {
      return <View ref={ref}>{props.children}</View>;
    });
    Leaf.displayName = 'Leaf';
    const Custom = forwardRef<ViewInstance, NativeAccordionSlotProps>(function Custom(props, ref) {
      forwarded = {
        sxPresent: Object.hasOwn(props, 'sx'),
        sx: props.sx ?? null,
        ownerPresent: Object.hasOwn(props, 'ownerState'),
        ownerExpanded: props.ownerState?.expanded ?? null,
        asPresent: Object.hasOwn(props, 'as'),
        as: props.as?.displayName ?? null,
        classes: String(props.className)
          .split(/\s+/)
          .filter((name) => name.startsWith('Mui')),
      };
      return (
        <View ref={ref} style={props.style} testID="slot-host">
          {props.children}
        </View>
      );
    });
    const theme = createTheme({
      motion: { reducedMotion: 'always' },
      components: {
        MuiAccordion: {
          styleOverrides: {
            [slot]: (args: Record<string, unknown>) => {
              if (String(args.className).split(/\s+/).includes(`MuiAccordion-${slot}`)) calls++;
              return { paddingTop: '19px' };
            },
          },
        },
      },
    });
    const slotProps = {
      [slot]: {
        sx: { paddingBottom: 2 },
        ...(mode === 'as' ? { as: Custom } : {}),
        ...(mode === 'slot-component' ? { component: Leaf } : {}),
      },
    };
    render(
      <ThemeProvider theme={theme}>
        <Accordion
          defaultExpanded
          slots={mode.startsWith('slot') ? { [slot]: Custom } : {}}
          slotProps={slotProps}
        >
          <AccordionSummary>Summary</AccordionSummary>
          <View />
        </Accordion>
      </ThemeProvider>,
    );
    expect(calls).toBe(expectedCalls);
    expect(forwarded).toEqual(expectedForwarded);
    if (mode.startsWith('slot')) {
      // Replacing Region skips its own constructor, but the root's higher
      // specificity region selector still applies to the authored slot class.
      expect(StyleSheet.flatten(screen.getByTestId('slot-host').props.style)?.paddingTop).toBe(
        slot === 'region' ? 19 : undefined,
      );
    } else if (mode === 'as')
      expect(screen.getByTestId('slot-host')).toHaveStyle({ paddingTop: 19 });
  },
);

for (const slot of ['heading', 'region'] as const) {
  test(`${slot} receives actual ancestor selectors and native inline priority`, () => {
    const theme = createTheme({ motion: { reducedMotion: 'always' } });
    render(
      <ThemeProvider theme={theme}>
        <Box sx={{ [`& .MuiAccordion-${slot}`]: { paddingTop: '21px', color: '#123456' } }}>
          <Accordion
            expanded
            slotProps={{ [slot]: { testID: 'frame', style: { paddingBottom: 9 } } }}
          >
            <AccordionSummary>Summary</AccordionSummary>
            <Typography variant="inherit" testID="body">
              Body
            </Typography>
          </Accordion>
        </Box>
      </ThemeProvider>,
    );
    expect(screen.getByTestId('frame')).toHaveStyle({ paddingTop: 21, paddingBottom: 9 });
    if (slot === 'region') expect(screen.getByTestId('body')).toHaveStyle({ color: '#123456' });
  });
  for (const Base of [Box, Paper]) {
    test(`${slot} relative typography resolves once through a ${Base === Box ? 'Box' : 'Paper'} wrapper`, () => {
      const Wrapped = forwardRef<ViewInstance, NativeAccordionSlotProps>(function Wrapped(
        { component: _component, as: _as, ...props },
        ref,
      ) {
        return <Base {...props} ref={ref} />;
      });
      render(
        <ThemeProvider theme={createTheme({ motion: { reducedMotion: 'always' } })}>
          <Box sx={{ fontSize: 10 }}>
            <Accordion
              expanded
              slotProps={{ [slot]: { as: Wrapped, sx: { fontSize: '2em', lineHeight: 1.5 } } }}
            >
              <AccordionSummary>
                <Typography variant="inherit" testID="summary">
                  Summary
                </Typography>
              </AccordionSummary>
              <Typography variant="inherit" testID="body">
                Body
              </Typography>
            </Accordion>
          </Box>
        </ThemeProvider>,
      );
      expect(screen.getByTestId(slot === 'heading' ? 'summary' : 'body')).toHaveStyle({
        fontSize: 20,
        lineHeight: 30,
      });
    });
  }
}

test.each(reference.slotReadContracts)(
  'matches original $slot getter order and selected values without replay',
  ({ slot, trace: expectedTrace, forwarded: expectedForwarded }) => {
    const trace: string[] = [];
    const counts: Record<string, number> = {};
    let forwarded: unknown;
    const Leaf = forwardRef<ViewInstance, NativeAccordionSlotProps>(function Leaf(props, ref) {
      return <View ref={ref}>{props.children}</View>;
    });
    Leaf.displayName = 'Leaf';
    const Slot = forwardRef<ViewInstance, NativeAccordionSlotProps>(function Slot(props, ref) {
      forwarded = {
        className: props.className,
        sx: props.sx,
        component: props.component?.displayName ?? null,
        as: props.as?.displayName ?? null,
        extra: Reflect.get(props.ownerState ?? {}, 'extra') ?? null,
        paddingTop: StyleSheet.flatten(props.style)?.paddingTop ?? null,
      };
      return <View ref={ref}>{props.children}</View>;
    });
    const authored = {};
    for (const key of ['sx', 'component', 'ownerState', 'className', 'style', 'ref'])
      Object.defineProperty(authored, key, {
        enumerable: true,
        get() {
          const count = (counts[key] = (counts[key] ?? 0) + 1);
          trace.push(key + ':' + count);
          if (['sx', 'component', 'ownerState'].includes(key) && count > 1)
            throw Error('Unexpected accessor replay: ' + key);
          return {
            sx: { opacity: 0.8 },
            component: Leaf,
            ownerState: { extra: 'kept' },
            className: 'slot-class-' + count,
            style: { paddingTop: count },
            ref: null,
          }[key];
        },
      });
    render(
      <Accordion slots={{ [slot]: Slot }} slotProps={{ [slot]: authored }}>
        <View />
        <View />
      </Accordion>,
    );
    expect(trace).toEqual(expectedTrace);
    expect(forwarded).toEqual(expectedForwarded);
  },
);

test.each([undefined, { paddingTop: 13 }])(
  'root region override specificity stays above region sx and below native inline: %s',
  (style) => {
    const theme = createTheme({
      motion: { reducedMotion: 'always' },
      components: {
        MuiAccordion: {
          styleOverrides: {
            region: (args) => ({
              paddingTop: String(args.className).split(/\s+/).includes('MuiAccordion-root')
                ? '17px'
                : '9px',
            }),
          },
        },
      },
    });
    render(
      <ThemeProvider theme={theme}>
        <Accordion
          expanded
          slotProps={{ region: { testID: 'projected-region', sx: { paddingTop: '5px' }, style } }}
        >
          <AccordionSummary>Summary</AccordionSummary>
          <View />
        </Accordion>
      </ThemeProvider>,
    );
    expect(screen.getByTestId('projected-region')).toHaveStyle({ paddingTop: style ? 13 : 17 });
  },
);

test.each(['ltr', 'rtl'] as const)(
  'Summary content resets inherited centered text to start in %s',
  (direction) => {
    let inherited: NativeTextScopeValue | undefined;
    function Content() {
      inherited = useNativeTextContext();
      return (
        <Typography variant="inherit" testID="aligned-summary">
          Summary
        </Typography>
      );
    }
    render(
      <ThemeProvider theme={createTheme({ direction, motion: { reducedMotion: 'always' } })}>
        <Box sx={{ direction, textAlign: 'center' }}>
          <Accordion>
            <AccordionSummary>
              <Content />
            </AccordionSummary>
            <View />
          </Accordion>
        </Box>
      </ThemeProvider>,
    );
    // RN mirrors emitted left/right in RTL paragraphs. The shared text
    // foundation encodes CSS start as native left with the actual direction.
    expect(inherited).toMatchObject({
      direction,
      textAlign: 'start',
      style: { textAlign: direction === 'rtl' ? 'right' : 'left' },
    });
    expect(screen.getByTestId('aligned-summary')).toHaveStyle({ textAlign: 'left' });
  },
);

for (const slot of ['heading', 'region'] as const) {
  test.each(['as', 'component'] as const)(
    `${slot} forwards classes to a custom %s terminal`,
    (prop) => {
      let classes: unknown;
      const Terminal = forwardRef<ViewInstance, NativeAccordionSlotProps>(
        function Terminal(props, ref) {
          classes = Reflect.get(props, 'classes');
          return <View ref={ref}>{props.children}</View>;
        },
      );
      const supplied = { root: 'authored-terminal-root' };
      render(
        <Accordion slotProps={{ [slot]: { [prop]: Terminal, classes: supplied } }}>
          <AccordionSummary>Summary</AccordionSummary>
          <View />
        </Accordion>,
      );
      expect(classes).toBe(supplied);
    },
  );
}

test.each(
  (['heading', 'region', 'content', 'expandIconWrapper'] as const).flatMap((slot) =>
    (['as', 'component'] as const).map((prop) => [slot, prop] as const),
  ),
)('%s uses a styled native View for the %s div alias', (slot, prop) => {
  const isPanelSlot = slot === 'heading' || slot === 'region';
  const slotProps = {
    [slot]: { [prop]: 'div', id: 'aliased-slot-id', testID: 'aliased-slot', sx: { opacity: 0.66 } },
  };
  const theme = createTheme({
    motion: { reducedMotion: 'always' },
    components: {
      MuiAccordion: { styleOverrides: { [slot]: { paddingLeft: 9 } } },
      MuiAccordionSummary: { styleOverrides: { [slot]: { paddingLeft: 9 } } },
    },
  });
  render(
    <ThemeProvider theme={theme}>
      <Accordion defaultExpanded slotProps={isPanelSlot ? slotProps : undefined}>
        <AccordionSummary
          expandIcon={slot === 'expandIconWrapper' ? 'Expand' : undefined}
          slotProps={isPanelSlot ? undefined : slotProps}
        >
          Summary
        </AccordionSummary>
        <View />
      </Accordion>
    </ThemeProvider>,
  );
  const host = screen.getByTestId('aliased-slot');
  expect(host.type).toBe('View');
  expect(host.props.nativeID).toBe('aliased-slot-id');
  expect(host).toHaveStyle({ opacity: 0.66, paddingLeft: 9 });
});

test.each(['as', 'component'] as const)(
  'replacement slots receive the native View for the %s div alias',
  (prop) => {
    const Replacement = forwardRef<
      ViewInstance,
      Pick<NativeAccordionSlotProps, 'as' | 'children' | 'style' | 'testID'>
    >(function Replacement({ as: Terminal, children, style, testID }, ref) {
      expect(Terminal).toBe(View);
      if (!Terminal) throw new Error('Expected a configured native terminal');
      return (
        <Terminal ref={ref} style={style} testID={testID}>
          {children}
        </Terminal>
      );
    });
    render(
      <Accordion
        defaultExpanded
        slots={{ heading: Replacement, region: Replacement }}
        slotProps={{
          heading: { [prop]: 'div', testID: 'replacement-heading', style: { marginLeft: 10 } },
          region: { [prop]: 'div', testID: 'replacement-region' },
        }}
      >
        <AccordionSummary
          expandIcon="Expand"
          slots={{ content: Replacement, expandIconWrapper: Replacement }}
          slotProps={{
            content: { [prop]: 'div', testID: 'replacement-content' },
            expandIconWrapper: { [prop]: 'div', testID: 'replacement-icon' },
          }}
        >
          Summary
        </AccordionSummary>
        <View />
      </Accordion>,
    );

    expect(screen.getByTestId('replacement-heading')).toHaveStyle({ marginLeft: 10 });
    expect(screen.getByTestId('replacement-region').type).toBe('View');
    expect(screen.getByTestId('replacement-content')).toHaveTextContent('Summary');
    expect(screen.getByTestId('replacement-icon')).toHaveTextContent('Expand');
  },
);

test.each(['heading', 'region', 'content', 'expandIconWrapper'] as const)(
  'the div replacement for %s keeps inline style and the outer cascade',
  (slot) => {
    const panelSlot = slot === 'heading' || slot === 'region';
    const name = panelSlot ? 'MuiAccordion' : 'MuiAccordionSummary';
    const terminal = jest.fn(() => <View />);
    const theme = createTheme({
      motion: { reducedMotion: 'always' },
      components: { [name]: { styleOverrides: { [slot]: { paddingLeft: 127 } } } },
    });
    const replacement = {
      slots: { [slot]: 'div' },
      slotProps: {
        [slot]: {
          id: 'div-replacement-id',
          testID: 'div-replacement',
          component: terminal,
          style: { paddingRight: 13 },
        },
      },
    };
    render(
      <ThemeProvider theme={theme}>
        <Accordion defaultExpanded {...(panelSlot ? replacement : {})}>
          <AccordionSummary expandIcon="Expand" {...(panelSlot ? {} : replacement)}>
            Summary
          </AccordionSummary>
          <View />
        </Accordion>
      </ThemeProvider>,
    );

    const view = screen.getByTestId('div-replacement');
    expect(terminal).not.toHaveBeenCalled();
    expect(view.type).toBe('View');
    expect(view.props.nativeID).toBe('div-replacement-id');
    expect(view).toHaveStyle({ paddingRight: 13 });
    // The panel root emits this selector independently of its region constructor.
    if (slot === 'region') expect(view).toHaveStyle({ paddingLeft: 127 });
    else expect(view).not.toHaveStyle({ paddingLeft: 127 });
  },
);

test('div root replacements retain native styles and activate without named constructors', () => {
  const terminal = jest.fn(() => <View />);
  const calls: string[] = [];
  const panelStyle = jest.fn(() => ({ paddingTop: 129 }));
  const summaryStyle = jest.fn(() => ({ minHeight: 139 }));
  const baseStyle = jest.fn(() => ({ paddingTop: 149 }));
  const theme = createTheme({
    motion: { reducedMotion: 'always' },
    components: {
      MuiAccordion: { styleOverrides: { root: panelStyle } },
      MuiAccordionSummary: { styleOverrides: { root: summaryStyle } },
      MuiButtonBase: { styleOverrides: { root: baseStyle } },
    },
  });

  function scene(disabled = false) {
    return (
      <ThemeProvider theme={theme}>
        <Accordion
          disabled={disabled}
          elevation={8}
          slots={{ root: 'div' }}
          slotProps={{
            root: {
              component: terminal,
              as: terminal,
              id: 'replacement-panel',
              testID: 'div-panel',
              style: { paddingTop: 7 },
            },
          }}
          onChange={(_, expanded) => calls.push(String(expanded))}
        >
          <AccordionSummary
            slots={{ root: 'div' }}
            slotProps={{
              root: {
                component: terminal,
                as: terminal,
                id: 'replacement-summary',
                testID: 'div-summary',
                onClick: () => calls.push('slot'),
                style: ({ pressed }) => ({ minHeight: 39, opacity: pressed ? 0.55 : 1 }),
              },
            }}
            onClick={() => calls.push('summary')}
          >
            Summary
          </AccordionSummary>
          <View />
        </Accordion>
      </ThemeProvider>
    );
  }

  const tree = render(scene());
  const panel = screen.getByTestId('div-panel');
  const summary = screen.getByTestId('div-summary');
  expect(panel.type).toBe('View');
  expect(tree.UNSAFE_getByType(NativePressable)).toBeTruthy();
  expect(panel.props.nativeID).toBe('replacement-panel');
  expect(summary.props.nativeID).toBe('replacement-summary');
  expect(panel.props).not.toHaveProperty('elevation');
  expect(panel).toHaveStyle({ paddingTop: 7 });
  expect(summary).toHaveStyle({ minHeight: 39, opacity: 1 });
  expect(summary).toBeCollapsed();
  expect(summary.props.nativeFocusable).toBe(false);
  expect(summary.props.nativeTabIndex).toBe(-1);
  fireEvent(summary, 'pressIn', { nativeEvent: {} });
  expect(summary).toHaveStyle({ opacity: 0.55 });
  fireEvent(summary, 'pressOut', { nativeEvent: {} });
  fireEvent.press(summary, { nativeEvent: {} });
  expect(calls).toEqual(['slot', 'true', 'summary']);
  expect(summary).toBeExpanded();
  expect(terminal).not.toHaveBeenCalled();
  expect(panel).not.toHaveStyle({ paddingTop: 129 });
  expect(summary).not.toHaveStyle({ minHeight: 139 });
  expect(baseStyle).not.toHaveBeenCalled();

  tree.rerender(scene(true));
  fireEvent.press(screen.getByTestId('div-summary'), { nativeEvent: {} });
  expect(calls).toHaveLength(3);
  expect(screen.getByTestId('div-summary')).toBeDisabled();
  expect(screen.getByTestId('div-summary').props.nativeFocusable).toBe(false);
});

test.each([
  { disabled: false, focusableWhenDisabled: false, focusable: true, tabIndex: 0 },
  { disabled: true, focusableWhenDisabled: false, focusable: false, tabIndex: -1 },
  { disabled: true, focusableWhenDisabled: true, focusable: true, tabIndex: 0 },
])(
  'direct div Summary uses explicit tabIndex with $disabled / $focusableWhenDisabled',
  (fixture) => {
    render(
      <Accordion disabled={fixture.disabled}>
        <AccordionSummary
          slots={{ root: 'div' }}
          slotProps={{
            root: {
              testID: 'focus-replacement',
              tabIndex: 0,
              focusableWhenDisabled: fixture.focusableWhenDisabled,
            },
          }}
        >
          Summary
        </AccordionSummary>
      </Accordion>,
    );
    const host = screen.getByTestId('focus-replacement');
    expect(host.props.nativeFocusable).toBe(fixture.focusable);
    expect(host.props.nativeTabIndex).toBe(fixture.tabIndex);
  },
);

test.each(reference.transitionClassContracts)(
  'Transition preserves original conditional class merge: $kind',
  ({ kind, reads: expectedReads, observed: expected }) => {
    let reads = 0;
    let observed: unknown;
    const Transition = (props: { className?: string; children?: ReactNode }) => {
      observed = { present: Object.hasOwn(props, 'className'), value: props.className ?? null };
      return <View>{props.children}</View>;
    };
    const slot = {};
    if (kind !== 'absent')
      Object.defineProperty(slot, 'className', {
        enumerable: true,
        get() {
          reads++;
          if (kind === 'explicit-undefined') return undefined;
          return reads === 1 ? (kind === 'empty-first' ? '' : undefined) : 'selected';
        },
      });
    render(
      <Accordion slots={{ transition: Transition }} slotProps={{ transition: slot }}>
        <View />
        <View />
      </Accordion>,
    );
    expect(reads).toBe(expectedReads);
    expect(observed).toEqual(expected);
  },
);

test.each(reference.transitionTerminalContracts)(
  'matches pinned Accordion transition terminal selection: $kind',
  ({ kind, forwarded, collapseTerminal }) => {
    const Preferred = forwardRef<ViewInstance, ViewProps>((props, ref) => (
      <View {...props} ref={ref} testID="preferred-terminal" />
    ));
    const Other = forwardRef<ViewInstance, ViewProps>((props, ref) => (
      <View {...props} ref={ref} testID="other-terminal" />
    ));
    const slotOptions: Record<string, CollapseProps> = {
      'component-over-as': { component: Preferred, as: Other },
      'authored-as': { as: Preferred },
      'undefined-component': { component: undefined },
      'undefined-as': { as: undefined },
    };
    const slot = slotOptions[kind];
    let observed: unknown;
    const Transition = (props: CollapseProps) => {
      observed = {
        componentPresent: Object.hasOwn(props, 'component'),
        asPresent: Object.hasOwn(props, 'as'),
        selected: props.as === Preferred ? 'preferred' : props.as === Other ? 'other' : null,
      };
      return <View>{props.children}</View>;
    };
    const custom = render(
      <Accordion
        defaultExpanded
        slots={{ transition: Transition }}
        slotProps={{ transition: slot }}
      >
        <AccordionSummary>Summary</AccordionSummary>
        <View testID="transition-body" />
      </Accordion>,
    );
    expect(observed).toEqual(forwarded);
    expect(screen.getByTestId('transition-body')).toBeTruthy();
    custom.unmount();

    render(
      <Accordion
        defaultExpanded
        slotProps={{ transition: { slotProps: { root: { component: Other } }, ...slot } }}
      >
        <AccordionSummary>Summary</AccordionSummary>
        <View testID="transition-body" />
      </Accordion>,
    );
    expect(Boolean(screen.queryByTestId('preferred-terminal'))).toBe(
      collapseTerminal === 'preferred',
    );
    expect(Boolean(screen.queryByTestId('other-terminal'))).toBe(collapseTerminal === 'other');
    expect(screen.getByTestId('transition-body')).toBeTruthy();
  },
);

test.each(reference.refOrderContracts)(
  '$family composes slot refs before the outer ref on attach and cleanup',
  ({ family, trace: expected }) => {
    const trace: string[] = [];
    const slot = createRef<ViewInstance>();
    const outer = (node: ViewInstance | null) => {
      if (!node) {
        trace.push('outer-null:' + (slot.current === null));
        return;
      }
      trace.push('outer-attach:' + (slot.current === node));
      return () => {
        trace.push('outer-cleanup:' + (slot.current === null));
      };
    };
    const Root = forwardRef<ViewInstance, { children?: ReactNode }>(function Root(props, ref) {
      return <View ref={ref}>{props.children}</View>;
    });
    const Component = family === 'Accordion' ? Accordion : AccordionSummary;
    const tree = render(
      <Component ref={outer} slots={{ root: Root }} slotProps={{ root: { ref: slot } }}>
        <View />
        <View />
      </Component>,
    );
    tree.unmount();
    expect(trace).toEqual(expected);
  },
);

test.each(reference.styleValueReadContracts)(
  '$slot style declarations retain original single-read semantics',
  ({ slot, reads: expectedReads, selected: expected }) => {
    let reads = 0;
    let selected: unknown;
    const style = Object.defineProperty({}, 'paddingTop', {
      enumerable: true,
      get() {
        reads++;
        if (reads > 1) throw Error('Native declaration accessor replayed');
        return 17;
      },
    });
    const Slot = forwardRef<ViewInstance, NativeAccordionSlotProps>(function Slot(props, ref) {
      selected = StyleSheet.flatten(props.style)?.paddingTop;
      return <View ref={ref}>{props.children}</View>;
    });
    render(
      <Accordion slots={{ [slot]: Slot }} slotProps={{ [slot]: { style } }}>
        <View />
        <View />
      </Accordion>,
    );
    expect(reads).toBe(expectedReads);
    expect(selected).toBe(expected);
  },
);

test('a replaced Summary root owns raw sx and does not execute the old root constructor', () => {
  const rootCalls: unknown[] = [];
  const sx = { minHeight: '71px' };
  const slotSx = { minHeight: '73px' };
  let received: unknown;
  const Custom = forwardRef<
    ViewInstance,
    import('@altroo/mui-native').AccordionSummaryRootSlotProps
  >(function Custom({ ownerState: _ownerState, sx, ...props }, ref) {
    received = sx;
    return <ButtonBase {...props} sx={sx} ref={ref} />;
  });
  const selected = createTheme({
    motion: { reducedMotion: 'always' },
    components: {
      MuiAccordionSummary: {
        styleOverrides: {
          root: (args: Record<string, unknown>) => {
            if (String(args.className).split(/\s+/).includes('MuiAccordionSummary-root'))
              rootCalls.push(args);
            return { minHeight: 91 };
          },
        },
      },
    },
  });
  const tree = render(
    <ThemeProvider theme={selected}>
      <AccordionSummary
        slots={{ root: Custom }}
        sx={sx}
        slotProps={{ root: { sx: slotSx } }}
        testID="replacement"
      >
        Summary
      </AccordionSummary>
    </ThemeProvider>,
  );
  expect(received).toBe(slotSx);
  expect(rootCalls).toEqual([]);
  expect(tree.getByTestId('replacement')).toHaveStyle({ minHeight: 73 });
});

test('an explicit ButtonBase Summary slot replaces the named constructor', () => {
  const tree = render(
    <ThemeProvider theme={createTheme({ motion: { reducedMotion: 'always' } })}>
      <AccordionSummary
        slots={{ root: ButtonBase }}
        sx={{ minHeight: '79px' }}
        testID="replacement"
      >
        Summary
      </AccordionSummary>
    </ThemeProvider>,
  );
  expect(tree.getByTestId('replacement')).toHaveStyle({ minHeight: 79 });
  const style = StyleSheet.flatten(tree.getByTestId('replacement').props.style);
  expect(style.paddingLeft ?? style.padding).toBe(0);
});

test.each([
  ['MuiAccordionDetails', AccordionDetails],
  ['MuiAccordionActions', AccordionActions],
] as const)('%s keeps the styled constructor and ref when forwarding as', (name, Component) => {
  const ref = createRef<ViewInstance>();
  const Root = forwardRef<ViewInstance, ViewProps & { className?: string | undefined }>(
    function Forwarded({ className: _className, ...native }, forwarded) {
      return <View {...native} ref={forwarded} />;
    },
  );
  const provider = createTheme({
    spacing: 6,
    components: { [name]: { defaultProps: { className: 'provider-default' } } },
  });
  const styledTheme = (spacing: number) =>
    createTheme({
      spacing,
      components: {
        [name]: {
          defaultProps: { className: 'local-default' },
          styleOverrides: { root: ({ theme }) => ({ minHeight: theme.spacing(3) }) },
        },
      },
    });
  const onTouchEnd = jest.fn();
  const scene = (spacing: number) => (
    <ThemeProvider theme={provider}>
      <Component
        as={Root}
        theme={styledTheme(spacing)}
        ref={ref}
        sx={{ marginTop: 2, opacity: 0.9 }}
        style={{ opacity: 0.7 }}
        onTouchEnd={onTouchEnd}
        testID="forwarded-wrapper"
      >
        <View testID="retained-child" />
      </Component>
    </ThemeProvider>
  );
  const tree = render(scene(10));
  const originalRef = ref.current;
  expect(originalRef).not.toBeNull();
  const root = tree.UNSAFE_getByType(Root);
  expect(root.props.className).toContain(`${name}-root`);
  expect(root.props.className).toContain('provider-default');
  expect(root.props.className).not.toContain('local-default');
  for (const prop of ['as', 'component', 'theme', 'ownerState', 'sx', 'classes']) {
    expect(root.props).not.toHaveProperty(prop);
  }
  expect(root.props.onTouchEnd).toBe(onTouchEnd);
  expect(tree.getByTestId('forwarded-wrapper')).toHaveStyle({
    marginTop: 20,
    minHeight: 30,
    opacity: 0.7,
  });
  const child = tree.getByTestId('retained-child');
  tree.rerender(scene(14));
  expect(ref.current).toBe(originalRef);
  expect(tree.getByTestId('retained-child')).toBe(child);
  expect(tree.getByTestId('forwarded-wrapper')).toHaveStyle({
    marginTop: 28,
    minHeight: 42,
    opacity: 0.7,
  });
  tree.unmount();
  expect(ref.current).toBeNull();
});

test('styled Details maps the div alias to its native terminal', () => {
  const Styled = styled(AccordionDetails)({ paddingTop: '7px' });
  const ref = createRef<ViewInstance>();
  const tree = render(<Styled as="div" ref={ref} testID="styled-details-div" />);
  const alias = tree.getByTestId('styled-details-div');
  expect(ref.current).not.toBeNull();
  expect(alias).toHaveStyle({ paddingTop: 7 });
  expect(StyleSheet.flatten(alias.props.style).paddingLeft).toBeUndefined();
});

function summaryFixtureTheme(
  className: string,
  minHeight: number,
  active: string,
  paddingTop: number,
) {
  return createTheme({
    motion: { reducedMotion: 'always' },
    palette: { action: { active } },
    components: {
      MuiAccordionSummary: {
        defaultProps: { className },
        styleOverrides: { root: { minHeight }, content: { paddingTop } },
      },
    },
  });
}

test('Summary follows pinned root, content, and icon theme precedence on a retained terminal', () => {
  const provider = summaryFixtureTheme('provider-summary', 55, '#6a1b9a', 5);
  const direct = summaryFixtureTheme('local-summary', 67, '#b71c1c', 7);
  const slot = summaryFixtureTheme('slot-summary', 81, '#1b5e20', 9);
  const ref = createRef<ViewInstance>();
  const Terminal = forwardRef<ViewInstance, PressableProps & { className?: string | undefined }>(
    ({ className: _name, ...native }, forwarded) => <Pressable {...native} ref={forwarded} />,
  );
  const scenarios = [
    { rootHeight: 55, contentPadding: 5, iconColor: '#6a1b9a' },
    { props: { theme: direct }, rootHeight: 67, contentPadding: 5, iconColor: '#6a1b9a' },
    {
      props: { theme: direct, slotProps: { root: { theme: slot } } },
      rootHeight: 81,
      contentPadding: 5,
      iconColor: '#6a1b9a',
    },
    {
      props: { theme: direct, slotProps: { root: { theme: undefined } } },
      rootHeight: 55,
      contentPadding: 5,
      iconColor: '#6a1b9a',
    },
    {
      props: {
        theme: direct,
        slotProps: { content: { theme: slot }, expandIconWrapper: { theme: slot } },
      },
      rootHeight: 67,
      contentPadding: 9,
      iconColor: '#1b5e20',
    },
  ];
  const scene = ({ props }: (typeof scenarios)[number]) => (
    <ThemeProvider theme={provider}>
      <AccordionSummary
        {...props}
        ref={ref}
        component={Terminal}
        testID="summary-themed-root"
        slotProps={{
          ...props?.slotProps,
          content: { ...props?.slotProps?.content, testID: 'summary-themed-content' },
        }}
        expandIcon={
          <Typography variant="inherit" testID="summary-themed-icon">
            Arrow
          </Typography>
        }
      >
        Summary
      </AccordionSummary>
    </ThemeProvider>
  );
  const tree = render(scene(scenarios[0]));
  const mounted = ref.current;
  expect(mounted).not.toBeNull();
  for (const scenario of scenarios) {
    tree.rerender(scene(scenario));
    expect(ref.current).toBe(mounted);
    expect(tree.getByTestId('summary-themed-root')).toHaveStyle({ minHeight: scenario.rootHeight });
    expect(tree.getByTestId('summary-themed-content')).toHaveStyle({
      paddingTop: scenario.contentPadding,
    });
    expect(tree.getByTestId('summary-themed-icon')).toHaveStyle({ color: scenario.iconColor });
    const terminal = tree.UNSAFE_getByType(Terminal).props;
    expect(String(terminal.className).split(/\s+/)).toContain('provider-summary');
    expect(String(terminal.className)).not.toMatch(/local-summary|slot-summary/);
    expect(Object.hasOwn(terminal, 'theme')).toBe(false);
  }
});

test('a replacement Summary root receives its authored theme and keeps its own styled contract', () => {
  const provider = summaryFixtureTheme('provider-summary', 55, '#6a1b9a', 5);
  const direct = summaryFixtureTheme('local-summary', 67, '#b71c1c', 7);
  const slot = summaryFixtureTheme('slot-summary', 81, '#1b5e20', 9);
  const Root = forwardRef<ViewInstance, { children?: ReactNode; theme?: typeof slot | undefined }>(
    ({ children }, ref) => (
      <View testID="summary-replacement" ref={ref}>
        {children}
      </View>
    ),
  );
  const { UNSAFE_getByType, getByTestId } = render(
    <ThemeProvider theme={provider}>
      <AccordionSummary theme={direct} slots={{ root: Root }} slotProps={{ root: { theme: slot } }}>
        Summary
      </AccordionSummary>
    </ThemeProvider>,
  );
  expect(UNSAFE_getByType(Root).props.theme).toBe(slot);
  expect(
    StyleSheet.flatten(getByTestId('summary-replacement').props.style)?.minHeight,
  ).toBeUndefined();
});

test.each(['as', 'slot-as', 'component', 'cleared-as'] as const)(
  'Summary retains named styles and the correct constructor for %s',
  (route) => {
    const Terminal = forwardRef<ViewInstance, PressableProps & { className?: string | undefined }>(
      ({ className: _className, ...native }, ref) => <Pressable {...native} ref={ref} />,
    );
    const Ignored = forwardRef<ViewInstance, PressableProps>((props, ref) => (
      <Pressable {...props} ref={ref} />
    ));
    const base = jest.fn(() => ({ paddingTop: '17px' }));
    const theme = createTheme({
      motion: { reducedMotion: 'always' },
      components: {
        MuiButtonBase: { styleOverrides: { root: base } },
        MuiAccordionSummary: { styleOverrides: { root: { minHeight: 77 } } },
      },
    });
    const calls: string[] = [];
    const ref = createRef<ViewInstance>(),
      slotRef = createRef<ViewInstance>();
    const as = route === 'as' ? Terminal : route === 'component' ? undefined : Ignored;
    const component = route === 'as' || route === 'slot-as' ? Ignored : Terminal;
    const slotAs =
      route === 'slot-as' ? { as: Terminal } : route === 'cleared-as' ? { as: undefined } : {};
    const scene = (disabled: boolean) => (
      <ThemeProvider theme={theme}>
        <Accordion disabled={disabled} onChange={(_, expanded) => calls.push(String(expanded))}>
          <AccordionSummary
            as={as}
            component={component}
            ref={ref}
            testID="summary-terminal-route"
            style={{ paddingLeft: 8 }}
            sx={{
              '&:active': { opacity: 0.52 },
              '&:active .terminal-child': { backgroundColor: '#c62828' },
            }}
            slotProps={{ root: { ...slotAs, ref: slotRef, onClick: () => calls.push('slot') } }}
            onClick={() => calls.push('summary')}
          >
            <Box className="terminal-child" testID="active-descendant">
              Summary
            </Box>
          </AccordionSummary>
          <AccordionDetails>Body</AccordionDetails>
        </Accordion>
      </ThemeProvider>
    );
    const tree = render(scene(false));
    const view = tree.getByTestId('summary-terminal-route');
    const retained = ref.current;
    expect(retained).not.toBeNull();
    expect(slotRef.current).toBe(retained);
    expect(tree.UNSAFE_queryByType(Ignored)).toBeNull();
    const throughButtonBase = route === 'component' || route === 'cleared-as';
    const terminal = tree.UNSAFE_getByType(Terminal).props;
    const tokens = String(terminal.className).split(/\s+/);
    expect(tokens).toContain('MuiAccordionSummary-root');
    expect(tokens.includes('MuiButtonBase-root')).toBe(throughButtonBase);
    expect(base.mock.calls.length > 0).toBe(throughButtonBase);
    expect(Object.hasOwn(terminal, 'ownerState')).toBe(false);
    expect(view).toHaveStyle({ minHeight: 77, paddingLeft: 8 });
    if (!throughButtonBase) {
      fireEvent(view, 'pressIn', { nativeEvent: {} });
      expect(view).toHaveStyle({ opacity: 0.52 });
      expect(tree.getByTestId('active-descendant')).toHaveStyle({ backgroundColor: '#c62828' });
      fireEvent(view, 'pressOut', { nativeEvent: {} });
      expect(
        StyleSheet.flatten(tree.getByTestId('active-descendant').props.style)?.backgroundColor,
      ).toBeUndefined();
    }
    fireEvent.press(view, { nativeEvent: {} });
    expect(calls).toEqual(['slot', 'true', 'summary']);
    expect(ref.current).toBe(retained);
    tree.rerender(scene(true));
    fireEvent.press(view, { nativeEvent: {} });
    expect(calls).toHaveLength(3);
  },
);

test('Summary forwards as to a replacement slot and supports the native div alias', () => {
  const Selected = forwardRef<ViewInstance, PressableProps>((props, ref) => (
    <Pressable {...props} ref={ref} />
  ));
  const Replacement = forwardRef<ViewInstance, AccordionSummaryRootSlotProps>(
    ({ children }, ref) => <View ref={ref}>{children}</View>,
  );
  const onClick = jest.fn();
  const tree = render(
    <AccordionSummary as={Selected} slots={{ root: Replacement }}>
      Summary
    </AccordionSummary>,
  );
  expect(tree.UNSAFE_getByType(Replacement).props.as).toBe(Selected);
  expect(tree.UNSAFE_queryByType(Selected)).toBeNull();
  tree.rerender(
    <AccordionSummary as="div" testID="alias" onClick={onClick}>
      Summary
    </AccordionSummary>,
  );
  fireEvent.press(tree.getByTestId('alias'), { nativeEvent: {} });
  expect(onClick).toHaveBeenCalledTimes(1);
});

test.each(['styled', 'forwarded'] as const)(
  'a %s Summary terminal uses one host scope and keeps its retained CSS cascade',
  (route) => {
    const StyledBox = styled(Box)({ '&&': { paddingTop: '9px' } });
    const ForwardedBox = forwardRef<ViewInstance, ViewProps & { className?: string | undefined }>(
      (props, ref) => <StyledBox {...props} ref={ref} />,
    );
    const { getByTestId } = render(
      <AccordionSummary
        as={route === 'styled' ? StyledBox : ForwardedBox}
        testID="same-host-summary"
        sx={{
          paddingTop: '17px',
          '& .MuiBox-root': { backgroundColor: '#ff0000' },
          '& .MuiAccordionSummary-root .MuiBox-root': { backgroundColor: '#0000ff' },
        }}
      >
        <Box testID="actual-summary-descendant" />
      </AccordionSummary>,
    );
    const host = getByTestId('same-host-summary');
    expect(StyleSheet.flatten(host.props.style).backgroundColor).toBeUndefined();
    expect(host).toHaveStyle({ paddingTop: 9 });
    expect(getByTestId('actual-summary-descendant')).toHaveStyle({ backgroundColor: '#ff0000' });
  },
);

test('a retained Summary terminal clears focus-visible state through suppression and disabling', () => {
  const Terminal = forwardRef<ViewInstance, PressableProps>((props, ref) => (
    <Pressable {...props} ref={ref} />
  ));
  const scene = (disabled = false, suppressFocusVisible = false) => (
    <AccordionSummary
      as={Terminal}
      testID="terminal-focus"
      disabled={disabled}
      suppressFocusVisible={suppressFocusVisible}
      sx={{ '&.Mui-focusVisible': { opacity: 0.3 } }}
    >
      Body
    </AccordionSummary>
  );
  const tree = render(scene());
  const focus = () => {
    nativeButtonModality.keyboard();
    fireEvent(tree.getByTestId('terminal-focus'), 'focus', { nativeEvent: {} });
    expect(tree.getByTestId('terminal-focus')).toHaveStyle({ opacity: 0.3 });
  };
  nativeButtonModality.keyboard();
  fireEvent(tree.getByTestId('terminal-focus'), 'touchStart', { nativeEvent: {} });
  fireEvent(tree.getByTestId('terminal-focus'), 'focus', { nativeEvent: {} });
  expect(
    StyleSheet.flatten(tree.getByTestId('terminal-focus').props.style).opacity,
  ).toBeUndefined();
  focus();
  tree.rerender(scene(false, true));
  expect(
    StyleSheet.flatten(tree.getByTestId('terminal-focus').props.style).opacity,
  ).toBeUndefined();
  tree.rerender(scene());
  expect(
    StyleSheet.flatten(tree.getByTestId('terminal-focus').props.style).opacity,
  ).toBeUndefined();
  focus();
  tree.rerender(scene(true));
  tree.rerender(scene());
  expect(
    StyleSheet.flatten(tree.getByTestId('terminal-focus').props.style).opacity,
  ).toBeUndefined();
});

test('Summary matches physical descendants introduced by an opaque terminal', () => {
  const Terminal = forwardRef<
    ViewInstance,
    Omit<PressableProps, 'children'> & { children?: ReactNode }
  >(({ children, ...other }, ref) => (
    <Pressable {...other} ref={ref}>
      <Box className="inside" testID="terminal-inner">
        {children}
      </Box>
      <Box className="sibling" testID="terminal-sibling" />
    </Pressable>
  ));
  const { getByTestId } = render(
    <AccordionSummary
      as={Terminal}
      sx={{
        '& .inside .leaf': { backgroundColor: '#ff0000' },
        '& .sibling': { opacity: 0.5 },
      }}
    >
      <Box className="leaf" testID="terminal-leaf" />
    </AccordionSummary>,
  );
  expect(getByTestId('terminal-leaf')).toHaveStyle({ backgroundColor: '#ff0000' });
  expect(getByTestId('terminal-sibling')).toHaveStyle({ opacity: 0.5 });
});

test.each(['MuiButton-root', 'MuiButtonGroup-root'] as const)(
  'a forwarded %s terminal does not match its own descendant rule',
  (className) => {
    const Terminal = forwardRef<
      ViewInstance,
      Pick<ViewProps, 'children' | 'style' | 'testID'> & { className?: string | undefined }
    >((props, ref) =>
      className === 'MuiButton-root' ? (
        <Button {...props} ref={ref} />
      ) : (
        <ButtonGroup {...props} ref={ref} />
      ),
    );
    const { getByTestId } = render(
      <AccordionSummary
        as={Terminal}
        testID="forwarded-button"
        sx={{
          [`& .${className}`]: { opacity: 0.1 },
          '& .MuiBox-root': { opacity: 0.7 },
        }}
      >
        <Box testID="forwarded-button-child" />
      </AccordionSummary>,
    );
    expect(StyleSheet.flatten(getByTestId('forwarded-button').props.style).opacity).not.toBe(0.1);
    expect(getByTestId('forwarded-button-child')).toHaveStyle({ opacity: 0.7 });
  },
);

test('physically restored scopes omit a same-root fallback regardless of registration order', () => {
  const forwardedRootClass = 'altroo-summary-root-fixture';
  const selector = { classes: [forwardedRootClass] };
  const cascade = jest.fn();
  const cohost = { selector, cascade };
  const fallback = { selector, cascade, forwardedRootClass };
  expect(activeNativeStyleRules([cohost, fallback], ['leaf'])).toEqual([cohost]);
  expect(activeNativeStyleRules([fallback, cohost], ['leaf'])).toEqual([cohost]);
  expect(activeNativeStyleRules([fallback], ['leaf'])).toEqual([fallback]);
  expect(activeNativeStyleRules([fallback], [forwardedRootClass])).toEqual([]);
});

test.each(['heading', 'region', 'content', 'expandIconWrapper'] as const)(
  'the forwarded %s host cannot match its own descendant selector',
  (slot) => {
    const Terminal = forwardRef<ViewInstance, ViewProps & { className?: string | undefined }>(
      (props, ref) => <Box {...props} ref={ref} />,
    );
    const outer = slot === 'heading' || slot === 'region';
    const scopeClass = outer ? `MuiAccordion-${slot}` : `MuiAccordionSummary-${slot}`;
    const slotProps = {
      [slot]: {
        as: Terminal,
        testID: 'forwarded-slot',
        sx: {
          '& .MuiBox-root': { backgroundColor: '#b71c1c' },
          [`& .${scopeClass} .MuiBox-root`]: { backgroundColor: '#0000ff' },
        },
      },
    };
    const child = <Box testID="actual-slot-child" />;
    const { getByTestId } = render(
      <ThemeProvider theme={createTheme({ motion: { reducedMotion: 'always' } })}>
        <Accordion defaultExpanded slotProps={outer ? slotProps : undefined}>
          <AccordionSummary
            slotProps={outer ? undefined : slotProps}
            expandIcon={slot === 'expandIconWrapper' ? child : undefined}
          >
            {slot === 'heading' || slot === 'content' ? child : 'Settings'}
          </AccordionSummary>
          {slot === 'region' ? child : 'Panel'}
        </Accordion>
      </ThemeProvider>,
    );
    expect(
      StyleSheet.flatten(getByTestId('forwarded-slot').props.style).backgroundColor,
    ).toBeUndefined();
    expect(getByTestId('actual-slot-child')).toHaveStyle({ backgroundColor: '#b71c1c' });
  },
);

test('a custom region keeps children added inside its native terminal in the slot scope', () => {
  const Terminal = forwardRef<ViewInstance, ViewProps & { className?: string | undefined }>(
    ({ children, ...props }, ref) => (
      <View {...props} ref={ref}>
        <Box className="internal">{children}</Box>
        <Box className="internal-sibling" testID="region-sibling" />
      </View>
    ),
  );
  const { getByTestId } = render(
    <ThemeProvider theme={createTheme({ motion: { reducedMotion: 'always' } })}>
      <Accordion
        defaultExpanded
        slotProps={{
          region: {
            as: Terminal,
            sx: {
              '& .internal .leaf': { backgroundColor: '#b71c1c' },
              '& .internal-sibling': { opacity: 0.5 },
            },
          },
        }}
      >
        <AccordionSummary>Settings</AccordionSummary>
        <Box className="leaf" testID="region-leaf" />
      </Accordion>
    </ThemeProvider>,
  );
  expect(getByTestId('region-leaf')).toHaveStyle({ backgroundColor: '#b71c1c' });
  expect(getByTestId('region-sibling')).toHaveStyle({ opacity: 0.5 });
});
