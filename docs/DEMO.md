# Demo

Run the high-quality example:

```bash
node bin/api-webhook-retry-policy-doctor.js examples/good.md --min-score 90
```

Run the intentionally incomplete example:

```bash
node bin/api-webhook-retry-policy-doctor.js examples/bad.md --min-score 90 --expect-fail
```

Get machine-readable output:

```bash
node bin/api-webhook-retry-policy-doctor.js examples/good.md --json
```
