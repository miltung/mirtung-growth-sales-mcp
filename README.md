# Mirtung Labs Growth, Startups & E-Commerce MCP Server

[![CI](https://github.com/miltung/mirtung-growth-sales-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/miltung/mirtung-growth-sales-mcp/actions/workflows/ci.yml) [![npm version](https://img.shields.io/npm/v/mirtung-growth-sales-mcp.svg)](https://www.npmjs.com/package/mirtung-growth-sales-mcp) [![mirtung-growth-sales-mcp MCP server - quality and maintenance score on Glama](https://glama.ai/mcp/servers/miltung/mirtung-growth-sales-mcp/badges/score.svg)](https://glama.ai/mcp/servers/miltung/mirtung-growth-sales-mcp) [![Listed on mcpservers.org](https://mcpservers.org/badge.svg)](https://mcpservers.org/servers/miltung/mirtung-growth-sales-mcp)

**5-in-1 Model Context Protocol (MCP) server** giving Claude Desktop, Cursor, Windsurf, and autonomous GTM agents instant, structured access to **5 ultra-lightweight (256MB) startup, recruiting, company enrichment & e-commerce data engines** powered by [Mirtung Labs on Apify](https://apify.com/mirtung).

[![mirtung-growth-sales-mcp MCP server - quality and maintenance score on Glama](https://glama.ai/mcp/servers/miltung/mirtung-growth-sales-mcp/badges/card.svg)](https://glama.ai/mcp/servers/miltung/mirtung-growth-sales-mcp)

---

## Included Tools (5 GTM & Market Intelligence Engines)

| Tool Name | Underlying Apify Actor | What It Extracts |
| :--- | :--- | :--- |
| `search_yc_startups` | [YC Startups Directory Scraper](https://apify.com/mirtung/y-combinator-startups-directory-scraper) | Y Combinator companies filtered by batch, industry, team size, hiring status & founder socials |
| `search_ats_company_jobs` | [ATS Jobs Scraper (Greenhouse/Ashby/Lever)](https://apify.com/mirtung/ats-jobs-scraper-greenhouse-ashby-lever) | Real-time open jobs, departments, remote flags & locations directly from company ATS boards |
| `enrich_company_website_contacts` | [Website Contact, Social & Tech Stack Finder](https://apify.com/mirtung/website-contact-techstack-finder) | Verified company emails (live DNS MX + ESP), social links & 45+ detected tech stack tools |
| `search_shopify_store_catalog` | [Shopify Products, Pricing & Inventory Scraper](https://apify.com/mirtung/shopify-products-pricing-inventory-scraper) | Products, SKU variants, prices, discount percentages & live in-stock inventory |
| `search_apple_app_store` | [Apple App Store Scraper & Reviews](https://apify.com/mirtung/apple-app-store-scraper-reviews) | iOS app search, Top Free/Paid charts, metadata, pricing & filtered user reviews |

---

## Free Tier & Transparent Pricing

All 5 underlying Actors run on ultra-lightweight **256MB HTTP-only** containers with transparent Pay-Per-Event pricing.

- **Apify Free Plan (`$5.00/mo` free credit):** Run thousands of structured lookups every month for free — no credit card required.
- Get your free API token at [console.apify.com/account/integrations](https://console.apify.com/account/integrations).

---

## Quick Setup

### Claude Desktop / Cursor / Windsurf (`mcpServers`)

Add this to your `claude_desktop_config.json` or `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "mirtung-growth-sales": {
      "command": "npx",
      "args": ["-y", "mirtung-growth-sales-mcp"],
      "env": {
        "APIFY_TOKEN": "YOUR_APIFY_API_TOKEN"
      }
    }
  }
}
```

### Docker

```bash
docker build -t mirtung-growth-sales-mcp .
docker run -i --rm -e APIFY_TOKEN="YOUR_APIFY_API_TOKEN" mirtung-growth-sales-mcp
```

---

## Example Prompts for Your AI Agent

- *"Find active W25 and S24 Y Combinator B2B startups that are currently hiring and include founder socials."*
- *"Pull all open remote engineering roles from Stripe (Greenhouse) and OpenAI (Ashby)."*
- *"Enrich apify.com, n8n.io, and cal.com with verified emails and their full marketing/analytics tech stack."*
- *"Check all in-stock sale items on allbirds.com with prices and discount percentages."*
- *"Search the US Apple App Store for top AI note-taking apps and summarize recent 1-star and 2-star user complaints."*

---

## Related Mirtung Labs MCP Server

- **[mirtung-b2b-intel-mcp](https://github.com/miltung/mirtung-b2b-intel-mcp)** — 5-in-1 Research, Finance & B2B Leads MCP (Academic Papers 3-in-1, SEC EDGAR, Eventbrite/Meetup, Chrome Web Store & Hacker News)

## License

MIT License © 2026 [Mirtung Labs](https://apify.com/mirtung)
