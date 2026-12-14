import {
  followItemLink,
  hasLinkModifier,
  opensElsewhere,
  resolveItemLink,
} from './item-link';

const NO_KEYS = {
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  shiftKey: false,
};

describe('opensElsewhere', () => {
  it.each(['metaKey', 'altKey', 'shiftKey'] as const)(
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

describe('hasLinkModifier', () => {
  afterEach(() => vi.restoreAllMocks());

  it.each([
    { platform: 'MacIntel', key: 'metaKey', expected: true },
    { platform: 'MacIntel', key: 'ctrlKey', expected: false },
    { platform: 'Win32', key: 'ctrlKey', expected: true },
    { platform: 'Linux x86_64', key: 'ctrlKey', expected: true },
  ] as const)(
    'on $platform, reads $key as a link key: $expected',
    ({ platform, key, expected }) => {
      vi.spyOn(navigator, 'platform', 'get').mockReturnValue(platform);

      expect(hasLinkModifier({ ...NO_KEYS, [key]: true })).toBe(expected);
      expect(opensElsewhere({}, { ...NO_KEYS, [key]: true })).toBe(expected);
    },
  );

  it.each(['MacIntel', 'Win32'])(
    'on %s, reads Shift and Alt as link keys',
    (platform) => {
      vi.spyOn(navigator, 'platform', 'get').mockReturnValue(platform);

      expect(hasLinkModifier({ ...NO_KEYS, shiftKey: true })).toBe(true);
      expect(hasLinkModifier({ ...NO_KEYS, altKey: true })).toBe(true);
    },
  );
});

describe('followItemLink', () => {
  const SAFARI =
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';
  const CHROME =
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36';
  const dispatchEvent = EventTarget.prototype.dispatchEvent;
  // The row's own native activation: no adapter routes it.
  const NATIVE = { navigate: vi.fn(), isDefault: true };

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  function setup(userAgent: string, platform: string) {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(userAgent);
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue(platform);
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    // What reaches an anchor, kept from jsdom, which can't navigate.
    const reached: { anchor: HTMLAnchorElement; event: Event }[] = [];
    vi.spyOn(EventTarget.prototype, 'dispatchEvent').mockImplementation(
      function (this: EventTarget, event: Event) {
        if (!(this instanceof HTMLAnchorElement))
          return dispatchEvent.call(this, event);
        reached.push({ anchor: this, event });
        return true;
      },
    );
    const anchor = document.createElement('a');
    anchor.href = '/workbooks/saved';
    const row = document.createElement('li');
    row.append(anchor);

    return { open, reached, anchor, row };
  }

  function follow(
    anchor: HTMLAnchorElement,
    event: Parameters<typeof followItemLink>[1],
  ) {
    followItemLink(
      anchor,
      event,
      resolveItemLink('/workbooks/saved', undefined),
      NATIVE,
    );
  }

  it('opens a new tab itself when WebKit would drop the keys of a script click on the row', () => {
    const { open, reached, anchor, row } = setup(SAFARI, 'MacIntel');
    const preventDefault = vi.fn();

    follow(anchor, {
      ...NO_KEYS,
      metaKey: true,
      target: row,
      isTrusted: false,
      preventDefault,
    });

    expect(open).toHaveBeenCalledExactlyOnceWith(
      anchor.href,
      '_blank',
      'noopener',
    );
    expect(reached).toHaveLength(0);
  });

  it('opens a new tab itself for a script click on the anchor in WebKit, instead of its default', () => {
    const { open, anchor } = setup(SAFARI, 'MacIntel');
    const preventDefault = vi.fn();

    follow(anchor, {
      ...NO_KEYS,
      metaKey: true,
      target: anchor,
      isTrusted: false,
      preventDefault,
    });

    expect(open).toHaveBeenCalledExactlyOnceWith(
      anchor.href,
      '_blank',
      'noopener',
    );
    expect(preventDefault).toHaveBeenCalledTimes(1);
  });

  it('opens a new tab for a keyboard-only activation in WebKit off a Mac with Ctrl', () => {
    const { open, reached, anchor } = setup(SAFARI, 'Linux x86_64');

    follow(anchor, { ...NO_KEYS, ctrlKey: true });

    expect(open).toHaveBeenCalledExactlyOnceWith(
      anchor.href,
      '_blank',
      'noopener',
    );
    expect(reached).toHaveLength(0);
  });

  it('leaves a trusted modified click on the anchor to WebKit', () => {
    const { open, reached, anchor } = setup(SAFARI, 'MacIntel');
    const preventDefault = vi.fn();

    follow(anchor, {
      ...NO_KEYS,
      metaKey: true,
      target: anchor,
      isTrusted: true,
      preventDefault,
    });

    expect(open).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
    expect(reached).toHaveLength(0);
  });

  it.each([
    { attribute: 'rel', value: 'noreferrer' },
    { attribute: 'referrerpolicy', value: 'no-referrer' },
  ])(
    'keeps $attribute="$value" when WebKit opens the tab',
    ({ attribute, value }) => {
      const { open, anchor } = setup(SAFARI, 'MacIntel');
      anchor.setAttribute(attribute, value);

      follow(anchor, { ...NO_KEYS, metaKey: true });

      expect(open).toHaveBeenCalledExactlyOnceWith(
        anchor.href,
        '_blank',
        'noopener,noreferrer',
      );
    },
  );

  it('keeps a modified download a click on a copy in WebKit, so it still downloads', () => {
    const { open, reached, anchor, row } = setup(SAFARI, 'MacIntel');
    anchor.setAttribute('download', '');

    follow(anchor, { ...NO_KEYS, metaKey: true, target: row });

    expect(open).not.toHaveBeenCalled();
    expect(reached).toHaveLength(1);
    expect(reached[0].anchor).not.toBe(anchor);
    expect(reached[0].event).toMatchObject({ type: 'click', metaKey: true });
  });

  it('opens a modified cross-origin download in a new tab in WebKit, as the browser ignores `download` there', () => {
    const { open, reached, anchor, row } = setup(SAFARI, 'MacIntel');
    anchor.href = 'https://files.example.com/report.csv';
    anchor.setAttribute('download', '');

    follow(anchor, { ...NO_KEYS, metaKey: true, target: row });

    expect(open).toHaveBeenCalledExactlyOnceWith(
      anchor.href,
      '_blank',
      'noopener',
    );
    expect(reached).toHaveLength(0);
  });

  // React Aria's `openLink` opens a link in a Safari production build by
  // focusing it and pressing Enter, which a detached copy can't take.
  it('opens a plain native link with a click on a copy in a Safari production build', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const { open, reached, anchor, row } = setup(SAFARI, 'MacIntel');

    follow(anchor, { ...NO_KEYS, target: row });

    expect(open).not.toHaveBeenCalled();
    expect(reached).toHaveLength(1);
    expect(reached[0].anchor).not.toBe(anchor);
    expect(reached[0].anchor.href).toBe(anchor.href);
    expect(reached[0].event).toBeInstanceOf(MouseEvent);
    expect(reached[0].event.type).toBe('click');
  });

  it('hands the keys to a click on a copy outside WebKit', () => {
    const { open, reached, anchor, row } = setup(CHROME, 'Linux x86_64');

    follow(anchor, { ...NO_KEYS, ctrlKey: true, target: row });

    expect(open).not.toHaveBeenCalled();
    expect(reached).toHaveLength(1);
    expect(reached[0].anchor).not.toBe(anchor);
    expect(reached[0].event).toMatchObject({ type: 'click', ctrlKey: true });
  });
});
