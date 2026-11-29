// URLs for the section artwork in /assets/site/<section>/<name>.avif (same pattern as the hero assets)
const files = import.meta.glob('/assets/site/**/*.avif', { eager: true, query: '?url', import: 'default' })
export const siteUrl = (path) => files[`/assets/site/${path}.avif`]