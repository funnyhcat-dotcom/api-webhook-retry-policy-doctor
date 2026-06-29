# api-webhook-retry-policy-doctor

A tiny zero-dependency CLI that grades API documentation for webhook retry policy quality. It helps teams document retry schedules, backoff, maximum attempts, success/failure status codes, timeouts, idempotency, ordering, signatures, replay, retention, logs, and compatibility.

## Why people use it

Webhook docs should answer:

- What HTTP status code counts as a successful delivery?
- Which failures are retried, and for how long?
- What is the retry schedule and maximum attempt count?
- Are events delivered at least once, exactly once, or possibly duplicated?
- Is event ordering guaranteed?
- How do consumers verify signatures and prevent replay attacks?
- Can teams manually replay events and inspect delivery logs?

`api-webhook-retry-policy-doctor` turns those questions into a repeatable score.

## Run

```bash
npx api-webhook-retry-policy-doctor docs/webhooks.md
npx api-webhook-retry-policy-doctor README.md --min-score 90
npx api-webhook-retry-policy-doctor docs/webhooks.md --json
```

No dependencies. Node.js 18+.

## What it checks

- Retry schedule/backoff with concrete delays
- Maximum attempts and retry window
- Successful acknowledgement status codes
- Retryable and non-retryable failure classes
- Delivery timeout
- Idempotency and duplicate delivery guidance
- Ordering guarantees and out-of-order handling
- Signature verification, HMAC, timestamp tolerance, and replay protection
- Manual replay/redelivery
- Event retention
- Concrete curl and JSON examples
- Delivery logs, attempt history, status codes, and diagnostics
- Compatibility/versioning for new event types and schema changes

## CLI

```text
api-webhook-retry-policy-doctor <README.md|docs.md> [--min-score 80] [--json] [--expect-fail]
```

Exit codes:

- `0` passes the minimum score
- `1` fails the minimum score
- `2` invalid CLI usage or unreadable file

## Development

```bash
npm test
npm run check
```

## License

MIT
