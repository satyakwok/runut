# runut

Finds failed requests in JSON or logfmt logs, groups them by the first problem seen,
and shows one example timeline for each group. You do not give it a request
ID or a healthy log to compare with. Without a request ID in the logs it can only
group the failures.

Written in [Blood](https://github.com/anomalyco/blood) 0.0.23.

## Example

Four services log the same requests. `gateway` has the most errors, but it
is not where the trouble starts:

```text
$ runut gateway.log orders.log payments.log stock.log
40 failed requests, first problem seen in payments:
  db pool empty, waited <n>ms
  first 2026-01-05T10:00:05.318Z, last 2026-01-05T10:00:15.185Z
  example 7e40c08aa508fea8, 10 lines:
      10:00:05.002  gateway   info   POST /checkout from user 3628  gateway.log:1995
      10:00:05.005  orders    info   order started for cart 8e6f9d39-80a0-41ff-a63b-976d18ebdd5f  orders.log:1997
      10:00:05.008  stock     info   reserve sku 0ef2fdf5 x2  stock.log:2001
      10:00:05.014  stock     info   reserved in 9ms  stock.log:2004
      10:00:05.018  payments  info   charge 96.96 EUR  payments.log:2009
    > 10:00:05.318  payments  warn   db pool empty, waited 474ms  payments.log:2124
      10:00:05.818  payments  error  charge failed: no db connection  payments.log:2324
      10:00:05.820  orders    error  payment call failed for cart 8e6f9d39-80a0-41ff-a63b-976d18ebdd5f  orders.log:2322
      10:00:05.822  gateway   error  upstream orders returned 500 [status 502]  gateway.log:2323
      10:00:05.823  gateway   error  POST /checkout failed for user 3628 [status 502]  gateway.log:2324

[...]

4 files, 24,082 lines, 0 skipped (not JSON or logfmt), 75 failed requests, 0 failed lines without an ID
```

`>` marks the first problem seen. `[...]` stands for the other two groups: 25
requests that start in stock and 10 that start in orders. The logs come from
the generator in this repo, with a fixed seed. To get the same output, use
`runut` from the build below and run:

```sh
mkdir logs
blood run loggen.main -- logs 7 3000 40 25 10
cd logs
```

## Build

```sh
blood build --release runut.main -o ./runut
```

You need Blood 0.0.23 and Clang 16 or newer.

## Use

```text
runut [--id NAME] [--all] [--json] [--keep-warnings] [FILE...]
```

- With no file, or with `-`, it reads standard input.
- `--id NAME` sets the field that holds the request ID.
- `--all` shows all groups, not only the 10 biggest.
- `--json` prints the same data as JSON.
- `--keep-warnings` uses every warning, also the common ones. See below.
- Exit code 0 means it ran, also when it found failures. 2 means wrong use
  or a file that cannot be read.

## What it reads

One JSON object or one logfmt entry per line, also mixed in one file. A line is
logfmt if every word in it is `key=value`, with at least two of them. Other
lines are skipped and counted. These fields are used, at the top level except
for `res.statusCode`:

| What | Field names, the first one found is used |
|---|---|
| time | `time`, `ts`, `timestamp`, `@timestamp`: RFC 3339, or Unix seconds or milliseconds |
| level | `level`, `severity`, `lvl`, in any case |
| message | `msg`, `message`, `event` |
| service | `service`, or else the file name |
| status | `status`, `statusCode`, `res.statusCode` |
| request ID | `request_id`, `requestId`, `trace_id`, `traceId`, `correlation_id`, `reqId` |

`warning` is read as warn, and `critical` as fatal. The numbers of pino work
too: 40 is warn, 50 is error, 60 is fatal. runut says so when it meets a level
it does not know.

The tests use short logs written by Fastify (pino), winston, structlog and Go's
slog.

## How it works

1. A line is failed if its level is error or fatal, or its status is 500 or
   more. The first pass collects the request IDs of failed lines.
2. The second pass finds all lines with those IDs in all files, and sorts
   them by time.
3. The first problem of a request is its earliest line with level warn,
   error or fatal, or with status 500 or more. Common warnings are skipped,
   see the next part.
4. Requests with the same service and message are one group. UUIDs, hex
   values and numbers in the message are replaced by `<id>`, `<hex>` and
   `<n>`.

## Common warnings

Some warnings are in every kind of request. If one comes early in a failed
request, it looks like the first problem. So runut compares each warning
(service and message) with the requests in the same files that did not fail:

- It is skipped if its share in failed requests is less than 2 times its share
  in successful ones, or if fewer than 3 failed requests have it.
- The next problem in the request is used instead.
- A warning that no successful request has is never skipped. Error, fatal and
  status 500 or more are never skipped.
- With fewer than 20 successful requests nothing is skipped, and runut says so.

Skipped warnings are always listed, here with a warning added to a quarter of
the requests:

```text
Skipped warnings, about as common in requests that did not fail:
  gateway: token expires soon
    in 33.3% of failed requests (25 of 75), 24.8% of successful ones (725 of 2,925)
    came before the first problem in 25 failed requests
  Use --keep-warnings to use them.
```

A group also names the skipped warnings that came before its first problem, so
you can disagree.

runut compares at most 500,000 requests. If there are more, it takes a sample
by a hash of the ID, so every run gives the same result, and says so.

## Failed lines without a request ID

They cannot be joined into requests. runut groups them by service and message,
with counts, times and one example line, in a part of their own. That part shows
failures, not first problems.

## Short counter IDs

Fastify counts requests in each process: `req-1`, `req-2` and so on. Two
services, or one service after a restart, use the same IDs for different
requests. So a short counter ID only joins lines with the same file and the same
`pid`. Longer IDs join lines in all files.

Without a `pid`, a restart inside one file cannot be seen. Two requests can then
be mixed into one, and runut prints a `WARNING`. Read one run at a time, or log
an ID that is unique. In Fastify that is the `genReqId` option.

## What to know before you trust it

- "First problem seen" is not the cause. The cause may not be in the logs.
- The order between services depends on their clocks. If one clock is off by
  a second, the wrong service can come first. A group says so if, in its
  example, another service logs the next line less than 100 ms later.
- A harmless warning that is much more common in failed requests (2 times or
  more) can still be picked as the first problem.
- A counter ID that is used again after a restart mixes two requests into one,
  if the log has no `pid`.
- A real warning is skipped if many requests recover from it. If it is in more
  than half of the successful requests, it is always skipped. Check the list of
  skipped warnings.
- A service that is frozen or waits for a long time logs nothing. Then another
  service gets the first problem.
- A failure that logs no error level and no status of 500 or more is not
  seen.
- Lines are joined only when the ID values are equal. If one service logs
  `request_id` and another only `trace_id` with a different value, they are
  not joined.
- A time without a time zone cannot be read. Such lines are shown last and
  marked `no time`. runut says how many there are.
- Two messages that differ in a name or a word are two groups.

## Limits

runut keeps at most 500,000 failed requests, 1,500,000 of their lines and
20,000 groups. A line longer than 16 MiB is skipped. When a limit is
reached, the output says what is incomplete.

On 192 MiB of generated logs (1.4 million lines, 12 cores, files already in
the page cache) it took 0.58 s and 28 MB of memory. A test that went over the
limits, with 500,000 failed requests in 394 MB, peaked at 285 MB.

Files are only read, never changed. Standard input is copied to a temp file
that only you can open, because runut reads everything twice. The file has no
name on disk once it is open, so it is gone when runut ends, also after a
crash. runut picks a folder on a disk: `$TMPDIR`, `/tmp`, `/var/tmp`, then
`~/.cache`. If they are all in memory, or it cannot tell, it says how many
bytes it stored.

Control characters and escape codes are removed from log text before it is
printed.

## Tests

```sh
blood check
blood test
blood lint
```
