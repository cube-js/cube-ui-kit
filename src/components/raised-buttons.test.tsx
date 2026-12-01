import { getCSSTextForNode } from '@tenphi/tasty';

import { renderWithRoot, screen, within } from '../test';

import { Banner } from './Banner/Banner';
import { Button } from './Button/Button';
import { ButtonSplit } from './ButtonSplit/ButtonSplit';
import { ItemButton } from './ItemButton/ItemButton';
import { Pagination } from './Pagination/Pagination';
import { Picker } from './Picker/Picker';
import { Radio } from './RadioGroup/Radio';
import { Select } from './Select/Select';
import { ToggleGroup } from './ToggleGroup/ToggleGroup';

/**
 * An outline button is raised with `$button-shadow`, and a primary one with the
 * darker `$button-primary-shadow`, in every state. So are the picker triggers
 * and Pagination's bordered buttons. A joined group of them casts one shadow
 * under the whole row and its buttons cast none, since one shadow per button
 * would break at every seam. A banner's actions are raised with
 * `$banner-action-shadow`, which keeps to the banner's fill in every scheme.
 * Clear and link buttons, and groups of them, stay flat.
 */

const RAISED = 'var(--button-shadow)';
const PRIMARY = 'var(--button-primary-shadow)';
const BANNER = 'var(--banner-action-shadow)';
const FLAT = [RAISED, PRIMARY, BANNER];

function shadowOf(element: HTMLElement) {
  return getComputedStyle(element).boxShadow;
}

function shadow(qa: string) {
  return shadowOf(screen.getByTestId(qa));
}

describe('Raised buttons', () => {
  it('raises an outline or primary Button or ItemButton in every state, and nothing else', () => {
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
        <Button isDisabled qa="DisabledPrimary" type="primary">
          Disabled primary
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
        <ItemButton qa="ItemPrimary" type="primary">
          Primary item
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
      expect(shadow(qa), qa).toBe(RAISED);
    }

    for (let qa of ['Primary', 'DisabledPrimary', 'ItemPrimary']) {
      expect(shadow(qa), qa).toBe(PRIMARY);
    }

    for (let qa of ['Clear', 'Link', 'Item']) {
      expect(FLAT, qa).not.toContain(shadow(qa));
    }
  });

  it('raises the picker triggers and the bordered pagination buttons', () => {
    renderWithRoot(
      <>
        <Select aria-label="Sort" qa="Sort">
          <Select.Item key="new">Newest</Select.Item>
        </Select>
        <Select aria-label="Scope" qa="PrimarySort" type="primary">
          <Select.Item key="all">All</Select.Item>
        </Select>
        <Picker aria-label="Owner" qa="Owner">
          <Picker.Item key="me">Me</Picker.Item>
        </Picker>
        <Pagination page={3} pageSize={10} total={100} />
      </>,
    );

    expect(shadow('Sort')).toBe(RAISED);
    expect(shadow('PrimarySort')).toBe(PRIMARY);
    expect(shadow('Owner')).toBe(RAISED);

    for (let name of ['Previous page', 'Next page', 'Page 3']) {
      expect(shadowOf(screen.getByRole('button', { name })), name).toBe(RAISED);
    }

    expect(FLAT).not.toContain(
      shadowOf(screen.getByRole('button', { name: 'Page 2' })),
    );
  });

  it("gives way to a consumer's own shadow", () => {
    renderWithRoot(
      <>
        <Button qa="Flat" styles={{ shadow: false }}>
          Flat
        </Button>
        <Button qa="FlatPrimary" styles={{ shadow: false }} type="primary">
          Flat primary
        </Button>
        <ItemButton qa="FlatItem" styles={{ shadow: false }} type="outline">
          Flat item
        </ItemButton>
        <Select
          aria-label="Sort"
          qa="FlatSort"
          triggerStyles={{ shadow: false }}
        >
          <Select.Item key="new">Newest</Select.Item>
        </Select>
      </>,
    );

    for (let qa of ['Flat', 'FlatPrimary', 'FlatItem', 'FlatSort']) {
      expect(FLAT, qa).not.toContain(shadow(qa));
    }
  });

  it("raises a banner's actions, not its dismiss button", () => {
    renderWithRoot(
      <>
        <Banner
          isDismissable
          actions={<Banner.Action qa="Update">Update</Banner.Action>}
          theme="danger"
        >
          Payment method expired
        </Banner>
        <Banner
          actions={
            <Banner.Action qa="FlatAction" styles={{ shadow: false }}>
              Learn more
            </Banner.Action>
          }
        >
          Tip
        </Banner>
      </>,
    );

    expect(shadow('Update')).toBe(BANNER);
    expect(FLAT).not.toContain(
      shadowOf(screen.getByRole('button', { name: 'Hide banner' })),
    );
    expect(FLAT).not.toContain(shadow('FlatAction'));
  });

  it('casts one shadow under a split of outline or primary buttons', () => {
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
        <ButtonSplit qa="ClearSplit" type="clear">
          <Button>Save</Button>
          <Button aria-label="More" />
        </ButtonSplit>
      </>,
    );

    for (let [qa, cast] of [
      ['Split', RAISED],
      ['PrimarySplit', PRIMARY],
    ]) {
      let split = screen.getByTestId(qa);

      expect(shadowOf(split), qa).toBe(cast);

      for (let half of within(split).getAllByRole('button')) {
        expect(FLAT, qa).not.toContain(shadowOf(half));
      }
    }

    expect(FLAT).not.toContain(shadow('ClearSplit'));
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
        {/* The selected radio turns primary, the rest stay outline. */}
        <Radio.ButtonGroup
          aria-label="Size"
          buttonType="primary"
          defaultValue="s"
          qa="PrimaryRadios"
        >
          <Radio.Button value="s">S</Radio.Button>
          <Radio.Button value="m">M</Radio.Button>
        </Radio.ButtonGroup>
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
      ['PrimaryRadios', 'RadioButton'],
    ]) {
      let group = screen.getByTestId(qa);

      expect(shadowOf(group), qa).toBe(RAISED);

      for (let button of within(group).getAllByTestId(item)) {
        expect(FLAT, item).not.toContain(shadowOf(button));
      }
    }

    for (let qa of ['ClearRadios', 'ClearToggles', 'Classic']) {
      expect(FLAT, qa).not.toContain(shadow(qa));
    }
  });

  /**
   * jsdom 26 (nwsapi 2.2.20, which Cube Cloud still runs) mishandles a `:has()`
   * that shares a selector list with another alternative: on
   * `:is(:has(> [a]), :has(> [b]))` it throws for every element on the page,
   * which breaks every role query in a consumer's tests, and it never matches
   * `:is(:has(> [a]), :hover)`. This repo's jsdom can't reproduce either, so the
   * test reads the rules instead.
   */
  it('lets no :has() share a selector list, which older jsdom mishandles', () => {
    const { container } = renderWithRoot(
      <>
        <ButtonSplit>
          <Button>Save</Button>
          <Button aria-label="More" />
        </ButtonSplit>
        <ButtonSplit type="primary">
          <Button>Save</Button>
          <Button aria-label="More" />
        </ButtonSplit>
        <Radio.ButtonGroup aria-label="Align" defaultValue="left">
          <Radio.Button value="left">Left</Radio.Button>
        </Radio.ButtonGroup>
        <ToggleGroup aria-label="Format">
          <ToggleGroup.Item key="bold">Bold</ToggleGroup.Item>
        </ToggleGroup>
      </>,
    );

    // The selectors of the rules that cast either shadow.
    const selectors = getCSSTextForNode(container)
      .split('}')
      .filter((rule) => /var\(--button-(primary-)?shadow\)/.test(rule))
      .map((rule) => rule.slice(0, rule.indexOf('{')));

    // Both group rules are there to be checked.
    for (let token of ['--button-shadow', '--button-primary-shadow']) {
      expect(getCSSTextForNode(container), token).toMatch(
        new RegExp(`:has\\([^{]*\\{\\s*box-shadow:\\s*var\\(${token}\\)`),
      );
    }

    for (let selector of selectors) {
      // A `:has()` first in a list with more after it, or after a comma in one.
      expect(selector).not.toMatch(
        /:(?:is|where)\(\s*:has\((?:[^()]|\([^()]*\))*\)\s*,/,
      );
      expect(selector).not.toMatch(/,\s*:has\(/);
    }
  });
});
