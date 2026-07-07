# Tailwind Migration — Final Report

## Goal

Replace ~198 inline `style={...}` objects with Tailwind v4 utility classes across 15 component files. All 5 phases complete.

## Result

- **~170 inline style objects migrated** to Tailwind classes across 15 files
- **~35 remaining `style` objects** — all genuinely dynamic (prop-derived values, ternary conditionals, runtime backgrounds, SVG icon positioning). No further static-to-class migration possible.
- **12 remaining `C.*` references** — all in ternary or variable-position expressions (e.g. `background: f.active ? C.go : C.panel`). Cannot be static classes.
- **`cn()` utility** exists in `src/lib/utils.ts` but unused in practice (conditional classes use simple ternary in className strings).
- **`C.cutLine` fully removed** — no longer referenced in any component.
- **3 unused `C` imports removed** — `ghost.tsx`, `network-status.tsx`, `quick-action-button.tsx`.

## Phase 0: Foundation (done)

What was done:
- Registered all 16 `C.*` colors in `@theme` → `bg-ink`, `text-text-primary`, `border-go`, etc.
- Registered `MONO`/`SANS` as `font-mono`/`font-sans`
- Dropped all unused shadcn CSS variables (`--background`, `--sidebar-ring`, etc.)
- Moved global body styles (`background`, `color`, `font-family`) from inline to CSS
- Dropped `autoprefixer`, `tailwindcss-animate` (unused)

**Theme token mapping** (`src/index.css`):

```css
@theme {
  --font-sans: -apple-system, BlinkMacSystemFont, ...;
  --font-mono: ui-monospace, SFMono-Regular, ...;

  --color-ink: #12161C;
  --color-panel: #1B212B;
  --color-panel-border: #2A313D;
  --color-paper: #EEE8D9;
  --color-paper-edge: #DFD6BF;
  --color-ink-print: #211E19;
  --color-paper-muted: #6B6153;
  --color-cut-line: #B9AF98;
  --color-text-primary: #F3F1EA;
  --color-text-muted: #8B93A0;
  --color-go: #2F9E8F;
  --color-hold: #D98E3B;
  --color-stop: #8A7F91;
  --color-urgent: #C1443A;
  --color-highlight: #4ECDC4;
}
```

These produce utilities: `bg-ink`, `text-go`, `border-urgent`, `bg-panel`, etc.

## Phase 1: Layout patterns (done)

**197 pure-layout inline style properties** migrated across all 15 component files: display, flex, grid, gap, padding, margin, width, height, position, overflow, z-index, cursor, box-sizing, touch-action, pointer-events.

### Mapping table — layout

| Inline style | Tailwind class |
|---|---|
| `display: "flex"` | `flex` |
| `flexDirection: "column"` | `flex-col` |
| `alignItems: "center"` | `items-center` |
| `alignItems: "flex-start"` | `items-start` |
| `alignItems: "flex-end"` | `items-end` |
| `justifyContent: "space-between"` | `justify-between` |
| `justifyContent: "center"` | `justify-center` |
| `justifyContent: "flex-end"` | `justify-end` |
| `flex: 1` | `flex-1` |
| `flexShrink: 0` | `shrink-0` |
| `flexWrap: "wrap"` | `flex-wrap` |
| `gap: 4` | `gap-1` |
| `gap: 8` | `gap-2` |
| `gap: 10` | `gap-2.5` |
| `gap: 12` | `gap-3` |
| `gap: 16` | `gap-4` |
| `gap: {px}` | `gap-[{px}px]` |
| `width: "100%"` | `w-full` |
| `height: "auto"` | `h-auto` |
| `height: {px}` | `h-[{px}px]` |
| `minWidth: 0` | `min-w-0` |
| `minWidth: {px}` | `min-w-[{px}px]` |
| `overflow: "hidden"` | `overflow-hidden` |
| `overflowY: "auto"` | `overflow-y-auto` |
| `position: "relative"` | `relative` |
| `position: "absolute"` | `absolute` |
| `position: "fixed"` | `fixed` |
| `inset: 0` | `inset-0` |
| `top: {px}` / `left: {px}` | `top-[{px}px]` / `left-[{px}px]` |
| `right: 0` | `right-0` |
| `zIndex: {n}` | `z-{n}` |
| `cursor: "pointer"` | `cursor-pointer` |
| `cursor: "default"` | `cursor-default` |
| `boxSizing: "border-box"` | `box-border` |
| `outline: "none"` | `outline-none` |
| `touchAction: "none"` | `touch-none` |
| `pointerEvents: "none"` | `pointer-events-none` |

### Mapping table — padding

| Inline style | Tailwind class |
|---|---|
| `padding: 2` | `p-0.5` |
| `padding: 4` | `p-1` |
| `padding: 6` | `p-1.5` |
| `padding: 12` | `p-3` |
| `padding: 16` | `p-4` |
| `padding: "0 10px"` | `px-[10px] py-0` |
| `padding: "1px 5px"` | `px-[5px] py-px` |
| `padding: "3px 8px"` | `px-2 py-[3px]` |
| `padding: "4px 8px"` | `px-2 py-1` |
| `padding: "4px 9px"` | `px-[9px] py-1` |
| `padding: "5px 10px"` | `px-[10px] py-[5px]` |
| `padding: "6px 0"` | `px-0 py-1.5` |
| `padding: "6px 8px"` | `px-2 py-1.5` |
| `padding: "8px 10px"` | `px-[10px] py-2` |
| `padding: "8px 12px"` | `px-3 py-2` |
| `padding: "9px 10px"` | `px-[10px] py-[9px]` |
| `padding: "10px 0"` | `px-0 py-[10px]` |
| `padding: "10px 12px"` | `px-3 py-[10px]` |
| `padding: "12px 0"` | `px-0 py-3` |
| `padding: "12px 14px"` | `px-[14px] py-3` |
| `padding: "12px 16px"` | `px-4 py-3` |
| Other `{px}` values | `p-[{px}px]`, `px-[{px}px]`, `py-[{px}px]` |

### Mapping table — margin

| Inline style | Tailwind class |
|---|---|
| `margin: 0` | `m-0` |
| `margin: "10px 0"` | `my-[10px] mx-0` |
| `margin: "0 0 6px"` | `mb-[6px] mx-0 mt-0` |
| `margin: "0 0 16px"` | `mb-4 mx-0 mt-0` |
| `margin: "2px 0 22px"` | `mt-[2px] mx-0 mb-[22px]` |
| `margin: "2px 0 0"` | `mt-[2px] mx-0 mb-0` |
| `margin: "3px 0 0"` | `mt-[3px] mx-0 mb-0` |
| `margin: "16px 0 20px"` | `mt-4 mx-0 mb-5` |
| `marginTop: 2` | `mt-0.5` |
| `marginTop: 6` | `mt-1.5` |
| `marginTop: 8` | `mt-2` |
| `marginTop: 10` | `mt-[10px]` |
| `marginTop: 12` | `mt-3` |
| `marginTop: 16` | `mt-4` |
| `marginTop: 18` | `mt-[18px]` |
| `marginBottom: 2` | `mb-0.5` |
| `marginBottom: 4` | `mb-1` |
| `marginBottom: 8` | `mb-2` |
| `marginBottom: 10` | `mb-[10px]` |
| `marginBottom: 14` | `mb-[14px]` |
| `marginBottom: 16` | `mb-4` |
| `marginBottom: 20` | `mb-5` |
| `marginBottom: 22` | `mb-[22px]` |

### Mapping table — border

| Inline style | Tailwind class |
|---|---|
| `borderRadius: 3` | `rounded-[3px]` |
| `borderRadius: 4` | `rounded` |
| `borderRadius: 5` | `rounded-[5px]` |
| `borderRadius: 6` | `rounded-md` |
| `borderRadius: 8` | `rounded-lg` |
| `borderRadius: 10` | `rounded-xl` |
| `borderRadius: 12` | `rounded-xl` |
| `borderRadius: 20` | `rounded-[20px]` |
| `borderRadius: 999` | `rounded-full` |
| `border: "none"` | `border-none` |
| `border: \`1px solid ${C.panelBorder}\`` | `border border-panel-border` |
| `borderTop: \`3px solid ${...}\`` | `border-t-3 border-t-{color}` |
| `borderBottom: \`1px solid {...}\`` | `border-b border-b-{color}` |

### Mapping table — box shadow

| Inline style | Tailwind class |
|---|---|
| `"0 14px 30px -12px rgba(0,0,0,0.55)"` | `shadow-[0_14px_30px_-12px_rgba(0,0,0,0.55)]` |
| `"0 10px 30px rgba(0,0,0,0.4)"` | `shadow-[0_10px_30px_rgba(0,0,0,0.4)]` |

## Phase 2: Typography (done)

**88 typography properties** migrated across 15 files: fontFamily, fontSize, fontWeight, textAlign, letterSpacing, lineHeight, textTransform, textDecoration, whiteSpace. **11 unused `MONO`/`SANS` imports removed.**

### Mapping table

| Inline style | Tailwind class |
|---|---|
| `fontFamily: MONO` | `font-mono` |
| `fontFamily: SANS` | `font-sans` |
| `fontSize: 9.5` | `text-[9.5px]` |
| `fontSize: 10` | `text-[10px]` |
| `fontSize: 10.5` | `text-[10.5px]` |
| `fontSize: 11` | `text-[11px]` |
| `fontSize: 11.5` | `text-[11.5px]` |
| `fontSize: 12` | `text-xs` |
| `fontSize: 12.5` | `text-[12.5px]` |
| `fontSize: 13` | `text-sm` |
| `fontSize: 14` | `text-base` |
| `fontSize: 14.5` | `text-[14.5px]` |
| `fontSize: 15.5` | `text-[15.5px]` |
| `fontSize: 16` | `text-lg` |
| `fontSize: 19` | `text-[19px]` |
| `fontWeight: 400` | `font-normal` |
| `fontWeight: 700` | `font-bold` |
| `fontWeight: 800` | `font-extrabold` |
| `textAlign: "center"` | `text-center` |
| `textAlign: "left"` | `text-left` |
| `textDecoration: "underline"` | `underline` |
| `textDecoration: "none"` | `no-underline` |
| `textTransform: "uppercase"` | `uppercase` |
| `whiteSpace: "nowrap"` | `whitespace-nowrap` |
| `textOverflow: "ellipsis"` | `truncate` |
| `letterSpacing: "-0.01em"` | `tracking-[-0.01em]` |
| `letterSpacing: "0.05em"` | `tracking-wide` |
| `letterSpacing: "0.08em"` | `tracking-wider` |
| `letterSpacing: "0.12em"` | `tracking-[0.12em]` |
| `letterSpacing: "0.15em"` | `tracking-[0.15em]` |
| `lineHeight: 1.5` | `leading-normal` (or `leading-[1.5]`) |

## Phase 3: Colors (done)

Once C tokens are registered in `@theme`, replacement is direct:

| Inline style | Tailwind class |
|---|---|
| `background: C.ink` | `bg-ink` |
| `background: C.panel` | `bg-panel` |
| `background: C.paper` | `bg-paper` |
| `background: C.go` | `bg-go` |
| `color: C.textPrimary` | `text-text-primary` |
| `color: C.textMuted` | `text-text-muted` |
| `color: C.go` | `text-go` |
| `color: C.paperMuted` | `text-paper-muted` |
| `border: \`1px solid ${C.panelBorder}\`` | `border border-panel-border` |
| `border: \`1px solid ${C.urgent}\`` | `border border-urgent` |
| `borderTop: \`3px solid ${color}\`` | `border-t-3 border-t-{color}` |

### Conditional colors (ternary in style)

Pattern:
```tsx
style={{ background: statusFilter === f ? C.go : C.panel }}
```

Becomes:
```tsx
className={cn("flex-1", statusFilter === f && "bg-go", statusFilter !== f && "bg-panel")}
```

These are the riskiest replacements — easy to get the logic wrong. Handle each case individually and verify visually.

### RGBA literal colors

Patterns like `background: "rgba(47,158,143,0.15)"` are positional highlights, not theme colors. Use arbitrary value syntax:
```tsx
className="bg-[rgba(47,158,143,0.15)]"
```

Or register as named tokens if they repeat across files.

## Phase 4: Interaction polish (done)

Migrated boxShadow (4 places), opacity (3 places), transform/rotate (1 place), transition (2 places) plus bonus cleanups: `background: "#fff"` → `bg-white`, `background: rgba(0,0,0,0.7)` → `bg-black/70`, static margins, dashed border-top, `C.cutLine` removal.

## Phase 5: ESLint enforcement (done)

Added `eslint-plugin-tailwindcss` v4 alpha (`4.0.0-alpha.7`).
- `tailwindcss/classnames-order` (warn) — consistent class ordering, auto-fixable
- `tailwindcss/enforces-shorthand` (warn) — e.g. `w-2 h-2` → `size-2`
- `tailwindcss/no-contradicting-classname` (error) — blocks impossible combos
- `tailwindcss/no-unnecessary-arbitrary-value` (warn) — suggests `text-ink` over `text-[#12161C]`

Configured with `cssConfigPath: 'src/index.css'` to support Tailwind v4 CSS-first config.

## Build metrics

| Metric | Before | After | Change |
|---|---|---|---|
| CSS bundle | 25.82 kB | 21.48 kB | **-4.34 kB** |
| CSS gzip | 5.87 kB | 5.23 kB | **-0.64 kB** |
| JS bundle | 463 kB | 462.85 kB | ~same |
| JS gzip | 148.81 kB | 148.70 kB | ~same |
| Lint | 0 errors, 0 warnings | 0 errors, 0 warnings | same |

## Key decisions

- **Color token naming**: `--color-ink` → Tailwind auto-generates `bg-ink`, `text-ink`, `border-ink`. Multi-word names work too (`--color-panel-border` → `border-panel-border`).
- **Opacity modifier syntax**: `bg-ink/95` = `rgba(18,22,28,0.95)`, `bg-black/70` = `rgba(0,0,0,0.7)`.
- **Dynamic values stay in style**: When color/fontSize/transform comes from a prop variable, it cannot become a static className.
- **`border` vs directional**: `border` sets all 4 sides; `border-t` used for top-only.
- **`size-{n}` shorthand**: ESLint auto-fixes `w-2 h-2` → `size-2`.
- **Arbitrary hex colors**: `text-[#0F1A18]` for rare non-theme colors.
- **Tailwind v4 compatibility**: No `tailwind.config.js` — CSS-first `@theme` config is supported by `eslint-plugin-tailwindcss` v4 alpha via `cssConfigPath` setting.
- **`cn()` unused**: Conditional classes use inline ternary in className strings rather than `cn()`. Could be adopted in a future cleanup.

## Remaining inline styles (~35, all dynamic)

- Prop-derived background colors (badge colors, tile type colors)
- Conditional backgrounds in ternary expressions (`f.active ? C.go : C.panel`)
- Dynamic widths/heights from state/props
- SVG icon positioning (Lucide icons don't accept className)
- framer-motion animate/initial objects
- Runtime numeric values (progress, scroll position)

## Future opportunities

- Replace ternary className patterns with `cn()` for consistency
- Register repeating arbitrary `rgba()` values as named theme tokens
- Extract common dynamic-color patterns into Tailwind-safe components
