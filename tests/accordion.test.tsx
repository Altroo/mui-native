// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
import { nativeStyleCallback } from './helpers/nativeStyleCallback';
import React, { forwardRef, useState, useRef, useImperativeHandle } from 'react';
import {
  I18nManager,
  Linking,
  Pressable,
  View,
  Text,
  TextInput,
  StyleSheet,
  type PressableProps,
  unstable_TextAncestorContext as TextAncestorContext,
  type ViewInstance,
} from 'react-native';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import {
  Accordion,
  AccordionSummary,
  AccordionDetails,
  AccordionActions,
  Box,
  Typography,
  ButtonBase,
  Collapse,
  accordionClasses,
  accordionSummaryClasses,
  accordionDetailsClasses,
  accordionActionsClasses,
  getAccordionUtilityClass,
  getAccordionSummaryUtilityClass,
  getAccordionDetailsUtilityClass,
  getAccordionActionsUtilityClass,
  ThemeProvider,
  createTheme,
  configureDiagnostics,
  type AccordionProps,
  type AccordionSummaryProps,
  type AccordionSummaryRootSlotProps,
  type NativeAccordionSlotProps,
  type CollapseProps,
} from '@altroo/mui-native';
import { resolveSx, useNativeTextContext } from '@altroo/mui-native-system';
import { NativeButtonModel } from './helpers/nativeButtonModel';
import reference from './fixtures/mui-accordion-9.5.0.json';
import { backendEdges } from './helpers/nativeInsetEdges';
let restore: () => void;
beforeEach(() => {
  jest.replaceProperty(I18nManager, 'isRTL', false);
  jest.replaceProperty(I18nManager, 'doLeftAndRightSwapInRTL', false);
  jest.useFakeTimers();
  restore = configureDiagnostics(() => {});
});
afterEach(() => {
  cleanup();
  jest.clearAllTimers();
  jest.useRealTimers();
  restore();
});
function authored(input: Record<string, any> | undefined) {
  const { $undefined = [], ...props } = input ?? {};
  for (const key of $undefined) props[key] = undefined;
  return props;
}
const event = () => ({
  nativeEvent: { source: 'accordion' },
  preventDefault: jest.fn(),
  persist: jest.fn(),
});
const tick = () => act(() => jest.runOnlyPendingTimers());
const theme = createTheme({ motion: { reducedMotion: 'always' } });
function tree(props: Partial<AccordionProps> = {}, child: React.ReactNode = 'Details') {
  return (
    <ThemeProvider theme={theme}>
      <Accordion {...props}>
        <AccordionSummary testID="summary" id="summary-id" aria-controls="region-id">
          Account
        </AccordionSummary>
        <AccordionDetails testID="details">{child}</AccordionDetails>
      </Accordion>
    </ThemeProvider>
  );
}
test('inherited CSS text shadow binds currentColor at each Accordion text host', () => {
  const scene = (color: string) => (
    <ThemeProvider theme={theme}>
      <Accordion defaultExpanded>
        <AccordionSummary>Account</AccordionSummary>
        <AccordionDetails sx={{ color: 'red', textShadow: '1px 2px 3px' }}>
          <Typography variant="inherit" testID="content-shadow" sx={{ color }}>
            Child
            <Typography variant="inherit" testID="nested-shadow" sx={{ color: 'green' }}>
              Nested
            </Typography>
            <TextAncestorContext.Provider value={true}>
              <Typography
                variant="inherit"
                testID="reset-foreground-shadow"
                style={{ color: undefined }}
              >
                Reset foreground
              </Typography>
            </TextAncestorContext.Provider>
          </Typography>
          <Text testID="raw-shadow" style={{ color: 'orange' }}>
            Raw
          </Text>
          <Typography
            variant="inherit"
            testID="native-shadow"
            style={{ textShadowColor: 'purple' }}
          >
            Override
          </Typography>
          <Typography variant="inherit" testID="cleared-shadow" sx={{ textShadow: 'none' }}>
            Reset
          </Typography>
        </AccordionDetails>
      </Accordion>
    </ThemeProvider>
  );
  const { rerender } = render(scene('blue'));
  const style = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID).props.style);
  expect(style('content-shadow')).toMatchObject({
    textShadowColor: 'blue',
    textShadowOffset: { width: 1, height: 2 },
    textShadowRadius: 3,
  });
  expect(style('nested-shadow')).toMatchObject({ textShadowColor: 'green' });
  expect(style('reset-foreground-shadow')).toMatchObject({ textShadowColor: 'blue' });
  expect(style('raw-shadow')).toMatchObject({ textShadowColor: 'orange' });
  expect(style('native-shadow')).toMatchObject({ textShadowColor: 'purple' });
  expect(style('cleared-shadow')).toMatchObject({
    textShadowColor: 'transparent',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 0,
  });
  rerender(scene('black'));
  expect(style('content-shadow').textShadowColor).toBe('black');
  expect(style('nested-shadow').textShadowColor).toBe('green');
  expect(style('reset-foreground-shadow').textShadowColor).toBe('black');
});

test.each([
  ['shorthand', { textDecoration: 'dotted underline' }],
  ['longhands', { textDecorationLine: 'underline', textDecorationStyle: 'dotted' }],
])('Accordion keeps decoration paint from the originating CSS box using %s', (_, decoration) => {
  render(
    <ThemeProvider theme={theme}>
      <Accordion defaultExpanded>
        <AccordionSummary>Account</AccordionSummary>
        <AccordionDetails sx={{ color: '#560c43', ...decoration }}>
          <Typography
            variant="inherit"
            testID="decoration-local-reset"
            sx={{ color: '#234567', textDecoration: 'none' }}
          >
            Local CSS reset
          </Typography>
          <Typography
            variant="inherit"
            testID="decoration-local-paint"
            sx={{ textDecorationStyle: 'double', textDecorationColor: '#345678' }}
          >
            Local CSS paint without a line
          </Typography>
          <Text testID="decoration-raw-text" style={{ color: '#234567' }}>
            Raw native text with its own foreground
          </Text>
          <Typography
            variant="inherit"
            testID="decoration-native-reset"
            style={{ textDecorationLine: 'none' }}
          >
            Explicit native override
          </Typography>
        </AccordionDetails>
      </Accordion>
    </ThemeProvider>,
  );
  const style = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID).props.style);
  for (const testID of [
    'decoration-local-reset',
    'decoration-local-paint',
    'decoration-raw-text',
  ]) {
    expect(style(testID)).toMatchObject({
      textDecorationColor: '#560c43',
      textDecorationLine: 'underline',
      textDecorationStyle: 'dotted',
    });
  }
  expect(style('decoration-native-reset').textDecorationLine).toBe('none');
});

test.each([
  ['underline', 'line-through'],
  ['line-through', 'underline'],
] as const)(
  'Accordion combines ancestor %s with a child %s when their paint matches',
  (outer, inner) => {
    const scene = (decorated: boolean, nativeReset = false) => (
      <ThemeProvider theme={theme}>
        <Accordion defaultExpanded>
          <AccordionSummary>Account</AccordionSummary>
          <AccordionDetails sx={{ textDecoration: decorated ? `${outer} dotted red` : 'none' }}>
            <Typography
              variant="inherit"
              testID="combined-decoration"
              sx={{ textDecoration: `${inner} dotted #ff0000` }}
              style={nativeReset ? { textDecorationLine: 'none' } : undefined}
            >
              Two lines
            </Typography>
          </AccordionDetails>
        </Accordion>
      </ThemeProvider>
    );
    const target = () => screen.getByTestId('combined-decoration');
    const { rerender } = render(scene(true));
    expect(target()).toHaveStyle({
      textDecorationLine: 'underline line-through',
      textDecorationStyle: 'dotted',
      textDecorationColor: '#ff0000',
    });
    rerender(scene(false));
    expect(target()).toHaveStyle({ textDecorationLine: inner });
    rerender(scene(true, true));
    expect(target()).toHaveStyle({ textDecorationLine: 'none' });
    rerender(scene(true));
    expect(target()).toHaveStyle({ textDecorationLine: 'underline line-through' });
  },
);

test.each([
  { textDecorationColor: 'red', textDecorationStyle: 'inherit' },
  { textDecorationColor: 'inherit', textDecorationStyle: 'dotted' },
])(
  'Accordion combines lines with explicit inherited paint $textDecorationStyle $textDecorationColor',
  (paint) => {
    render(
      <ThemeProvider theme={theme}>
        <Accordion defaultExpanded>
          <AccordionSummary>Account</AccordionSummary>
          <AccordionDetails sx={{ textDecoration: 'underline dotted red' }}>
            <Typography
              variant="inherit"
              testID="inherited-decoration-pattern"
              sx={{
                textDecorationLine: 'line-through',
                color: 'blue',
                ...paint,
              }}
            >
              Two dotted lines
            </Typography>
          </AccordionDetails>
        </Accordion>
      </ThemeProvider>,
    );
    expect(screen.getByTestId('inherited-decoration-pattern')).toHaveStyle({
      textDecorationLine: 'underline line-through',
      textDecorationStyle: 'dotted',
      textDecorationColor: 'red',
    });
  },
);

test('Accordion retains independent stroke paint through nested Typography and removes it on a native line reset', () => {
  const inspect = jest.fn();
  function DecorationProbe() {
    inspect(useNativeTextContext()?.decoration);
    return null;
  }
  const scene = (reset: boolean) => (
    <ThemeProvider theme={theme}>
      <Accordion defaultExpanded>
        <AccordionSummary>Account</AccordionSummary>
        <AccordionDetails sx={{ textDecoration: 'underline dotted red' }}>
          <Typography variant="inherit" sx={{ textDecoration: 'line-through dashed blue' }}>
            <Typography
              variant="inherit"
              sx={{ textDecoration: 'underline solid green' }}
              style={reset ? { textDecorationLine: 'none' } : undefined}
              testID="independent-decoration"
            >
              <DecorationProbe />
              Nested
            </Typography>
          </Typography>
        </AccordionDetails>
      </Accordion>
    </ThemeProvider>
  );
  const { rerender } = render(scene(false));
  const underline = {
    textDecorationLine: 'underline',
    textDecorationColor: 'green',
    textDecorationStyle: 'solid',
  } as const;
  expect(inspect).toHaveBeenLastCalledWith({
    stroke: underline,
    additionalStroke: {
      textDecorationLine: 'line-through',
      textDecorationColor: 'blue',
      textDecorationStyle: 'dashed',
    },
  });
  expect(screen.getByTestId('independent-decoration')).toHaveStyle(underline);
  rerender(scene(true));
  expect(inspect).toHaveBeenLastCalledWith(undefined);
  expect(screen.getByTestId('independent-decoration')).toHaveStyle({ textDecorationLine: 'none' });
});

test.each([
  ['blue', 'blue'],
  ['currentColor', '#2468a0'],
])('Accordion inherits %s decoration paint from a box without a local line', (color, expected) => {
  const inspect = jest.fn();
  function Receipt() {
    inspect(useNativeTextContext()?.decoration);
    return null;
  }
  render(
    <Accordion defaultExpanded>
      <AccordionSummary>Delivery</AccordionSummary>
      <AccordionDetails sx={{ textDecoration: 'underline dotted red' }}>
        <Box sx={{ color: 'green', textDecorationColor: color, textDecorationStyle: 'double' }}>
          <Typography
            sx={{
              color: '#2468a0',
              textDecorationLine: 'line-through',
              textDecorationColor: 'inherit',
              textDecorationStyle: 'inherit',
            }}
          >
            Retained stroke
            <Receipt />
          </Typography>
        </Box>
      </AccordionDetails>
    </Accordion>,
  );
  expect(inspect).toHaveBeenLastCalledWith({
    stroke: {
      textDecorationLine: 'line-through',
      textDecorationColor: expected,
      textDecorationStyle: 'double',
    },
    additionalStroke: {
      textDecorationLine: 'underline',
      textDecorationColor: 'red',
      textDecorationStyle: 'dotted',
    },
  });
});

test('AccordionDetails preserves computed decoration paint from a native style array', () => {
  const inspect = jest.fn();
  function Receipt() {
    inspect(useNativeTextContext()?.decoration);
    return null;
  }
  const underline = resolveSx({ textDecoration: 'underline' }, theme, {
    parentTextStyle: { color: 'red' },
  });
  const dotted = resolveSx({ textDecorationStyle: 'dotted' }, theme);
  const inlinePadding = Object.create({ paddingLeft: 12 });
  const scene = (clear: boolean) => (
    <ThemeProvider theme={theme}>
      <Accordion defaultExpanded>
        <AccordionSummary>Delivery</AccordionSummary>
        <AccordionDetails
          testID="composed-decoration-details"
          style={[underline, dotted, inlinePadding, clear && { textDecorationLine: undefined }]}
        >
          <Box sx={{ textDecorationColor: 0x0000ffff, textDecorationStyle: 'double' }}>
            <Typography
              sx={{
                textDecorationLine: 'line-through',
                textDecorationColor: 'inherit',
                textDecorationStyle: 'inherit',
              }}
            >
              Label
              <Receipt />
            </Typography>
          </Box>
        </AccordionDetails>
      </Accordion>
    </ThemeProvider>
  );
  const { rerender } = render(scene(false));
  expect(screen.getByTestId('composed-decoration-details')).toHaveStyle({ paddingLeft: 12 });
  const strike = {
    textDecorationLine: 'line-through',
    textDecorationColor: 0x0000ffff,
    textDecorationStyle: 'double',
  };
  expect(inspect).toHaveBeenLastCalledWith({
    stroke: strike,
    additionalStroke: {
      textDecorationLine: 'underline',
      textDecorationColor: 'red',
      textDecorationStyle: 'dotted',
    },
  });
  rerender(scene(true));
  expect(inspect).toHaveBeenLastCalledWith({ stroke: strike });
});

test('Accordion retains the originating box’s native decoration paint overrides', () => {
  render(
    <ThemeProvider theme={theme}>
      <Accordion defaultExpanded>
        <AccordionSummary>Account</AccordionSummary>
        <AccordionDetails
          sx={{ textDecoration: 'underline dotted #334455' }}
          style={{ textDecorationStyle: 'double', textDecorationColor: '#562134' }}
        >
          <Typography
            testID="native-decoration-paint"
            variant="inherit"
            sx={{ textDecoration: 'none' }}
          >
            Nested label
          </Typography>
        </AccordionDetails>
      </Accordion>
    </ThemeProvider>,
  );
  expect(screen.getByTestId('native-decoration-paint')).toHaveStyle({
    textDecorationLine: 'underline',
    textDecorationStyle: 'double',
    textDecorationColor: '#562134',
  });
});

test('Accordion combines strokes when the child’s native paint matches the ancestor', () => {
  render(
    <ThemeProvider theme={theme}>
      <Accordion defaultExpanded>
        <AccordionSummary>Account</AccordionSummary>
        <AccordionDetails sx={{ textDecoration: 'underline dotted #334455' }}>
          <Typography
            variant="inherit"
            testID="native-paint-combined-lines"
            sx={{ textDecoration: 'line-through double red' }}
            style={{ textDecorationColor: '#334455', textDecorationStyle: 'dotted' }}
          >
            Two matching strokes
          </Typography>
        </AccordionDetails>
      </Accordion>
    </ThemeProvider>,
  );
  expect(screen.getByTestId('native-paint-combined-lines')).toHaveStyle({
    textDecorationLine: 'underline line-through',
    textDecorationStyle: 'dotted',
    textDecorationColor: '#334455',
  });
});

test('Accordion uses the origin foreground and solid stroke after explicit native resets', () => {
  render(
    <ThemeProvider theme={theme}>
      <Accordion defaultExpanded>
        <AccordionSummary>Account</AccordionSummary>
        <AccordionDetails
          sx={{ color: '#562134', textDecoration: 'underline dotted #334455' }}
          style={{ textDecorationColor: undefined, textDecorationStyle: undefined }}
        >
          <Typography
            testID="decoration-native-paint-reset"
            variant="inherit"
            sx={{ color: 'green' }}
          >
            Nested label
          </Typography>
        </AccordionDetails>
      </Accordion>
    </ThemeProvider>,
  );
  expect(screen.getByTestId('decoration-native-paint-reset')).toHaveStyle({
    color: 'green',
    textDecorationLine: 'underline',
    textDecorationStyle: 'solid',
    textDecorationColor: '#562134',
  });
});

test('Accordion preserves the declaring font basis of an inherited em shadow', () => {
  const scene = (fontSize: number) => (
    <ThemeProvider theme={theme}>
      <Accordion defaultExpanded>
        <AccordionSummary>Account</AccordionSummary>
        <AccordionDetails sx={{ fontSize: '20px', textShadow: '0.5em -0.25em 0.1em' }}>
          <Typography
            variant="inherit"
            testID="inherited-em-shadow"
            sx={{ fontSize, color: 'blue' }}
          >
            Inherited
          </Typography>
          <Typography
            variant="inherit"
            testID="local-em-shadow"
            sx={{ fontSize, color: 'green', textShadow: '0.5em -0.25em 0.1em' }}
          >
            Local
          </Typography>
          <Typography
            variant="inherit"
            testID="native-em-shadow"
            sx={{ fontSize, textShadow: 'red 1em 1em 1em' }}
            style={{ textShadowColor: 'purple', textShadowRadius: 0 }}
          >
            Native override
          </Typography>
        </AccordionDetails>
      </Accordion>
    </ThemeProvider>
  );
  const { rerender } = render(scene(12));
  const style = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID).props.style);
  expect(style('inherited-em-shadow')).toMatchObject({
    fontSize: 12,
    textShadowColor: 'blue',
    textShadowOffset: { width: 10, height: -5 },
    textShadowRadius: 2,
  });
  expect(style('local-em-shadow')).toMatchObject({
    textShadowColor: 'green',
    textShadowOffset: { width: 6, height: -3 },
  });
  expect(style('native-em-shadow')).toMatchObject({
    textShadowColor: 'purple',
    textShadowOffset: { width: 12, height: 12 },
    textShadowRadius: 0,
  });
  rerender(scene(16));
  expect(style('inherited-em-shadow').textShadowOffset).toEqual({ width: 10, height: -5 });
  expect(style('local-em-shadow').textShadowOffset).toEqual({ width: 8, height: -4 });
});

test('Summary forwards custom required props while keeping Accordion activation', () => {
  const Tracking = forwardRef<
    ViewInstance,
    PressableProps & { tracking: string; className?: string }
  >(({ tracking, className: _className, ...props }, ref) => (
    <Pressable {...props} nativeID={tracking} ref={ref} />
  ));
  const onChange = jest.fn();
  const ref = React.createRef<ViewInstance>();
  render(
    <ThemeProvider theme={theme}>
      <Accordion onChange={onChange}>
        <AccordionSummary component={Tracking} tracking="reported" ref={ref} testID="tracked">
          Account
        </AccordionSummary>
        <AccordionDetails>Details</AccordionDetails>
      </Accordion>
    </ThemeProvider>,
  );
  const summary = screen.getByTestId('tracked');
  expect(summary.props.nativeID).toBe('reported');
  expect(ref.current).not.toBeNull();
  fireEvent.press(summary, event());
  expect(onChange).toHaveBeenCalledTimes(1);
  expect(onChange.mock.calls[0]?.[1]).toBe(true);
});
test.each(['component', 'root slot'] as const)(
  'Summary div alias through %s keeps one native button and activation state',
  (route) => {
    const onChange = jest.fn();
    const ref = React.createRef<ViewInstance>();
    const summary = (alias: boolean, disabled = false) => (
      <ThemeProvider theme={theme}>
        <Accordion disabled={disabled} onChange={onChange}>
          <AccordionSummary
            component={alias && route === 'component' ? 'div' : undefined}
            slotProps={alias && route === 'root slot' ? { root: { component: 'div' } } : undefined}
            ref={ref}
            testID="alias-summary"
          >
            Account
          </AccordionSummary>
          <AccordionDetails>Details</AccordionDetails>
        </Accordion>
      </ThemeProvider>
    );
    const { rerender } = render(summary(false));
    const host = ref.current;
    expect(host).not.toBeNull();
    rerender(summary(true));
    const button = screen.getByRole('button', { name: 'Account' });
    expect(button.type).toBe('AltrooMUIInteractiveView');
    expect(ref.current).toBe(host);
    expect(button.props.accessibilityState.expanded).toBe(false);
    const press = event();
    fireEvent.press(button, press);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(press, true);
    expect(button.props.accessibilityState.expanded).toBe(true);
    rerender(summary(true, true));
    fireEvent.press(button, event());
    expect(button.props.accessibilityState.disabled).toBe(true);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(ref.current).toBe(host);
  },
);
test('an explicit Summary div stays selected ahead of a custom link host', () => {
  const onChange = jest.fn();
  const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  const Link = forwardRef<ViewInstance>(function Link(_props, ref) {
    return <Pressable ref={ref} testID="chosen-link" />;
  });
  try {
    render(
      <ThemeProvider theme={theme}>
        <Accordion onChange={onChange}>
          <AccordionSummary
            component={Link}
            slotProps={{ root: { component: 'div' } }}
            href="https://example.com/account"
            LinkComponent={Link}
          >
            Account
          </AccordionSummary>
          <AccordionDetails>Details</AccordionDetails>
        </Accordion>
      </ThemeProvider>,
    );
    expect(screen.queryByTestId('chosen-link')).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: 'Account' }), event());
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(openURL).not.toHaveBeenCalled();
  } finally {
    openURL.mockRestore();
  }
});
test('publishes the four pinned class vocabularies including shared state names', () => {
  expect({
    Accordion: accordionClasses,
    AccordionSummary: accordionSummaryClasses,
    AccordionDetails: accordionDetailsClasses,
    AccordionActions: accordionActionsClasses,
  }).toEqual(reference.classes);
  for (const helper of [
    getAccordionUtilityClass,
    getAccordionSummaryUtilityClass,
    getAccordionDetailsUtilityClass,
    getAccordionActionsUtilityClass,
  ])
    expect(helper('disabled')).toBe('Mui-disabled');
});

test.each(reference.fixtures)(
  'pinned original composition and callback order: $input.name',
  (fixture) => {
    const input: any = fixture.input;
    let current = { ...input.props };
    const trace: string[] = [],
      snapshots: unknown[] = [];
    let summary: AccordionSummaryRootSlotProps, region: any, transition: CollapseProps;
    const Root = forwardRef<ViewInstance, any>(function Root({ children }, ref) {
      return <View ref={ref}>{children}</View>;
    });
    const SummaryRoot = forwardRef<ViewInstance, AccordionSummaryRootSlotProps>(
      function SummaryRoot(props, ref) {
        summary = props;
        return <View ref={ref}>{props.children}</View>;
      },
    );
    const Region = forwardRef<ViewInstance, NativeAccordionSlotProps>(function Region(props, ref) {
      region = props;
      return <View ref={ref}>{props.children}</View>;
    });
    const Transition = (props: CollapseProps) => {
      transition = props;
      return <View>{props.children}</View>;
    };
    const node = () => (
      <ThemeProvider
        theme={createTheme({ components: { MuiAccordion: { defaultProps: input.defaults } } })}
      >
        <Accordion
          {...current}
          onChange={(_event, expanded) => trace.push(`change:${expanded}`)}
          slots={{ root: Root, region: Region, transition: Transition }}
          slotProps={{ region: input.region, transition: input.transition }}
        >
          <AccordionSummary
            id="summary"
            aria-controls="region"
            expandIcon="Expand"
            {...authored(input.summaryProps)}
            onClick={() => trace.push('summary')}
            slots={{ root: SummaryRoot }}
            slotProps={{
              root: {
                ...authored(input.summarySlot),
                onClick: (e) => {
                  trace.push('slot');
                  if (input.prevent) e.preventDefault();
                },
              },
            }}
          >
            Account
          </AccordionSummary>
          <Text>Details</Text>
        </Accordion>
      </ThemeProvider>
    );
    const snapshot = () =>
      snapshots.push({
        expanded: summary['aria-expanded'],
        disabled: summary.disabled,
        ripple: { disableRipple: summary.disableRipple, focusRipple: summary.focusRipple },
        owner: {
          expanded: summary.ownerState?.expanded,
          disabled: summary.ownerState?.disabled,
          disableGutters: summary.ownerState?.disableGutters,
        },
        region: { id: region.nativeID, labelledBy: region['aria-labelledby'], role: region.role },
        transition: {
          in: transition.in,
          timeout: transition.timeout,
          ...(transition.unmountOnExit === undefined
            ? {}
            : { unmountOnExit: transition.unmountOnExit }),
        },
      });
    const result = render(node());
    snapshot();
    for (const action of input.actions) {
      if (action === 'click') act(() => summary.onClick!(event() as any));
      else {
        current = { ...current, expanded: action };
        result.rerender(node());
      }
      snapshot();
    }
    expect(trace).toEqual(fixture.trace);
    expect(snapshots).toEqual(fixture.snapshots);
  },
);

test('actual ButtonBase touch activation expands and collapses once with the original event', () => {
  const changed = jest.fn();
  render(tree({ onChange: changed }));
  const e = event();
  fireEvent.press(screen.getByTestId('summary'), e);
  expect(changed).toHaveBeenLastCalledWith(e, true);
  expect(screen.getByTestId('summary').props.accessibilityState).toMatchObject({
    expanded: true,
    disabled: false,
  });
  fireEvent.press(screen.getByTestId('summary'), e);
  expect(changed.mock.calls.map((x) => x[1])).toEqual([true, false]);
});
test('controlled expansion proposes changes and waits for the owner to update', () => {
  const changed = jest.fn(),
    result = render(tree({ expanded: false, onChange: changed }));
  fireEvent.press(screen.getByTestId('summary'), event());
  fireEvent.press(screen.getByTestId('summary'), event());
  expect(changed.mock.calls.map((x) => x[1])).toEqual([true, true]);
  expect(screen.getByTestId('summary').props.accessibilityState.expanded).toBe(false);
  result.rerender(tree({ expanded: true, onChange: changed }));
  fireEvent.press(screen.getByTestId('summary'), event());
  expect(changed).toHaveBeenLastCalledWith(expect.anything(), false);
});
test('changing defaultExpanded after mount preserves local state', () => {
  const result = render(tree({ defaultExpanded: true }));
  result.rerender(tree({ defaultExpanded: false }));
  expect(screen.getByTestId('summary').props.accessibilityState.expanded).toBe(true);
});
test('disabled summaries do not dispatch or change expansion on touch', () => {
  const changed = jest.fn();
  render(tree({ disabled: true, onChange: changed }));
  fireEvent.press(screen.getByTestId('summary'), event());
  expect(changed).not.toHaveBeenCalled();
  expect(screen.getByTestId('summary').props.accessibilityState).toMatchObject({
    expanded: false,
    disabled: true,
  });
});
test('native onPress aliases preserve the slot-change-authored callback order', () => {
  const calls: string[] = [];
  render(
    <Accordion onChange={() => calls.push('change')}>
      <AccordionSummary
        testID="summary"
        onPress={() => calls.push('authored')}
        slotProps={{ root: { onPress: () => calls.push('slot') } }}
      >
        Account
      </AccordionSummary>
      <Text>Body</Text>
    </Accordion>,
  );
  fireEvent.press(screen.getByTestId('summary'), event());
  expect(calls).toEqual(['slot', 'change', 'authored']);
});
test('separate accordions maintain independent state', () => {
  render(
    <>
      <Accordion>
        <AccordionSummary testID="a">A</AccordionSummary>
        <Text>One</Text>
      </Accordion>
      <Accordion>
        <AccordionSummary testID="b">B</AccordionSummary>
        <Text>Two</Text>
      </Accordion>
    </>,
  );
  fireEvent.press(screen.getByTestId('a'), event());
  expect(screen.getByTestId('a').props.accessibilityState.expanded).toBe(true);
  expect(screen.getByTestId('b').props.accessibilityState.expanded).toBe(false);
});
test('nested body accordion does not toggle its expanded parent', () => {
  render(
    <Accordion defaultExpanded>
      <AccordionSummary testID="parent">Parent</AccordionSummary>
      <Accordion>
        <AccordionSummary testID="child">Child</AccordionSummary>
        <Text>Nested body</Text>
      </Accordion>
    </Accordion>,
  );
  fireEvent.press(screen.getByTestId('child'), event());
  expect(screen.getByTestId('parent').props.accessibilityState.expanded).toBe(true);
  expect(screen.getByTestId('child').props.accessibilityState.expanded).toBe(true);
});
test('body state is retained across closing and reopening; unmountOnExit is opt-in', () => {
  const changes: string[] = [];
  function Editor() {
    const [value, setValue] = useState('Draft');
    return (
      <TextInput
        testID="editor"
        value={value}
        onChangeText={(next) => {
          changes.push(next);
          setValue(next);
        }}
      />
    );
  }
  render(
    tree(
      {
        defaultExpanded: true,
        slotProps: { transition: { timeout: 0, slotProps: { wrapper: { testID: 'measured' } } } },
      },
      <Editor />,
    ),
  );
  fireEvent(screen.getByTestId('measured'), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 160, height: 60 } },
  });
  tick();
  fireEvent.changeText(screen.getByTestId('editor'), 'Retained');
  fireEvent.press(screen.getByTestId('summary'), event());
  tick();
  expect(screen.getByTestId('editor', { includeHiddenElements: true }).props.value).toBe(
    'Retained',
  );
  fireEvent.press(screen.getByTestId('summary'), event());
  tick();
  expect(screen.getByTestId('editor').props.value).toBe('Retained');
  expect(changes).toEqual(['Retained']);
  expect(screen.UNSAFE_getByType(Collapse).props.in).toBe(true);
});
test('unmountOnExit removes the body after exit and remounts it on the next expansion', () => {
  render(
    tree({
      slotProps: {
        transition: {
          timeout: 0,
          unmountOnExit: true,
          slotProps: { wrapper: { testID: 'measured' } },
        },
      },
    }),
  );
  expect(screen.queryByTestId('details', { includeHiddenElements: true })).toBeNull();
  fireEvent.press(screen.getByTestId('summary'), event());
  fireEvent(screen.getByTestId('measured'), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 160, height: 60 } },
  });
  tick();
  expect(screen.getByTestId('details')).toBeTruthy();
  fireEvent.press(screen.getByTestId('summary'), event());
  tick();
  expect(screen.queryByTestId('details', { includeHiddenElements: true })).toBeNull();
});
test('summary IDs link the native region and explicit region slot props replace them', () => {
  const result = render(
    tree({ defaultExpanded: true, slotProps: { region: { testID: 'region' } } }),
  );
  expect(screen.getByTestId('region').props).toMatchObject({
    nativeID: 'region-id',
    'aria-labelledby': 'summary-id',
    role: 'region',
  });
  result.rerender(
    tree({
      defaultExpanded: true,
      slotProps: {
        region: { testID: 'region', id: 'custom', 'aria-labelledby': 'custom-summary' },
      },
    }),
  );
  expect(screen.getByTestId('region').props).toMatchObject({
    nativeID: 'custom',
    'aria-labelledby': 'custom-summary',
  });
});
test('summary can render independently with no expansion owner', () => {
  const clicked = jest.fn();
  render(
    <AccordionSummary testID="summary" onClick={clicked}>
      Independent
    </AccordionSummary>,
  );
  fireEvent.press(screen.getByTestId('summary'), event());
  expect(clicked).toHaveBeenCalledTimes(1);
  expect(screen.getByTestId('summary').props.accessibilityState.expanded).toBeUndefined();
});
test.each([
  'Text',
  <React.Fragment key="invalid">
    <Text>Wrapped</Text>
  </React.Fragment>,
])('invalid summary content fails with a useful contract message: %p', (child) => {
  expect(() =>
    render(
      <Accordion>
        {child}
        <Text>Body</Text>
      </Accordion>,
    ),
  ).toThrow(/summary element as its first child/);
});
test('native root/content/region styles, gutter states and theme defaults compose', () => {
  const configured = createTheme({
    motion: { reducedMotion: 'always' },
    components: {
      MuiAccordion: {
        defaultProps: { defaultExpanded: true, disableGutters: true },
        styleOverrides: { root: { paddingTop: 3 }, region: { paddingBottom: 5 } },
      },
      MuiAccordionSummary: {
        styleOverrides: {
          content: nativeStyleCallback(
            ({ ownerState }: { ownerState: Record<string, unknown> }) => ({
              opacity: ownerState.expanded ? 0.8 : 0.4,
            }),
          ),
        },
      },
      MuiAccordionDetails: { styleOverrides: { root: { paddingTop: 7 } } },
      MuiAccordionActions: { styleOverrides: { spacing: { paddingBottom: 9 } } },
    },
  });
  render(
    <ThemeProvider theme={configured}>
      <Accordion testID="root" sx={{ paddingTop: 2 }} slotProps={{ region: { testID: 'region' } }}>
        <AccordionSummary testID="summary" slotProps={{ content: { testID: 'content' } }}>
          Settings
        </AccordionSummary>
        <AccordionDetails testID="details">Body</AccordionDetails>
        <AccordionActions testID="actions">
          <Text>Cancel</Text>
          <Text>Save</Text>
        </AccordionActions>
      </Accordion>
    </ThemeProvider>,
  );
  const rootStyle = StyleSheet.flatten(screen.getByTestId('root').props.style);
  expect(rootStyle).toMatchObject({ paddingTop: 16 });
  // An absent native margin uses Yoga's zero default and leaves inherited
  // Paper CSS free to supply one, as the source constructor does.
  expect(rootStyle.marginTop ?? 0).toBe(0);
  expect(rootStyle.marginBottom ?? 0).toBe(0);
  expect(StyleSheet.flatten(screen.getByTestId('summary').props.style)).toMatchObject({
    minHeight: 48,
  });
  expect(StyleSheet.flatten(screen.getByTestId('content').props.style)).toMatchObject({
    opacity: 0.8,
    marginTop: 12,
    marginBottom: 12,
  });
  expect(StyleSheet.flatten(screen.getByTestId('region').props.style)).toMatchObject({
    paddingBottom: 5,
  });
  expect(backendEdges(screen.getByTestId('details').props.style, 'padding', 'ltr', false)).toEqual({
    top: 7,
    bottom: 16,
    left: 16,
    right: 16,
  });
  expect(StyleSheet.flatten(screen.getByTestId('actions').props.style)).toMatchObject({
    columnGap: 8,
    paddingBottom: 9,
  });
});
test('root slot sx replaces authored sx and native styles win last', () => {
  render(
    tree({
      testID: 'root',
      sx: { paddingTop: 5 },
      style: { paddingBottom: 21 },
      slotProps: { root: { sx: { paddingTop: 2 }, style: { paddingBottom: 23 } } },
    }),
  );
  expect(StyleSheet.flatten(screen.getByTestId('root').props.style)).toMatchObject({
    paddingTop: 16,
    paddingBottom: 23,
  });
});
test('actions spacing can be removed and literal children render through native text scopes', () => {
  render(
    <AccordionActions testID="actions" disableSpacing>
      <Text>Cancel</Text>Save
    </AccordionActions>,
  );
  expect(StyleSheet.flatten(screen.getByTestId('actions').props.style)).toMatchObject({
    columnGap: 0,
  });
  expect(screen.getByText('Save')).toBeTruthy();
});
test('summary icon wrapper tracks expansion and slot overrides', async () => {
  render(
    <Accordion>
      <AccordionSummary
        testID="summary"
        expandIcon="Expand"
        slotProps={{ expandIconWrapper: { testID: 'icon', style: { padding: 3 } } }}
      >
        Account
      </AccordionSummary>
      <Text>Body</Text>
    </Accordion>,
  );
  expect(StyleSheet.flatten(screen.getByTestId('icon').props.style)).toMatchObject({
    transform: [{ rotate: '0deg' }],
    padding: 3,
  });
  fireEvent.press(screen.getByTestId('summary'), event());
  await waitFor(() =>
    expect(StyleSheet.flatten(screen.getByTestId('icon').props.style)).toMatchObject({
      transform: [{ rotate: '180deg' }],
      padding: 3,
    }),
  );
});
class AccordionModel extends NativeButtonModel {
  summaryProps: Partial<AccordionSummaryProps> = {};
  expanded = false;
  proposals: boolean[] = [];
  element() {
    return (
      <Accordion expanded={this.expanded} onChange={(_event, next) => this.proposals.push(next)}>
        <AccordionSummary {...this.summaryProps} testID="trigger" ref={this.attach('trigger')}>
          Keyboard
        </AccordionSummary>
        <Text>Body</Text>
      </Accordion>
    );
  }
}
test('native summary Enter and Space delivery use the shared ButtonBase activation contract', async () => {
  const model = new AccordionModel();
  await model.mount();
  await model.nativeKey('Enter');
  await model.nativeKey('Enter', true);
  expect(model.proposals).toEqual([true]);
  model.expanded = true;
  await act(async () => model.tree!.rerender(model.element()));
  await model.nativeKey(' ');
  expect(model.proposals).toEqual([true]);
  await model.nativeKey(' ', true);
  expect(model.proposals).toEqual([true, false]);
  await act(async () => model.tree!.unmount());
});

test('empty content fails with a useful contract message', () => {
  expect(() => render(<Accordion>{[]}</Accordion>)).toThrow(/summary element as its first child/);
});

test('default Accordion styles do not emit unsupported native-style diagnostics', () => {
  const codes: string[] = [];
  const undo = configureDiagnostics(({ code }) => codes.push(code));
  try {
    render(tree({ defaultExpanded: true }));
    expect(codes).toEqual([]);
  } finally {
    undo();
  }
});

test('authored ARIA and explicit undefined preserve source priority in native accessibility state', () => {
  const result = render(
    <Accordion expanded>
      <AccordionSummary testID="summary" aria-expanded={false}>
        Settings
      </AccordionSummary>
      <Text>Body</Text>
    </Accordion>,
  );
  expect(screen.getByTestId('summary').props.accessibilityState.expanded).toBe(false);
  result.rerender(
    <Accordion expanded>
      <AccordionSummary testID="summary" aria-expanded={undefined}>
        Settings
      </AccordionSummary>
      <Text>Body</Text>
    </Accordion>,
  );
  expect(screen.getByTestId('summary').props.accessibilityState.expanded).toBeUndefined();
});
test('explicit undefined disabled overrides contextual additional props before ButtonBase defaults', () => {
  render(
    <Accordion disabled>
      <AccordionSummary testID="summary" disabled={undefined}>
        Settings
      </AccordionSummary>
      <Text>Body</Text>
    </Accordion>,
  );
  expect(screen.getByTestId('summary').props.accessibilityState.disabled).toBe(false);
});
test('authored ripple choices override generated Summary defaults', () => {
  render(
    <AccordionSummary disableRipple={false} focusRipple>
      Settings
    </AccordionSummary>,
  );
  expect(screen.UNSAFE_getByType(ButtonBase).props).toMatchObject({
    disableRipple: false,
    focusRipple: true,
  });
});

test('root, slot and part refs preserve one instance and React 19 cleanup across ref replacement', () => {
  const Leaf = forwardRef<ViewInstance, { children?: React.ReactNode }>(function Leaf(
    { children },
    ref,
  ) {
    const node = useRef({} as ViewInstance);
    useImperativeHandle(ref, () => node.current, []);
    return <View>{children}</View>;
  });
  const root = React.createRef<ViewInstance>(),
    summary = React.createRef<ViewInstance>(),
    details = React.createRef<ViewInstance>(),
    actions = React.createRef<ViewInstance>();
  const events: string[] = [];
  const old: React.RefCallback<ViewInstance> = (node) => {
    expect(node).toBeTruthy();
    events.push('old attach');
    return () => {
      events.push('old cleanup');
    };
  };
  const next: React.RefCallback<ViewInstance> = (node) => {
    expect(node).toBeTruthy();
    events.push('new attach');
    return () => {
      events.push('new cleanup');
    };
  };
  const node = (ref: React.Ref<ViewInstance>) => (
    <Accordion defaultExpanded ref={root} slots={{ root: Leaf }} slotProps={{ root: { ref } }}>
      <AccordionSummary ref={summary} slots={{ root: Leaf }}>
        Settings
      </AccordionSummary>
      <AccordionDetails ref={details} component={Leaf}>
        Body
      </AccordionDetails>
      <AccordionActions ref={actions} component={Leaf}>
        Done
      </AccordionActions>
    </Accordion>
  );
  const result = render(node(old)),
    original = root.current;
  expect(original).not.toBeNull();
  expect(summary.current).not.toBeNull();
  expect(details.current).not.toBeNull();
  expect(actions.current).not.toBeNull();
  result.rerender(node(next));
  expect(root.current).toBe(original);
  expect(events).toEqual(['old attach', 'old cleanup', 'new attach']);
  result.unmount();
  expect(events).toEqual(['old attach', 'old cleanup', 'new attach', 'new cleanup']);
  for (const ref of [root, summary, details, actions]) expect(ref.current).toBeNull();
});
test('a polymorphic native root receives its required props and retains the composed ref', () => {
  const observed: Array<{ tracking: string; className?: string }> = [];
  const Leaf = forwardRef<
    ViewInstance,
    React.ComponentProps<typeof View> & { tracking: string; className?: string }
  >(function Leaf({ tracking, className, ...native }, ref) {
    const node = useRef({} as ViewInstance);
    useImperativeHandle(ref, () => node.current, []);
    observed.push({ tracking, className });
    return <View {...native} nativeID={tracking} />;
  });
  const componentRef = React.createRef<ViewInstance>();
  const slotRef = React.createRef<ViewInstance>();
  const changed = jest.fn();
  render(
    <ThemeProvider theme={theme}>
      <Accordion
        component={Leaf}
        tracking="custom-panel"
        ref={componentRef}
        onChange={changed}
        slotProps={{ root: { ref: slotRef } }}
      >
        <AccordionSummary testID="custom-summary">Settings</AccordionSummary>
        <AccordionDetails>Body</AccordionDetails>
      </Accordion>
    </ThemeProvider>,
  );
  const host = componentRef.current;
  expect(host).not.toBeNull();
  expect(slotRef.current).toBe(host);
  expect(observed.at(-1)).toMatchObject({ tracking: 'custom-panel' });
  expect(observed.at(-1)!.className).toContain('MuiAccordion-root');
  expect(observed.at(-1)!.className).toContain('MuiPaper-root');
  fireEvent.press(screen.getByTestId('custom-summary'), event());
  expect(changed).toHaveBeenLastCalledWith(expect.anything(), true);
  expect(componentRef.current).toBe(host);
  expect(slotRef.current).toBe(host);
});

test('the div alias maps the polymorphic root to one native surface', () => {
  render(
    <ThemeProvider theme={theme}>
      <Accordion component="div" testID="alias-panel">
        <AccordionSummary>Settings</AccordionSummary>
        <AccordionDetails>Body</AccordionDetails>
      </Accordion>
    </ThemeProvider>,
  );
  expect(screen.getAllByTestId('alias-panel')).toHaveLength(1);
  expect(screen.UNSAFE_queryAllByType('div' as any)).toHaveLength(0);
});

test('the root slot component overrides the outer polymorphic component', () => {
  const Outer = forwardRef<ViewInstance, React.ComponentProps<typeof View>>(
    function Outer(props, ref) {
      return <View {...props} ref={ref} testID="outer-leaf" />;
    },
  );
  const Inner = forwardRef<ViewInstance, React.ComponentProps<typeof View>>(
    function Inner(props, ref) {
      return <View {...props} ref={ref} testID="slot-leaf" />;
    },
  );
  render(
    <ThemeProvider theme={theme}>
      <Accordion component={Outer} slotProps={{ root: { component: Inner } }}>
        <AccordionSummary>Settings</AccordionSummary>
        <AccordionDetails>Body</AccordionDetails>
      </Accordion>
    </ThemeProvider>,
  );
  expect(screen.queryByTestId('outer-leaf')).toBeNull();
  expect(screen.getByTestId('slot-leaf')).toBeTruthy();
});

test('an alternate styled root skips Paper while retaining Accordion styles and component', () => {
  const seen: Array<Record<string, any>> = [];
  const Alternate = forwardRef<ViewInstance, any>(function Alternate({ children, ...props }, ref) {
    seen.push(props);
    return (
      <View {...props} ref={ref}>
        {children}
      </View>
    );
  });
  const Component = forwardRef<ViewInstance, React.ComponentProps<typeof View>>(
    function Component(props, ref) {
      return <View {...props} ref={ref} />;
    },
  );
  const paperStyle = jest.fn(() => ({ paddingTop: 29 }));
  const configured = createTheme({
    motion: { reducedMotion: 'always' },
    components: {
      MuiAccordion: { styleOverrides: { root: { paddingTop: 13 } } },
      MuiPaper: { styleOverrides: { root: nativeStyleCallback(paperStyle) } },
    },
  });
  render(
    <ThemeProvider theme={configured}>
      <Accordion component={Component} slotProps={{ root: { as: Alternate } }}>
        <AccordionSummary>Summary</AccordionSummary>
        <AccordionDetails>Body</AccordionDetails>
      </Accordion>
    </ThemeProvider>,
  );
  expect(paperStyle).not.toHaveBeenCalled();
  expect(seen.at(-1)!.component).toBe(Component);
  expect(seen.at(-1)!.className).toContain('MuiAccordion-root');
  expect(seen.at(-1)!.className).not.toContain('MuiPaper-root');
  expect(seen.at(-1)!.ownerState).toBeUndefined();
  expect(StyleSheet.flatten(seen.at(-1)!.style)).toMatchObject({ paddingTop: 13 });
});

test('a custom root slot does not execute the replaced styled constructor', () => {
  const rootStyle = jest.fn((_args: Record<string, unknown>) => ({ paddingTop: 13 }));
  const Leaf = forwardRef<ViewInstance, any>(function Leaf({ children, ...props }, ref) {
    return (
      <View {...props} ref={ref}>
        {children}
      </View>
    );
  });
  render(
    <ThemeProvider
      theme={createTheme({
        motion: { reducedMotion: 'always' },
        components: {
          MuiAccordion: { styleOverrides: { root: nativeStyleCallback(rootStyle) } },
        },
      })}
    >
      <Accordion
        defaultExpanded
        sx={{ paddingTop: 99 }}
        slots={{ root: Leaf }}
        testID="replaced-root"
        style={{ paddingBottom: 21 }}
        slotProps={{ root: { style: { paddingBottom: 23 } } }}
      >
        <AccordionSummary>Summary</AccordionSummary>
        <AccordionDetails>Body</AccordionDetails>
      </Accordion>
    </ThemeProvider>,
  );
  // Other default slots may evaluate the complete override map. The replaced
  // root itself must never execute its old constructor's override callback.
  expect(
    rootStyle.mock.calls.filter(([args]) =>
      String(args.className).split(/\s+/).includes('MuiAccordion-root'),
    ),
  ).toHaveLength(0);
  const style = StyleSheet.flatten(screen.getByTestId('replaced-root').props.style);
  expect(style).toMatchObject({ paddingBottom: 23 });
  expect(style.marginTop).toBeUndefined();
  expect(style.paddingTop).toBeUndefined();
});

test('a custom root slot receives its own alternate root without changing component', () => {
  const observed: Array<Record<string, any>> = [];
  const Leaf = forwardRef<ViewInstance, any>(function Leaf({ children, ...props }, ref) {
    observed.push(props);
    return <View ref={ref}>{children}</View>;
  });
  const Alternate = forwardRef<ViewInstance, React.ComponentProps<typeof View>>(
    function Alternate(props, ref) {
      return <View {...props} ref={ref} />;
    },
  );
  render(
    <ThemeProvider theme={theme}>
      <Accordion slots={{ root: Leaf }} slotProps={{ root: { as: Alternate } }}>
        <AccordionSummary>Summary</AccordionSummary>
        <AccordionDetails>Body</AccordionDetails>
      </Accordion>
    </ThemeProvider>,
  );
  expect(observed.at(-1)!.as).toBe(Alternate);
  expect(observed.at(-1)!.component).toBeUndefined();
  expect(observed.at(-1)!.ownerState).toMatchObject({ expanded: false, disabled: false });
});

test('summary action focus styling and disabled cleanup use ButtonBase state', async () => {
  const action = React.createRef<import('@altroo/mui-native').ButtonBaseActions>();
  const model = new AccordionModel();
  model.summaryProps = { action };
  await model.mount();
  act(() => action.current!.focusVisible());
  // Summary follows the source background transition before reaching focus paint.
  act(() => jest.advanceTimersByTime(200));
  expect(StyleSheet.flatten(model.native().style)).toMatchObject({
    backgroundColor: theme.palette.action.focus,
  });
  model.summaryProps = { action, disabled: true };
  await act(async () => model.tree!.rerender(model.element()));
  expect(model.native().accessibilityState.disabled).toBe(true);
  expect(StyleSheet.flatten(model.native().style)).toMatchObject({
    opacity: theme.palette.action.disabledOpacity,
  });
  await act(async () => model.tree!.unmount());
});

test('theme focus styling replaces the default Summary focus background', async () => {
  const selected = createTheme({ focusVisible: true, motion: { reducedMotion: 'always' } });
  const action = React.createRef<import('@altroo/mui-native').ButtonBaseActions>();
  const model = new AccordionModel();
  const element = model.element.bind(model);
  model.element = () => <ThemeProvider theme={selected}>{element()}</ThemeProvider>;
  model.summaryProps = { action };
  await model.mount();
  const background = StyleSheet.flatten(model.native().style).backgroundColor;
  act(() => action.current!.focusVisible());
  expect(StyleSheet.flatten(model.native().style).backgroundColor).toBe(background);
  await act(async () => model.tree!.unmount());
});

test('an Accordion repeated self selector keeps its extra specificity', () => {
  render(
    tree({
      testID: 'accordion-repeated-self',
      sx: {
        '&&': { backgroundColor: '#1565c0' },
        '&': { backgroundColor: '#c62828' },
      },
    }),
  );
  expect(screen.getByTestId('accordion-repeated-self')).toHaveStyle({ backgroundColor: '#1565c0' });
});

test('an Accordion repeated root also gives descendant slot CSS its extra specificity', () => {
  render(
    tree({
      sx: {
        '&& .MuiAccordionSummary-root': { backgroundColor: '#1565c0' },
        '& .MuiAccordionSummary-root': { backgroundColor: '#c62828' },
      },
    }),
  );
  expect(screen.getByTestId('summary')).toHaveStyle({ backgroundColor: '#1565c0' });
});

test('a repeated Accordion descendant selector follows accepted source-class identity', () => {
  const style = {
    '& .repeat-panel-child': {
      backgroundColor: '#c62828',
      '&&': { backgroundColor: '#1565c0' },
    },
  };
  const scene = (sharesClass: boolean) => (
    <ThemeProvider theme={theme}>
      <Accordion expanded sx={style}>
        <AccordionSummary>Outer</AccordionSummary>
        <AccordionDetails>
          <Accordion
            expanded
            className="repeat-panel-child"
            sx={sharesClass ? style : { ...style, paddingTop: '3px' }}
          >
            <AccordionSummary>Inner</AccordionSummary>
            <AccordionDetails>
              <Box testID="repeated-descendant" className="repeat-panel-child" />
            </AccordionDetails>
          </Accordion>
        </AccordionDetails>
      </Accordion>
    </ThemeProvider>
  );
  const { rerender } = render(scene(true));
  expect(screen.getByTestId('repeated-descendant')).toHaveStyle({ backgroundColor: '#1565c0' });
  rerender(scene(false));
  expect(screen.getByTestId('repeated-descendant')).toHaveStyle({ backgroundColor: '#c62828' });
});

test.each(['direct', 'slot'] as const)(
  'a %s forwarded Accordion terminal applies descendant CSS to real children only',
  (route) => {
    const ForwardedBox = forwardRef<
      ViewInstance,
      React.ComponentProps<typeof View> & {
        className?: string | undefined;
      }
    >((props, ref) => <Box {...props} ref={ref} />);
    render(
      <ThemeProvider theme={createTheme({ motion: { reducedMotion: 'always' } })}>
        <Accordion
          {...(route === 'direct'
            ? { as: ForwardedBox }
            : { slotProps: { root: { as: ForwardedBox } } })}
          testID="accordion-terminal"
          defaultExpanded
          sx={{
            '& .MuiBox-root': { backgroundColor: '#ff0000' },
            '& .MuiAccordion-root .MuiBox-root': { backgroundColor: '#0000ff' },
          }}
        >
          <AccordionSummary>Summary</AccordionSummary>
          <Box testID="accordion-terminal-child" />
        </Accordion>
      </ThemeProvider>,
    );
    expect(
      StyleSheet.flatten(screen.getByTestId('accordion-terminal').props.style).backgroundColor,
    ).toBeUndefined();
    expect(screen.getByTestId('accordion-terminal-child')).toHaveStyle({
      backgroundColor: '#ff0000',
    });
  },
);
