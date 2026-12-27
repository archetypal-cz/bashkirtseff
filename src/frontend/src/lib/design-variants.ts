/**
 * Design variants that can be previewed on the live site with `?design=<name>`.
 *
 * The list is empty when no experiment is running: the switch in
 * layouts/BaseLayout.astro then never sets `<html data-design>`, the preview
 * bar (components/layout/DesignPreviewBar.astro) is not rendered, and a value
 * left in a reader's localStorage by a retired variant is cleared.
 *
 * To run an experiment, add its name here and write its rules in a stylesheet
 * scoped to `html[data-design="<name>"]` — see "Design previews" in
 * src/frontend/CLAUDE.md.
 */
export const DESIGN_VARIANTS: readonly string[] = [];
