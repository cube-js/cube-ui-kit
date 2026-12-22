# Standing Decisions

Product and design questions a maintainer already answered, so nobody asks them again. Read this file before you triage or file an issue, plan a change, or raise a review finding. When a decision here covers the case, follow it and link it; don't reopen it without new evidence.

- **What goes here:** an answer that settles later cases too, given by a maintainer in an issue, a PR or a session. An agent records a decision; it never makes one here.
- **What doesn't:** a choice that matters for one issue only (it stays in that issue), and a rule another file already holds. That file stays the source: link it below instead of repeating it.
- **One line per decision:** the rule, why, then the date and the issue or PR it came from. [This repository is public](../../AGENTS.md#this-repository-is-public), so quote no private context. A decision that changes is rewritten in place, with the new date.

## Scope and support

- **Browsers:** the latest 3 major versions of Chrome, Firefox and Safari, iOS Safari included. An issue that needs an older browser is out of scope. Source: [Browser Support](../../AGENTS.md#browser-support-and-web-platform-guidance).
- **Accessibility and overlay behavior follow React Aria.** Departing from it takes a maintainer's decision in its own issue. Source: [Browser Support and Web Platform Guidance](../../AGENTS.md#browser-support-and-web-platform-guidance).
- **Right-to-left is not widely supported yet.** A gap that shows only in right-to-left text is not a defect: don't fix it in another task, file an issue or report it as a review finding. Keep the direction handling that exists working. (2026-12-11)
