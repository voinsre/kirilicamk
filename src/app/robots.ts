import type { MetadataRoute } from "next";
import { SITE } from "@/lib/meta";

// Every public page is open to every crawler, search engines and AI agents alike.
// Closed: the moderation page, the write endpoints behind likes and comments (nothing to read
// there), and the two folders of runtime assets. /api/catalog, /llms.txt and /llms-full.txt stay open: they are
// the machine-readable way into the library.
const allow = ["/", "/api/catalog", "/llms.txt", "/llms-full.txt"];
const disallow = ["/mk/admin", "/en/admin", "/api/engage/", "/pyodide/", "/engine/"];

// Named so that a site-wide default elsewhere (a CDN rule, a future "*" change) cannot be read
// as closing the door on them.
const aiAgents = [
  "GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-User", "Claude-SearchBot", "anthropic-ai",
  "PerplexityBot", "Perplexity-User", "Google-Extended", "Applebot-Extended", "CCBot", "meta-externalagent",
  "Amazonbot", "Bytespider", "DuckAssistBot", "MistralAI-User", "cohere-ai",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow, disallow },
      { userAgent: aiAgents, allow, disallow },
    ],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}
