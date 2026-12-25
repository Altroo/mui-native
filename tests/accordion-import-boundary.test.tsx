// Copyright (c) 2026 Altroo and contributors. SPDX-License-Identifier: MIT
// An ordinary Accordion must not initialize optional native compiler internals.
jest.mock('react-native', () => {
  const actual = jest.requireActual('react-native');
  const View = new Proxy(actual.View, {
    getOwnPropertyDescriptor(target, key) {
      if (key === Symbol.for('altroo.mui-native.forwarded-view.v1'))
        throw Error('A JS-only bridge cannot enroll a View without the native peer backend');
      return Reflect.getOwnPropertyDescriptor(target, key);
    },
  });
  return Object.defineProperties(
    {},
    {
      ...Object.getOwnPropertyDescriptors(actual),
      View: { value: View, enumerable: true, configurable: true },
    },
  );
});
jest.mock('../packages/native-host/src/ownedStyleEncoding', () => {
  throw Error('Accordion eagerly loaded the unrelated native style compiler');
});
jest.mock('../packages/native-host/src/AltrooMUIStructuralViewNativeComponent', () => {
  throw Error('Ordinary Accordion eagerly loaded an optional native host');
});
import { render, cleanup } from '@testing-library/react-native';
import { Text } from 'react-native';
import { Accordion, AccordionSummary } from '../packages/material/src/accordion';
afterEach(cleanup);
test('Accordion imports and renders through its observation-only dependency', () => {
  const tree = render(
    <Accordion>
      <AccordionSummary>Summary</AccordionSummary>
      <Text>Body</Text>
    </Accordion>,
  );
  expect(tree.getByText('Summary')).toBeOnTheScreen();
});
