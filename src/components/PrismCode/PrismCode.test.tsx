import { render } from '@testing-library/react';
import React, { act } from 'react';

import { PrismDiffCode } from '../PrismDiffCode/PrismDiffCode';

import { PrismCode } from './PrismCode';

describe('PrismCode component', () => {
  test('renders diff code with nested SQL highlighting', async () => {
    const code = `+SELECT id, name FROM users WHERE active = 1;
-SELECT * FROM users;
 ORDER BY created_at DESC;`;

    const { container } = render(
      <PrismCode
        code={code}
        language="sql" // Should auto-detect as diff-sql
      />,
    );

    // Wait for async highlight component to load
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 100));
    });

    const codeElement = container.querySelector('code');
    expect(codeElement).toBeInTheDocument();
    expect(codeElement?.className).toContain('diff-highlight');
  });

  test('renders with auto-detected language', () => {
    const code = `console.log('test');
+ console.log('added');
- console.log('removed');`;

    const { container } = render(
      <PrismCode code={code} language="javascript" />,
    );

    const codeElement = container.querySelector('code');
    expect(codeElement).toBeInTheDocument();
    expect(codeElement?.className).toContain('diff-highlight');
  });

  test('PrismDiffCode renders with nested SQL highlighting', async () => {
    const original = `SELECT id, name FROM users;`;
    const modified = `SELECT id, name, email FROM users WHERE active = 1;`;

    const { container } = render(
      <PrismDiffCode original={original} modified={modified} language="sql" />,
    );

    // Wait for async highlight component to load
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 100));
    });

    const codeElement = container.querySelector('code');
    expect(codeElement).toBeInTheDocument();
    expect(codeElement?.className).toContain('diff-highlight');
  });

  test('renders HTML with tag and attribute tokens', () => {
    const code = `<button type="button" class="primary">Save</button>`;

    const { container } = render(<PrismCode code={code} language="html" />);

    const codeElement = container.querySelector('code');
    expect(codeElement).toBeInTheDocument();
    expect(codeElement?.querySelector('.token.tag')).toBeInTheDocument();
    expect(codeElement?.querySelector('.token.attr-name')).toBeInTheDocument();
    // prism-react-renderer flattens nested markup with a parent `tag` type
    expect(
      codeElement?.querySelector('.token.tag.attr-name'),
    ).toBeInTheDocument();
    expect(
      codeElement?.querySelector('.token.tag.attr-value'),
    ).toBeInTheDocument();
    expect(
      codeElement?.querySelector('.token.tag.punctuation'),
    ).toBeInTheDocument();
  });

  test('highlights JavaScript inside HTML script tags', () => {
    const code = `<script>
  const x = 1;
  console.log('hi');
</script>`;

    const { container } = render(<PrismCode code={code} language="html" />);

    const codeElement = container.querySelector('code');
    expect(codeElement).toBeInTheDocument();
    expect(codeElement?.querySelector('.token.keyword')).toBeInTheDocument();
    expect(codeElement?.querySelector('.token.string')).toBeInTheDocument();
  });

  test('highlights every SQL date unit as a keyword', () => {
    const units = [
      'second',
      'minute',
      'hour',
      'day',
      'week',
      'month',
      'quarter',
      'year',
    ];
    const code = units
      .map((unit) => `DATEDIFF(${unit}, created_at, completed_at)`)
      .join('\n');

    const { container } = render(<PrismCode code={code} language="sql" />);

    const keywords = Array.from(
      container.querySelectorAll('.token.keyword'),
      (token) => token.textContent,
    );
    expect(keywords).toEqual(units);
  });

  test('sets the wrapped mod only when isWrapped is passed', () => {
    const code = 'a very long single-line error message';

    const { container: plain } = render(
      <PrismCode code={code} language="bash" />,
    );
    const { container: wrapped } = render(
      <PrismCode isWrapped code={code} language="bash" />,
    );

    expect(plain.querySelector('pre')).not.toHaveAttribute('data-wrapped');
    expect(wrapped.querySelector('pre')).toHaveAttribute('data-wrapped');
  });

  test('renders text as written, with no grammar tokens', () => {
    // A keyword, numbers, an IP, a tag and an entity: each would be a token in
    // some grammar.
    const code =
      'Requested Cloud Security Context for user\n2026-12-08 from 34.170.34.26 <b>&amp;</b>';

    const { container } = render(<PrismCode code={code} language="text" />);

    const codeElement = container.querySelector('code');
    const tokens = Array.from(codeElement?.querySelectorAll('.token') ?? []);

    expect(codeElement).toHaveClass('language-text');
    expect(tokens.length).toBeGreaterThan(0);
    expect(tokens.every((token) => token.className === 'token plain')).toBe(
      true,
    );
    expect(codeElement?.textContent).toBe(`${code}\n`);
  });

  test('does not detect a diff in text', () => {
    const code = 'Build failed:\n- missing column "id"\n+ retried once';

    const { container } = render(<PrismCode code={code} language="text" />);

    const codeElement = container.querySelector('code');

    expect(codeElement).toHaveClass('language-text');
    expect(codeElement).not.toHaveClass('diff-highlight');
    expect(
      codeElement?.querySelector('.token.deleted, .token.inserted'),
    ).not.toBeInTheDocument();
  });
});
