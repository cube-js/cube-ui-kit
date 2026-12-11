import {
  CubeParagraphProps,
  Paragraph,
} from './components/Paragraph/Paragraph';
import { CubeTextProps, Text } from './components/Text/Text';
import { CubeTextItemProps, TextItem } from './components/TextItem/TextItem';
import { CubeTitleProps, Title } from './components/Title/Title';

import './version';

export { Section } from 'react-stately';
export type { MenuTriggerState } from 'react-stately';

export * from '@internationalized/date';

// generic components
export { CollectionItem } from './components/CollectionItem/CollectionItem';
export type { CubeCollectionItemProps } from './components/CollectionItem/CollectionItem';
export { Block } from './components/Block/Block';
export type { CubeBlockProps } from './components/Block/Block';
export { Item } from './components/Item/Item';
export type { CubeItemProps } from './components/Item/Item';
// @deprecated Use `Item` instead
export { ItemBase } from './components/Item/Item';
// @deprecated Use `CubeItemProps` instead
export type { CubeItemBaseProps } from './components/Item/Item';
export { ItemCard } from './components/ItemCard/ItemCard';
export type { CubeItemCardProps } from './components/ItemCard/ItemCard';
export { ItemBadge } from './components/ItemBadge/ItemBadge';
export type { CubeItemBadgeProps } from './components/ItemBadge/ItemBadge';
export { InfoBadge } from './components/InfoBadge/InfoBadge';
export type {
  CubeInfoBadgeProps,
  CubeInfoBadgeTooltipConfig,
} from './components/InfoBadge/InfoBadge';
export { ActiveZone } from './components/ActiveZone/ActiveZone';
export type { CubeActiveZoneProps } from './components/ActiveZone/ActiveZone';
export { InlineInput } from './components/InlineInput/InlineInput';
export type {
  CubeInlineInputProps,
  CubeInlineInputRef,
  CubeInlineInputEditTrigger,
} from './components/InlineInput/InlineInput';
export * from './components/CopySnippet/CopySnippet';
export * from './components/CopyPasteBlock/CopyPasteBlock';
export { Grid } from './components/Grid/Grid';
export type { CubeGridProps } from './components/Grid/Grid';
export { Flex } from './components/Flex/Flex';
export type { CubeFlexProps } from './components/Flex/Flex';
export { Link } from './components/Link/Link';
export { Space } from './components/Space/Space';
export type { CubeSpaceProps } from './components/Space/Space';
export { Flow } from './components/Flow/Flow';
export type { CubeFlowProps } from './components/Flow/Flow';
export { Panel } from './components/Panel/Panel';
export type { CubePanelProps } from './components/Panel/Panel';
export { ResizablePanel } from './components/ResizablePanel/ResizablePanel';
export type { CubeResizablePanelProps } from './components/ResizablePanel/ResizablePanel';
export { Root } from './components/Root/Root';
export type { CubeRootProps } from './components/Root/Root';
export { DisplayTransition } from './components/DisplayTransition/DisplayTransition';
export type { DisplayTransitionProps } from './components/DisplayTransition/DisplayTransition';
export { IconSwitch } from './components/IconSwitch/IconSwitch';
export type { CubeIconSwitchProps } from './components/IconSwitch/IconSwitch';

// Navigation types and helpers
export type {
  NavigationAdapter,
  NavigateLike,
  Path,
  To,
  NavigateArg,
  NavigateOptions,
  RelativeRoutingType,
} from './providers/navigation.types';
export { defaultNavigationAdapter } from './providers/navigation-adapter.default';
export { PrismCode } from './components/PrismCode/PrismCode';
export type { CubePrismCodeProps } from './components/PrismCode/PrismCode';
export { PrismDiffCode } from './components/PrismDiffCode/PrismDiffCode';
export type { CubePrismDiffCodeProps } from './components/PrismDiffCode/PrismDiffCode';
export { Prefix } from './components/Prefix/Prefix';
export type { CubePrefixProps } from './components/Prefix/Prefix';
export { Suffix } from './components/Suffix/Suffix';
export type { CubeSuffixProps } from './components/Suffix/Suffix';
export { Divider } from './components/Divider/Divider';
export type { CubeDividerProps } from './components/Divider/Divider';
export { Disclosure } from './components/Disclosure/Disclosure';
export type {
  CubeDisclosureProps,
  CubeDisclosureTriggerProps,
  CubeDisclosureContentProps,
  CubeDisclosureGroupProps,
  CubeDisclosureItemProps,
  DisclosureStateContext,
} from './components/Disclosure/Disclosure';
export { Tree } from './components/Tree';
export type {
  CubeTreeProps,
  CubeTreeNodeData,
  TreeOnCheckInfo,
  TreeOnExpandInfo,
  TreeOnSelectInfo,
  TreeLoadDataNode,
  TreeSelectionMode,
  TreeContextMenu,
  TreeNodeState,
  TreeItemProps,
} from './components/Tree';
export { GridProvider } from './components/GridProvider/GridProvider';
export type { CubeGridProviderProps } from './components/GridProvider/GridProvider';
export { Content } from './components/Content/Content';
export type { CubeContentProps } from './components/Content/Content';
export { Header } from './components/Header/Header';
export type { CubeHeaderProps } from './components/Header/Header';
export { Footer } from './components/Footer/Footer';
export type { CubeFooterProps } from './components/Footer/Footer';
export { Result, ResultAction } from './components/Result/Result';
export type {
  CubeResultActionProps,
  CubeResultLayout,
  CubeResultProps,
  CubeResultSize,
  CubeResultStatus,
} from './components/Result/Result';
export { Layout, GridLayout } from './components/Layout';
export type {
  LayoutComponent,
  GridLayoutComponent,
  CubeLayoutProps,
  CubeGridLayoutProps,
  CubeLayoutToolbarProps,
  CubeLayoutHeaderProps,
  CubeLayoutFooterProps,
  CubeLayoutContentProps,
  CubeLayoutContainerProps,
  CubeLayoutCenterProps,
  CubeLayoutBlockProps,
  CubeLayoutFlexProps,
  CubeLayoutGridProps,
  CubeLayoutPaneProps,
  CubeLayoutPanelProps,
  CubeLayoutPanelHeaderProps,
  ScrollbarType,
} from './components/Layout';

// atoms
export * from './components/Spin';
export { LoadingAnimation } from './components/LoadingAnimation/LoadingAnimation';
export type { CubeLoadingAnimationProps } from './components/LoadingAnimation/LoadingAnimation';
export { Card } from './components/Card/Card';
export type { CubeCardProps } from './components/Card/Card';
export { Banner, BannerAction, BannerLink } from './components/Banner/Banner';
export type {
  BannerProps,
  BannerTheme,
  BannerActionProps,
  BannerLinkProps,
} from './components/Banner/Banner';
export * from './components/Button';
export * from './components/ButtonSplit';
export * from './components/Action/Action';
export { ItemAction } from './components/ItemAction/ItemAction';
export type { CubeItemActionProps } from './components/ItemAction/ItemAction';
export { ItemCloseAction } from './components/ItemAction/ItemCloseAction';
export type { CubeItemCloseActionProps } from './components/ItemAction/ItemCloseAction';
export * from './providers/ItemActionContext';
export * from './components/ItemButton/ItemButton';
export { PanelToggle } from './components/PanelToggle/PanelToggle';
export type { CubePanelToggleProps } from './components/PanelToggle/PanelToggle';
export * from './components/Menu';
export { CommandMenu } from './components/CommandMenu/CommandMenu';
export type {
  CubeCommandMenuProps,
  CommandMenuItem,
} from './components/CommandMenu/CommandMenu';
export * from './hooks/use-action';
export * from './components/Menu/use-anchored-menu';
export * from './components/Menu/use-context-menu';
export { Placeholder } from './components/Placeholder/Placeholder';
export type { CubePlaceholderProps } from './components/Placeholder/Placeholder';
export { Skeleton } from './components/Skeleton/Skeleton';
export type { CubeSkeletonProps } from './components/Skeleton/Skeleton';
export { CubeLogo, CubeFullLogo } from './components/CubeLogo/CubeLogo';
export type { CubeLogoProps } from './components/CubeLogo/CubeLogo';
export { NoDataIcon } from './components/NoDataIcon/NoDataIcon';
export { Badge } from './components/Badge/Badge';
export type { CubeBadgeProps } from './components/Badge/Badge';
export { Tag } from './components/Tag/Tag';
export type { CubeTagProps } from './components/Tag/Tag';
export { HotKeys } from './components/HotKeys/HotKeys';
export type { CubeHotKeysProps } from './components/HotKeys/HotKeys';
export type { CubeSearchInputProps } from './components/SearchInput/SearchInput';
export type { CubeListBoxProps } from './components/ListBox/ListBox';
export { ListBox } from './components/ListBox/ListBox';
export { Menu } from './components/Menu/Menu';
export type { CubeMenuProps } from './components/Menu/Menu';
export { MenuTrigger } from './components/Menu/MenuTrigger';
export { SubMenuTrigger } from './components/Menu/SubMenuTrigger';
export type { CubeMenuTriggerProps } from './components/Menu/MenuTrigger';

export { Select, ListBoxPopup } from './components/Select/Select';
export type {
  CubeSelectProps,
  CubeSelectBaseProps,
} from './components/Select/Select';

export { Avatar } from './components/Avatar/Avatar';
export type { CubeAvatarProps } from './components/Avatar/Avatar';
export {
  Dialog,
  DialogTrigger,
  DialogContainer,
  DialogForm,
  useDialogContainer,
} from './components/Dialog';
export type {
  CubeDialogTriggerProps,
  CubeDialogContainerProps,
  CubeDialogProps,
  CubeDialogFormRef,
  CubeDialogFormProps,
  ModernDialogFormProps,
} from './components/Dialog';
export { Tooltip } from './components/Tooltip/Tooltip';
export type { CubeTooltipProps } from './components/Tooltip/Tooltip';
export { TooltipTrigger } from './components/Tooltip/TooltipTrigger';
export type { CubeTooltipTriggerProps } from './components/Tooltip/TooltipTrigger';
export { TooltipProvider } from './components/Tooltip/TooltipProvider';
export type { CubeTooltipProviderProps } from './components/Tooltip/TooltipProvider';

export * from './components/Alert';

// navigation
export * from './components/Tabs';
export type {
  CubeTabsProps,
  CubeTabProps,
  CubeTabPanelProps,
  CubeTabListProps,
} from './components/Tabs';
export * from './components/Pagination';
export { NavTabs } from './components/NavTabs/NavTabs';
export type {
  CubeNavTabsProps,
  CubeNavTabsItemProps,
  NavTabsComponent,
} from './components/NavTabs/NavTabs';

// data
export { DataTable } from './components/DataTable';
export type {
  CubeDataTableProps,
  CubeDataTableColumn,
  CubeDataTableColumnGroup,
  CubeDataTableColumnDefinition,
} from './components/DataTable';
export { ItemTable } from './components/ItemTable';
export type {
  CubeItemTableProps,
  CubeItemTableColumn,
  CubeItemTableSection,
  ItemTableComponent,
} from './components/ItemTable';
// The reserved column-menu sort items. A helper rather than magic strings,
// because `Menu.Item` requires `children` and the table owns the translated
// label — see `columnSortMenu`.
export {
  columnSortMenu,
  COLUMN_MENU_SORT_KEYS,
} from './components/TableBase/column-menu';
export type { CubeColumnMenuSortKey } from './components/TableBase/column-menu';
// Shared table types. The engine itself (`TableBase`) is internal.
export type {
  CubeTableAlign,
  CubeTableCellContext,
  CubeTableCellMenuContext,
  CubeTableCellRange,
  CubeTableColumn,
  CubeTableColumnHeader,
  CubeTableHeaderContext,
  CubeTableLayoutProps,
  CubeTableRowContext,
  CubeTableRowSection,
  CubeTableRowSize,
  CubeTableSort,
  CubeTableSortDirection,
  CubeTableTreeProps,
  CubeTableTreeRowState,
  CubeTableRowExpandInfo,
} from './components/TableBase/types';
export type { CubeTableRowRenderProps } from './components/TableBase/TableView';
export type { CubeTableRowActionProps } from './components/TableBase/RowAction';

// molecules
export { StatsCard } from './components/StatsCard/StatsCard';
export type { CubeStatsCard } from './components/StatsCard/StatsCard';
export { AlertDialog, useAlertDialogAPI } from './components/AlertDialog';
export type {
  AlertDialogApi,
  AlertDialogApiParams,
  AlertDialogResolveStatus,
  CubeAlertDialogProps,
} from './components/AlertDialog';

export * from '@tenphi/tasty';
export * from '@tenphi/glaze';

export { Typography } from './components/Typography/Typography';

export { Text, TextItem, Title, Paragraph };
export type {
  CubeTextProps,
  CubeTextItemProps,
  CubeTitleProps,
  CubeParagraphProps,
};
export type { TextComponent } from './components/Text/Text';

export { Provider, useProviderProps } from './providers/Provider';
export type { ProviderProps } from './providers/Provider';
export { Portal } from './components/Portal/Portal';
export type { PortalProps } from './components/Portal/types';
export * from './components/Input/Input';
export * from './components/TextInput';
export * from './components/PasswordInput/PasswordInput';
export * from './components/NumberInput/NumberInput';
export * from './components/FileInput/FileInput';
export * from './components/TextArea/TextArea';
export { CommandTextArea } from './components/CommandTextArea/CommandTextArea';
export type {
  CubeCommandTextAreaProps,
  CommandTrigger,
  ActiveToken,
  CommandTextAreaFilterFn,
} from './components/CommandTextArea/CommandTextArea';
export * from './components/Checkbox';
/**
 * The color model and popover shared by `ColorInput` and `ColorPicker`.
 *
 * The names stay picker-flavored because they describe the popover both
 * components open, and because they are already public API.
 */
export { COLOR_FORMATS } from './utils/color/color';
// `ColorSpace` is already taken by Tasty's own export in the package barrel,
// so both are exported under picker-specific names.
export type { ColorFormat as ColorPickerFormat } from './utils/color/color';
export { COLOR_SPACES } from './utils/color/channels';
export type { ColorSpace as ColorPickerSpace } from './utils/color/channels';
export { ColorInput } from './components/ColorInput/ColorInput';
export type {
  CubeColorInputProps,
  ColorInputFormatMode,
} from './components/ColorInput/ColorInput';
export { ColorPicker } from './components/ColorPicker/ColorPicker';
export type { CubeColorPickerProps } from './components/ColorPicker/ColorPicker';
export { ColorSwatch } from './components/ColorSwatch/ColorSwatch';
export type { CubeColorSwatchProps } from './components/ColorSwatch/ColorSwatch';
export { ColorSwatchGroup } from './components/ColorSwatchGroup/ColorSwatchGroup';
export type {
  CubeColorSwatchGroupProps,
  CubeColorSwatchItem,
} from './components/ColorSwatchGroup/ColorSwatchGroup';
export * from './components/DatePicker';
export * from './components/RadioGroup';
export * from './components/SearchInput/SearchInput';
export type { CubeSearchInputAttributes } from './utils/search-text-services';
export * from './components/Slider';
export * from './components/Switch/Switch';
export * from './components/ToggleGroup';
export * from './components/Select/Select';
export { ComboBox } from './components/ComboBox/ComboBox';
export type { CubeComboBoxProps } from './components/ComboBox/ComboBox';
export { TagInput } from './components/TagInput/TagInput';
export type {
  CubeTagInputProps,
  TagInputPopoverTrigger,
  TagValidationResult,
} from './components/TagInput/TagInput';
export { SearchComboBox } from './components/SearchComboBox/SearchComboBox';
export type { CubeSearchComboBoxProps } from './components/SearchComboBox/SearchComboBox';
export type { CubeSearchComboBoxItemProps } from './components/SearchComboBox/SearchComboBoxItem';
export * from './components/ListBox/ListBox';

export * from './components/FilterListBox/FilterListBox';
export * from './components/FilterPicker/FilterPicker';
export { Picker } from './components/Picker/Picker';
export type { CubePickerProps } from './components/Picker/Picker';
export * from './components/TextInputMapper/TextInputMapper';

export type {
  TagName,
  AllBaseProps,
  BaseProps,
  BaseStyleProps,
  DimensionStyleProps,
  ColorStyleProps,
  OuterStyleProps,
  PositionStyleProps,
  TextStyleProps,
  BlockStyleProps,
  ContainerStyleProps,
  BasePropsWithoutChildren,
  FlowStyleProps,
  ShortGridStyles,
} from '@tenphi/tasty';
export type { Props } from './types/props';

// i18n — the UI Kit owns the i18next + react-i18next libraries and the single
// shared instance. Consumers (e.g. Cube Cloud) import ALL i18n symbols from
// here so there is exactly one physical copy / one version / one instance.
export {
  useTranslation,
  Trans,
  Translation,
  I18nextProvider,
  initReactI18next,
  withTranslation,
  useSSR as useI18nSSR,
} from 'react-i18next';
export type {
  TransProps,
  UseTranslationOptions,
  UseTranslationResponse,
  WithTranslation,
} from 'react-i18next';
export { default as i18next, createInstance } from 'i18next';
export type {
  i18n as I18n,
  TFunction,
  Resource,
  ResourceKey,
  ResourceLanguage,
  InitOptions,
} from 'i18next';
export {
  createUIKitI18n,
  getI18n,
  UIKIT_I18N_NAMESPACE,
  addUIKitLocale,
  I18nProvider,
  createFormatter,
  useFormatter,
  SUPPORTED_LOCALES,
  LOCALE_LABELS,
  isSupportedLocale,
} from './i18n';
export type {
  SupportedLocale,
  UIKitResources,
  I18nProviderProps,
  Formatter,
  FormatDateInput,
  RelativeTimeOptions,
  CurrencyOptions,
  BytesOptions,
} from './i18n';
// React Aria's `useLocale`, re-exported so consumers read the same locale
// context the UI Kit's `I18nProvider` populates from i18next.
export { useLocale } from 'react-aria';

export * from './utils';
export {
  useSlotProps,
  SlotProvider,
  ClearSlots,
} from './providers/SlotProvider';
export { useLayoutEffect } from './hooks/use-layout-effect';
export { useCombinedRefs, mergeRefs } from './hooks/use-combined-refs';
export { useViewportSize } from './hooks/use-viewport-size';
export {
  useScheme,
  useHighContrast,
  resolveScheme,
  resolveHighContrast,
  subscribeScheme,
} from './hooks/use-scheme';
export type { ColorScheme } from './hooks/use-scheme';
export { useQaProps } from './hooks/use-qa-props';
export {
  useEventBus,
  useEventListener,
  EventBusProvider,
} from './providers/EventBusProvider';
export type {
  EventBusListener,
  EventBusContextValue,
  EventBusProviderProps,
} from './providers/EventBusProvider';
export {
  usePopoverSync,
  useDismissParentPopover,
} from './hooks/use-popover-sync';
export type { UsePopoverSyncOptions } from './hooks/use-popover-sync';
export { useControlledFocusVisible } from './hooks/use-controlled-focus-visible';
export type { UseControlledFocusVisibleResult } from './hooks/use-controlled-focus-visible';
export { RenderCache } from './components/RenderCache/RenderCache';
export type { RenderCacheProps } from './components/RenderCache/RenderCache';
export { useLocalStorage } from './hooks/use-local-storage';
export { useMergeStyles } from './hooks/use-merge-styles';
export { useBufferedValue } from './hooks/use-buffered-value';
export type {
  UseBufferedValueOptions,
  UseBufferedValueResult,
} from './hooks/use-buffered-value';
export { default as copy } from 'clipboard-copy';
export * from '@react-aria/ssr';
export * from './components/Toast';
export * from './components/Notifications';
export * from './types';
export * from './icons';
export * from './components/Form';
export * from './utils/wrap-with-field';
export * from './components/Label/Label';
export * from './components/FieldWrapper';
export * from './utils/resolve-validation-props';
export * from './hooks/use-validation-props';
export * from './components/ValidationIndicator/ValidationIndicator';
export type { FieldLayoutStyleProps } from './utils/field-layout';
export * from './tokens';
