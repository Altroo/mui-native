import { nativeStyleCallback } from './helpers/nativeStyleCallback';
import { forwardRef } from 'react';
import { View, type ViewInstance } from 'react-native';
import { cleanup, render } from '@testing-library/react-native';
import {
  Dialog,
  InputLabel,
  ThemeProvider,
  createTheme,
  configureDiagnostics,
} from '../packages/material/src';
import { listSlotStyle } from '../packages/material/src/listStyles';
import { nativeCssDecoration, nativeDecorationColor } from '../packages/system/src/textDecoration';
import { nativeStyleBorderDeclarations, resolveSx } from '../packages/system/src';
import { flattenNativeStyleWithDeclarations } from '../packages/system/src/internal/prepared-style';

afterEach(cleanup);

test('list slot overrides process callback arrays and embedded variants without component root variants', () => {
  const theme = createTheme({
    components: {
      MuiListItemText: {
        styleOverrides: {
          primary: [
            nativeStyleCallback(({ ownerState }) => ({
              padding: 1,
              variants: [
                {
                  props: { dense: true },
                  style: [({ theme }) => ({ color: theme.palette.error.main, padding: 2 })],
                },
              ],
              opacity: ownerState.dense ? 0.5 : 1,
            })),
          ],
        },
        variants: [{ props: {}, style: { margin: 99 } }],
      },
    },
  });
  expect(listSlotStyle(theme, 'MuiListItemText', 'primary', { dense: true }, 400)).toEqual({
    padding: 2,
    opacity: 0.5,
    color: theme.palette.error.main,
  });
});

test('InputLabel asterisk preserves FormLabel and InputLabel callback/variant layers as CSS units', () => {
  const theme = createTheme({
    components: {
      MuiFormLabel: {
        styleOverrides: {
          asterisk: [
            {
              paddingRight: 2,
              variants: [
                {
                  props: { required: true },
                  style: { color: '#123456', fontWeight: 400 },
                },
              ],
            },
          ],
        },
      },
      MuiInputLabel: {
        styleOverrides: {
          asterisk: [
            nativeStyleCallback(({ ownerState }) => ({
              marginLeft: ownerState.required ? 3 : 0,
              variants: [
                {
                  props: { shrink: true },
                  style: ({ theme }) => ({ color: theme.palette.error.main, fontWeight: 700 }),
                },
              ],
            })),
          ],
        },
      },
    },
  });
  const tree = render(
    <ThemeProvider theme={theme}>
      <InputLabel required shrink disableAnimation>
        Name
      </InputLabel>
    </ThemeProvider>,
  );
  expect(tree.getByText('\u2009*')).toHaveStyle({
    paddingRight: 2,
    marginLeft: 3,
    color: theme.palette.error.main,
    fontWeight: '700',
  });
});

test('Dialog named slot arrays and embedded variants retain their source order and scoped sx', () => {
  const reset = configureDiagnostics(() => {});
  const Slot = forwardRef<ViewInstance, any>(function Slot(
    { ownerState: _owner, sx: _sx, ...props },
    ref,
  ) {
    return <View {...props} ref={ref} />;
  });
  const Root = forwardRef<ViewInstance, any>(function Root({ children }, ref) {
    return <View ref={ref}>{children}</View>;
  });
  const Transition = ({ children }: any) => children;
  try {
    const theme = createTheme({
      components: {
        MuiDialog: {
          styleOverrides: {
            container: [
              nativeStyleCallback(({ ownerState }) => ({
                padding: ownerState.fullWidth ? 2 : 1,
                variants: [
                  {
                    props: { fullWidth: true },
                    style: { padding: 3 },
                  },
                ],
              })),
            ],
            paper: { variants: [{ props: { fullWidth: true }, style: { borderRadius: 10 } }] },
            paperFullWidth: [
              {
                borderRadius: 11,
                variants: [{ props: { fullWidth: true }, style: { borderRadius: 12 } }],
              },
            ],
          },
        },
      },
    });
    const tree = render(
      <ThemeProvider theme={theme}>
        <Dialog
          open
          fullWidth
          slots={{ root: Root, container: Slot, paper: Slot, transition: Transition }}
          slotProps={{
            container: { testID: 'container', sx: { p: 1 } },
            paper: { testID: 'paper' },
          }}
        >
          Content
        </Dialog>
      </ThemeProvider>,
    );
    expect(tree.getByTestId('container')).toHaveStyle({ padding: 8 });
    expect(tree.getByTestId('paper')).toHaveStyle({ borderRadius: 12 });
  } finally {
    reset();
  }
});

test('normalizes CSS decoration lines before passing them to native Text', () => {
  const theme = createTheme();
  expect(resolveSx({ textDecorationLine: 'line-through\tUNDERLINE' }, theme)).toEqual({
    textDecorationLine: 'underline line-through',
  });
  expect(resolveSx({ textDecorationLine: 'underline-strikethrough' }, theme)).toEqual({
    textDecorationLine: 'underline line-through',
  });
  expect(resolveSx({ textDecorationLine: 'initial' }, theme)).toEqual({
    textDecorationLine: 'none',
  });
});

test('invalid CSS decoration lines preserve an earlier supported rule', () => {
  const collect = jest.fn();
  const reset = configureDiagnostics(collect);
  try {
    const theme = createTheme();
    expect(
      resolveSx(
        [{ textDecorationLine: 'underline' }, { textDecorationLine: 'underline overline' }],
        theme,
      ),
    ).toEqual({ textDecorationLine: 'underline' });
    expect(collect).toHaveBeenCalledWith({
      code: 'text-decoration',
      message: 'Unsupported CSS textDecorationLine: underline overline',
    });
  } finally {
    reset();
  }
});

test('expands CSS text decoration in declaration order', () => {
  const theme = createTheme();
  expect(
    resolveSx({ textDecoration: 'line-through rgba(86, 12, 67, 0.5) underline wavy' }, theme),
  ).toEqual({
    textDecorationLine: 'underline line-through',
    textDecorationStyle: 'wavy',
    textDecorationColor: 'rgba(86, 12, 67, 0.5)',
  });
  expect(
    resolveSx(
      [
        { textDecorationColor: '#ff0000', textDecorationStyle: 'dashed', color: '#325478' },
        { textDecoration: 'line-through' },
        { textDecorationLine: 'underline' },
      ],
      theme,
      { nativeStyle: { color: '#102030' } },
    ),
  ).toEqual({
    color: '#325478',
    textDecorationLine: 'underline',
    textDecorationStyle: 'solid',
    textDecorationColor: '#102030',
  });
});

test('CSS decoration color and style reset to their initial values', () => {
  const style = resolveSx(
    [
      { textDecoration: 'underline dotted red' },
      { textDecorationColor: 'initial', textDecorationStyle: 'unset', color: '#123456' },
    ],
    createTheme(),
  );
  expect(style).toMatchObject({
    textDecorationLine: 'underline',
    textDecorationColor: '#123456',
    textDecorationStyle: 'solid',
  });
});

test('composing a paint-only resolved layer keeps the earlier decoration line', () => {
  const theme = createTheme();
  const style = nativeStyleBorderDeclarations([
    resolveSx({ textDecoration: 'underline dotted red' }, theme),
    resolveSx({ textDecorationColor: 'blue' }, theme),
  ]);
  const stroke = {
    textDecorationLine: 'underline',
    textDecorationColor: 'blue',
    textDecorationStyle: 'dotted',
  };
  expect(style).toMatchObject(stroke);
  expect(nativeCssDecoration(style)).toEqual({ stroke });
});

test('a partial decoration layer keeps currentColor until the foreground changes', () => {
  const theme = createTheme();
  const base = resolveSx({ textDecoration: 'underline' }, theme, {
    parentTextStyle: { color: 'green' },
  });
  const paint = resolveSx({ textDecorationStyle: 'double' }, theme);
  const stroke = {
    textDecorationLine: 'underline',
    textDecorationColor: 'green',
    textDecorationStyle: 'double',
  };
  const inherited = nativeStyleBorderDeclarations([base, paint]);
  expect(inherited).toMatchObject(stroke);
  expect(nativeCssDecoration(inherited)).toEqual({ stroke });
  expect(nativeStyleBorderDeclarations([base, { color: 'blue' }, paint])).toMatchObject({
    ...stroke,
    textDecorationColor: 'blue',
  });
  const authored = resolveSx({ textDecorationStyle: 'double', color: 'blue' }, theme);
  expect(nativeStyleBorderDeclarations([base, authored])).toMatchObject({
    ...stroke,
    textDecorationColor: 'blue',
  });
});

test.each([0, 0x123456ff])('CSS decoration accepts native numeric color %s', (color) => {
  const style = resolveSx(
    { textDecorationLine: 'underline', textDecorationColor: color },
    createTheme(),
  );
  expect(style).toMatchObject({ textDecorationLine: 'underline', textDecorationColor: color });
  expect(nativeCssDecoration(style)?.stroke.textDecorationColor).toBe(color);
});

test('declaration-aware inline flattening preserves RN getter reads on inherited fields', () => {
  const read = jest.fn(function (this: object) {
    return 12;
  });
  const layer = Object.create(
    Object.defineProperty({}, 'paddingLeft', { get: read, enumerable: true }),
  );
  const decoration = resolveSx({ textDecoration: 'underline dotted red' }, createTheme());
  const result = flattenNativeStyleWithDeclarations([decoration, layer]);
  expect(result).toMatchObject({ paddingLeft: 12, textDecorationLine: 'underline' });
  expect(result && nativeCssDecoration(result)?.stroke.textDecorationColor).toBe('red');
  expect(read.mock.contexts).toEqual([layer]);
});

test('CSS decoration accepts opaque native color leaves without reading their payload', () => {
  const read = jest.fn(Reflect.get);
  const has = jest.fn(Reflect.has);
  const color = new Proxy({ semantic: ['label'] }, { get: read, has });
  expect(nativeDecorationColor(color)).toBe(color);
  expect(read).not.toHaveBeenCalled();
  expect(has).not.toHaveBeenCalled();
});

test('invalid CSS decoration paint preserves the earlier supported longhands', () => {
  const collect = jest.fn();
  const restore = configureDiagnostics(collect);
  try {
    expect(
      resolveSx(
        [
          { textDecoration: 'underline dotted red' },
          { textDecorationColor: 'not-a-color', textDecorationStyle: 'zigzag' },
        ],
        createTheme(),
      ),
    ).toMatchObject({
      textDecorationLine: 'underline',
      textDecorationColor: 'red',
      textDecorationStyle: 'dotted',
    });
    expect(collect.mock.calls.map(([event]) => event.code)).toEqual([
      'text-decoration',
      'text-decoration',
    ]);
  } finally {
    restore();
  }
});

test('unsupported CSS decoration shorthand leaves the complete earlier rule intact', () => {
  const collect = jest.fn();
  const reset = configureDiagnostics(collect);
  try {
    expect(
      resolveSx(
        [{ textDecoration: 'dotted underline #234567' }, { textDecoration: 'underline 2px' }],
        createTheme(),
      ),
    ).toEqual({
      textDecorationLine: 'underline',
      textDecorationStyle: 'dotted',
      textDecorationColor: '#234567',
    });
    expect(collect).toHaveBeenCalledWith({
      code: 'text-decoration',
      message: 'Unsupported CSS textDecoration: underline 2px',
    });
  } finally {
    reset();
  }
});

test.each([
  ['underline dotted green', { textDecorationColor: undefined }],
  ['underline dotted currentColor', {}],
] as const)(
  'decoration %s uses the final composed foreground when it follows color',
  (declaration, paint) => {
    const css = resolveSx({ color: 'red', textDecoration: declaration }, createTheme());
    expect(nativeStyleBorderDeclarations([css, paint, { color: 'blue' }])).toMatchObject({
      color: 'blue',
      textDecorationColor: 'blue',
      textDecorationLine: 'underline',
      textDecorationStyle: 'dotted',
    });
  },
);
