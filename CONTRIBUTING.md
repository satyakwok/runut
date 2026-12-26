# Contributing

## Before you start

For a bigger change, open an issue first, so we can agree on it. Small
fixes can go straight to a pull request.

## Setup

Use the Blood version pinned in `workspace.blood`.

Run these before you open a pull request:

```sh
blood check
blood test
blood lint
```

All three must pass. `blood lint` must report 0 findings.

## Rules

- A bug fix needs a test that fails without it.
- No runtime dependencies. No FFI.
- Never guess. If something is unsure or incomplete, the output says so.
- Memory has a fixed limit. Text from a log is cleaned before it is printed.
- Test logs must not hold real host names, paths or personal data.
- Commits carry only the names of people.

## Licence

Contributions are under the MIT licence, the same as the project.

## Security

Do not report a security problem in a public issue. See
[SECURITY.md](SECURITY.md).
