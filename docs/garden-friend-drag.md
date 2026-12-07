# Add friends by placing avatars in a group garden

The friend garden now has a horizontal roster with saved pixel avatars and friend names. Select an owned group, then drag an avatar down into the garden. A floating avatar, highlighted garden, group label and ground marker preview the operation. Place it in the garden to add the accepted friend; outside, Escape, interrupted gestures, removed friends or changed groups cancel the pickup. The All garden requires choosing a group first. Existing members remain draggable for ordering, while add-only persistence prevents duplicate drops from removing membership. Older friend deletion controls remain available in a collapsed management section.

Pointer Events support mouse, pen and touch. Horizontal touch panning remains native on names and gaps; avatar buttons capture gestures for roster reordering or downward garden drops. Keyboard/screen-reader activation adds at the garden centre without requiring that centre to be on screen. Ghosts use a body portal and never intercept hit testing. Drops behind an overlaid header/nav or outside the visible garden are rejected. Positions account for the garden's current pan and zoom.

The new addMember API explicitly writes true to both the owner's canonical group membership and the recipient's discovery index in one atomic update. It validates the current signed-in owner, current group and accepted friend, and never toggles an existing member off. Existing server rules remain authoritative. Group membership persists across reload and links to existing home/reader sharing. The chosen position is local to the current garden session; the friend pauses there briefly and then wanders. It does not change that person's profile or their own position.

All 308 unit/component tests passed before final gesture refinements. Focused tests cover coordinate conversion, valid/outside/cancelled drops, keyboard activation with an off-screen garden, duplicate locks, failed persistence, absent group, existing member and friend removal. Existing garden movement/pinch/pan and friend management tests also pass. Final build and theme policy pass. Real mobile Chromium against RTDB emulator verifies horizontal touch scrolling without mutation, mouse pickup/drop, actual touch pickup/drop, canonical membership and discovery writes, outside cancellation, existing-member prevention, persistence after reload and no horizontal page overflow. Screenshots reviewed. No schema, rule or added-permission change.

## Minimal roster, ordering and all-friends view

The visible roster contains avatars and names plus a right-aligned All button. Invitation headings, counts, instructional text, grip/check badges and participation captions are removed. Success announcements remain screen-reader-only; failed writes remain visible. Drag onto another avatar to reorder (including existing members or the All garden), or use Alt+Left/Right. Order saves privately at users/{uid}/friendOrder, follows stable IDs, appends newly accepted friends, survives reload and never changes group membership. Failed writes revert the preview. Initial order must load before it can be overwritten.

All opens the existing accessible modal with a name search and a vertically scrolling avatar/name list. Choosing a result closes the modal and scrolls/focuses its roster avatar without automatically adding or reordering anyone. Case/whitespace-insensitive search, no results, modal close/focus restoration and mobile layout are supported.

Validation: 312 unit/component tests pass. Native Chromium confirms drag ordering persists at the owner path and across reload, membership remains intact, obsolete text is absent, the full modal scrolls with nine friends, search filters correctly, selecting a result reveals the avatar, and existing mouse/touch garden addition still works. No database-rule changes.

The roster disables scroll snapping/anchoring during ordering so moving the focused avatar does not jump the scroll position. Final native checks cover both mouse and horizontal touch reordering while name-area touch scrolling remains native.

## Compact unframed presentation

Avatar buttons and portraits have no background, border or box shadow. The shortened strip places All beside the carousel, with tighter vertical spacing. The modal title displays the full friend count (not filtered result count) as a small adjacent badge. Search uses a magnifying-glass cue instead of placeholder copy while retaining its screen-reader label. Other modal headings remain unchanged. Native mobile checks verify unframed computed styles, strip height below 100px, nine-friend title count, search/scroll/reorder/drop regressions and no overflow; all 312 tests and production build pass.

## Remove by lifting out

In an owned group, lift a resident and drop onto the roster above the garden to remove that friend from the selected group. The roster highlights as the drop target. Outside drops, interrupted gestures and group changes cancel; self and All residents cannot be removed. Delete provides a keyboard alternative. Friendship and private roster order remain unchanged. Both canonical membership and discovery index are deleted atomically, revoking existing group sharing. Failed writes show an error and retain membership. Pickup pauses the resident and excludes single-finger/mouse map panning; two-finger gestures cancel pickup and retain pinch zoom.

Validation: all 316 tests, production build and theme-token policy pass. Actual mobile Chromium mouse/touch removal verifies both persisted deletions, friendship/order preservation, no accidental map pan, reload and All protection, alongside existing add/reorder/modal regressions. Group-sharing emulator rules verify revoked membership no longer grants access. Removal screenshot reviewed.

## Manage membership in All friends

The modal now provides a group selector and per-friend Add/Remove actions. Opening from a group selects it; opening from All selects the first available owned group. Search and dialog remain open across writes, member actions update from realtime persisted state, and controls lock while writing. No groups shows a create-first option without enabling mutations. Errors remain visible inside the modal. Removal changes only group membership and discovery, never friendship. Native mobile Chromium verifies searched-friend add/remove writes, existing drag/reorder/reload regressions and the reviewed modal layout; 26 focused tests, build and theme check pass.

## All and group tabs

The modal group selector is now a horizontal scrollable tab row: All followed by owned groups. All offers confirmed friendship deletion through the existing guarded unfriend API, including cleanup of owned memberships/discovery. Group tabs offer Add/Remove membership only. Search and modal remain open, controls lock during writes, and errors remain visible. Opening from All selects All; opening from a group retains it. 27 focused tests, production build and theme policy pass, including confirmation cancel/accept, no dropdown and separation of friendship versus group actions.
