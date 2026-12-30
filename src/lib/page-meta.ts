/** Title, description and share tags for a page. */
export function pageMeta(title: string, description: string, options: { index?: boolean } = {}) {
  const fullTitle = `${title} | Healthcare AI+`;
  return {
    meta: [
      { title: fullTitle },
      { name: "description", content: description },
      { property: "og:title", content: fullTitle },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ...(options.index === false ? [{ name: "robots", content: "noindex" }] : []),
    ],
  };
}
