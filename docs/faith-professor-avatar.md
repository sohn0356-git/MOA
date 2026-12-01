# AI professor avatar

Registered AI accounts receive an exclusive professor model wherever PixelAvatar is rendered: own profile, chapel/lobby, other chapel participants, feed author badge, friend garden, editor preview and sample cards.

The model adds a swept quiff with silver temples, round gold glasses, layered coat/lapels and waistcoat, burgundy tie, watch chain and leather book. Existing saved skin, hair, clothes and trouser colours and gender remain editable. Sitting and kneeling retain their existing rigs; coat tails are hidden in those poses and the book is hidden while kneeling to avoid clipping.

Eligibility comes from the existing registered AI UID list, passed separately from appearance data. There is no new persisted role, appearance flag or database rule. Ordinary profiles cannot obtain the extra geometry by copying colours/options or using an AI display name. Public author badges use the existing owner-first author identity resolver. This is appearance selection, not a new authorization mechanism; existing write permissions are unchanged.

Validation: all 288 unit/component tests pass, including AI-only model selection, copied/forged appearance exclusion, owner-first feed identity and female/prayer preservation. `scripts/test-professor-browser.mjs` uses a local fixture with the actual renderer/editor to inspect five rotations and three poses, verify the AI and ordinary editors, save colours without identity fields and check browser errors. Reviewed screenshots of the model and editor. Production build and theme-token policy pass.
