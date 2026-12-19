// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
// Host doubles verify declaration/ancestry bindings. Release iOS verifies paint.
jest.mock('react-native', () => {
  const actual = jest.requireActual('react-native');
  return Object.defineProperties(
    {},
    {
      ...Object.getOwnPropertyDescriptors(actual),
      View: { value: 'View', enumerable: true, configurable: true },
      findNodeHandle: { value: () => null, enumerable: true },
    },
  );
});
jest.mock('../packages/native-host/src/AltrooMUITextColorMarkerNativeComponent', () => ({
  __esModule: true,
  default: 'ColorMarker',
}));
jest.mock('../packages/native-host/src/ownedStyleBootstrap', () => {
  const profile = {
    schema: 1,
    rn: '0.88.1',
    get platform() {
      return require('react-native').Platform.OS;
    },
    styleKeys: require('../packages/native-host/src/ownedStyleVocabulary').ownedStyleVocabulary
      .sha256,
    nativeCSSParsing:
      require('react-native/Libraries/Components/View/ReactNativeStyleAttributes')
        .colorAttribute === true,
    cppPropsIteratorSetter: false,
    accumulatedRawPropsAndroid: false,
    exclusivePropsAndroid: false,
    propsReconciliationAndroid: false,
  };
  return {
    supportsInheritedTextColors: () => true,
    supportsDistinctTextDecoration: () => true,
    supportsStructuralTextDecoration: () => true,
    supportsStructuralTextShadow: () => true,
    supportsCurrentColorShadow: () => true,
    supportsPeerStyleIdentity: () => false,
    supportsStructuralCases: () => true,
    supportsParentStructuralCases: () => true,
    requireOwnedStyleProfile: () => profile,
  };
});
jest.mock('../packages/native-host/src/ownedStructuralCases', () => ({
  ownedStructuralCases: {
    parentSelectors: true,
    profile: require('../packages/native-host/src/ownedStyleBootstrap').requireOwnedStyleProfile(),
    activation: { acquire: () => () => {} },
    Native: require('react-native').View,
    encode: require('../packages/native-host/src/ownedStyleEncoding').encodeStructuralCases,
  },
}));
import { forwardRef, cloneElement, isValidElement, Children } from 'react';
import {
  Platform,
  PlatformColor,
  Text,
  View,
  processColor,
  type ViewInstance,
  type ViewProps,
  type StyleProp,
  type TextStyle,
} from 'react-native';
import { render, cleanup } from '@testing-library/react-native';
import {
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Typography,
  Box,
  ThemeProvider,
  createTheme,
} from '@altroo/mui-native';
import { NativeTextScope, styled } from '@altroo/mui-native-system';
import { NativeTextColorMarker } from '@altroo/mui-native-host/internal/structural-root';
const StyledText = styled(Text)({});
const Opaque = forwardRef<ViewInstance, Record<string, unknown>>(function Opaque(props, ref) {
  return <Box {...props} ref={ref} />;
});
afterEach(() => {
  cleanup();
  jest.restoreAllMocks();
});
const theme = createTheme({ motion: { reducedMotion: 'always' } });
const source = { color: '#0000ff', '&:first-of-type': { color: '#ff0000' } };
function marker(node: ReturnType<typeof render>['root']) {
  return node.findByType('ColorMarker' as never).props.colorProgramme;
}
for (const Root of [undefined, Box, Opaque]) {
  test(
    'actual source root binds inherited text and keeps equal-valued overrides authored: ' +
      String(Root),
    () => {
      const tree = render(
        <ThemeProvider theme={theme}>
          <Accordion component={Root} testID="panel" sx={source}>
            <AccordionSummary>
              <Typography variant="inherit" testID="inherited">
                Inherited
              </Typography>
              <Typography variant="inherit" testID="native" style={{ color: '#0000ff' }}>
                Native
              </Typography>
              <Typography variant="inherit" testID="css" sx={{ color: '#0000ff' }}>
                CSS
              </Typography>
              <Box style={{ color: '#0000ff' }}>
                <Typography variant="inherit" testID="barrier">
                  Barrier
                </Typography>
              </Box>
              <StyledText testID="styled">Styled</StyledText>
            </AccordionSummary>
          </Accordion>
        </ThemeProvider>,
      );
      const programme = tree.getByTestId('panel').props.ownedProgramme;
      expect(programme.textColors.colors).toEqual(
        Array.from({ length: 8 }, (_, facts) => processColor(facts & 2 ? '#ff0000' : '#0000ff')),
      );
      expect(marker(tree.getByTestId('inherited'))).toMatchObject({
        owner: programme.owner,
        key: programme.textColors.key,
      });
      expect(marker(tree.getByTestId('styled'))).toMatchObject({
        owner: programme.owner,
        key: programme.textColors.key,
      });
      for (const id of ['native', 'css', 'barrier'])
        expect(marker(tree.getByTestId(id))).toMatchObject({
          owner: '',
          key: '',
          ordinary: processColor('#0000ff'),
        });
    },
  );
}
test('removing conditional colors clears bindings while preserving the actual Text root', () => {
  const renderTree = (conditional: boolean) => (
    <ThemeProvider theme={theme}>
      <Accordion testID="panel" sx={conditional ? source : { color: '#0000ff' }}>
        <AccordionSummary>
          <Typography variant="inherit" testID="glyph">
            Retained
          </Typography>
        </AccordionSummary>
      </Accordion>
    </ThemeProvider>
  );
  const tree = render(renderTree(true));
  const host = tree.getByTestId('glyph');
  expect(marker(host).owner).not.toBe('');
  tree.rerender(renderTree(false));
  expect(tree.getByTestId('glyph')).toBe(host);
  expect(marker(tree.getByTestId('glyph'))).toMatchObject({
    owner: '',
    key: '',
    ordinary: processColor('#0000ff'),
  });
  expect(tree.getByTestId('panel').props.ownedProgramme).not.toHaveProperty('textColors');
});

for (const kind of ['generated', 'stock'] as const) {
  test(
    'a custom root can reauthor normalized ' + kind + ' text without stale or duplicate bindings',
    () => {
      const Rewrite = forwardRef<ViewInstance, ViewProps>(function Rewrite(
        { children, ...props },
        ref,
      ) {
        const rewritten = Children.map(children, (child) =>
          isValidElement<{ style?: StyleProp<TextStyle> }>(child)
            ? cloneElement(child, { style: [child.props.style, { color: '#0000ff' }] })
            : child,
        );
        return kind === 'generated' ? (
          <View {...props} ref={ref}>
            {rewritten}
          </View>
        ) : (
          <Box {...props} ref={ref}>
            {rewritten}
          </Box>
        );
      });
      const tree = render(
        <ThemeProvider theme={theme}>
          <Accordion expanded sx={source}>
            <AccordionSummary>Summary</AccordionSummary>
            <Box component={Rewrite} testID="rewritten">
              {kind === 'generated' ? 'Literal' : <Text>Literal</Text>}
            </Box>
          </Accordion>
        </ThemeProvider>,
      );
      const node = tree.getByTestId('rewritten');
      const markers = node.findAllByType('ColorMarker' as never);
      expect(markers).toHaveLength(1);
      expect(markers[0].props.colorProgramme).toMatchObject({
        owner: '',
        key: '',
        ordinary: processColor('#0000ff'),
      });
    },
  );
}

for (const keyword of ['inherit', 'unset', 'currentColor']) {
  test('CSS color ' + keyword + ' keeps the source binding', () => {
    const tree = render(
      <ThemeProvider theme={theme}>
        <Accordion testID="panel" sx={source}>
          <AccordionSummary>
            <Typography variant="inherit" testID="keyword" sx={{ color: keyword }}>
              Keyword
            </Typography>
          </AccordionSummary>
        </Accordion>
      </ThemeProvider>,
    );
    expect(marker(tree.getByTestId('keyword'))).toMatchObject({
      owner: tree.getByTestId('panel').props.ownedProgramme.owner,
    });
  });
}

test('a nested inherited Accordion keeps outer color authority while its default Paper is a barrier', () => {
  const tree = render(
    <ThemeProvider theme={theme}>
      <Accordion expanded testID="outer" sx={source}>
        <AccordionSummary>Outer</AccordionSummary>
        <Accordion expanded testID="inner-inherit" sx={{ color: 'inherit' }}>
          <AccordionSummary>
            <Typography variant="inherit" testID="nested-inherit">
              Nested
            </Typography>
          </AccordionSummary>
        </Accordion>
        <Accordion expanded testID="inner-default">
          <AccordionSummary>
            <Typography variant="inherit" testID="nested-default">
              Default
            </Typography>
          </AccordionSummary>
        </Accordion>
      </Accordion>
    </ThemeProvider>,
  );
  expect(marker(tree.getByTestId('nested-inherit')).owner).toBe(
    tree.getByTestId('outer').props.ownedProgramme.owner,
  );
  expect(marker(tree.getByTestId('nested-default')).owner).toBe('');
});

for (const wrap of ['fragment', 'array'] as const) {
  test('rebase retained normalized Text children through ' + wrap, () => {
    const Rewrite = forwardRef<ViewInstance, ViewProps>(function Rewrite(
      { children, ...props },
      ref,
    ) {
      return (
        <Box {...props} ref={ref}>
          {Children.map(children, (child) =>
            isValidElement<{ style?: StyleProp<TextStyle>; children?: React.ReactNode }>(child)
              ? cloneElement(child, {
                  style: [child.props.style, { color: '#0000ff' }],
                  children:
                    wrap === 'fragment' ? (
                      <>{child.props.children}</>
                    ) : (
                      [child.props.children, ' suffix']
                    ),
                })
              : child,
          )}
        </Box>
      );
    });
    const tree = render(
      <ThemeProvider theme={theme}>
        <Accordion expanded sx={source}>
          <AccordionSummary>Summary</AccordionSummary>
          <Box component={Rewrite} testID="wrapped">
            <Text>Literal</Text>
          </Box>
        </Accordion>
      </ThemeProvider>,
    );
    const markers = tree.getByTestId('wrapped').findAllByType('ColorMarker' as never);
    expect(markers).toHaveLength(1);
    expect(markers[0].props.colorProgramme).toMatchObject({
      owner: '',
      key: '',
      ordinary: processColor('#0000ff'),
    });
  });
}

test('cloning normalized Text with the same emitted style reauthors that native color', () => {
  const Rewrite = forwardRef<ViewInstance, ViewProps>(function Rewrite(
    { children, ...props },
    ref,
  ) {
    return (
      <Box {...props} ref={ref}>
        {Children.map(children, (child) =>
          isValidElement<{ style?: StyleProp<TextStyle> }>(child)
            ? cloneElement(child, { style: child.props.style })
            : child,
        )}
      </Box>
    );
  });
  const tree = render(
    <ThemeProvider theme={theme}>
      <Accordion expanded sx={source}>
        <AccordionSummary>Summary</AccordionSummary>
        <Box component={Rewrite} testID="same-style">
          <Text>Literal</Text>
        </Box>
      </Accordion>
    </ThemeProvider>,
  );
  const markers = tree.getByTestId('same-style').findAllByType('ColorMarker' as never);
  expect(markers).toHaveLength(1);
  expect(markers[0].props.colorProgramme).toMatchObject({
    owner: '',
    key: '',
    ordinary: processColor('#0000ff'),
  });
});
test.each(['inherit', 'unset', 'currentColor'])(
  'a root %s branch materializes its actual blue parent rather than native default',
  (keyword) => {
    const tree = render(
      <ThemeProvider theme={theme}>
        <Box sx={{ color: '#0000ff' }}>
          <Accordion
            testID="inherited-root"
            sx={{ color: keyword, '&:first-of-type': { color: '#ff0000' } }}
          >
            <AccordionSummary>
              <Typography variant="inherit">Inherited</Typography>
            </AccordionSummary>
          </Accordion>
        </Box>
      </ThemeProvider>,
    );
    const bank = tree.getByTestId('inherited-root').props.ownedProgramme.textColors;
    expect(bank.ordinary).toBe(processColor('#0000ff'));
    expect(bank.colors).toEqual(
      Array.from({ length: 8 }, (_, facts) => processColor(facts & 2 ? '#ff0000' : '#0000ff')),
    );
  },
);
test('equal colors with changing authored inheritance still prepare a source bank', () => {
  const tree = render(
    <ThemeProvider theme={theme}>
      <Accordion expanded sx={source}>
        <AccordionSummary>Outer</AccordionSummary>
        <Accordion
          testID="switching"
          sx={{ color: '#0000ff', '&:first-of-type': { color: 'inherit' } }}
        >
          <AccordionSummary>
            <Typography variant="inherit" testID="switching-text">
              Inner
            </Typography>
          </AccordionSummary>
        </Accordion>
      </Accordion>
    </ThemeProvider>,
  );
  const programme = tree.getByTestId('switching').props.ownedProgramme;
  expect(programme.textColors.colors).toEqual(Array(8).fill(processColor('#0000ff')));
  expect(programme.textColorBarriers & 4).toBe(0);
  expect(programme.textColorBarriers & 1).toBe(1);
  expect(marker(tree.getByTestId('switching-text')).owner).toBe(programme.owner);
});

test('rebasing uses React child traversal without calling a caller array map', () => {
  const content = ['Literal', ' text'];
  Object.defineProperty(content, 'map', {
    value: () => {
      throw Error('caller map must not run');
    },
  });
  const tree = render(
    <ThemeProvider theme={theme}>
      <Accordion expanded sx={source}>
        <AccordionSummary>Summary</AccordionSummary>
        <Box>
          <Text testID="array-children">{content}</Text>
        </Box>
      </Accordion>
    </ThemeProvider>,
  );
  expect(tree.getByTestId('array-children')).toBeTruthy();
});

for (const value of [undefined, null]) {
  test(
    'a normalized View color reset preserves effective outer inheritance: ' + String(value),
    () => {
      const tree = render(
        <ThemeProvider theme={theme}>
          <Accordion expanded testID="reset-source" sx={source}>
            <AccordionSummary>Outer</AccordionSummary>
            <Box style={{ color: value }}>
              <Typography variant="inherit" testID="reset-box">
                Reset
              </Typography>
            </Box>
            <Accordion expanded testID="reset-inner" style={{ color: value }}>
              <AccordionSummary>
                <Typography variant="inherit" testID="reset-inner-text">
                  Inner
                </Typography>
              </AccordionSummary>
            </Accordion>
          </Accordion>
        </ThemeProvider>,
      );
      const owner = tree.getByTestId('reset-source').props.ownedProgramme.owner;
      expect(marker(tree.getByTestId('reset-box')).owner).toBe(owner);
      expect(marker(tree.getByTestId('reset-inner-text')).owner).toBe(owner);
      expect(tree.getByTestId('reset-inner').props.ownedProgramme.textColorBarriers).toBe(0);
    },
  );
}

test('an inner bank below a passive authored color scope binds no outer parent palette', () => {
  const tree = render(
    <ThemeProvider theme={theme}>
      <Accordion expanded sx={source}>
        <AccordionSummary>Outer</AccordionSummary>
        <Box sx={{ color: '#0000ff' }}>
          <Accordion
            testID="passive-inner"
            sx={{ color: 'inherit', '&:first-of-type': { color: '#ff0000' } }}
          >
            <AccordionSummary>
              <Typography variant="inherit">Inner</Typography>
            </AccordionSummary>
          </Accordion>
        </Box>
      </Accordion>
    </ThemeProvider>,
  );
  expect(tree.getByTestId('passive-inner').props.ownedProgramme.textColors.parent).toBeNull();
});

test.each([
  ['ios', 'blue'],
  ['ios', 0x0000ffff],
  ['android', 'blue'],
  ['android', 0x0000ffff],
] as const)(
  'the %s Text marker receives both paint roles with %s and a retained clear',
  (platform, color) => {
    jest.replaceProperty(Platform, 'OS', platform);
    expect(processColor('red')).toBe(platform === 'android' ? -65536 : 0xffff0000);
    function scene(clear: boolean) {
      return (
        <ThemeProvider theme={theme}>
          <Accordion defaultExpanded>
            <AccordionSummary>Account</AccordionSummary>
            <AccordionDetails sx={{ textDecoration: 'underline dotted red' }}>
              <Typography
                variant="inherit"
                testID="distinct-paint"
                sx={{ textDecoration: 'line-through double', textDecorationColor: color }}
                style={clear ? { textDecorationLine: 'none' } : undefined}
              >
                Text
              </Typography>
            </AccordionDetails>
          </Accordion>
        </ThemeProvider>
      );
    }
    const { getByTestId, rerender } = render(scene(false));
    const nativeMarker = () =>
      getByTestId('distinct-paint')
        .findAllByType('ColorMarker' as never)
        .at(-1);
    expect(nativeMarker()?.props.decorationProgramme).toEqual({
      underline: { color: 0xffff0000, style: 'dotted' },
      'line-through': { color: 0xff0000ff, style: 'double' },
    });
    rerender(scene(true));
    expect(nativeMarker()?.props.decorationProgramme).toBe(false);
    expect(getByTestId('distinct-paint')).toHaveStyle({ textDecorationLine: 'none' });
  },
);

test.each([undefined, Box, Opaque])(
  'decoration and geometry share the selected native root cases for %s',
  (Root) => {
    const view = (conditional: boolean, clear: boolean) => (
      <ThemeProvider theme={theme}>
        <Accordion
          component={Root}
          testID="panel"
          sx={{
            minHeight: 70,
            ...(conditional
              ? { '&:first-of-type': { minHeight: 88, textDecoration: 'underline solid #ff00ff' } }
              : {}),
          }}
        >
          <AccordionSummary>
            <Typography variant="inherit" testID="inherited-underline">
              Inherited
            </Typography>
            <Box>
              <Typography
                variant="inherit"
                testID="separate-strike"
                sx={{ textDecoration: 'line-through dotted #0000ff' }}
                style={clear ? { textDecorationLine: 'none' } : undefined}
              >
                Separate
              </Typography>
            </Box>
          </AccordionSummary>
        </Accordion>
      </ThemeProvider>
    );
    const tree = render(view(true, false));
    const nativeDecoration = (id: string) =>
      tree.getByTestId(id).findByType('ColorMarker' as never).props.decorationProgramme;
    const programme = tree.getByTestId('panel').props.ownedProgramme;
    const inherited = nativeDecoration('inherited-underline');
    const strike = nativeDecoration('separate-strike');
    expect(programme.cases.map((style: { minHeight: number }) => style.minHeight)).toEqual([
      70, 70, 88, 88, 70, 70, 88, 88,
    ]);
    expect(inherited).toMatchObject({
      schema: 2,
      owner: programme.owner,
      key: programme.textDecoration,
    });
    expect(strike).toMatchObject({
      schema: 2,
      owner: programme.owner,
      key: programme.textDecoration,
    });
    expect(inherited.cases[0]).toEqual([0, null, null, false]);
    expect(inherited.cases[2]).toEqual([1, 0, processColor('#ff00ff'), false]);
    expect(strike.cases[0]).toEqual([2, 2, processColor('#0000ff'), false]);
    const underlineColor = processColor('#ff00ff');
    const strikeColor = processColor('#0000ff');
    if (typeof underlineColor !== 'number' || typeof strikeColor !== 'number')
      throw new Error('Fixture colors must resolve to scalar native values');
    expect(strike.cases[2][3]).toEqual({
      underline: { color: underlineColor >>> 0, style: 'solid' },
      'line-through': { color: strikeColor >>> 0, style: 'dotted' },
    });

    const glyph = tree.getByTestId('separate-strike');
    tree.rerender(view(true, true));
    expect(tree.getByTestId('separate-strike')).toBe(glyph);
    expect(nativeDecoration('separate-strike')).toMatchObject({
      owner: '',
      key: '',
      ordinary: [0, expect.anything(), expect.anything(), false],
      cases: [],
    });
    tree.rerender(view(false, true));
    expect(tree.getByTestId('panel').props.ownedProgramme).not.toHaveProperty('textDecoration');
    expect(nativeDecoration('inherited-underline')).toMatchObject({
      owner: '',
      key: '',
      cases: [],
    });
  },
);

test('a retained native longhand keeps its authority when a projected underline is active', () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  function scene(paint: TextStyle | undefined) {
    return (
      <ThemeProvider theme={theme}>
        <Accordion sx={{ '&:first-of-type': { textDecoration: 'underline solid #ff00ff' } }}>
          <AccordionSummary>
            <Typography variant="inherit" testID="glyph" style={paint}>
              Native longhand
            </Typography>
          </AccordionSummary>
        </Accordion>
      </ThemeProvider>
    );
  }
  const tree = render(scene(undefined));
  const glyph = tree.getByTestId('glyph');
  const programme = () => glyph.findByType('ColorMarker' as never).props.decorationProgramme;
  expect(programme().cases[2][2]).toBe(processColor('#ff00ff'));

  tree.rerender(scene({ textDecorationColor: PlatformColor('labelColor') }));
  expect(tree.getByTestId('glyph')).toBe(glyph);
  expect(programme()).toMatchObject({ owner: '', key: '', cases: [] });
  expect(programme().ordinary[2]).toBe('native');

  tree.rerender(scene({ textDecorationStyle: 'dotted' }));
  expect(programme()).toMatchObject({ owner: '', key: '', cases: [] });
  expect(programme().ordinary[1]).toBe(2);
});

test('decoration identities canonicalize multi-byte whitespace in valid color functions', () => {
  const color = 'rgb(' + '\u2000'.repeat(190) + '255,0,0)';
  expect(processColor(color)).toBe(processColor('red'));
  const tree = render(
    <ThemeProvider theme={theme}>
      <Accordion
        testID="panel"
        sx={{ '&:first-of-type': { textDecorationLine: 'underline', textDecorationColor: color } }}
      >
        <AccordionSummary>
          <Typography testID="glyph">Glyph</Typography>
        </AccordionSummary>
      </Accordion>
    </ThemeProvider>,
  );
  const root = tree.getByTestId('panel').props.ownedProgramme;
  const marker = tree.getByTestId('glyph').findByType('ColorMarker' as never)
    .props.decorationProgramme;
  expect(root.textDecoration).toEqual(expect.any(String));
  expect(marker.key).toBe(root.textDecoration);
  expect(marker.key).toMatch(/^[\x20-\x7e]{1,4096}$/);
  expect(marker.cases[2][2]).toBe(processColor('red'));
});

test('CSS color strings and equivalent native numeric colors share one stock stroke', () => {
  const tree = render(
    <ThemeProvider theme={theme}>
      <Accordion
        testID="panel"
        sx={{ '&:first-of-type': { textDecoration: 'underline solid red' } }}
      >
        <AccordionSummary>
          <Typography
            testID="same-paint"
            sx={{ textDecoration: 'line-through solid', textDecorationColor: 0xff0000ff }}
          >
            Same paint
          </Typography>
        </AccordionSummary>
      </Accordion>
    </ThemeProvider>,
  );
  const value = tree.getByTestId('same-paint').findByType('ColorMarker' as never)
    .props.decorationProgramme;
  expect(value.key).toBe(tree.getByTestId('panel').props.ownedProgramme.textDecoration);
  expect(value.cases[0]).toEqual([2, 0, processColor('red'), false]);
  expect(value.cases[2]).toEqual([3, 0, processColor('red'), false]);
});

test.each([undefined, Opaque])(
  'a retained selector changes the inherited shadow and layout together (%s)',
  (Root) => {
    const tree = render(
      <ThemeProvider theme={theme}>
        <Accordion
          component={Root}
          testID="panel"
          sx={{
            minHeight: 48,
            textShadow: '3px 4px 0 #009933',
            '&:first-of-type': { minHeight: 80, textShadow: '7px 5px 1px #ea0022' },
          }}
        >
          <AccordionSummary>
            <Box>
              <Typography testID="inherited-shadow">Changing shadow</Typography>
            </Box>
            <Typography testID="local-shadow" sx={{ textShadow: 'none' }}>
              Local clear
            </Typography>
          </AccordionSummary>
        </Accordion>
      </ThemeProvider>,
    );
    const panel = tree.getByTestId('panel').props.ownedProgramme;
    expect(panel.cases.map((value: { minHeight?: number }) => value.minHeight)).toEqual([
      48, 48, 80, 80, 48, 48, 80, 80,
    ]);
    const marker = (id: string) =>
      tree.getByTestId(id).findByType('ColorMarker' as never).props.shadowProgramme;
    expect(marker('inherited-shadow')).toMatchObject({
      owner: panel.owner,
      key: panel.textShadow,
    });
    expect(marker('inherited-shadow').cases[0]).toEqual([processColor('#009933'), [3, 4], 0]);
    expect(marker('inherited-shadow').cases[2]).toEqual([processColor('#ea0022'), [7, 5], 1]);
    expect(marker('local-shadow')).toBeUndefined();
  },
);

test('a local native shadow color stays authoritative when the inherited offset and radius change', () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  function scene(color: TextStyle['textShadowColor'], projected: boolean) {
    return (
      <ThemeProvider theme={theme}>
        <Accordion
          sx={{
            textShadow: '3px 3px 0 green',
            ...(projected ? { '&:first-of-type': { textShadow: '7px 5px 1px red' } } : {}),
          }}
        >
          <AccordionSummary>
            <Typography
              testID="partial-shadow"
              style={color == null ? {} : { textShadowColor: color }}
            >
              One authored field
            </Typography>
          </AccordionSummary>
        </Accordion>
      </ThemeProvider>
    );
  }
  const tree = render(scene('green', true));
  const glyph = tree.getByTestId('partial-shadow');
  const packet = () => glyph.findByType('ColorMarker' as never).props.shadowProgramme;
  expect(packet().cases[2]).toEqual([processColor('green'), [7, 5], 1]);
  tree.rerender(scene(PlatformColor('labelColor'), true));
  expect(tree.getByTestId('partial-shadow')).toBe(glyph);
  expect(packet().cases[2]).toEqual(['native', [7, 5], 1]);
  expect(packet().ordinary[0]).toBe('native');

  tree.rerender(scene('blue', false));
  expect(tree.getByTestId('partial-shadow')).toBe(glyph);
  expect(packet()).toMatchObject({
    owner: '',
    key: '',
    ordinary: [processColor('blue'), [3, 3], 0],
    cases: [],
  });
});

test('a View scope inherits a nullish shadow field and keeps an opaque native offset untouched', () => {
  const inspect = jest.fn(() => {
    throw new Error('Unexpected shadow offset inspection');
  });
  const opaqueOffset = new Proxy({ width: 3, height: 4 }, { getOwnPropertyDescriptor: inspect });
  const tree = render(
    <ThemeProvider theme={theme}>
      <Accordion
        sx={{
          textShadow: '3px 4px 0 green',
          '&:first-of-type': { textShadow: '7px 5px 1px red' },
        }}
      >
        <AccordionSummary>
          <NativeTextScope
            theme={theme}
            style={{ textShadowColor: undefined }}
            content={<Typography testID="inherit-shadow">Inherited</Typography>}
          >
            {(style, content) => <View style={style}>{content}</View>}
          </NativeTextScope>
          <Typography testID="opaque-shadow" style={{ textShadowOffset: opaqueOffset }}>
            Opaque offset
          </Typography>
        </AccordionSummary>
      </Accordion>
    </ThemeProvider>,
  );
  const packet = (id: string) =>
    tree.getByTestId(id).findByType('ColorMarker' as never).props.shadowProgramme;
  expect(packet('inherit-shadow').cases[2]).toEqual([processColor('red'), [7, 5], 1]);
  expect(packet('opaque-shadow').cases[2]).toEqual([processColor('red'), 'native', 1]);
  expect(packet('opaque-shadow').ordinary[1]).toBe('native');
  expect(inspect).not.toHaveBeenCalled();
});

test.each([undefined, Opaque])(
  'a conditional currentColor shadow shares the selected foreground and height (%s)',
  (Root) => {
    const tree = render(
      <ThemeProvider theme={theme}>
        <Accordion
          component={Root}
          testID="panel"
          sx={{
            color: 'green',
            minHeight: 48,
            textShadow: '3px 4px 0 currentColor',
            '&:first-of-type': {
              color: 'red',
              minHeight: 80,
              textShadow: '7px 5px 1px currentColor',
            },
          }}
        >
          <AccordionSummary>
            <Typography component="span" variant="inherit" testID="current-shadow">
              Current
            </Typography>
            <Typography
              component="span"
              variant="inherit"
              testID="local-color"
              sx={{ color: 'blue' }}
            >
              Local
            </Typography>
          </AccordionSummary>
        </Accordion>
      </ThemeProvider>,
    );
    const panel = tree.getByTestId('panel').props.ownedProgramme;
    expect(panel.cases.map((value: { minHeight?: number }) => value.minHeight)).toEqual([
      48, 48, 80, 80, 48, 48, 80, 80,
    ]);
    const packet = (id: string) =>
      tree.getByTestId(id).findByType('ColorMarker' as never).props.shadowProgramme;
    expect(packet('current-shadow')).toMatchObject({ schema: 2, key: panel.textShadow });
    expect(packet('current-shadow').cases[2]).toEqual([
      { foreground: expect.any(Number) },
      [7, 5],
      1,
    ]);
    expect(packet('local-color').cases[2]).toEqual([{ foreground: expect.any(Number) }, [7, 5], 1]);
    expect(marker(tree.getByTestId('current-shadow')).owner).toBe(panel.owner);
    expect(marker(tree.getByTestId('local-color')).owner).toBe('');
  },
);

test('an authored currentColor shadow tracks the foreground without a root shadow bank', () => {
  const tree = render(
    <ThemeProvider theme={theme}>
      <Accordion
        testID="panel"
        sx={{ color: 'green', '&:first-of-type': { color: 'red', minHeight: 80 } }}
      >
        <AccordionSummary>
          <Typography
            variant="inherit"
            testID="shadow"
            sx={{ textShadow: '3px 4px 0 currentColor' }}
          >
            Local shadow
          </Typography>
        </AccordionSummary>
      </Accordion>
    </ThemeProvider>,
  );
  const target = tree.getByTestId('shadow');
  const root = tree.getByTestId('panel').props.ownedProgramme;
  expect(root.textShadow).toBeUndefined();
  expect(marker(target).owner).toBe(root.owner);
  expect(target.findByType('ColorMarker' as never).props.shadowProgramme).toMatchObject({
    schema: 2,
    owner: '',
    key: '',
    cases: [],
    ordinary: [{ foreground: expect.any(Number) }, [3, 4], 0],
  });
});

test('an opaque ordinary currentColor fallback remains native-owned when no foreground is emitted', () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const fallback = PlatformColor('labelColor');
  const tree = render(
    <NativeTextColorMarker
      shadowUsesForeground
      shadowForegroundFallback={fallback}
      decorationStyle={{ textShadowColor: fallback }}
    />,
  );
  expect(tree.root.findByType('ColorMarker' as never).props.shadowProgramme).toMatchObject({
    schema: 1,
    ordinary: ['native', null, null],
    owner: '',
    cases: [],
  });
});

test('a conditional shadow keeps the ordinary path when the theme fallback is opaque', () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const opaqueTheme = {
    ...theme,
    palette: {
      ...theme.palette,
      text: { ...theme.palette.text, primary: PlatformColor('labelColor') as unknown as string },
    },
  };
  const tree = render(
    <ThemeProvider theme={opaqueTheme}>
      <Accordion
        testID="opaque-fallback-panel"
        sx={{
          color: 'green',
          textShadow: '3px 4px 0 currentColor',
          minHeight: 48,
          '&:first-of-type': {
            color: 'red',
            minHeight: 80,
            textShadow: '7px 5px 1px currentColor',
          },
        }}
      >
        <AccordionSummary>
          <Typography testID="opaque-fallback-glyph" variant="inherit">
            Glyph
          </Typography>
        </AccordionSummary>
      </Accordion>
    </ThemeProvider>,
  );
  const panel = tree.getByTestId('opaque-fallback-panel').props.ownedProgramme;
  expect(panel.textShadow).toBeUndefined();
  expect(panel.cases.map((item: { minHeight: number }) => item.minHeight)).toEqual(
    Array(8).fill(48),
  );
  const packet = tree.getByTestId('opaque-fallback-glyph').findByType('ColorMarker' as never)
    .props.shadowProgramme;
  expect(packet.schema).toBe(1);
});

test('mixed shadow cases never overwrite a native-owned ordinary color', () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const fallback = PlatformColor('labelColor');
  const red = processColor('red') as number;
  const binding = {
    owner: 'owner',
    key: 'mixed',
    cases: Array.from({ length: 8 }, (_, index) =>
      index & 2 ? ([red, [7, 5], 1] as const) : (['currentColor', [3, 4], 0] as const),
    ),
  };
  const tree = render(
    <NativeTextColorMarker
      shadowBinding={binding}
      shadowUsesForeground
      shadowForegroundFallback={fallback}
      decorationStyle={{ textShadowColor: fallback }}
    />,
  );
  const packet = () => tree.root.findByType('ColorMarker' as never).props.shadowProgramme;
  expect(packet().schema).toBe(1);
  expect(packet().ordinary[0]).toBe('native');
  expect(packet().cases[0]).toEqual(['native', [3, 4], 0]);
  expect(packet().cases[2]).toEqual(['native', [7, 5], 1]);
  tree.rerender(
    <NativeTextColorMarker
      shadowBinding={binding}
      shadowForegroundFallback={fallback}
      decorationStyle={{ textShadowColor: 'blue' }}
    />,
  );
  expect(packet().cases[0]).toEqual([processColor('blue'), [3, 4], 0]);
  expect(packet().cases[2]).toEqual([red, [7, 5], 1]);
});

test('retained Accordion text banks use ordinary values only for the cases that change direction', () => {
  const tree = render(
    <ThemeProvider theme={theme}>
      <Accordion
        component={Opaque}
        testID="direction-isolation"
        sx={{
          color: 'green',
          direction: 'ltr',
          minHeight: 48,
          textShadow: '2px 2px 0 green',
          '&:last-child': { color: 'blue', minHeight: 72, textShadow: '3px 3px 0 blue' },
          '&:first-of-type': {
            color: 'red',
            direction: 'rtl',
            minHeight: 110,
            textShadow: '6px 6px 0 red',
          },
        }}
      >
        <AccordionSummary>
          <Typography testID="direction-isolation-glyph" variant="inherit">
            Glyph
          </Typography>
        </AccordionSummary>
      </Accordion>
    </ThemeProvider>,
  );
  const root = tree.getByTestId('direction-isolation').props.ownedProgramme;
  const colors = [processColor('green'), processColor('blue')];
  expect(root.cases.map((value: { minHeight: number }) => value.minHeight)).toEqual([
    48, 72, 48, 48, 48, 72, 48, 48,
  ]);
  expect(root.textColors.colors).toEqual([0, 1, 0, 0, 0, 1, 0, 0].map((color) => colors[color]));
  const shadow = tree.getByTestId('direction-isolation-glyph').findByType('ColorMarker' as never)
    .props.shadowProgramme;
  expect(shadow.ordinary).toEqual([colors[0], [2, 2], 0]);
  expect(shadow.cases).toEqual(
    [0, 1, 0, 0, 0, 1, 0, 0].map((color) => [colors[color], [2 + color, 2 + color], 0]),
  );
});
