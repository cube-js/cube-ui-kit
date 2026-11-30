import { useObjectRef } from '@react-aria/utils';
import { Styles, tasty } from '@tenphi/tasty';
import { forwardRef } from 'react';
import { AriaCheckboxGroupProps, useCheckboxGroup } from 'react-aria';
import { useCheckboxGroupState } from 'react-stately';

import { Provider } from '../../providers/Provider';
import { FieldBaseProps } from '../../types/form';
import { filterComponentBaseProps } from '../../utils/component-base-props';
import {
  FieldLayoutStyleProps,
  splitFieldLayout,
} from '../../utils/field-layout';
import { mergeProps } from '../../utils/merge-props';
import {
  castNullableArrayValue,
  WithNullableValue,
} from '../../utils/nullable-value';
import { wrapWithField } from '../../utils/wrap-with-field';
import { FormScopeMask } from '../Form/FormContext';
import { useFieldProps } from '../Form/use-field/use-field-props';

import { CheckboxGroupContext } from './CheckboxGroupContext';

import type { ComponentBaseProps } from '../../utils/component-base-props';

const CheckGroupElement = tasty({
  qa: 'CheckboxGroup',
  styles: {
    display: 'flex',
    placeItems: 'start',
    placeContent: 'start',
    flow: {
      '': 'column',
      horizontal: 'row wrap',
    },
    gap: {
      '': '1x',
      horizontal: '1x 2x',
    },
  },
});

export interface CubeCheckboxGroupProps
  extends
    ComponentBaseProps,
    Omit<AriaCheckboxGroupProps, 'errorMessage' | 'form' | 'name'>,
    FieldBaseProps<readonly string[] | null | undefined>,
    FieldLayoutStyleProps {
  orientation?: 'vertical' | 'horizontal';
  inputStyles?: Styles;
}

function CheckboxGroup(
  rawProps: WithNullableValue<CubeCheckboxGroupProps>,
  ref,
) {
  rawProps = castNullableArrayValue(rawProps);
  let props = useFieldProps(rawProps, {
    defaultValidationTrigger: 'onChange',
    valuePropsMapper: ({ value, onChange }) => ({
      value: value != null ? value : [],
      onChange: onChange,
    }),
  });

  let {
    qa,
    id,
    isDisabled,
    isReadOnly,
    isRequired,
    necessityIndicator,
    label,
    extra,
    isInvalid,
    isValid,
    children,
    orientation = 'vertical',
    message,
    description,
    labelStyles,
    labelProps: baseLabelProps,
    labelSuffix,
    inputStyles,
    form,
    mods,
  } = props;
  let domRef = useObjectRef(ref);

  // The caller's base props (`qaVal`, `className`, `style`, `tokens`,
  // `data-*`, event handlers) reach the group, as on `ToggleGroup`. Not the
  // ones `useCheckboxGroup` already handles: a native `change` bubbles up from
  // each checkbox, so a forwarded `onChange` would be called with an event,
  // and `isDisabled` would reach the element a second time.
  let {
    onChange: _onChange,
    onFocus: _onFocus,
    onBlur: _onBlur,
    onFocusChange: _onFocusChange,
    isDisabled: _isDisabled,
    mods: _mods,
    ...baseProps
  } = filterComponentBaseProps(props, { eventProps: true });

  // `inputStyles` styles the group too; `styles` goes over it.
  const { styles, field } = splitFieldLayout(props, {
    defaultStyles: inputStyles,
  });

  let state = useCheckboxGroupState(props);
  // React Aria hands `form` to every item's input as the id of its `<form>`,
  // so the form instance would render as `form="[object Object]"` on each.
  let { groupProps, labelProps } = useCheckboxGroup(
    { ...props, form: undefined },
    state,
  );

  // The group owns its semantics in both presentations: `isBare` omits the
  // field wrapper, so putting them there would lose its role and name.
  let radioGroup = (
    <CheckGroupElement
      ref={domRef}
      {...mergeProps(baseProps, groupProps)}
      id={id}
      qa={qa || 'CheckboxGroup'}
      styles={styles}
      mods={{
        horizontal: orientation === 'horizontal',
        ...mods,
      }}
    >
      <FormScopeMask
        value={{
          isDisabled,
          isInvalid,
          isValid,
        }}
      >
        {/* Each checkbox is a field that reads the provider before the form
            context, so the group's own state has to reach it here to beat an
            enclosing disabled or read-only form. `<Provider>` skips
            `undefined`, so a group that sets nothing keeps the form's state. */}
        <Provider isDisabled={isDisabled} isReadOnly={isReadOnly}>
          <CheckboxGroupContext.Provider value={state}>
            {children}
          </CheckboxGroupContext.Provider>
        </Provider>
      </FormScopeMask>
    </CheckGroupElement>
  );

  return wrapWithField(radioGroup, {
    ...props,
    ...field,
    labelProps: mergeProps(baseLabelProps, labelProps),
  });
}

/**
 * Checkbox groups allow users to select any number of options from a list.
 * All possible options are exposed up front for users to compare.
 */
const _CheckboxGroup = forwardRef(CheckboxGroup);

(_CheckboxGroup as any).cubeInputType = 'CheckboxGroup';
_CheckboxGroup.displayName = 'CheckboxGroup';

export { _CheckboxGroup as CheckboxGroup };
