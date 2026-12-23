import { Key } from '@react-types/shared';
import { ComponentProps, Ref, useImperativeHandle, useState } from 'react';

import { getListBoxOptionId } from '../ListBox/option-id';

import { SearchInputElement } from './styled';

type FilterListBoxInputProps = ComponentProps<typeof SearchInputElement> & {
  /** Id of the list whose focus the input moves. */
  listBoxId: string;
  /** Receives the function that tells the input which option has focus. */
  setActiveOptionRef: Ref<(key: Key | null) => void>;
};

/**
 * The search input, which names the option the list has focused. It holds that
 * option itself, so when focus moves, the list and the input render once each.
 * Held by FilterListBox, a press or a hover would render the list twice.
 */
export function FilterListBoxInput({
  listBoxId,
  setActiveOptionRef,
  ...props
}: FilterListBoxInputProps) {
  const [activeOptionKey, setActiveOptionKey] = useState<Key | null>(null);

  useImperativeHandle(setActiveOptionRef, () => setActiveOptionKey, []);

  return (
    <SearchInputElement
      {...props}
      aria-controls={listBoxId}
      aria-activedescendant={
        activeOptionKey != null
          ? getListBoxOptionId(listBoxId, activeOptionKey)
          : undefined
      }
    />
  );
}
