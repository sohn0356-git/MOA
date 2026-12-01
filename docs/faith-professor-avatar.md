# AI exclusive avatar: Lightbot

The former professor design is replaced by a fixed pixel robot mascot (빛봇): ivory shell, olive articulated limbs, amber antenna and chest light, terracotta boots and a small backpack. The renderer uses the existing movement, rotation, sitting and kneeling rigs.

Registered AI UIDs receive this model across profile, chapel/lobby/peers, feed author badges, friend garden and editor. Ordinary customization cannot construct its geometry. Saved gender, palette, hair and clothing options do not affect Lightbot. The AI editor provides rotation and name editing only; regular users retain all existing customization controls. Old appearance records are preserved without migration.

Eligibility uses the actual UID separately from appearance data and the existing registered AI list. There is no persisted role/model flag, new database schema or new authorization mechanism. Owner-first author identity remains in use.

Validation: full unit/component suite, production build, theme policy; native Chromium checks five rotations, walking/standing/sitting/kneeling, author badge, fixed AI editor, name-only save without identity fields and ordinary editor access. Screenshots reviewed.
