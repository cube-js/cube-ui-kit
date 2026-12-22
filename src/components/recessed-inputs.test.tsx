import { parseDate } from '@internationalized/date';
import { getCSSTextForNode } from '@tenphi/tasty';

import { renderWithRoot, screen } from '../test';

import { ComboBox } from './ComboBox/ComboBox';
import { DateInput } from './DatePicker/DateInput';
import { FileInput } from './FileInput/FileInput';
import { FilterListBox } from './FilterListBox/FilterListBox';
import { InlineInput } from './InlineInput/InlineInput';
import { SearchComboBox } from './SearchComboBox/SearchComboBox';
import { TagInput } from './TagInput/TagInput';
import { TextInput } from './TextInput/TextInput';

import type { ReactElement } from 'react';

/**
 * A field that can be typed in is recessed with `$input-shadow`, the raised
 * button's shadow turned inward, whatever its focus or validity. A disabled,
 * read-only or plain field is flat, and so is a list's search row.
 */

const RECESSED = 'var(--input-shadow)';

function shadowOf(box: HTMLElement) {
  return getComputedStyle(box).boxShadow;
}

describe('Recessed inputs', () => {
  it.each<[string, string, ReactElement]>([
    ['TextInput', 'InputWrapper', <TextInput key="a" label="Field" />],
    [
      'an invalid TextInput',
      'InputWrapper',
      <TextInput key="a" isInvalid label="Field" />,
    ],
    [
      'TagInput',
      'InputWrapper',
      <TagInput key="a" label="Field">
        <TagInput.Item key="a">A</TagInput.Item>
      </TagInput>,
    ],
    [
      'ComboBox',
      'ComboBoxWrapper',
      <ComboBox key="a" label="Field">
        <ComboBox.Item key="a">A</ComboBox.Item>
      </ComboBox>,
    ],
    [
      'SearchComboBox',
      'SearchComboBoxWrapper',
      <SearchComboBox key="a" label="Field">
        <SearchComboBox.Item key="a">A</SearchComboBox.Item>
      </SearchComboBox>,
    ],
    [
      'DateInput',
      'DateInput',
      <DateInput
        key="a"
        defaultValue={parseDate('2026-01-01')}
        label="Field"
      />,
    ],
    ['FileInput', 'FileInputWrapper', <FileInput key="a" label="Field" />],
    [
      'a styled InlineInput',
      'InlineInput',
      <InlineInput key="a" isStyled aria-label="Field" value="a" />,
    ],
  ])('recesses %s', (_, boxQa, field) => {
    renderWithRoot(field);

    expect(shadowOf(screen.getByTestId(boxQa))).toBe(RECESSED);
  });

  it.each<[string, string, ReactElement]>([
    [
      'a disabled field',
      'InputWrapper',
      <TextInput key="a" isDisabled label="Field" />,
    ],
    [
      'a read-only field',
      'InputWrapper',
      <TextInput key="a" isReadOnly label="Field" />,
    ],
    [
      'a plain field',
      'InputWrapper',
      <TextInput key="a" label="Field" shape="plain" />,
    ],
    [
      'an InlineInput',
      'InlineInput',
      <InlineInput key="a" aria-label="Field" value="a" />,
    ],
    [
      'a disabled styled InlineInput',
      'InlineInput',
      <InlineInput key="a" isDisabled isStyled aria-label="Field" value="a" />,
    ],
    [
      'a read-only styled InlineInput',
      'InlineInput',
      <InlineInput key="a" isReadOnly isStyled aria-label="Field" value="a" />,
    ],
  ])('leaves %s flat', (_, boxQa, field) => {
    renderWithRoot(field);

    expect(shadowOf(screen.getByTestId(boxQa))).not.toBe(RECESSED);
  });

  it("leaves a list's search row flat", () => {
    renderWithRoot(
      <FilterListBox label="Fruit">
        <FilterListBox.Item key="a">Apple</FilterListBox.Item>
      </FilterListBox>,
    );

    expect(shadowOf(screen.getByTestId('FilterListBoxSearchWrapper'))).not.toBe(
      RECESSED,
    );
  });

  it("gives way to a consumer's own shadow", () => {
    renderWithRoot(<TextInput label="Field" styles={{ shadow: false }} />);

    expect(shadowOf(screen.getByTestId('InputWrapper'))).not.toBe(RECESSED);
  });

  /**
   * The browser's autofill color is hidden by clipping it to the text: a mask
   * painted over it would cover the box's shadow. jsdom can't autofill, so the
   * test reads the rules that name the state, and checks that they describe the
   * `<input>` itself.
   */
  it.each<[string, ReactElement]>([
    ['TextInput', <TextInput key="a" label="Field" />],
    [
      'InlineInput',
      <InlineInput key="a" isEditing aria-label="Field" value="a" />,
    ],
  ])('does not cover the box of an autofilled %s', (_, field) => {
    const { container } = renderWithRoot(field);
    const input = screen.getByRole('textbox');
    const autofillRules = [
      ...getCSSTextForNode(container).matchAll(
        /([^{}]+):where\(:is\(:-webkit-autofill, :autofill\)\)\s*\{([^}]*)\}/g,
      ),
    ].filter(([, selector]) => input.matches(selector.trim()));
    const styles = autofillRules.map(([, , declarations]) => declarations);

    expect(styles.join()).toMatch(/background-clip:\s*text/);
    expect(styles.join()).not.toMatch(/box-shadow/);
  });

  // The autofill clip must not cost the input its transparent `fill` in the
  // other states: the browser's white would cover the box. jsdom has no such
  // white, so this reads the rule too.
  it('keeps the input of a field transparent', () => {
    const { container } = renderWithRoot(<TextInput label="Field" />);

    expect(getCSSTextForNode(container)).toMatch(
      /:not\(:-webkit-autofill, :autofill\)[^{]*\{[^}]*background-color:\s*transparent/,
    );
  });
});
