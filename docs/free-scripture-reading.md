# Free scripture reading

The existing dated daily passage stays the default. The small Change passage button opens a mobile bottom sheet (desktop accessible modal) with Korean reference search, Old/New Testament book grid, chapter selection and bounded start/end verses. Search supports whole chapters such as 시편 23편 and ranges such as 요한복음 3:16–21. A valid search also updates the main Read button so it cannot accidentally open an unrelated range. Invalid or reversed/out-of-range references are rejected. Escape/close cancels without changing the reader.

Free readings use a distinct request key through the existing stale-response-safe scripture hook, retain selected reading languages and verse selection/writing flows, and have a Return to today's passage button. Missing custom text is never replaced with unrelated sample verses; writing is disabled until a valid primary passage is loaded. Composer reference and translation are captured and persisted in existing durable drafts, restored with the selected free range, and saved with the entry. Date changes reset free reading. Shared daily navigation explicitly clears it.

Data is split by book/language under public/scripture/library, fetched only when selected, in-memory cached per book with failed requests evicted. JSON is excluded from the existing service worker precache; these 14MB of texts do not load on startup. Daily caches and daily updater are unchanged. No new Firebase schema, permissions, service or billing source.

Sources downloaded 2026-12-08:
- Korean 개역한글 (KRV, public domain): https://github.com/thiagobodruk/bible/blob/master/json/ko_krv.json
- World English Bible (public domain): https://github.com/thiagobodruk/bible/blob/master/json/en_web.json
- Japanese 文語訳 (JapBungo public-domain translation): https://github.com/scrollmapper/bible_databases/blob/master/formats/json/JapBungo.json

These free-reading translations are named separately from the existing dated Korean 개역개정 source. Three empty Japanese source verses (Exodus 7:25, 2 Samuel 19:25, 2 Chronicles 2:13) are tracked in the data validation script; ranges requiring them show the translation failure/retry notice rather than invented text. The Korean and English datasets have no empty verse texts.

Validation: full 322-test suite passed, followed by final picker/draft tests. Parser tests cover canonical bounds and chapters/ranges; loader tests cover exact verses, failed fetch retry and missing text; UI tests cover reference search, book/chapter/range changes. Data check verifies 66 books and canonical chapter counts in each language with known omissions explicitly asserted. Real mobile Chromium verifies bilingual John 3:16–21, exactly six verses, selection/composer, reload draft reference, Psalm 23 and return to daily, without runtime errors or horizontal overflow. Screenshots reviewed. Production build and theme-token policy pass.

UI placement follow-up: Change passage sits at the right of the scripture reference as a compact text/chevron action with a 44px target. Return to daily is a small link beside the reading type. Mobile screenshot and native workflow reviewed; build/theme checks pass.

Compact selector: search is an optional header action beside close. Default mode hides the input; search mode hides testament/catalog while showing the field, search matches and chapter/range controls. The placeholder is only 검색. Matching a book returns to browsing that book; entering a full valid reference updates the selected range. Invalid searches disable Read. Closing search clears the query and keeps the chosen range. Scoped spacing and bounded internal lists fit native 390x640 and 390x844 viewports without outer dialog scrolling; both modes reviewed. 20 focused tests, build/theme policy and existing native reading/draft flow pass.

Visual consistency follow-up: picker now uses the app's soft surface cards, white active segmented tab, lighter selected-book fill, common input/range shapes and inherited font. Shared header icon treatment and compact viewport sizing retained. Build/theme policy and native full reading/search/draft flow pass; default/search screenshots reviewed at mobile sizes.
