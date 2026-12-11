import { opensElsewhere } from './item-link';

const NO_KEYS = {
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  shiftKey: false,
};

describe('opensElsewhere', () => {
  it.each(['ctrlKey', 'metaKey', 'altKey', 'shiftKey'] as const)(
    'counts a link followed with %s as opened elsewhere',
    (key) => {
      expect(opensElsewhere({}, { ...NO_KEYS, [key]: true })).toBe(true);
    },
  );

  it.each([
    { target: '_blank', expected: true },
    { target: 'preview', expected: true },
    { target: undefined, expected: false },
    { target: '', expected: false },
    { target: '_self', expected: false },
    { target: '_parent', expected: false },
    { target: '_top', expected: false },
  ])(
    'reads a plain activation with target $target as elsewhere: $expected',
    ({ target, expected }) => {
      expect(opensElsewhere({ target }, NO_KEYS)).toBe(expected);
    },
  );

  it.each([
    { download: true, expected: true },
    { download: '', expected: true },
    { download: 'report.csv', expected: true },
    { download: false, expected: false },
    { download: undefined, expected: false },
  ])(
    'reads a plain activation with download $download as elsewhere: $expected',
    ({ download, expected }) => {
      expect(opensElsewhere({ download }, NO_KEYS)).toBe(expected);
    },
  );
});
