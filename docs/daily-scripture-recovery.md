# Daily scripture recovery

## Incident: 2026-12-01 in Korea

At 2026-11-30 23:00 UTC (December 1, 08:00 KST), verse/2026/1201 was absent. The last scheduled run started at November 30 13:40 UTC (22:40 KST). It succeeded for November 30, but December 1/2 source pages had no dated content yet. No midnight/post-midnight run appeared in Actions. Increasing midnight cron attempts alone cannot guarantee recovery when GitHub does not start a run and the source does not permit prefetch.

Re-ran that updater job. Verified production Firebase contains December 1, 2 Corinthians 6:1–13, all 13 Korean verses. Translation book caches were published as well. Real production Chromium confirmed both Korean and English first verses in the reading tab.

## Shipped client and backup changes

- Successful updater runs also write public/scripture/daily/YYYY-MM-DD.json. GitHub raw can serve this dated snapshot before Pages deployment finishes.
- A valid current-date public snapshot is cached on the device (14 dates). Never substitute another date's passage.
- A stalled SDK get is bounded to four seconds. Missing/failed reads try independent public REST, the dated Pages file and raw Git file. Every payload must match the requested date and contain nonempty verses.
- A current Korean date may additionally call the on-demand Cloud Function. Network fallbacks have bounded timeouts and do not block first app entry.
- Missing scripture retries on focus, foreground return, online, and every minute while visible; listeners/timers stop after success or unmount. Drafts are not cleared or force-refreshed.
- An available Korean payload is rendered without waiting for the separate Git book cache. Other book requests time out after ten seconds instead of waiting indefinitely.

These backups help after publication or transient read failures; they cannot manufacture a day's source when no collector has ever run.

## Independent read repair

faithDailyScripture is a public read-only HTTP interface accepting GET for the current Korean date only. It returns the existing date record, or fetches the fixed Duranno dated source, validates exact date/reference/nonempty complete verses, saves Firebase and returns the record. Simultaneous requests are coalesced per instance. CORS allows the public reader; no admin credential reaches the browser. This trigger does not need Cloud Scheduler or GitHub cron.

The scheduled updater and the HTTP function use the same pure source parser. Wrong-date, missing and incomplete source pages fail closed; previous-day verses are never written under today's key.

Deployment attempt 46533988527 failed because cloudbuild.googleapis.com and artifactregistry.googleapis.com are disabled and the deployment service account cannot enable APIs. The on-demand repair is **not live** until project configuration permits deployment. Enable those APIs in project moa-gj and retry Deploy Daily Scripture Repair. Do not mark its manifest request complete before a real endpoint is verified.

## Verification

274 initial unit/component tests passed; focused regressions additionally cover visible-minute recovery and stopping after success. Updater regression tests validate date identity, source failure protection, per-language isolation and dated backup writing. Server-handler tests validate KST midnight, cache reads, missing-day repair, concurrent deduplication, method/date restrictions, CORS and rejecting wrong-date source HTML. App and Functions builds pass.

Real Chromium at mobile width verifies Git fallback with SDK/REST unavailable, a mocked repair HTTP response, and late REST publication recovered by an online event without reloading. Korean book HTTP requests are deliberately held to prove the dated Korean payload renders independently. The mocked HTTP case tests client routing, not production function deployment. Production Korean+English rendering was separately verified without mocks.
