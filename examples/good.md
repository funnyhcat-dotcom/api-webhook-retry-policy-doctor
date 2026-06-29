# Webhook retry policy

Webhook deliveries are at-least-once. Consumers must process every event idempotently by storing the `event.id` or `webhook_id` before applying side effects.

## Acknowledgement and timeout

Return any `2xx` status code, including `200`, `201`, or `204`, to acknowledge successful delivery. Redirects are not followed. A delivery attempt fails if the endpoint returns `4xx` or `5xx`, the TLS handshake fails, the connection is refused, or the endpoint times out. The connection timeout is 5 seconds and the read timeout is 10 seconds.

## Retry schedule and window

Retry uses exponential backoff with jitter. We attempt delivery up to 12 times over a 72 hour retry window:

| Attempt | Delay after previous failure |
|---:|---|
| 1 | immediate |
| 2 | 1 minute |
| 3 | 5 minutes |
| 4 | 15 minutes |
| 5 | 1 hour |
| 6-12 | exponential backoff up to 12 hours |

`5xx`, timeout, network, DNS, TLS, and connection failures are retryable. `410 Gone` disables the endpoint and is non-retryable. Other `4xx` responses are recorded as failed and retried until the retry window expires because some teams temporarily return `401` during secret rotation.

## Event payload and idempotency

```json
{
  "id": "evt_123",
  "type": "invoice.paid",
  "created_at": "2026-06-29T10:00:00Z",
  "delivery_id": "whd_456",
  "data": { "invoice_id": "inv_789" }
}
```

Duplicate delivery can happen during retries or manual replay. Store `id` or `delivery_id` and make handlers idempotent. Do not use email sending, billing changes, or fulfilment steps unless the event id has not been processed before.

## Ordering guarantees

Ordering is not guaranteed. Events can arrive out of order across endpoint retries and manual redelivery. Use `created_at`, resource version fields, and API reads to reconcile current state instead of assuming sequence order.

## Signature verification and replay protection

Each request includes `Webhook-Signature` and `Webhook-Timestamp`. Verify the HMAC SHA-256 signature with your signing secret, reject timestamps outside a five minute tolerance, and compare signatures in constant time. Never log the signing secret.

## Manual replay, retention, and diagnostics

Events and delivery attempt logs are retained for 30 days. The dashboard shows response status, response body snippet, request id, attempt number, next retry time, and final delivery status. Teams can manually replay an event from the dashboard or API:

```bash
curl -X POST 'https://api.example.com/v1/webhook_events/evt_123/replay' \
  -H 'Authorization: Bearer sk_test_123'
```

Replay creates a new delivery attempt but keeps the original event id.

## Compatibility

Adding a new event type is backward compatible when clients ignore unknown event types. Removing an event type, changing required fields, changing retry behavior, or changing signature headers is a breaking version change requiring migration notes and a deprecation window.
