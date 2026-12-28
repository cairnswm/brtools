# BRTools design system

## Layout: use the full width

- Every page uses the whole width of the screen, at every screen size. Page wrappers are `w-full px-4 py-8`.
- Do not use `container` or `max-w-*` (`max-w-full` and `max-w-none` are fine). Both leave part of the screen empty.
- A single block is always full width. This includes forms, messages and prompts such as the access key box.
- Take only part of the width when two or more blocks sit side by side, and make them fill the row between them.
- A grid has as many columns as it has blocks: two blocks use `grid-cols-2`, not `grid-cols-3`.
- On narrow screens, side by side blocks stack (`grid md:grid-cols-2 gap-6`).

`npm run build` runs `scripts/check-layout.js`, which fails on `container` and `max-w-*`.

## Pages

- Tool pages use `components/tools/ToolPage.tsx` (header, title, tabs, full-width body).
- Blocks are cards: `bg-white rounded-lg shadow-md p-4` (or `p-6`) on a `bg-gray-100` page.
