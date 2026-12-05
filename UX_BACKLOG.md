# Flowboard UX backlog

Usability only (accessibility and security are tracked separately). Tier 1 items were completed; everything below is still to do.

## Feedback and forgiveness
- [ ] Toast system (auto-dismiss, per action) replacing the single shared error banner; toasts for saved / deleted / move failed (name the card) / password updated / signed up
- [ ] Undo for card delete and drag moves
- [ ] Better empty states: boards page "Create your first board" button; non-upload icon for empty columns; optional first-run hint about dragging and priority
- [ ] Loading skeletons instead of bare "Loading…" text
- [ ] Auth polish: show/hide password, confirm-password on reset, state 6-char minimum up front, "Back to sign in" on reset page, fix misleading "check your email" for already-registered emails

## Core board capabilities
- [ ] Card ordering within a column (needs `position` column in Supabase + migration; drop-position indicator)
- [ ] Touch/mobile card moving (HTML5 drag doesn't work on touch): pointer-based drag or "Move to…" action
- [ ] Inline quick-add (type title, Enter); Cmd/Ctrl+Enter to save in modal
- [ ] Board rename and delete with confirmation (no update/delete in `supabase.ts` yet)
- [ ] Search and filter (text, priority, due date)
- [ ] Editable columns (add / rename / reorder / delete); currently fixed in `types.ts`

## Small refinements
- [ ] Card counts per column and on board bar instead of constant "4 columns"
- [ ] Navbar: logo and "Boards" link duplicate each other; add board switcher
- [ ] Replace emoji theme button with an icon
- [ ] Highlight overdue due dates

## Still to verify
- [ ] `Card.tsx:37-39`: `priority.toLowerCase()` would crash if priority were ever empty
- [ ] `Board.tsx` rollback restores a whole snapshot; two quick edits where the first fails may revert both
- [ ] Vercel deploy later: add the live URL to Supabase Auth redirect settings
