# Linear Issues: Done When Cloud Has the Fix

Cloud consumes the published package, so a UI Kit fix reaches users only when a Cloud PR bumps a release that carries it. Cloud's `update-uikit` skill finds the fix's issues through the changelog's links to UI Kit PRs, and the bump closes each one it completes; an issue that also needs a Cloud change, such as removing a workaround, closes with that change. So a UI Kit PR links its issues without closing them:

- Name each issue on a line of its own in the PR body: `Part of <issue ID>`.
- Keep issue IDs out of the PR title and the branch name, which close an issue on merge, and out of changesets, whose text the release PR copies. Never put a closing word before an ID: Linear's are close, fix, resolve, complete and implement in any form, and "Linear issue".
- A PR that only edits another PR's unreleased changeset ships under that PR's changelog entry, which links only that PR, so it names only issues that PR names too. Give any other issue a changeset of its own.
- Tasty isn't connected to Linear. The UI Kit PR that bumps `@tenphi/tasty` names the Tasty fix's issues as `Part of`.
- After a merge, check each issue the PR names. An issue whose fix ships in no release, because none of its PRs adds a non-empty changeset (see [Changesets](../../AGENTS.md#changesets)), has nothing for a bump to find: move it to Done by hand once its last PR has merged. One whose fix ships in a release and went to Done before Cloud has it goes back to In Progress, with a comment saying what is left.

File new issues with the [`create-ticket`](../../.claude/skills/create-ticket/SKILL.md) skill. `implement` runs it for a task that has no issue.

**Reaching Linear.** Use the Linear MCP, or the [`linear` CLI](https://github.com/schpet/linear-cli) in a session without it, never the browser. With the CLI, run the command for the MCP tool a rule or skill names (`linear skill show`), `linear api` for the rest, and mention a person by their profile URL: `@name` stays plain text.

**Reading an issue.** When you read an issue to work on it, read its description, comments, images, attachments and documents. `get_issue` lists documents by title only: read each with `get_document`, with its comments (`list_comments` with `documentId`), and the parent issue's documents whose titles bear on the task. The design and findings behind a task live there.

**Tracking a task.** Update the issue and the PR body when the work moves, not on every event, and edit them in place rather than append:

- **Status:** In Progress when work starts. Linear's GitHub integration attaches each PR that names the issue and moves its status when the PR opens: don't repeat that by hand or in a comment.
- **Description:** the task as it stands now. When the scope or approach changes, edit the sections it changes and comment one line on what changed and why. No progress log. On an issue someone else is working on, propose the edit in a comment instead.
- **Documents:** work that is shaped and updated while the task runs, such as a design, findings with their evidence, the options studied or a user-impact report, lives in a Linear document attached to the issue (`save_document` with `issue`), not in a comment or in the description's "Agent notes", so the thread stays short. One document per kind, titled `<issue ID> — <Kind>: <topic>`, kept current like the description. Confirm each save by its `updatedAt`.
- **Document changes:** creating a document, or changing its findings, conclusion or recommendation, gets a comment of one to three lines on what changed, with the document's link. A wording fix gets none.
- **Interactive parts:** a document holds text, tables, Mermaid diagrams and images. When a design needs what it can't render, such as a clickable prototype or an interactive chart, build it as an artifact and link it from the document with a screenshot beside the link: the document stays the source of truth, and other agents read only the document. An artifact starts private and an agent can't share it, so ask the user to share it with the whole organization, and mark the link "not shared yet" until they confirm.
- **Someone else's document** stays theirs, as history: never rewrite it. To add to it or go another way, write your own document of that kind, link theirs from it, and say in the change comment what differs.
- **PR body:** what the diff does now, rewritten after a push that changes it.
- **Comments:** what a reader acts on, such as a question or blocker waiting on a person or another issue, a follow-up issue, or a document change. A question for a person gives its options in brief (screenshots for a visual one) and links the document that holds the analysis, when there is one.
- **Not tracked:** CI runs and their test failures, reruns, flakes and outages, review rounds and their findings, pushes and rebases. When one changes the scope or approach, record that change, not the event.
