# MOA theme: two root keys

Edit only these two #RRGGBB values at the top of src/assets/faith/brand.css to change the interface brand:

```css
:root {
  --moa-key-primary: #74658d;
  --moa-key-accent: #c29a61;
}
```

All interface consumers use semantic primary/accent tokens. Strong, mid, soft, tint and wash shades, text, borders, surfaces and shadow alpha derive from the keys with color-mix. There are no independently maintained primary/accent HEX shade tables or RGB copies. Neutral/status primitives (white, black, paper, status red and Google's identity) are also centralized in brand.css.

index.css imports this palette for React. build/brandTheme.ts reads the same source and injects root variables immediately after the HTML charset so launch colours work before JavaScript without another network request. It resolves the canvas blend for the HTML theme-color and PWA manifest, which cannot use CSS variables. The blend weight is read from the CSS source too. Rebuild/deploy after editing the keys to update installed-app metadata; runtime CSS-variable overrides immediately update the rendered interface.

Authored scene lighting/materials are centralized separately in src/assets/faith/scene-palette.css. Avatar material/default colours and user-selected avatar palettes remain independent of interface branding. Raster icons and uploaded artwork are image assets.

Do not introduce component-level colour literals or JS colour constants. `node scripts/test-theme-tokens.mjs` enforces the interface rule in Pages CI, with explicit artwork exceptions.

Verification: 275 existing tests pass. Production builds pass. Native Chromium confirms changing only the two root properties updates primary buttons, accent headings, tinted surfaces and borders without component edits, and that static launch styling works with JavaScript disabled. A separate actual source edit to blue/pink followed by a production build verified changed CSS, embedded launch palette, HTML meta and PWA theme/background; default keys were restored and rebuilt afterward.

Approved palette: muted purple #74658D and sand gold #C29A61 (option 03). Both keys continue to drive the UI, pre-JavaScript launch roots and generated PWA theme metadata. Scene/avatar artwork remains independent.
