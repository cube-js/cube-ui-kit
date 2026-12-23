import { isValidElement, ReactNode, useId } from 'react';

import { Text } from '../components/Text/Text';

export interface UseTriggerDescriptionProps {
  /**
   * What the trigger shows as its value. Left out by a trigger that has the
   * value in its name, as `Select` does.
   */
  value?: ReactNode;
  /** The field's label, which names the trigger. */
  label?: ReactNode;
  /** The trigger's final `aria-label`, a default one included. */
  'aria-label'?: string;
  /** The consumer's own `aria-labelledby`. */
  'aria-labelledby'?: string;
  /** The trigger's `triggerDescription`. */
  description?: ReactNode;
  /** The consumer's ids, then the field's description and message. */
  'aria-describedby'?: string;
}

/** The value as a plain string, or `undefined` when it is anything else. */
function getValueText(value: ReactNode) {
  const content =
    isValidElement<{ children?: ReactNode }>(value) &&
    value.type === Text.Placeholder
      ? value.props.children
      : value;

  return typeof content === 'string' ? content : undefined;
}

/**
 * What a picker's trigger tells a screen reader after its name: the value it
 * shows, its description, then `aria-describedby`.
 *
 * A value that is exactly the trigger's name is left out, so "Add filter" isn't
 * read twice. A name that only contains the value ("Is Active") keeps it. With
 * both a label and an `aria-label`, or an `aria-labelledby`, the name is more
 * than one string, so the value is kept.
 */
export function useTriggerDescription(props: UseTriggerDescriptionProps) {
  const {
    value,
    label,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    description,
    'aria-describedby': ariaDescribedBy,
  } = props;
  const id = useId();

  const name =
    ariaLabelledBy || (label && ariaLabel) ? undefined : label || ariaLabel;
  const isValueInName = !!name && getValueText(value) === name;

  const valueId = value && !isValueInName ? `${id}-value` : undefined;
  const descriptionId = description ? `${id}-description` : undefined;

  return {
    /** For the element that shows the value. */
    labelProps: valueId ? { id: valueId } : undefined,
    /** For the element that shows the description. */
    descriptionProps: descriptionId ? { id: descriptionId } : undefined,
    'aria-describedby':
      [valueId, descriptionId, ariaDescribedBy].filter(Boolean).join(' ') ||
      undefined,
  };
}
