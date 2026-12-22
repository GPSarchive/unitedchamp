import { Marked } from "marked";

/**
 * An announcement body as HTML that is safe WITHOUT a sanitizer.
 *
 * The browser cleans the body with DOMPurify, which needs a DOM: on the server
 * it has no `sanitize` at all, and calling it made every markdown announcement
 * answer 500. This is what the server renders instead. Markdown is formatted,
 * but raw HTML inside it is printed as text and only ordinary links and images
 * are kept, so nothing in the body can become live markup.
 */
export type AnnouncementFormat = "md" | "html" | "plain" | null | undefined;

const escapeHtml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/** Web, mail and phone addresses, and links within the site. */
const SAFE_HREF = /^(?:https?:\/\/|mailto:|tel:|\/|#)/i;

const markdown = new Marked({
  async: false,
  renderer: {
    html: ({ text }) => escapeHtml(text),
    // `false` hands the token to marked's own renderer, which escapes links.
    link({ href, tokens }) {
      return SAFE_HREF.test(href) ? false : this.parser.parseInline(tokens);
    },
    // Not marked's own: it leaves the alt text unescaped, quotes and all.
    image: ({ href, text }) =>
      SAFE_HREF.test(href) ? `<img src="${escapeHtml(href)}" alt="${escapeHtml(text)}">` : escapeHtml(text),
  },
});

export function announcementServerHtml(body: string, format: AnnouncementFormat): string {
  if (format === "md") return markdown.parse(body) as string;
  // An HTML body cannot be cleaned here: its text only, until the browser has it.
  const text = format === "html" ? body.replace(/<[^>]*>/g, " ") : body;
  return escapeHtml(text).replace(/\n/g, "<br/>");
}
