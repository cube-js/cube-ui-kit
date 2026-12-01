import { renderWithRoot, screen, within } from '../test';

import { Button } from './Button/Button';
import { ButtonSplit } from './ButtonSplit/ButtonSplit';
import { ItemButton } from './ItemButton/ItemButton';
import { Radio } from './RadioGroup/Radio';
import { ToggleGroup } from './ToggleGroup/ToggleGroup';

/**
 * An outline button is raised: it casts `$button-shadow`, in every state. A
 * joined group of outline buttons casts it once under the whole row and its
 * buttons cast none, since one shadow per button would break at every seam. A
 * primary, clear or link button, and a group of them, stays flat. Read in a
 * real browser: the group's condition is a `:has()`, and the value a token.
 */

/** `$button-shadow` as the browser computes it: the color, then the offsets. */
const RAISED = / 0px 1px 2px -0\.5px$/;

function shadowOf(element: HTMLElement) {
  return getComputedStyle(element).boxShadow;
}

function shadow(qa: string) {
  return shadowOf(screen.getByTestId(qa));
}

describe('Raised buttons', () => {
  it('raises an outline Button or ItemButton in every state, and nothing else', () => {
    renderWithRoot(
      <>
        <Button qa="Default">Default</Button>
        <Button qa="Outline2" type="outline-2">
          Outline 2
        </Button>
        <Button qa="Danger" theme="danger">
          Danger
        </Button>
        <Button isSelected qa="Selected">
          Selected
        </Button>
        <Button isDisabled qa="Disabled">
          Disabled
        </Button>
        <Button qa="Primary" type="primary">
          Primary
        </Button>
        <Button qa="Clear" type="clear">
          Clear
        </Button>
        <Button qa="Link" type="link">
          Link
        </Button>
        <ItemButton qa="ItemOutline" type="outline">
          Outline item
        </ItemButton>
        <ItemButton qa="Item">Item</ItemButton>
      </>,
    );

    for (let qa of [
      'Default',
      'Outline2',
      'Danger',
      'Selected',
      'Disabled',
      'ItemOutline',
    ]) {
      expect(shadow(qa), qa).toMatch(RAISED);
    }

    for (let qa of ['Primary', 'Clear', 'Link', 'Item']) {
      expect(shadow(qa), qa).toBe('none');
    }
  });

  it("gives way to a consumer's own shadow", () => {
    renderWithRoot(
      <>
        <Button qa="Flat" styles={{ shadow: false }}>
          Flat
        </Button>
        <ItemButton qa="FlatItem" styles={{ shadow: false }} type="outline">
          Flat item
        </ItemButton>
      </>,
    );

    expect(shadow('Flat')).toBe('none');
    expect(shadow('FlatItem')).toBe('none');
  });

  it('casts one shadow under a split of outline buttons', () => {
    renderWithRoot(
      <>
        <ButtonSplit qa="Split">
          <Button>Save</Button>
          <Button aria-label="More" />
        </ButtonSplit>
        <ButtonSplit qa="PrimarySplit" type="primary">
          <Button>Save</Button>
          <Button aria-label="More" />
        </ButtonSplit>
      </>,
    );

    let split = screen.getByTestId('Split');

    expect(shadowOf(split)).toMatch(RAISED);

    for (let half of within(split).getAllByRole('button')) {
      expect(shadowOf(half)).toBe('none');
    }

    expect(shadow('PrimarySplit')).toBe('none');
  });

  it('casts one shadow under a joined group of outline buttons', () => {
    renderWithRoot(
      <>
        <Radio.ButtonGroup aria-label="Align" defaultValue="left" qa="Radios">
          <Radio.Button value="left">Left</Radio.Button>
          <Radio.Button value="right">Right</Radio.Button>
        </Radio.ButtonGroup>
        <ToggleGroup aria-label="Format" qa="Toggles">
          <ToggleGroup.Item key="bold">Bold</ToggleGroup.Item>
          <ToggleGroup.Item key="italic">Italic</ToggleGroup.Item>
        </ToggleGroup>
        <Radio.ButtonGroup
          aria-label="View"
          buttonType="clear"
          defaultValue="list"
          qa="ClearRadios"
        >
          <Radio.Button value="list">List</Radio.Button>
          <Radio.Button value="grid">Grid</Radio.Button>
        </Radio.ButtonGroup>
        <ToggleGroup aria-label="Filter" qa="ClearToggles" type="clear">
          <ToggleGroup.Item key="mine">Mine</ToggleGroup.Item>
        </ToggleGroup>
        <Radio.Group aria-label="Plan" defaultValue="free" qa="Classic">
          <Radio value="free">Free</Radio>
        </Radio.Group>
      </>,
    );

    for (let [qa, item] of [
      ['Radios', 'RadioButton'],
      ['Toggles', 'ToggleGroupItem'],
    ]) {
      let group = screen.getByTestId(qa);

      expect(shadowOf(group), qa).toMatch(RAISED);

      for (let button of within(group).getAllByTestId(item)) {
        expect(shadowOf(button), item).toBe('none');
      }
    }

    for (let qa of ['ClearRadios', 'ClearToggles', 'Classic']) {
      expect(shadow(qa), qa).toBe('none');
    }
  });
});
