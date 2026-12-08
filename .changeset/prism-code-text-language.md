---
"@cube-dev/ui-kit": minor
---

`PrismCode` and `CopySnippet` take `language="text"` for plain values such as errors, IDs, tokens, URLs and logs. It renders the code as written: no keyword, number or markup highlighting, and a line that starts with `-` or `+` is not coloured as a diff. Before, the closest option was a code grammar such as `bash` or `html`, which coloured words like `for` as keywords and split an IP address into numbers.
