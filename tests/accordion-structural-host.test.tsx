// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
// Host double verifies the prepared programme/clock handoff. Native pre-layout
// and paint are exercised separately by the maintained Release fixture.
jest.mock('react-native', () => {
  const actual = jest.requireActual('react-native');
  const React = require('react');
  const handoffs = new WeakMap();
  const composers = new WeakMap();
  const View = React.forwardRef(function View(
    { style, ...props }: { style?: object },
    ref: unknown,
  ) {
    const registered = ref && Array.isArray(style) ? composers.get(ref) : undefined;
    const composition = registered?.compose(style, (layer: object) => registered.styles.has(layer));
    const inline = composition?.inline ?? style;
    const Host = inline && handoffs.get(inline);
    return Host
      ? React.createElement(Host, {
          ...props,
          ref,
          style,
          altrooForwardedStyle: inline,
          altrooForwardedComposition: composition,
        })
      : React.createElement('View', { ...props, ref, style });
  });
  Object.defineProperty(View, Symbol.for('altroo.mui-native.forwarded-view.v1'), {
    value: (style: object, host: unknown, ref: object | null, compose: unknown) => {
      handoffs.set(style, host);
      if (ref && compose) {
        const registered = composers.get(ref);
        if (registered) registered.styles.add(style);
        else composers.set(ref, { compose, styles: new WeakSet([style]) });
      }
    },
  });
  return Object.defineProperties(
    {},
    {
      ...Object.getOwnPropertyDescriptors(actual),
      View: { value: View, enumerable: true, configurable: true },
      findNodeHandle: { value: () => null, enumerable: true },
    },
  );
});
jest.mock('../packages/native-host/src/ownedStyleBootstrap', () => {
  const actual = jest.requireActual('../packages/native-host/src/ownedStyleBootstrap');
  return {
    ...actual,
    supportsPeerStyleIdentity: () => true,
    requireOwnedStyleProfile: () =>
      require('../packages/native-host/src/ownedStructuralCases').ownedStructuralCases.profile,
  };
});
jest.mock('../packages/native-host/src/AltrooMUIStructuralViewNativeComponent', () => ({
  __esModule: true,
  default: 'View',
}));
jest.mock('../packages/native-host/src/ownedStructuralCases', () => ({
  ownedStructuralCases: {
    parentSelectors: true,
    directionDescendants: true,
    synchronizedDirectionCases: false,
    profile: {
      schema: 1,
      rn: '0.88.2',
      platform: 'ios',
      styleKeys: require('../packages/native-host/src/ownedStyleVocabulary').ownedStyleVocabulary
        .sha256,
      nativeCSSParsing:
        require('react-native/Libraries/Components/View/ReactNativeStyleAttributes')
          .colorAttribute === true,
      cppPropsIteratorSetter: false,
      accumulatedRawPropsAndroid: false,
      exclusivePropsAndroid: false,
      propsReconciliationAndroid: false,
    },
    activation: { acquire: () => () => {} },
    Native: 'View',
    encode: require('../packages/native-host/src/ownedStyleEncoding').encodeStructuralCases,
    encodeAdjacent: require('../packages/native-host/src/ownedStyleEncoding').encodeAdjacentCases,
    inheritedDirection: require('../packages/native-host/src/ownedStyleEncoding').encodeStylePair,
    interactiveDirectionStyles: require('../packages/native-host/src/ownedStyleEncoding')
      .encodeStylePair,
  },
}));
import { createRef, forwardRef, memo, useState } from 'react';
import {
  Text,
  View,
  Pressable,
  StyleSheet,
  processColor,
  PlatformColor,
  type StyleProp,
  type ViewInstance,
  type ViewProps,
} from 'react-native';
import { act, cleanup, fireEvent, render } from '@testing-library/react-native';
import {
  Accordion,
  AccordionSummary,
  Box,
  ButtonBase,
  Collapse,
  ThemeProvider,
  Typography,
  createTheme,
} from '@altroo/mui-native';
import {
  styled,
  applyNativeTextMetrics,
  createNativeStyleCache,
  NativeStyleCacheProvider,
  type NativeStyle,
  type SxProps,
} from '@altroo/mui-native-system';
import { Paper } from '@altroo/mui-native';
import { AccordionStructuralRootContext } from '../packages/material/src/accordionStructuralRoot';
import { nativeStyleTree } from '../packages/material/src/nativeStyleAncestry';
import { ownedStructuralCases } from '../packages/native-host/src/ownedStructuralCases';
const Opaque = forwardRef<ViewInstance, Record<string, unknown>>(function Opaque(props, ref) {
  return <Box {...props} ref={ref} />;
});
const ForwardBox = forwardRef<ViewInstance, ViewProps & { className?: string | undefined }>(
  function ForwardBox(props, ref) {
    return <Box {...props} ref={ref} />;
  },
);
afterEach(() => {
  cleanup();
  jest.useRealTimers();
  jest.restoreAllMocks();
});
for (const Root of [undefined, Box, Opaque]) {
  test(
    'final root forwards prepared structural cases and preserves native inline priority: ' +
      (Root?.displayName ?? String(Root)),
    () => {
      const ref = createRef<ViewInstance>();
      const tree = render(
        <Accordion
          component={Root}
          ref={ref}
          testID="panel"
          sx={{ '&:first-of-type': { minHeight: 80 }, '&:last-of-type': { minHeight: 100 } }}
          style={{ minHeight: 90 }}
        >
          <AccordionSummary>Summary</AccordionSummary>
          <Box testID="body" />
        </Accordion>,
        { createNodeMock: () => ({}) },
      );
      const programme = tree.getByTestId('panel').props.ownedProgramme;
      expect(programme.schema).toBe(2);
      expect(programme.cases).toHaveLength(8);
      expect(
        programme.cases.every((value: Record<string, unknown>) => value.minHeight === 90),
      ).toBe(true);
      expect(
        tree.getByTestId('body', { includeHiddenElements: true }).props.ownedProgramme?.schema,
      ).toBe(4);
      expect(ref.current).not.toBeNull();
    },
  );
}
test.each([undefined, Box, Opaque])(
  'direction-dependent Box prepares its own edges with the physical root owner (%p)',
  (Root) => {
    const tree = render(
      <Accordion
        component={Root}
        testID="direction-owner"
        sx={{ '&:first-of-type': { direction: 'rtl' } }}
      >
        <AccordionSummary>
          <Box
            testID="inherits-direction"
            sx={{
              paddingStart: '12px',
              paddingEnd: '5px',
              left: '4px',
              boxShadow: '1px 2px 3px currentColor',
            }}
            style={{ color: PlatformColor('labelColor') }}
          />
          <Box testID="local-ltr" sx={{ direction: 'ltr', paddingStart: '12px' }} />
        </AccordionSummary>
      </Accordion>,
      { createNodeMock: () => ({}) },
    );
    const panel = tree.getByTestId('direction-owner').props.ownedProgramme;
    expect(panel).toMatchObject({ schema: 2, owner: expect.any(String), directionSource: true });
    const child = tree.getByTestId('inherits-direction').props.ownedProgramme;
    expect(child).toMatchObject({
      schema: 5,
      owner: panel.owner,
      cases: [
        { direction: 'ltr', paddingLeft: 12, paddingRight: 5 },
        { direction: 'rtl', paddingLeft: 5, paddingRight: 12 },
      ],
    });
    expect(child.cases.map((item: Record<string, unknown>) => Object.keys(item).sort())).toEqual([
      ['direction', 'paddingLeft', 'paddingRight'],
      ['direction', 'paddingLeft', 'paddingRight'],
    ]);
    expect(
      StyleSheet.flatten(tree.getByTestId('inherits-direction').props.style)?.boxShadow,
    ).toBeDefined();
    expect(tree.getByTestId('local-ltr').props.ownedProgramme?.cases).toBeUndefined();
  },
);

test.each([undefined, Opaque])(
  'direction-changing candidates require the linked renderer capability (%p)',
  (Root) => {
    const scene = (
      <Accordion
        component={Root}
        testID="target"
        sx={{
          minHeight: 70,
          '&:first-of-type': { direction: 'rtl', minHeight: 88 },
          '&:last-of-type': { minWidth: 55 },
        }}
      >
        <AccordionSummary>Summary</AccordionSummary>
      </Accordion>
    );
    const current = () => render(scene, { createNodeMock: () => ({}) });
    const stock = current();
    const stockCases = stock.getByTestId('target').props.ownedProgramme.cases;
    expect(stockCases[2]).toMatchObject({ direction: 'ltr', minHeight: 70 });
    expect(stockCases[4]).toMatchObject({ direction: 'ltr', minWidth: 55 });
    stock.unmount();

    const runtime = ownedStructuralCases!;
    Reflect.set(runtime, 'synchronizedDirectionCases', true);
    try {
      const supported = current();
      const prepared = supported.getByTestId('target').props.ownedProgramme;
      expect(prepared.directionSource).toBe(true);
      expect(prepared.cases[2]).toMatchObject({ direction: 'rtl', minHeight: 88 });
      expect(prepared.cases[4]).toMatchObject({ direction: 'ltr', minWidth: 55 });
    } finally {
      Reflect.set(runtime, 'synchronizedDirectionCases', false);
    }
  },
);

test.each([undefined, Opaque])(
  'built-in Collapse inherits the selected direction and preserves authored body overrides (%p)',
  (Root) => {
    const scene = (style?: StyleProp<NativeStyle>, sx?: SxProps) => (
      <Accordion
        component={Root}
        defaultExpanded
        sx={{ '&:first-of-type': { direction: 'rtl' } }}
        slotProps={{ transition: { testID: 'transition', style, sx } }}
      >
        <AccordionSummary>Summary</AccordionSummary>
        <Collapse in testID="body-collapse">
          <Text>Content</Text>
        </Collapse>
      </Accordion>
    );
    const stock = render(scene());
    expect(StyleSheet.flatten(stock.getByTestId('transition').props.style)?.direction).toBe('ltr');
    stock.unmount();

    const runtime = ownedStructuralCases!;
    Reflect.set(runtime, 'synchronizedDirectionCases', true);
    try {
      const patched = render(scene());
      const resolvedDirection = () =>
        StyleSheet.flatten(patched.getByTestId('transition').props.style)?.direction;
      expect(resolvedDirection()).toBeUndefined();
      expect(StyleSheet.flatten(patched.getByTestId('body-collapse').props.style)?.direction).toBe(
        'ltr',
      );
      patched.rerender(scene(undefined, { direction: 'rtl' }));
      expect(resolvedDirection()).toBe('rtl');
      patched.rerender(scene({ direction: 'ltr' }, { direction: 'rtl' }));
      expect(resolvedDirection()).toBe('ltr');
    } finally {
      Reflect.set(runtime, 'synchronizedDirectionCases', false);
    }
  },
);

const ForwardTransitionView = forwardRef<ViewInstance, ViewProps>(
  function ForwardTransitionView(props, ref) {
    return <View {...props} ref={ref} />;
  },
);

test.each([
  { component: ForwardTransitionView, path: 'component', prepared: false },
  { component: Box, path: 'component', prepared: true },
  { component: Paper, path: 'component', prepared: true },
  { component: ForwardBox, path: 'root', prepared: true },
] as const)(
  'forwarded Collapse inherits the selected Accordion direction through $path ($component)',
  ({ component, path, prepared }) => {
    const theme = createTheme({ motion: { reducedMotion: 'always' } });
    const scene = (style?: StyleProp<NativeStyle>, sx?: SxProps) => (
      <ThemeProvider theme={theme}>
        <Accordion
          defaultExpanded
          testID="transition-direction-owner"
          sx={{ '&:first-of-type': { direction: 'rtl' } }}
          slotProps={{
            transition: {
              testID: 'forwarded-transition',
              style,
              sx,
              ...(path === 'component' ? { component } : { slotProps: { root: { component } } }),
            },
          }}
        >
          <AccordionSummary>Summary</AccordionSummary>
          <Text>Body</Text>
        </Accordion>
      </ThemeProvider>
    );
    const stock = render(scene());
    expect(
      StyleSheet.flatten(stock.getByTestId('forwarded-transition').props.style)?.direction,
    ).toBe('ltr');
    stock.unmount();

    const runtime = ownedStructuralCases!;
    Reflect.set(runtime, 'synchronizedDirectionCases', true);
    try {
      const patched = render(scene());
      const host = () => patched.getByTestId('forwarded-transition').props;
      const direction = () => StyleSheet.flatten(host().style)?.direction;
      const owner = patched.getByTestId('transition-direction-owner').props.ownedProgramme;
      expect(owner.directionSource).toBe(true);
      if (prepared) {
        expect(host().ownedProgramme).toMatchObject({
          schema: 5,
          owner: owner.owner,
          cases: [{ direction: 'ltr' }, { direction: 'rtl' }],
        });
      } else {
        expect(direction()).toBeUndefined();
      }

      patched.rerender(scene(undefined, { direction: 'rtl' }));
      expect(direction()).toBe('rtl');
      expect(host().ownedProgramme?.cases).toBeUndefined();
      patched.rerender(scene({ direction: 'ltr' }, { direction: 'rtl' }));
      expect(direction()).toBe('ltr');
      expect(host().ownedProgramme?.cases).toBeUndefined();
      patched.rerender(scene({ direction: undefined }, { direction: 'rtl' }));
      expect(direction()).toBeUndefined();
      expect(host().ownedProgramme?.cases).toBeUndefined();
    } finally {
      Reflect.set(runtime, 'synchronizedDirectionCases', false);
    }
  },
);

test('the forwarded Collapse paint still takes precedence over replacement root CSS', () => {
  const Custom = forwardRef<ViewInstance, ViewProps>(function Custom(props, ref) {
    return (
      <Box
        {...props}
        ref={ref}
        className="custom"
        sx={{ '&.custom': { backgroundColor: 'red' } }}
      />
    );
  });
  const Override = forwardRef<ViewInstance, ViewProps>(function Override(props, ref) {
    return <Box {...props} ref={ref} style={[props.style, { borderRightColor: 'green' }]} />;
  });
  const theme = createTheme({ motion: { reducedMotion: 'always' } });
  const scene = (component = Custom) => (
    <ThemeProvider theme={theme}>
      <Accordion
        defaultExpanded
        sx={{ '&:first-of-type': { direction: 'rtl' } }}
        slotProps={{
          transition: {
            component,
            testID: 'replacement-collapse-paint',
            sx: { backgroundColor: 'blue', borderLeftWidth: 4, borderRightWidth: 5 },
            style: { borderStartWidth: 9 },
          },
        }}
      >
        <AccordionSummary>Summary</AccordionSummary>
        <View />
      </Accordion>
    </ThemeProvider>
  );
  const paint = (tree: ReturnType<typeof render>) =>
    tree.getByTestId('replacement-collapse-paint').props;
  const stock = render(scene());
  expect(StyleSheet.flatten(paint(stock).style)?.backgroundColor).toBe('blue');
  stock.unmount();

  const runtime = ownedStructuralCases!;
  Reflect.set(runtime, 'synchronizedDirectionCases', true);
  try {
    const tree = render(scene());
    expect(StyleSheet.flatten(paint(tree).style)?.backgroundColor).toBe('blue');
    expect(paint(tree).ownedProgramme).toMatchObject({ schema: 5 });
    tree.rerender(scene(Override));
    expect(StyleSheet.flatten(paint(tree).style)?.borderRightColor).toBe('green');
    expect(paint(tree).ownedProgramme?.cases).toEqual([{ direction: 'ltr' }, { direction: 'rtl' }]);
  } finally {
    Reflect.set(runtime, 'synchronizedDirectionCases', false);
  }
});

test.each(
  ([Box, Paper] as const).flatMap((Host) =>
    (['root', 'wrapper', 'wrapperInner'] as const).map((slot) => ({ Host, slot })),
  ),
)('composed Collapse $slot layers keep native precedence through $Host', ({ Host, slot }) => {
  const RuntimeRoot = forwardRef<ViewInstance, ViewProps>(function RuntimeRoot(
    { style, ...props },
    ref,
  ) {
    return (
      <Host
        {...props}
        ref={ref}
        sx={{ marginLeft: '3px' }}
        style={[[{ paddingStart: 99 }, style], { paddingRight: 25, borderStartColor: 'orange' }]}
      />
    );
  });
  const runtime = ownedStructuralCases!;
  const peerSelectors = runtime.peerSelectors;
  Reflect.set(runtime, 'synchronizedDirectionCases', true);
  Reflect.set(runtime, 'peerSelectors', true);
  try {
    const tree = render(
      <Accordion
        defaultExpanded
        testID="composed-cooperative-owner"
        sx={{ '&:first-of-type': { direction: 'rtl' } }}
        slotProps={{
          transition: {
            slotProps: {
              [slot]: {
                component: RuntimeRoot,
                testID: 'composed-cooperative-slot',
                sx: {
                  paddingStart: '12px',
                  paddingEnd: '5px',
                  paddingLeft: '7px',
                  borderLeftWidth: 4,
                  borderLeftColor: 'red',
                  borderRightWidth: 5,
                  borderRightColor: 'blue',
                },
                style: { borderStartWidth: 9 },
              },
            },
          },
        }}
      >
        <AccordionSummary>Summary</AccordionSummary>
        <View />
      </Accordion>,
    );

    const target = tree.getByTestId('composed-cooperative-slot').props;
    const flat = StyleSheet.flatten(target.style);
    expect(flat).toMatchObject({
      marginLeft: 3,
      paddingLeft: 7,
      paddingRight: 25,
      borderStartColor: 'orange',
      borderStartWidth: 9,
    });
    expect(flat.paddingStart).toBeUndefined();
    expect(flat.borderLeftColor).toBeUndefined();
    expect(target.ownedProgramme).toMatchObject({
      schema: 5,
      owner: tree.getByTestId('composed-cooperative-owner').props.ownedProgramme.owner,
      cases: [
        {
          borderLeftWidth: null,
          borderLeftColor: null,
          borderRightWidth: 5,
          borderRightColor: processColor('blue'),
        },
        {
          borderLeftWidth: 4,
          borderLeftColor: processColor('red'),
          borderRightWidth: null,
          borderRightColor: null,
        },
      ],
    });
  } finally {
    Reflect.set(runtime, 'peerSelectors', peerSelectors);
    Reflect.set(runtime, 'synchronizedDirectionCases', false);
  }
});

test.each([Box, Paper])(
  'a single effective native layer still protects forwarded Collapse edges through %p',
  (Host) => {
    const SingleLayer = forwardRef<ViewInstance, ViewProps>(function SingleLayer(
      { style, ...props },
      ref,
    ) {
      return <Host {...props} ref={ref} style={[style, false]} />;
    });
    const runtime = ownedStructuralCases!;
    const peerSelectors = runtime.peerSelectors;
    Reflect.set(runtime, 'synchronizedDirectionCases', true);
    Reflect.set(runtime, 'peerSelectors', true);
    try {
      const tree = render(
        <Accordion
          defaultExpanded
          sx={{ '&:first-of-type': { direction: 'rtl' } }}
          slotProps={{
            transition: {
              component: SingleLayer,
              testID: 'one-cooperative-layer',
              sx: { paddingStart: '12px', paddingEnd: '5px', paddingLeft: '7px' },
            },
          }}
        >
          <AccordionSummary>Summary</AccordionSummary>
          <View />
        </Accordion>,
      );
      const target = tree.getByTestId('one-cooperative-layer').props;
      const flat = StyleSheet.flatten(target.style);
      expect(flat).toMatchObject({ paddingLeft: 7, paddingRight: 5 });
      expect(flat.paddingStart).toBeUndefined();
      expect(target.ownedProgramme).toMatchObject({
        schema: 5,
        cases: [{ paddingRight: 5 }, { paddingRight: 12 }],
      });
    } finally {
      Reflect.set(runtime, 'synchronizedDirectionCases', false);
      Reflect.set(runtime, 'peerSelectors', peerSelectors);
    }
  },
);

test.each([Box, Paper])('composed Collapse padding follows the receiving %p direction', (Host) => {
  const FixedRtl = forwardRef<ViewInstance, ViewProps>(function FixedRtl({ style, ...props }, ref) {
    return (
      <Host {...props} ref={ref} sx={{ direction: 'rtl' }} style={[{ paddingStart: 99 }, style]} />
    );
  });
  const runtime = ownedStructuralCases!;
  const peerSelectors = runtime.peerSelectors;
  Reflect.set(runtime, 'synchronizedDirectionCases', true);
  Reflect.set(runtime, 'peerSelectors', true);
  try {
    const tree = render(
      <Accordion
        defaultExpanded
        sx={{ '&:first-of-type': { direction: 'rtl' } }}
        slotProps={{
          transition: {
            slotProps: {
              wrapperInner: {
                component: FixedRtl,
                testID: 'locally-rtl-composition',
                sx: { paddingStart: '12px', paddingEnd: '5px', paddingLeft: '7px' },
              },
            },
          },
        }}
      >
        <AccordionSummary>Summary</AccordionSummary>
        <View />
      </Accordion>,
    );
    const target = tree.getByTestId('locally-rtl-composition').props;
    const flat = StyleSheet.flatten(target.style);
    expect(flat).toMatchObject({ direction: 'rtl', paddingLeft: 7, paddingRight: 12 });
    expect(flat.paddingStart).toBeUndefined();
    expect(target.ownedProgramme?.cases).toBeUndefined();
  } finally {
    Reflect.set(runtime, 'synchronizedDirectionCases', false);
    Reflect.set(runtime, 'peerSelectors', peerSelectors);
  }
});

test('Collapse border protection leaves a plain forwarding View on its inherited logical layout', () => {
  const previous = ownedStructuralCases!;
  Reflect.set(previous, 'synchronizedDirectionCases', true);
  try {
    const theme = createTheme({ motion: { reducedMotion: 'always' } });
    const tree = render(
      <ThemeProvider theme={theme}>
        <Accordion
          defaultExpanded
          sx={{ '&:first-of-type': { direction: 'rtl' } }}
          slotProps={{
            transition: {
              component: ForwardTransitionView,
              testID: 'plain-collapse-border',
              sx: {
                borderLeftWidth: 4,
                borderRightWidth: 5,
                paddingStart: '12px',
                paddingEnd: '5px',
              },
              style: { borderStartWidth: 9 },
            },
          }}
        >
          <AccordionSummary>Summary</AccordionSummary>
          <View />
        </Accordion>
      </ThemeProvider>,
    );
    const props = tree.getByTestId('plain-collapse-border').props;
    expect(StyleSheet.flatten(props.style)).toMatchObject({ paddingStart: 12, paddingEnd: 5 });
    expect(StyleSheet.flatten(props.style)).not.toHaveProperty('direction');
    expect(props.ownedProgramme?.cases).toBeUndefined();
  } finally {
    Reflect.set(previous, 'synchronizedDirectionCases', false);
  }
});

test.each(['root', 'wrapper', 'wrapperInner'] as const)(
  'a plain forwarded Collapse %s can pass its edges to a patched core View',
  (slot) => {
    const ForwardView = forwardRef<ViewInstance, ViewProps>(function ForwardView(props, ref) {
      return <View {...props} ref={ref} />;
    });
    const theme = createTheme({ motion: { reducedMotion: 'always' } });
    const runtime = ownedStructuralCases!;
    const peerSelectors = runtime.peerSelectors;
    Reflect.set(runtime, 'synchronizedDirectionCases', true);
    Reflect.set(runtime, 'peerSelectors', true);
    try {
      const slotStyle = {
        component: ForwardView,
        testID: 'plain-forwarded-edge',
        sx: {
          paddingStart: '12px',
          paddingEnd: '5px',
          paddingLeft: '7px',
          borderLeftWidth: 4,
          borderLeftColor: 'red',
          borderRightWidth: 5,
          borderRightColor: 'blue',
        },
        style: { borderStartWidth: 9, borderStartColor: 'purple' },
      };
      const tree = render(
        <ThemeProvider theme={theme}>
          <Accordion
            defaultExpanded
            testID="plain-owner"
            sx={{ '&:first-of-type': { direction: 'rtl' } }}
            slotProps={{ transition: { slotProps: { [slot]: slotStyle } } }}
          >
            <AccordionSummary>Summary</AccordionSummary>
            <View />
          </Accordion>
        </ThemeProvider>,
      );
      const target = tree.getByTestId('plain-forwarded-edge');
      expect(StyleSheet.flatten(target.props.style)).toMatchObject({
        paddingLeft: 7,
        paddingRight: 5,
      });
      expect(StyleSheet.flatten(target.props.style)).not.toHaveProperty('paddingStart');
      expect(target.props.ownedProgramme).toMatchObject({
        schema: 5,
        owner: tree.getByTestId('plain-owner').props.ownedProgramme.owner,
        cases: [
          { borderLeftWidth: null, borderRightWidth: 5, borderLeftColor: null, paddingRight: 5 },
          { borderLeftWidth: 4, borderRightWidth: null, borderRightColor: null, paddingRight: 12 },
        ],
      });
    } finally {
      Reflect.set(runtime, 'peerSelectors', peerSelectors);
      Reflect.set(runtime, 'synchronizedDirectionCases', false);
    }
  },
);

test.each(['root', 'wrapper', 'wrapperInner'] as const)(
  'a forwarding Collapse %s keeps its native override layers in the direction cases',
  (slot) => {
    const ForwardView = forwardRef<ViewInstance, ViewProps>(function ForwardView(
      { style, ...props },
      ref,
    ) {
      return (
        <View
          {...props}
          ref={ref}
          style={[
            [{ borderLeftWidth: 4, paddingStart: 99 }, style],
            { borderStartColor: 'orange', paddingRight: 25 },
          ]}
        />
      );
    });
    const runtime = ownedStructuralCases!;
    const peerSelectors = runtime.peerSelectors;
    Reflect.set(runtime, 'synchronizedDirectionCases', true);
    Reflect.set(runtime, 'peerSelectors', true);
    try {
      const tree = render(
        <Accordion
          defaultExpanded
          sx={{ '&:first-of-type': { direction: 'rtl' } }}
          slotProps={{
            transition: {
              slotProps: {
                [slot]: {
                  component: ForwardView,
                  testID: 'composed-core-view',
                  sx: {
                    paddingStart: '12px',
                    paddingEnd: '5px',
                    paddingLeft: '7px',
                    borderLeftWidth: 4,
                    borderLeftColor: 'red',
                    borderRightWidth: 5,
                    borderRightColor: 'blue',
                  },
                  style: { borderStartWidth: 9, borderStartColor: 'purple' },
                },
              },
            },
          }}
        >
          <AccordionSummary>Summary</AccordionSummary>
          <View />
        </Accordion>,
      );
      const props = tree.getByTestId('composed-core-view').props;
      expect(StyleSheet.flatten(props.style)).toMatchObject({
        borderLeftWidth: 4,
        borderStartColor: 'orange',
        paddingLeft: 7,
        paddingRight: 25,
      });
      expect(StyleSheet.flatten(props.style).paddingStart).toBeUndefined();
      expect(props.ownedProgramme.cases).toMatchObject([
        { borderLeftColor: null, borderRightWidth: 5 },
        { borderRightColor: null },
      ]);
      expect(
        props.ownedProgramme.cases.every((item: object) =>
          ['borderLeftWidth', 'paddingRight', 'borderStartColor'].every(
            (key) => !Object.hasOwn(item, key),
          ),
        ),
      ).toBe(true);
      expect(
        props.ownedProgramme.cases.every(
          (item: object) => !Object.hasOwn(item, 'borderStartColor'),
        ),
      ).toBe(true);
    } finally {
      Reflect.set(runtime, 'peerSelectors', peerSelectors);
      Reflect.set(runtime, 'synchronizedDirectionCases', false);
    }
  },
);

test.each([
  ['logical border', { borderStartColor: 'orange' }, ['borderLeftColor']],
  ['horizontal padding shorthand', { paddingHorizontal: 25 }, ['paddingLeft', 'paddingRight']],
  ['padding shorthand', { padding: 25 }, ['paddingLeft', 'paddingRight', 'paddingTop']],
  ['border style', { borderStyle: 'solid' }, []],
] as const)(
  'a later native %s precedes generated Collapse edges',
  (_name, override, suppressed) => {
    const ForwardView = forwardRef<ViewInstance, ViewProps>(function ForwardView(
      { style, ...props },
      ref,
    ) {
      return <View {...props} ref={ref} style={[style, override]} />;
    });
    const runtime = ownedStructuralCases!;
    const peerSelectors = runtime.peerSelectors;
    Reflect.set(runtime, 'synchronizedDirectionCases', true);
    Reflect.set(runtime, 'peerSelectors', true);
    try {
      const tree = render(
        <Accordion
          defaultExpanded
          sx={{ '&:first-of-type': { direction: 'rtl' } }}
          slotProps={{
            transition: {
              slotProps: {
                wrapper: {
                  component: ForwardView,
                  testID: 'native-alias-core-view',
                  sx: {
                    paddingStart: '12px',
                    paddingEnd: '5px',
                    paddingLeft: '7px',
                    paddingTop: '4px',
                    borderLeftColor: 'red',
                    borderRightColor: 'blue',
                    ...(_name === 'border style'
                      ? { borderStyle: 'none', borderLeftWidth: 4, borderRightWidth: 5 }
                      : {}),
                  },
                  style: _name === 'border style' ? undefined : { borderStartWidth: 9 },
                },
              },
            },
          }}
        >
          <AccordionSummary>Summary</AccordionSummary>
          <View />
        </Accordion>,
      );
      const props = tree.getByTestId('native-alias-core-view').props;
      const flat = StyleSheet.flatten(props.style);
      expect(flat).toMatchObject(override);
      for (const key of suppressed) expect(flat).not.toHaveProperty(key);
      if (_name === 'logical border') {
        expect(props.ownedProgramme.cases).toMatchObject([
          { borderLeftColor: null, borderRightColor: processColor('blue') },
          { borderLeftColor: processColor('red'), borderRightColor: null },
        ]);
      } else if (_name === 'horizontal padding shorthand') {
        expect(flat).toHaveProperty('paddingTop', 4);
      } else if (_name === 'border style') {
        expect(flat).toMatchObject({ borderLeftWidth: 4, borderRightWidth: 5 });
      }
    } finally {
      Reflect.set(runtime, 'peerSelectors', peerSelectors);
      Reflect.set(runtime, 'synchronizedDirectionCases', false);
    }
  },
);

test.each(['a divergent proxy', 'a changed forwarded layer'] as const)(
  'a composed Collapse View keeps ordinary native styling for %s',
  (kind) => {
    const proxy = new Proxy({ direction: 'rtl' } as const, {
      get(target, key, receiver) {
        return key === 'direction' ? 'ltr' : Reflect.get(target, key, receiver);
      },
    });
    const ForwardView = forwardRef<ViewInstance, ViewProps>(function ForwardView(
      { style, ...props },
      ref,
    ) {
      if (kind === 'a changed forwarded layer') {
        Object.defineProperty(style, 'padding', { value: 29, enumerable: true });
      }
      const override = kind === 'a divergent proxy' ? proxy : { direction: 'ltr' as const };
      return <View {...props} ref={ref} style={[style, override]} />;
    });
    const runtime = ownedStructuralCases!;
    const peerSelectors = runtime.peerSelectors;
    Reflect.set(runtime, 'synchronizedDirectionCases', true);
    Reflect.set(runtime, 'peerSelectors', true);
    try {
      const tree = render(
        <Accordion
          defaultExpanded
          sx={{ '&:first-of-type': { direction: 'rtl' } }}
          slotProps={{
            transition: {
              slotProps: {
                wrapperInner: {
                  component: ForwardView,
                  testID: 'opaque-core-view-style',
                  sx: { paddingStart: '12px', paddingEnd: '5px', paddingLeft: '7px' },
                },
              },
            },
          }}
        >
          <AccordionSummary>Summary</AccordionSummary>
          <View />
        </Accordion>,
      );
      const props = tree.getByTestId('opaque-core-view-style').props;
      expect(StyleSheet.flatten(props.style)).toMatchObject({
        direction: 'ltr',
        paddingLeft: 7,
        paddingStart: 12,
      });
      if (kind === 'a changed forwarded layer')
        expect(StyleSheet.flatten(props.style)).toHaveProperty('padding', 29);
      expect(props.ownedProgramme?.cases).toBeUndefined();
    } finally {
      Reflect.set(runtime, 'peerSelectors', peerSelectors);
      Reflect.set(runtime, 'synchronizedDirectionCases', false);
    }
  },
);

test('a composed Collapse View resolves edges in its own native direction', () => {
  const ForwardView = forwardRef<ViewInstance, ViewProps>(function ForwardView(
    { style, ...props },
    ref,
  ) {
    return (
      <View
        {...props}
        ref={ref}
        style={[style, { direction: 'rtl', borderRightColor: undefined }]}
      />
    );
  });
  const runtime = ownedStructuralCases!;
  const peerSelectors = runtime.peerSelectors;
  Reflect.set(runtime, 'synchronizedDirectionCases', true);
  Reflect.set(runtime, 'peerSelectors', true);
  try {
    const tree = render(
      <Accordion
        defaultExpanded
        sx={{ '&:first-of-type': { direction: 'rtl' } }}
        slotProps={{
          transition: {
            slotProps: {
              wrapperInner: {
                component: ForwardView,
                testID: 'locally-directed-core-view',
                sx: {
                  paddingStart: '12px',
                  paddingEnd: '5px',
                  paddingLeft: '7px',
                  borderRightColor: 'blue',
                },
                style: { direction: 'ltr' },
              },
            },
          },
        }}
      >
        <AccordionSummary>Summary</AccordionSummary>
        <View />
      </Accordion>,
    );
    const props = tree.getByTestId('locally-directed-core-view').props;
    const flat = StyleSheet.flatten(props.style);
    expect(flat).toMatchObject({
      direction: 'rtl',
      paddingLeft: 7,
      paddingRight: 12,
      borderRightColor: undefined,
    });
    expect(props.ownedProgramme?.cases).toBeUndefined();
  } finally {
    Reflect.set(runtime, 'peerSelectors', peerSelectors);
    Reflect.set(runtime, 'synchronizedDirectionCases', false);
  }
});

test('a forwarded Collapse uses the same authored snapshot at the native terminal', () => {
  let left = 5;
  const ForwardView = forwardRef<ViewInstance, ViewProps>(function ForwardView(props, ref) {
    left = 9;
    return <View {...props} ref={ref} />;
  });
  const runtime = ownedStructuralCases!;
  const peerSelectors = runtime.peerSelectors;
  Reflect.set(runtime, 'synchronizedDirectionCases', true);
  Reflect.set(runtime, 'peerSelectors', true);
  try {
    const tree = render(
      <Accordion
        defaultExpanded
        sx={{ '&:first-of-type': { direction: 'rtl' } }}
        slotProps={{
          transition: {
            slots: { wrapperInner: ForwardView },
            slotProps: {
              wrapperInner: {
                testID: 'getter-edges',
                sx: { paddingStart: '12px', paddingEnd: '5px', paddingLeft: '7px' },
                style: {
                  get left() {
                    return left;
                  },
                },
              },
            },
          },
        }}
      >
        <AccordionSummary>Summary</AccordionSummary>
        <View />
      </Accordion>,
    );
    const props = tree.getByTestId('getter-edges').props;
    expect(StyleSheet.flatten(props.style)).toMatchObject({ left: 5, paddingLeft: 7 });
    expect(props.ownedProgramme.cases).toMatchObject([{ paddingRight: 5 }, { paddingRight: 12 }]);
  } finally {
    Reflect.set(runtime, 'peerSelectors', peerSelectors);
    Reflect.set(runtime, 'synchronizedDirectionCases', false);
  }
});

test('a forwarded Collapse border follows the replacement root’s fixed CSS direction', () => {
  const FixedRtl = forwardRef<ViewInstance, ViewProps>(function FixedRtl(props, ref) {
    return <Box {...props} ref={ref} sx={{ direction: 'rtl' }} />;
  });
  const runtime = ownedStructuralCases!;
  Reflect.set(runtime, 'synchronizedDirectionCases', true);
  try {
    const theme = createTheme({ motion: { reducedMotion: 'always' } });
    const scene = (reset = false) => (
      <ThemeProvider theme={theme}>
        <Accordion
          defaultExpanded
          sx={{ '&:first-of-type': { direction: 'rtl' } }}
          slotProps={{
            transition: {
              component: FixedRtl,
              testID: 'fixed-collapse-border',
              sx: {
                borderLeftWidth: 4,
                borderLeftColor: 'red',
                borderRightWidth: 5,
                borderRightColor: 'blue',
              },
              style: {
                borderStartWidth: 9,
                borderStartColor: 'purple',
                ...(reset && { direction: undefined }),
              },
            },
          }}
        >
          <AccordionSummary>Summary</AccordionSummary>
          <View />
        </Accordion>
      </ThemeProvider>
    );
    const tree = render(scene());
    const props = tree.getByTestId('fixed-collapse-border').props;
    const style = StyleSheet.flatten(props.style);
    expect(style).toMatchObject({
      direction: 'rtl',
      borderLeftColor: 'red',
      borderLeftWidth: 4,
      borderStartColor: 'purple',
      borderStartWidth: 9,
    });
    expect(style).not.toHaveProperty('borderRightColor');
    expect(props.ownedProgramme?.cases).toBeUndefined();

    tree.rerender(scene(true));
    const reset = tree.getByTestId('fixed-collapse-border').props;
    const resetStyle = StyleSheet.flatten(reset.style);
    expect(resetStyle.direction).toBeUndefined();
    expect(resetStyle).toMatchObject({ borderRightColor: 'blue', borderRightWidth: 5 });
    expect(resetStyle).not.toHaveProperty('borderLeftColor');
    expect(reset.ownedProgramme).toMatchObject({ schema: 5 });
  } finally {
    Reflect.set(runtime, 'synchronizedDirectionCases', false);
  }
});

test.each([undefined, Box, Paper, ForwardBox])(
  'the animated Collapse root projects native logical border precedence in both directions (%p)',
  (component) => {
    const theme = createTheme({ motion: { reducedMotion: 'always' } });
    const scene = (style?: StyleProp<NativeStyle>) => (
      <ThemeProvider theme={theme}>
        <Accordion
          defaultExpanded
          testID="collapse-owner"
          sx={{ '&:first-of-type': { direction: 'rtl' } }}
          slotProps={{
            transition: {
              ...(component ? { component } : {}),
              testID: 'collapse-border',
              sx: {
                borderLeftWidth: 4,
                borderLeftColor: 'red',
                borderRightWidth: 5,
                borderRightColor: 'blue',
              },
              style: [{ borderStartWidth: 9, borderStartColor: 'purple' }, style],
            },
          }}
        >
          <AccordionSummary>Summary</AccordionSummary>
          <View />
        </Accordion>
      </ThemeProvider>
    );
    const runtime = ownedStructuralCases!;
    Reflect.set(runtime, 'synchronizedDirectionCases', true);
    try {
      const tree = render(scene());
      const result = () => tree.getByTestId('collapse-border').props;
      const owner = tree.getByTestId('collapse-owner').props.ownedProgramme.owner;
      expect(result().ownedProgramme).toMatchObject({
        schema: 5,
        owner,
        cases: [
          { direction: 'ltr', borderLeftWidth: null, borderRightWidth: 5, borderLeftColor: null },
          { direction: 'rtl', borderLeftWidth: 4, borderRightWidth: null, borderRightColor: null },
        ],
      });
      expect(result().ownedProgramme.cases[0]).not.toHaveProperty('height');
      expect(StyleSheet.flatten(result().style)).not.toHaveProperty('borderLeftColor');
      tree.rerender(scene({ direction: 'rtl' }));
      expect(result().ownedProgramme?.cases).toBeUndefined();
      expect(StyleSheet.flatten(result().style)).not.toHaveProperty('borderRightColor');
    } finally {
      Reflect.set(runtime, 'synchronizedDirectionCases', false);
    }
  },
);

test.each([undefined, Box, Paper, ForwardBox])(
  'the named Collapse wrappers retain paint on the physical direction owner (%p)',
  (component) => {
    const theme = createTheme({ motion: { reducedMotion: 'always' } });
    const scene = (direction?: 'rtl') => {
      const frame = (testID: string) => ({
        ...(component ? { component } : {}),
        testID,
        sx: {
          borderLeftWidth: 4,
          borderLeftColor: 'red',
          borderRightWidth: 5,
          borderRightColor: 'blue',
        },
        style: { borderStartWidth: 9, borderStartColor: 'purple', ...(direction && { direction }) },
      });
      return (
        <ThemeProvider theme={theme}>
          <Accordion
            defaultExpanded
            testID="collapse-frame-owner"
            sx={{ '&:first-of-type': { direction: 'rtl' } }}
            slotProps={{
              transition: {
                slotProps: {
                  wrapper: frame('collapse-wrapper'),
                  wrapperInner: frame('collapse-inner'),
                },
              },
            }}
          >
            <AccordionSummary>Summary</AccordionSummary>
            <View />
          </Accordion>
        </ThemeProvider>
      );
    };
    const runtime = ownedStructuralCases!;
    Reflect.set(runtime, 'synchronizedDirectionCases', true);
    const peerSelectors = runtime.peerSelectors;
    Reflect.set(runtime, 'peerSelectors', true);
    try {
      const tree = render(scene());
      const frames = () => ['collapse-wrapper', 'collapse-inner'].map((id) => tree.getByTestId(id));
      const owner = tree.getByTestId('collapse-frame-owner').props.ownedProgramme.owner;
      for (const { props } of frames()) {
        expect(props.ownedProgramme).toMatchObject({
          schema: 5,
          owner,
          cases: [
            { borderLeftWidth: null, borderRightWidth: 5, borderLeftColor: null },
            { borderLeftWidth: 4, borderRightWidth: null, borderRightColor: null },
          ],
        });
        expect(StyleSheet.flatten(props.style)).not.toHaveProperty('borderLeftColor');
      }
      tree.rerender(scene('rtl'));
      for (const { props } of frames()) {
        expect(props.ownedProgramme?.cases).toBeUndefined();
        expect(StyleSheet.flatten(props.style)).not.toHaveProperty('borderRightColor');
      }
    } finally {
      Reflect.set(runtime, 'synchronizedDirectionCases', false);
      Reflect.set(runtime, 'peerSelectors', peerSelectors);
    }
  },
);

test.each([undefined, 'div'] as const)(
  'physical Accordion slots select mixed CSS edges with inherited direction (%p)',
  (component) => {
    const theme = createTheme({ motion: { reducedMotion: 'always' } });
    const scene = (style?: NativeStyle, stableEdges = false) => {
      const frame = (testID: string) => ({
        component,
        testID,
        sx: stableEdges
          ? { paddingStart: '12px', paddingEnd: '12px', paddingLeft: '7px', paddingRight: '7px' }
          : { paddingStart: '12px', paddingEnd: '5px', paddingLeft: '7px' },
        style,
      });
      return (
        <ThemeProvider theme={theme}>
          <Accordion
            defaultExpanded
            testID="slot-direction-owner"
            sx={{ '&:first-of-type': { direction: 'rtl' } }}
            slotProps={{ heading: frame('heading'), region: frame('region') }}
          >
            <AccordionSummary
              expandIcon={<View />}
              slotProps={{ content: frame('content'), expandIconWrapper: frame('icon') }}
            >
              Summary
            </AccordionSummary>
            <View />
          </Accordion>
        </ThemeProvider>
      );
    };
    const runtime = ownedStructuralCases!;
    Reflect.set(runtime, 'synchronizedDirectionCases', true);
    try {
      const tree = render(scene());
      const owner = tree.getByTestId('slot-direction-owner').props.ownedProgramme.owner;
      const programme = (slot: string) => tree.getByTestId(slot).props.ownedProgramme;
      for (const slot of ['heading', 'region', 'content', 'icon']) {
        expect(programme(slot)).toMatchObject({
          schema: 5,
          owner,
          cases: [
            { direction: 'ltr', paddingRight: 5 },
            { direction: 'rtl', paddingRight: 12 },
          ],
        });
        expect(StyleSheet.flatten(tree.getByTestId(slot).props.style)).toMatchObject({
          paddingLeft: 7,
          paddingRight: 5,
        });
      }
      tree.rerender(scene({ direction: 'ltr' }));
      for (const slot of ['heading', 'region', 'content', 'icon']) {
        expect(programme(slot).schema).toBe(4);
        expect(StyleSheet.flatten(tree.getByTestId(slot).props.style)).toMatchObject({
          direction: 'ltr',
          paddingLeft: 7,
          paddingRight: 5,
        });
      }
      tree.rerender(scene({ direction: undefined }));
      for (const slot of ['heading', 'region', 'content', 'icon']) {
        expect(programme(slot)).toMatchObject({
          schema: 5,
          cases: [{ paddingRight: 5 }, { paddingRight: 12 }],
        });
      }
      tree.rerender(scene(undefined, true));
      for (const slot of ['heading', 'region', 'content', 'icon']) {
        expect(programme(slot).schema).toBe(4);
        const style = StyleSheet.flatten(tree.getByTestId(slot).props.style);
        expect(style).toMatchObject({ paddingLeft: 7, paddingRight: 7 });
        expect(style).not.toHaveProperty('paddingStart');
        expect(style).not.toHaveProperty('paddingEnd');
        expect(style).not.toHaveProperty('direction');
      }
    } finally {
      Reflect.set(runtime, 'synchronizedDirectionCases', false);
    }
  },
);

test('a projected Accordion slot preserves relative authored typography', () => {
  const theme = createTheme({ motion: { reducedMotion: 'always' } });
  const resolved = { fontSize: 32, lineHeight: 48 };
  const inherited = applyNativeTextMetrics(resolved, resolved, {
    fontSize: '2em',
    lineHeight: 1.5,
  });
  const scene = (
    <ThemeProvider theme={theme}>
      <Box sx={{ fontSize: 10 }}>
        <Accordion
          defaultExpanded
          sx={{ '&:first-of-type': { direction: 'rtl' } }}
          slotProps={{
            heading: {
              testID: 'type-heading',
              style: inherited,
              sx: { paddingStart: '12px', paddingEnd: '5px', paddingLeft: '7px', fontSize: '11px' },
            },
          }}
        >
          <AccordionSummary>
            <Typography testID="relative-label" variant="inherit">
              Summary
            </Typography>
          </AccordionSummary>
        </Accordion>
      </Box>
    </ThemeProvider>
  );
  const ordinary = render(scene);
  expect(StyleSheet.flatten(ordinary.getByTestId('relative-label').props.style)).toMatchObject({
    fontSize: 20,
  });
  ordinary.unmount();

  const runtime = ownedStructuralCases!;
  Reflect.set(runtime, 'synchronizedDirectionCases', true);
  try {
    const projected = render(scene);
    expect(projected.getByTestId('type-heading').props.ownedProgramme).toMatchObject({ schema: 5 });
    expect(StyleSheet.flatten(projected.getByTestId('relative-label').props.style)).toMatchObject({
      fontSize: 20,
    });
  } finally {
    Reflect.set(runtime, 'synchronizedDirectionCases', false);
  }
});

test('default Summary binds the actual interactive host and retains explicit direction overrides', () => {
  const scene = (
    style: StyleProp<NativeStyle> = undefined,
    sx: SxProps | undefined = undefined,
  ) => (
    <Accordion testID="direction-owner" sx={{ '&:first-of-type': { direction: 'rtl' } }}>
      <AccordionSummary testID="owned-summary" style={style} sx={sx}>
        Title
      </AccordionSummary>
    </Accordion>
  );
  const tree = render(scene(), { createNodeMock: () => ({}) });
  const owner = tree.getByTestId('direction-owner').props.ownedProgramme.owner;
  const host = () => tree.getByTestId('owned-summary');
  expect(host().type).toBe('AltrooMUIInteractiveView');
  expect(host().props.muiDirectionOwner).toBe(owner);
  expect(host().props.muiDirectionFallbackRtl).toBe(false);
  expect(StyleSheet.flatten(host().props.style)?.direction).toBe('ltr');

  tree.rerender(scene({ direction: undefined }));
  expect(host().props.muiDirectionOwner).toBeUndefined();
  expect(StyleSheet.flatten(host().props.style)?.direction).toBeUndefined();
  tree.rerender(scene({ direction: 'ltr' }));
  expect(host().props.muiDirectionOwner).toBeUndefined();
  expect(StyleSheet.flatten(host().props.style)?.direction).toBe('ltr');
  tree.rerender(scene(undefined, { direction: 'rtl' }));
  expect(host().props.muiDirectionOwner).toBeUndefined();
  expect(StyleSheet.flatten(host().props.style)?.direction).toBe('rtl');
  tree.rerender(scene({ borderStartWidth: 9 }, { borderLeftWidth: 4, borderRightWidth: 5 }));
  expect(host().props.muiDirectionOwner).toBe(owner);
  expect(host().props.muiDirectionStyles).toEqual({
    normal: { direction: 'ltr', borderLeftWidth: null, borderRightWidth: 5 },
    last: { direction: 'rtl', borderLeftWidth: 4, borderRightWidth: null },
  });
  expect(StyleSheet.flatten(host().props.style)).toMatchObject({
    direction: 'ltr',
    borderRightWidth: 5,
    borderStartWidth: 9,
  });
  expect(StyleSheet.flatten(host().props.style)?.borderLeftWidth).toBeUndefined();
  tree.rerender(scene(undefined, { paddingStart: '12px', paddingEnd: '5px' }));
  expect(host().props.muiDirectionStyles).toEqual({
    normal: { direction: 'ltr', paddingLeft: 12, paddingRight: 5 },
    last: { direction: 'rtl', paddingLeft: 5, paddingRight: 12 },
  });
  const runtime = ownedStructuralCases!;
  const encoder = runtime.interactiveDirectionStyles;
  Reflect.set(runtime, 'interactiveDirectionStyles', undefined);
  try {
    tree.rerender(scene({ borderStartWidth: 9 }, { borderLeftWidth: 4, borderRightWidth: 5 }));
    expect(host().props.muiDirectionStyles).toBeUndefined();
    expect(host().props.muiDirectionOwner).toBeUndefined();
    tree.rerender(
      scene(
        { borderStartWidth: 9, borderEndWidth: 8 },
        { borderLeftWidth: 4, borderRightWidth: 5 },
      ),
    );
    expect(host().props.muiDirectionOwner).toBe(owner);
  } finally {
    Reflect.set(runtime, 'interactiveDirectionStyles', encoder);
  }
  tree.rerender(scene());
  expect(host().props.muiDirectionOwner).toBe(owner);
  expect(StyleSheet.flatten(host().props.style)?.direction).toBe('ltr');
});

test.each([
  ['div as alias', { as: 'div' as const }],
  ['View as alias', { as: View }],
  ['Pressable as alias', { as: Pressable }],
  ['div slot', { slots: { root: 'div' as const } }],
  ['ButtonBase slot', { slots: { root: ButtonBase } }],
])('Summary retains native direction on its %s', (_name, terminal) => {
  const ref = createRef<ViewInstance>();
  const onPress = jest.fn();
  const scene = (style?: StyleProp<NativeStyle>) => (
    <Accordion
      testID="direction-owner"
      slots={{ root: ForwardBox }}
      sx={{ '&:first-of-type': { direction: 'rtl' } }}
    >
      <AccordionSummary {...terminal} style={style} testID="summary" ref={ref} onPress={onPress}>
        Summary
      </AccordionSummary>
    </Accordion>
  );
  const tree = render(scene({ paddingStart: 12, paddingEnd: 5 }), { createNodeMock: () => ({}) });
  const owner = tree.getByTestId('direction-owner').props.ownedProgramme.owner;
  const summary = () => tree.getByTestId('summary');
  const retained = ref.current;
  expect(retained).not.toBeNull();
  expect(summary().type).toBe('AltrooMUIInteractiveView');
  expect(summary().props.muiDirectionOwner).toBe(owner);
  expect(StyleSheet.flatten(summary().props.style)).toMatchObject({
    direction: 'ltr',
    paddingStart: 12,
    paddingEnd: 5,
  });
  fireEvent.press(summary(), { nativeEvent: {} });
  expect(onPress).toHaveBeenCalledTimes(1);
  tree.rerender(scene({ direction: 'rtl', paddingStart: 8 }));
  expect(summary().props.muiDirectionOwner).toBeUndefined();
  expect(StyleSheet.flatten(summary().props.style)).toMatchObject({
    direction: 'rtl',
    paddingStart: 8,
  });
  expect(ref.current).toBe(retained);
});

test.each([Box, ForwardBox, Paper])(
  'a named Summary terminal can prepare parent-relative edges on %p',
  (Terminal) => {
    const scene = (style?: StyleProp<NativeStyle>) => (
      <Accordion testID="panel" sx={{ '&:first-of-type': { direction: 'rtl' } }}>
        <AccordionSummary
          as={Terminal}
          testID="summary"
          sx={{ paddingStart: '12px', paddingEnd: '5px' }}
          style={style}
        >
          Summary
        </AccordionSummary>
      </Accordion>
    );
    const tree = render(scene(), { createNodeMock: () => ({}) });
    const owner = tree.getByTestId('panel').props.ownedProgramme.owner;
    const summary = () => tree.getByTestId('summary');
    expect(summary().props.ownedProgramme).toMatchObject({
      schema: 5,
      owner,
      cases: [
        { direction: 'ltr', paddingLeft: 12, paddingRight: 5 },
        { direction: 'rtl', paddingLeft: 5, paddingRight: 12 },
      ],
    });
    tree.rerender(scene({ direction: 'rtl' }));
    expect(summary().props.ownedProgramme?.cases).toBeUndefined();
    expect(StyleSheet.flatten(summary().props.style)).toMatchObject({
      direction: 'rtl',
      paddingLeft: 5,
      paddingRight: 12,
    });
  },
);

test.each([{ as: View }, { slots: { root: ButtonBase } }])(
  'Summary aliases preserve native edge precedence in both directions (%p)',
  (terminal) => {
    const scene = (direction?: 'ltr' | 'rtl') => (
      <Accordion testID="panel" sx={{ '&:first-of-type': { direction: 'rtl' } }}>
        <AccordionSummary
          {...terminal}
          testID="summary"
          sx={{
            borderLeftWidth: 4,
            borderRightWidth: 5,
            paddingStart: '12px',
            paddingEnd: '5px',
            ...(direction ? { direction } : undefined),
          }}
          style={{ borderStartWidth: 9 }}
        >
          Summary
        </AccordionSummary>
      </Accordion>
    );
    const tree = render(scene(), { createNodeMock: () => ({}) });
    const summary = () => tree.getByTestId('summary');
    const owner = tree.getByTestId('panel').props.ownedProgramme.owner;
    expect(summary().props.muiDirectionOwner).toBe(owner);
    expect(summary().props.muiDirectionStyles).toEqual({
      normal: {
        direction: 'ltr',
        borderLeftWidth: null,
        borderRightWidth: 5,
        paddingLeft: 12,
        paddingRight: 5,
      },
      last: {
        direction: 'rtl',
        borderLeftWidth: 4,
        borderRightWidth: null,
        paddingLeft: 5,
        paddingRight: 12,
      },
    });
    tree.rerender(scene('rtl'));
    expect(summary().props.muiDirectionOwner).toBeUndefined();
    expect(summary().props.muiDirectionStyles).toBeUndefined();
    expect(StyleSheet.flatten(summary().props.style)).toMatchObject({
      direction: 'rtl',
      paddingLeft: 5,
      paddingRight: 12,
    });
  },
);

test('Summary keeps live physical inline getters outside the prepared direction pair', () => {
  let left = 0;
  const style = {
    get left() {
      return ++left;
    },
  };
  const tree = render(
    <Accordion sx={{ '&:first-of-type': { direction: 'rtl' } }}>
      <AccordionSummary as={View} testID="summary" sx={{ paddingStart: '12px' }} style={style}>
        Summary
      </AccordionSummary>
    </Accordion>,
  );
  const host = tree.getByTestId('summary');
  expect(StyleSheet.flatten(host.props.style)?.left).toBeGreaterThan(1);
  expect(host.props.muiDirectionStyles).toEqual({
    normal: { direction: 'ltr', paddingLeft: 12, paddingRight: 16 },
    last: { direction: 'rtl', paddingLeft: 16, paddingRight: 12 },
  });
});

test('Summary uses the ordinary inline alias participation in both direction candidates', () => {
  let reads = 0;
  const style = {
    get borderStartWidth() {
      return ++reads <= 3 ? undefined : 9;
    },
  };
  const tree = render(
    <Accordion sx={{ '&:first-of-type': { direction: 'rtl' } }}>
      <AccordionSummary
        as={View}
        testID="summary"
        sx={{ borderLeftWidth: 4, borderRightWidth: 5 }}
        style={style}
      >
        Summary
      </AccordionSummary>
    </Accordion>,
  );
  const host = tree.getByTestId('summary');
  expect(StyleSheet.flatten(host.props.style)?.borderStartWidth).toBe(9);
  expect(host.props.muiDirectionStyles).toEqual({
    normal: { direction: 'ltr', borderLeftWidth: null, borderRightWidth: 5 },
    last: { direction: 'rtl', borderLeftWidth: 4, borderRightWidth: null },
  });
});

test('direction projection does not reread native inline accessors', () => {
  function run(directional: boolean) {
    const readLeft = jest.fn(() => 7);
    const style = Object.defineProperty({}, 'left', { enumerable: true, get: readLeft });
    const tree = render(
      <Accordion sx={directional ? { '&:first-of-type': { direction: 'rtl' } } : undefined}>
        <AccordionSummary>
          <Box testID="accessor-box" sx={{ paddingStart: '12px' }} style={style} />
        </AccordionSummary>
      </Accordion>,
      { createNodeMock: () => ({}) },
    );
    const props = tree.getByTestId('accessor-box').props;
    expect(props.ownedProgramme?.schema).toBe(directional ? 5 : 4);
    expect(StyleSheet.flatten(props.style)?.left).toBe(7);
    tree.unmount();
    return readLeft.mock.calls.length;
  }
  expect(run(true)).toBe(run(false));
});

test('an unrelated inline shadow value is never inspected by direction preparation', () => {
  const reflect = jest.fn(() => {
    throw new Error('unexpected prototype observation');
  });
  const shadowOffset = new Proxy({ width: 1, height: 2 }, { getPrototypeOf: reflect });
  const tree = render(
    <Accordion sx={{ '&:first-of-type': { direction: 'rtl' } }}>
      <AccordionSummary>
        <Box testID="opaque-shadow" sx={{ paddingStart: '12px' }} style={{ shadowOffset }} />
      </AccordionSummary>
    </Accordion>,
    { createNodeMock: () => ({}) },
  );
  const props = tree.getByTestId('opaque-shadow').props;
  expect(props.ownedProgramme.schema).toBe(5);
  expect(
    props.ownedProgramme.cases.every(
      (item: Record<string, unknown>) => !Object.hasOwn(item, 'shadowOffset'),
    ),
  ).toBe(true);
  expect(reflect).not.toHaveBeenCalled();
});

test('expanded reorder keeps the resting and moving margin on its one source clock', () => {
  jest.useFakeTimers();
  jest
    .spyOn(globalThis, 'requestAnimationFrame')
    .mockImplementation(
      (callback) => setTimeout(() => callback(performance.now()), 16) as unknown as number,
    );
  jest.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation((id) => clearTimeout(id));
  const theme = createTheme({
    motion: { reducedMotion: 'never' },
    transitions: { duration: { shortest: 100 }, easing: { easeInOut: 'linear' } },
  });
  const parent = { children: [] as object[] };
  const host = { parentElement: parent, tagName: 'RN:AltrooMUIStructuralView', isConnected: true };
  const tail = { tagName: 'RN:View' };
  parent.children = [{ tagName: 'RN:View' }, host, tail];
  const tree = render(
    <ThemeProvider theme={theme}>
      <Accordion expanded testID="panel">
        <AccordionSummary>Summary</AccordionSummary>
        <Text>Body</Text>
      </Accordion>
    </ThemeProvider>,
    {
      createNodeMock: (node) =>
        (node.props as { testID?: string }).testID === 'panel' ? host : {},
    },
  );
  const margins = () =>
    tree
      .getByTestId('panel')
      .props.ownedProgramme.cases.map((value: Record<string, unknown>) => value.marginTop);
  expect(margins()).toEqual(Array(8).fill(16));
  parent.children = [host, tail];
  act(() => nativeStyleTree.changed());
  // The new first-of-type endpoint cannot pre-empt the resting presentation.
  expect(margins()).toEqual(Array(8).fill(16));
  act(() => jest.advanceTimersByTime(48));
  expect(margins()[0]).toBeGreaterThan(0);
  expect(margins()[0]).toBeLessThan(16);
  expect(new Set(margins()).size).toBe(1);
  act(() => jest.advanceTimersByTime(150));
  expect(margins()).toEqual(Array(8).fill(0));
});

function RetainedCounter() {
  const [count, setCount] = useState(0);
  return (
    <Text testID="retained-count" onPress={() => setCount((value) => value + 1)}>
      {count}
    </Text>
  );
}
for (const Root of [undefined, Box, Opaque]) {
  test(
    'toggling conditional text keeps the owned host, ref and descendant state: ' + String(Root),
    () => {
      const ref = createRef<ViewInstance>();
      const scene = (conditional: boolean) => (
        <Accordion
          component={Root}
          ref={ref}
          testID="panel"
          sx={conditional ? { '&:first-of-type': { color: 'red' } } : undefined}
        >
          <AccordionSummary>
            <RetainedCounter />
          </AccordionSummary>
        </Accordion>
      );
      const tree = render(scene(false), { createNodeMock: () => ({}) });
      const host = ref.current;
      fireEvent.press(tree.getByTestId('retained-count'));
      tree.rerender(scene(true));
      const programme = tree.getByTestId('panel').props.ownedProgramme;
      expect(programme.schema).toBe(2);
      expect(programme.cases[2].borderTopLeftRadius ?? programme.cases[2].borderRadius).toBe(4);
      expect(programme.cases[0].borderTopLeftRadius ?? programme.cases[0].borderRadius).toBe(0);
      expect(
        programme.cases.every((value: Record<string, unknown>) => !Object.hasOwn(value, 'color')),
      ).toBe(true);
      expect(tree.getByTestId('retained-count')).toHaveTextContent('1');
      expect(ref.current).toBe(host);
      tree.rerender(scene(false));
      expect(tree.getByTestId('panel').props.ownedProgramme.schema).toBe(2);
      expect(tree.getByTestId('retained-count')).toHaveTextContent('1');
      expect(ref.current).toBe(host);
    },
  );
}

for (const Root of [Box, Paper]) {
  test('owned case table refreshes when a foreign cache expires: ' + String(Root), () => {
    const a = createNativeStyleCache({ key: 'owned-case-source' });
    const b = createNativeStyleCache({ key: 'owned-case-target' });
    let tree: ReturnType<typeof render> | undefined;
    try {
      const Warm = styled(View)({ padding: 1 });
      const warm = render(
        <NativeStyleCacheProvider value={b}>
          <Warm />
        </NativeStyleCacheProvider>,
      );
      warm.unmount();
      let captured: StyleProp<NativeStyle> = undefined;
      const produce = jest.fn(({ style }: { style?: StyleProp<NativeStyle> }) => {
        captured = style;
        return null;
      });
      const Producer = styled(produce)({ backgroundColor: 'red' });
      const producer = render(
        <NativeStyleCacheProvider value={a}>
          <Producer />
        </NativeStyleCacheProvider>,
      );
      producer.unmount();
      const sx = jest.fn(() => ({ backgroundColor: 'blue' }));
      const ref = createRef<ViewInstance>();
      tree = render(
        <NativeStyleCacheProvider value={b}>
          <AccordionStructuralRootContext.Provider value="owned-cache-target">
            <Root
              ref={ref}
              className="owned-cache-target"
              testID="cache-root"
              style={captured}
              sx={sx}
            >
              <RetainedCounter />
            </Root>
          </AccordionStructuralRootContext.Provider>
        </NativeStyleCacheProvider>,
        { createNodeMock: () => ({}) },
      );
      const target = tree;
      const paint = () =>
        processColor(
          StyleSheet.flatten(target.getByTestId('cache-root').props.style)?.backgroundColor,
        );
      const colors = () =>
        target
          .getByTestId('cache-root')
          .props.ownedProgramme.cases.map(
            (value: Record<string, unknown>) => value.backgroundColor,
          );
      const host = ref.current;
      expect(paint()).toBe(processColor('red'));
      expect(colors()).toEqual(Array(8).fill(processColor('red')));
      fireEvent.press(target.getByTestId('retained-count'));
      act(() => a.reset());
      expect(paint()).toBe(processColor('blue'));
      expect(colors()).toEqual(Array(8).fill(processColor('blue')));
      expect(ref.current).toBe(host);
      expect(target.getByTestId('retained-count')).toHaveTextContent('1');
      expect(produce).toHaveBeenCalledTimes(1);
      expect(sx).toHaveBeenCalledTimes(1);
    } finally {
      tree?.unmount();
      a.dispose();
      b.dispose();
    }
  });
}

test('cache projection rechecks conditional text while retaining its native host', () => {
  const a = createNativeStyleCache({ key: 'case-text-source' });
  const b = createNativeStyleCache({ key: 'case-text-target' });
  let tree: ReturnType<typeof render> | undefined;
  try {
    let captured: StyleProp<NativeStyle> = undefined;
    const Producer = styled(({ style }: { style?: StyleProp<NativeStyle> }) => {
      captured = style;
      return null;
    })({ '&:first-of-type': { color: 'red' } });
    const producer = render(
      <NativeStyleCacheProvider value={a}>
        <Producer />
      </NativeStyleCacheProvider>,
    );
    producer.unmount();
    const ref = createRef<ViewInstance>();
    tree = render(
      <NativeStyleCacheProvider value={b}>
        <AccordionStructuralRootContext.Provider value="text-cache-root">
          <Box
            ref={ref}
            className="text-cache-root"
            testID="text-cache-root"
            style={captured}
            sx={{ minHeight: 48, '&:first-of-type': { minHeight: 80 } }}
          >
            <RetainedCounter />
          </Box>
        </AccordionStructuralRootContext.Provider>
      </NativeStyleCacheProvider>,
      { createNodeMock: () => ({}) },
    );
    const target = tree;
    const cases = () => target.getByTestId('text-cache-root').props.ownedProgramme.cases;
    const host = ref.current;
    expect(cases()[2].minHeight).toBe(80);
    expect(cases()[0].minHeight).toBe(48);
    fireEvent.press(target.getByTestId('retained-count'));
    act(() => a.reset());
    expect(cases()[2].minHeight).toBe(80);
    expect(cases()[0].minHeight).toBe(48);
    expect(ref.current).toBe(host);
    expect(target.getByTestId('retained-count')).toHaveTextContent('1');
  } finally {
    tree?.unmount();
    a.dispose();
    b.dispose();
  }
});

for (const Root of [undefined, Box, Opaque]) {
  test('separator projects panel facts through the final root: ' + String(Root), () => {
    const source = jest.fn(() => ({
      '&::before': { height: 4, backgroundColor: '#ff00ff' },
      '&:last-of-type::before': { height: 6 },
    }));
    const tree = render(
      <ThemeProvider theme={createTheme({ motion: { reducedMotion: 'always' } })}>
        <Accordion component={Root} testID="parent-panel" sx={source}>
          <AccordionSummary>Projected panel</AccordionSummary>
        </Accordion>
      </ThemeProvider>,
      { createNodeMock: () => ({}) },
    );
    const before = tree.getByTestId('mui-accordion-before', { includeHiddenElements: true });
    const programme = before.props.ownedProgramme;
    expect(programme.basis).toBe('parent');
    expect(programme.owner).toBe(tree.getByTestId('parent-panel').props.ownedProgramme.owner);
    expect(programme.owner).toMatch(/^altroo-accordion-root-/);
    expect(programme.cases.map((value: Record<string, unknown>) => value.display)).toEqual([
      null,
      null,
      'none',
      'none',
      null,
      null,
      'none',
      'none',
    ]);
    expect(programme.cases.map((value: Record<string, unknown>) => value.height)).toEqual([
      4, 4, 4, 4, 6, 6, 6, 6,
    ]);
    expect(before.props.pointerEvents).toBe('none');
    expect(before.props.accessibilityElementsHidden).toBe(true);
    expect(tree.getByTestId('parent-panel').props.ownedProgramme.basis).toBeUndefined();
    expect(source).toHaveBeenCalledTimes(1);
  });
}

const PlainViewRoot = forwardRef<ViewInstance, Record<string, unknown>>(
  function PlainViewRoot(props, ref) {
    return <View {...props} ref={ref} />;
  },
);
for (const Root of [View, PlainViewRoot]) {
  test(
    'native View root refreshes retained CSS when a foreign cache expires: ' + String(Root),
    () => {
      const a = createNativeStyleCache({ key: 'direct-case-source' });
      const b = createNativeStyleCache({ key: 'direct-case-target' });
      let tree: ReturnType<typeof render> | undefined;
      try {
        const Warm = styled(View)({ padding: 1 });
        const warm = render(
          <NativeStyleCacheProvider value={b}>
            <Warm />
          </NativeStyleCacheProvider>,
        );
        warm.unmount();
        let captured: StyleProp<NativeStyle> = undefined;
        const produce = jest.fn(({ style }: { style?: StyleProp<NativeStyle> }) => {
          captured = style;
          return null;
        });
        const Producer = styled(produce)({ backgroundColor: 'red' });
        const producer = render(
          <NativeStyleCacheProvider value={a}>
            <Producer />
          </NativeStyleCacheProvider>,
        );
        producer.unmount();
        const source = jest.fn(() => ({ backgroundColor: 'blue' }));
        const ref = createRef<ViewInstance>();
        tree = render(
          <NativeStyleCacheProvider value={b}>
            <Accordion
              ref={ref}
              testID="direct-cache-root"
              slotProps={{ root: { as: Root } }}
              style={captured}
              sx={source}
            >
              <AccordionSummary>
                <RetainedCounter />
              </AccordionSummary>
            </Accordion>
          </NativeStyleCacheProvider>,
          { createNodeMock: () => ({}) },
        );
        const target = tree;
        const paint = () =>
          processColor(
            StyleSheet.flatten(target.getByTestId('direct-cache-root').props.style)
              ?.backgroundColor,
          );
        const cases = () =>
          target
            .getByTestId('direct-cache-root')
            .props.ownedProgramme.cases.map(
              (value: Record<string, unknown>) => value.backgroundColor,
            );
        const host = ref.current;
        expect(paint()).toBe(processColor('red'));
        if (Root === View) expect(cases()).toEqual(Array(8).fill(processColor('red')));
        fireEvent.press(target.getByTestId('retained-count'));
        act(() => a.reset());
        expect(paint()).toBe(processColor('blue'));
        if (Root === View) expect(cases()).toEqual(Array(8).fill(processColor('blue')));
        expect(ref.current).toBe(host);
        expect(target.getByTestId('retained-count')).toHaveTextContent('1');
        expect(produce).toHaveBeenCalledTimes(1);
        expect(source).toHaveBeenCalledTimes(1);
      } finally {
        tree?.unmount();
        a.dispose();
        b.dispose();
      }
    },
  );
}
const MemoPaper = memo(Paper);
const NestedMemoPaper = memo(MemoPaper);
for (const Root of [Paper, MemoPaper, NestedMemoPaper]) {
  test(
    'unrelated cache commits preserve Paper callbacks: ' +
      (Root === Paper ? 'Paper' : Root === MemoPaper ? 'memo(Paper)' : 'nested memo(Paper)'),
    () => {
      const cache = createNativeStyleCache({ key: 'unrelated-paper-refresh' });
      const override = jest.fn(() => ({ backgroundColor: 'white' }));
      let panel: ReturnType<typeof render> | undefined;
      let other: ReturnType<typeof render> | undefined;
      try {
        const theme = createTheme({
          components: { MuiPaper: { styleOverrides: { root: override } } },
        });
        panel = render(
          <ThemeProvider theme={theme}>
            <Accordion slotProps={{ root: { as: Root } }}>
              <AccordionSummary>Stable source</AccordionSummary>
            </Accordion>
          </ThemeProvider>,
          { createNodeMock: () => ({}) },
        );
        const calls = override.mock.calls.length;
        expect(calls).toBeGreaterThan(0);
        const Foreign = styled(View)({ opacity: 0.6 });
        other = render(
          <NativeStyleCacheProvider value={cache}>
            <Foreign />
          </NativeStyleCacheProvider>,
        );
        expect(override).toHaveBeenCalledTimes(calls);
      } finally {
        other?.unmount();
        panel?.unmount();
        cache.dispose();
      }
    },
  );
}

for (const Root of [undefined, Box, Opaque]) {
  test(
    'final emitted CSS carries the exact source owner without changing class identity: ' +
      String(Root),
    () => {
      const a = {},
        b = {};
      const tree = render(
        <>
          <Accordion component={Root} expanded testID="owner-a">
            <AccordionSummary>A</AccordionSummary>
            <Text>Body</Text>
          </Accordion>
          <Accordion component={Root} expanded testID="owner-b">
            <AccordionSummary>B</AccordionSummary>
            <Text>Body</Text>
          </Accordion>
        </>,
        {
          createNodeMock: (node) =>
            (node.props as { testID?: string }).testID === 'owner-a'
              ? a
              : (node.props as { testID?: string }).testID === 'owner-b'
                ? b
                : {},
        },
      );
      const left = nativeStyleTree.exactHostStyle(a)!.sourceClasses!;
      const right = nativeStyleTree.exactHostStyle(b)!.sourceClasses!;
      const leftOwner = tree.getByTestId('owner-a').props.ownedProgramme.owner;
      const rightOwner = tree.getByTestId('owner-b').props.ownedProgramme.owner;
      expect(leftOwner).not.toBe(rightOwner);
      expect(left.map(({ cacheKey, css }) => ({ cacheKey, css }))).toEqual(
        right.map(({ cacheKey, css }) => ({ cacheKey, css })),
      );
      expect(left.some((token) => token.selectorOwners?.includes(leftOwner))).toBe(true);
      expect(right.some((token) => token.selectorOwners?.includes(rightOwner))).toBe(true);
      expect(left.some((token) => token.selectorOwners?.includes(rightOwner))).toBe(false);
    },
  );
}
