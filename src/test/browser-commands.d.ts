// The commands `vitest.browser.config.ts` adds to the browser project.
declare module 'vitest/browser' {
  interface BrowserCommands {
    /**
     * How many tabs the page's links have opened since a spec first asked:
     * read it before and after a gesture. Each read closes the tabs opened so far.
     */
    openedTabs(): Promise<number>;
  }
}

export {};
