interface MenuNameProps {
  'aria-label'?: string;
  'aria-labelledby'?: string;
}

/**
 * The `aria-label` of a menu with no trigger on the page to name it, such as a
 * context menu: the one its own props give, else `defaultLabel`. Props that name
 * it with `aria-labelledby` get no default beside it.
 */
export function getMenuLabel(
  menuProps: MenuNameProps | undefined,
  defaultLabel: string,
) {
  return (
    menuProps?.['aria-label'] ||
    (menuProps?.['aria-labelledby'] ? undefined : defaultLabel)
  );
}
