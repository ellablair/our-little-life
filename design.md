# Design: Ours, Ella & Blair

The public website shares this system. The integrated writing screen keeps its own styles.

## System
- Genre: editorial. Theme: the existing Ella & Blair brand.
- Shape: a keepsake journal, with a short Banner welcome and journal beside a relationship calendar.
- Tone: warm paper, blush pink, expressive type, quiet decoration.
- Preserve Ours, E&B, the pink heart, Frieren, all post content and editing links.
- No Our story introduction, stock photographs, extra marketing sections, or decorative animation.

## Tokens
`assets/tokens.css` is the source of truth for colour, typography, spacing, sizes and controls.
- Paper: #fbf4ef; secondary paper: #f4e6e6; deeper paper: #ecd8dd.
- Ink: #523e45; secondary ink: #654753; muted text: #735f66.
- Accent: #85556a; paired ink: #fffcf7; focus: #754158; pink heart: #c57591.
- Display: the self-hosted Keepsake true italic with serif fallbacks.
- Body and labels: the system sans face, with Chinese fallbacks.
- Reading and Chinese headings: Georgia / Songti SC / STSong serif.
- No tracked capital labels or headings with one differently styled word.
- Page shell: 1440px including gutters. Article: 900px. Reading measure: 720px.
- Shared column gap: 32px, 16px on phones. Media radius: 12px; fields: 8px.

## Composition
- Compact edge header with Journal and Moments destinations.
- Welcome: existing editable headline and introduction, Come on in, Frieren and the sign-off.
- Desktop: two journal columns beside one calendar. Below 960px the calendar follows Journal.
- Phone: one post column, then calendar, Moments and footer. No duplicated calendar.
- Keep both Add links next to collection headings. Long headings can wrap with the action below.
- Post: heading and date, cover, story, sign-off, edit link, public comments.
- Full covers are contained; grid thumbnails use their saved crop, or a normal cover fit.
- Inline images and video remain in the post's reading flow.
- Footer is a letter close. Error pages use the same shell.

## Controls and access
- Primary: dusty rose fill, cream text, pill shape, 48px tall.
- Secondary: quiet outline, same shape, at least 44px tall.
- Calendar and comment controls keep the existing handlers and accessibility labels.
- Keyboard focus is immediate and visible. Every phone control has a 44px hit height.
- Content is visible without scripting; calendar explains when scripting is required.
- Motion: still, except a one-pixel button press, removed with reduced motion.

## Exports
`assets/tokens.css` and `assets/base.css`. No new libraries, routes, schemas or authentication permissions.
