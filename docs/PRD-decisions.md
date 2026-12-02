# PRD v0.1 — Decisions on the open questions

PRD doc: https://claude.ai/artifact/6iWcya72HHXUDa97qWUWye

These answer the ten open questions in the PRD so Phase 0 can start. Any of them can be reversed cheaply — none have shipped to users yet.

1. **Member cap per world: 20.** Covers a GM + party of 6 with slack for co-GMs and spectators. Hard-enforced in `world_memberships` insert policy.
2. **Monetisation: free for v1.** No subscription gate on invite. Revisit when there are real users to lose.
3. **Co-writer collapsed into GM.** Two content roles: `gm`, `player`. Plus `owner` as the creator. Three values in the enum, not four.
4. **Leave AI hooks in the schema.** `ideas.suggested_links jsonb` nullable, `edges.created_by` nullable. No LLM calls ship in v1.
5. **Owner deletion: transfer to longest-tenured GM.** If no GM, cascade-delete the world. Implemented as a Postgres trigger on `auth.users` delete.
6. **Invitations: email only.** No public share codes in v1. Invitation rows in `world_invitations` expire 7 days after creation.
7. **Edge visibility default: inherit the most restrictive endpoint.** Wiring view surfaces the chosen value so the user can override before saving.
8. **Writing surface: Tiptap.** Mature React story, extension ecosystem for mentions/backlinks, happy with ProseMirror underneath for when we need it.
9. **Map upload: fit-to-view only.** No crop. A pre-cropped image is a two-minute task outside the app; we do not duplicate it.
10. **Empty-queue ritual: show a tiny celebration toast.** A one-line "Inbox zero — nice." on the end-session button if there's nothing to triage. No modal.
