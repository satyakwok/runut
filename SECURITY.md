# Security

## Supported versions

Fixes go into the newest release only.

## How to report

Do not open a public issue for a security problem. Report it here:
https://github.com/satyakwok/runut/security/advisories/new

Please include:

- the output of `runut --version`
- your system
- a small log that shows the problem
- what happened
- what you expected

## What counts

- Log text that can move the cursor, change colours or hide other lines.
- A log that makes runut crash, hang or use memory without a limit.
- A temp file of piped input that other users can read, or that stays on disk.
- A log file that is changed. runut only reads them.

## Bugs in Blood

Blood is pre-alpha. A bug in the compiler or in std belongs to
https://github.com/anomalyco/blood, not here.
