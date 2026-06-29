const CHECKS = [
  { id: 'retry-schedule', points: 12, message: 'Documents retry schedule/backoff.', test: t => /(retry|retries|attempt)/i.test(t) && /(backoff|exponential|schedule|after|delay|minute|hour|day)/i.test(t) },
  { id: 'max-attempts-window', points: 8, message: 'Documents max attempts and retry window.', test: t => /(maximum|max|up to|attempts|times)/i.test(t) && /(window|for|hours|days|TTL|retention)/i.test(t) },
  { id: 'success-status', points: 7, message: 'Defines successful response statuses.', test: t => /(2xx|200|201|204|success|successful|acknowledge|ack)/i.test(t) },
  { id: 'failure-status', points: 7, message: 'Defines retryable and non-retryable failures.', test: t => /(4xx|5xx|timeout|connection|TLS|retryable|non-retryable|fail)/i.test(t) },
  { id: 'timeout', points: 7, message: 'Documents delivery timeout.', test: t => /(timeout|time out|seconds|connection timeout|read timeout)/i.test(t) },
  { id: 'idempotency', points: 10, message: 'Explains idempotent processing.', test: t => /(idempotent|idempotency|duplicate|deduplicate|dedupe|event id|webhook id)/i.test(t) },
  { id: 'ordering', points: 8, message: 'Documents ordering guarantees.', test: t => /(order|ordering|out of order|not guaranteed|sequence|created_at)/i.test(t) },
  { id: 'signature-security', points: 8, message: 'Covers signature verification/security.', test: t => /(signature|HMAC|signing secret|verify|timestamp|replay|secret)/i.test(t) },
  { id: 'manual-replay', points: 7, message: 'Documents manual replay/redelivery.', test: t => /(manual|replay|redeliver|resend|dashboard|API|endpoint)/i.test(t) },
  { id: 'event-retention', points: 5, message: 'Documents event retention.', test: t => /(retention|stored|available|expire|expires|kept|days)/i.test(t) },
  { id: 'examples', points: 10, message: 'Includes concrete examples.', test: t => /(curl|```json|```bash|POST\s+\/|HTTP)/i.test(t) && /(webhook|event)/i.test(t) },
  { id: 'observability', points: 5, message: 'Mentions logs/diagnostics.', test: t => /(log|logs|attempt|delivery|status|dashboard|diagnostic|trace|request id)/i.test(t) },
  { id: 'compatibility', points: 6, message: 'Mentions compatibility/versioning.', test: t => /(version|backward compatible|breaking|migration|deprecat|new event|schema change)/i.test(t) }
];

export function parseArgs(argv) {
  const options = { file: '', minScore: 80, json: false, help: false, expectFail: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--json') options.json = true;
    else if (arg === '--expect-fail') options.expectFail = true;
    else if (arg === '--min-score') {
      const n = Number(argv[++i]);
      if (!Number.isFinite(n) || n < 0 || n > 100) throw new Error('--min-score must be 0-100');
      options.minScore = n;
    } else if (arg.startsWith('--')) throw new Error(`Unknown option: ${arg}`);
    else if (!options.file) options.file = arg;
    else throw new Error(`Unexpected argument: ${arg}`);
  }
  return options;
}

export function auditWebhookRetryPolicyDocs(documentText, options = {}) {
  const text = String(documentText || '');
  const checks = CHECKS.map(c => ({ id: c.id, points: c.points, passed: c.test(text), message: c.message }));
  const earned = checks.filter(c => c.passed).reduce((s, c) => s + c.points, 0);
  const possible = checks.reduce((s, c) => s + c.points, 0);
  const score = Math.round((earned / possible) * 100);
  const minScore = options.minScore ?? 80;
  const warnings = buildWarnings(text);
  return { score, minScore, passed: score >= minScore, earned, possible, checks, warnings, recommendations: checks.filter(c => !c.passed).map(c => recommendationFor(c.id)) };
}

function buildWarnings(text) {
  const warnings = [];
  if (/webhook/i.test(text) && !/(retry|retries|backoff|attempt)/i.test(text)) warnings.push('Webhook docs should explain retry schedule and attempts.');
  if (/(retry|duplicate|redeliver)/i.test(text) && !/(idempotent|dedupe|event id|webhook id)/i.test(text)) warnings.push('Retry docs should tell consumers to process events idempotently.');
  if (/(signature|secret)/i.test(text) && !/(timestamp|replay|tolerance|HMAC|verify)/i.test(text)) warnings.push('Signature docs should cover replay protection and timestamp verification.');
  if (/(order|sequence)/i.test(text) && !/(not guaranteed|out of order|created_at|idempotent)/i.test(text)) warnings.push('Ordering docs should state whether event ordering is guaranteed.');
  return warnings;
}

function recommendationFor(id) {
  return {
    'retry-schedule': 'Document retry schedule/backoff with concrete delays.',
    'max-attempts-window': 'State maximum attempts and how long retries continue.',
    'success-status': 'Define which 2xx HTTP responses acknowledge delivery.',
    'failure-status': 'Define retryable and non-retryable failures such as 4xx, 5xx, timeout, and TLS errors.',
    timeout: 'Document webhook connection/read timeout in seconds.',
    idempotency: 'Explain duplicate delivery and idempotent event processing using event IDs.',
    ordering: 'State ordering guarantees and how clients handle out-of-order events.',
    'signature-security': 'Document signature verification, HMAC, timestamp tolerance, and replay protection.',
    'manual-replay': 'Explain manual replay/redelivery through dashboard or API.',
    'event-retention': 'Document how long events and delivery attempts are retained.',
    examples: 'Add curl/JSON examples for event delivery, retry, and replay.',
    observability: 'Document delivery logs, attempt history, status codes, request IDs, and diagnostics.',
    compatibility: 'Explain versioning and compatibility for new event types and schema changes.'
  }[id] || `Improve ${id}.`;
}

export function formatReport(report) {
  const lines = [`${report.passed ? '✅' : '❌'} api-webhook-retry-policy-doctor score: ${report.score}/100 (minimum ${report.minScore})`, ''];
  for (const c of report.checks) lines.push(`${c.passed ? '✅' : '❌'} ${c.id} (+${c.points}) — ${c.message}`);
  if (report.warnings.length) lines.push('', 'Warnings:', ...report.warnings.map(w => `- ${w}`));
  if (report.recommendations.length) lines.push('', 'Recommendations:', ...report.recommendations.map(r => `- ${r}`));
  return lines.join('\n');
}
