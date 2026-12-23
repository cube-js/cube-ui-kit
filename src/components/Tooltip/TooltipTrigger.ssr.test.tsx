// @vitest-environment node
import { renderToString } from 'react-dom/server';

import { Tooltip } from './Tooltip';
import { TooltipTrigger } from './TooltipTrigger';

/** `Portal` renders inline on the server, so an open tooltip renders there. */
it('renders an open tooltip on the server', () => {
  const html = renderToString(
    <TooltipTrigger defaultOpen>
      {(props) => (
        <button {...props} type="button">
          Save
        </button>
      )}
      <Tooltip>Details</Tooltip>
    </TooltipTrigger>,
  );

  expect(html).toContain('Details');
});
