import {
  POSITION_STYLES,
  PositionStyleProps,
  Styles,
  tasty,
} from '@tenphi/tasty';
import copy from 'clipboard-copy';
import { ForwardedRef, forwardRef, ReactNode, useState } from 'react';
import { TextDropItem, useClipboard } from 'react-aria';

import { useTimer } from '../../../_internal/hooks/use-timer/use-timer';
import { useI18n } from '../../../i18n/use-i18n';
import { CopyIcon } from '../../../icons/CopyIcon';
import { extractStyles } from '../../../utils/styles';
import { Button } from '../../actions/Button/Button';
import { useToast } from '../../overlays/Toast/use-toast';
import { Card, CubeCardProps } from '../Card/Card';

const StyledBlock = tasty({
  styles: {
    display: 'grid',
    flow: 'column',
    placeContent: 'center space-between',
    placeItems: 'center stretch',
    gap: '1x',
    position: 'relative',
    width: 'max 100%',
    color: 'inherit',
    padding: '0 1.5x',
    // height: {
    //   '': '4.5x',
    //   '[data-size="small"]': '3.5x',
    //   '[data-size="large"]': '5.5x',
    // },
    userSelect: 'none',

    Label: {
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
    },
  },
});

const CopyPasteBlockElement = tasty(Card, {
  qa: 'CopyPasteBlock',
  styles: {
    display: 'grid',
    fill: '#surface-2',
    radius: '1r',
    padding: {
      '': '0 1bw',
      ':focus': '0',
    },
    color: {
      '': '#dark',
      error: '#danger-text',
    },
    border: {
      '': 'dashed #dark-03',
      ':focus': '2bw dashed #primary-text',
      error: 'dashed #danger',
    },
    cursor: '$pointer',
    preset: {
      '': 't3',
      'size=large': 't2',
    },
    height: {
      '': '5x',
      'size=small': '4x',
      'size=large': '6x',
    },
    boxSizing: 'border-box',

    Grid: {
      display: 'grid',
      flow: 'row',
      gridColumns: 'minmax(0, 1fr) min-content',
      placeContent: 'stretch',
      width: 'min 20x',
      radius: '1r',
      position: 'relative',
    },

    Shortcut: {
      display: 'inline',
      hide: {
        '': true,
        ':focus & !error': false,
      },
    },
  },
});

const CopyButton = tasty(Button, {
  type: 'clear',
  icon: <CopyIcon />,
  styles: {
    placeSelf: 'stretch',
    border: '#clear',
    shadow: {
      '': '0 0 0 1ow #purple-03.0 inset',
      focused: '0 0 0 1ow #purple-03 inset',
    },
    radius: {
      '': '0 1r 1r 0',
      'multiline | has-scroll': '1r top-right',
    },
    height: 'auto',
    outline: false,
  },
});

export interface CubeCopyPasteBlockProps
  extends Omit<CubeCardProps, 'onPaste' | 'onCopy'>, PositionStyleProps {
  padding?: Styles['padding'];
  /** The code snippet */
  value?: string;
  placeholder?: ReactNode;
  /** The title of the snippet */
  title?: string;
  onPaste?: (text: string) => void | Promise<void | string>;
  onCopy?: () => void;
  size?: 'small' | 'medium' | 'large';
}

function CopyPasteBlock(
  allProps: CubeCopyPasteBlockProps,
  ref: ForwardedRef<HTMLDivElement>,
) {
  const {
    value = '',
    onPaste,
    onCopy,
    placeholder,
    title,
    size = 'medium',
    ...props
  } = allProps;
  const styles = extractStyles(props, POSITION_STYLES);

  const { t } = useI18n();
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  // Both copy paths end here: the copy button, and a keyboard copy while the
  // block has focus.
  function notifyCopied() {
    toast.success(
      t('copyPasteBlock.copied', '{{title}} copied', {
        title: title || t('copyPasteBlock.defaultTitle', 'Text'),
      }),
    );
    onCopy?.();
  }

  const { clipboardProps } = useClipboard({
    async onPaste(items) {
      let pasted = await Promise.all(
        items
          .filter(
            (item) => item.kind === 'text' && item.types.has('text/plain'),
          )
          .map((item) => (item as TextDropItem).getText('text/plain')),
      );
      try {
        await onPaste?.(pasted.join('\n'));
      } catch (e) {
        setError(String(e));
      }
    },
    getItems() {
      return value
        ? [
            {
              'text/plain': value,
            },
          ]
        : [];
    },
    onCopy() {
      if (value) {
        notifyCopied();
      }
    },
  });

  useTimer({
    delay: 1000,
    callback() {
      setError(null);
    },
    isDisabled: !error,
  });

  async function copyValue() {
    try {
      await copy(value);
    } catch {
      // The browser refused the write (no focus, a permissions policy or a
      // setting). Say so, or the user pastes what the clipboard held before.
      toast.danger(
        t('copyPasteBlock.copyFailed', "Couldn't copy to clipboard"),
      );

      return;
    }

    notifyCopied();
  }

  const pristineValue = value.replace(/\n/, ' ');

  return (
    <CopyPasteBlockElement
      ref={ref}
      mods={{ error: !!error }}
      data-size={size}
      styles={styles}
      tabIndex={0}
      {...props}
      {...clipboardProps}
    >
      <div data-element="Grid">
        <StyledBlock
          data-size={size}
          mods={{
            placeholder: !!placeholder || !value,
          }}
        >
          <div data-element="Label">
            {error != null ? (
              error || t('copyPasteBlock.invalidData', 'Invalid data')
            ) : value ? (
              pristineValue
            ) : (
              <>
                {placeholder
                  ? placeholder
                  : t('copyPasteBlock.selectAndPaste', 'Select and paste')}
              </>
            )}
          </div>
          <span data-element="Shortcut">
            <kbd>Cmd</kbd> + <kbd>V</kbd>
          </span>
        </StyledBlock>
        {value && !error && (
          <CopyButton
            size={size}
            aria-label={t(
              'copyPasteBlock.copyToClipboard',
              'Copy {{title}} to clipboard',
              {
                title: title || t('copyPasteBlock.defaultTitle', 'Text'),
              },
            )}
            onPress={copyValue}
          />
        )}
      </div>
    </CopyPasteBlockElement>
  );
}

const _CopyPasteBlock = forwardRef(CopyPasteBlock);

_CopyPasteBlock.displayName = 'CopyPasteBlock';

export { _CopyPasteBlock as CopyPasteBlock };
