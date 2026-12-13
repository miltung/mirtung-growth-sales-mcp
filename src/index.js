#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const APIFY_BASE = 'https://api.apify.com/v2/acts';

function getToken() {
  const token = process.env.APIFY_TOKEN || process.env.APIFY_API_TOKEN || '';
  if (!token) {
    throw new Error(
      'Missing APIFY_TOKEN environment variable. Get a free Apify API token ($5/month free credit) at https://console.apify.com/account/integrations'
    );
  }
  return token.trim();
}

async function runApifyActor(actorSlug, input) {
  const token = getToken();
  const apiSlug = actorSlug.replace('/', '~');
  const url = `${APIFY_BASE}/${encodeURIComponent(apiSlug)}/run-sync-get-dataset-items?token=${encodeURIComponent(token)}&format=json&clean=true`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(120000),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Apify Actor ${actorSlug} returned HTTP ${response.status}: ${errText.slice(0, 400)}`);
  }

  const items = await response.json();
  return Array.isArray(items) ? items : [items];
}

function formatResult(actorSlug, items) {
  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(
          {
            actor: actorSlug,
            count: items.length,
            results: items,
          },
          null,
          2
        ),
      },
    ],
  };
}

const server = new McpServer({
  name: 'mirtung-growth-sales-mcp',
  version: '1.0.0',
});

// 1. YC Startups Directory
server.tool(
  'search_yc_startups',
  'Search and filter Y Combinator startups by batch, industry, tag, region, hiring status, and team size. Use when prospecting funded startups, building outbound lists, or researching YC cohorts. Do not use for non-YC companies or job descriptions (use search_ats_company_jobs for ATS job boards).',
  {
    keyword: z.string().optional().describe('Keyword to match in startup name or description (e.g., "AI agent", "fintech")'),
    batches: z.array(z.string()).optional().describe('YC batch codes to filter (e.g., ["W25", "S24", "F24"])'),
    industries: z.array(z.string()).optional().describe('Industries to filter (e.g., ["B2B", "Healthcare"])'),
    status: z.enum(['all', 'Active', 'Acquired', 'Public', 'Inactive']).default('Active').describe('Company lifecycle status'),
    onlyHiring: z.boolean().default(false).describe('Return only startups currently hiring'),
    includeFoundersAndSocials: z.boolean().default(false).describe('Enrich each startup with founder names and social links'),
    maxResults: z.number().int().min(1).max(200).default(25).describe('Maximum number of startups to return (1-200)'),
  },
  async ({ keyword, batches, industries, status, onlyHiring, includeFoundersAndSocials, maxResults }) => {
    const slug = 'mirtung/y-combinator-startups-directory-scraper';
    const items = await runApifyActor(slug, {
      keyword: keyword || '',
      batches: batches || [],
      industries: industries || [],
      status,
      onlyHiring,
      includeFoundersAndSocials,
      maxResults,
    });
    return formatResult(slug, items);
  }
);

// 2. ATS Company Jobs (Greenhouse, Ashby, Lever)
server.tool(
  'search_ats_company_jobs',
  'Extract real-time open job postings directly from Greenhouse, Ashby, and Lever company career boards. Use when tracking hiring velocity, recruiting intelligence, or specific remote roles at target tech companies. Do not use for general company discovery (use search_yc_startups instead).',
  {
    targets: z.array(z.string()).min(1).describe('List of Greenhouse, Ashby, or Lever board URLs (e.g., ["https://boards.greenhouse.io/stripe", "https://jobs.ashbyhq.com/openai"])'),
    keywordFilter: z.string().optional().describe('Optional title/department keyword filter (e.g., "machine learning", "sales")'),
    locationFilter: z.string().optional().describe('Optional location filter (e.g., "San Francisco", "London")'),
    remoteOnly: z.boolean().default(false).describe('Return only remote-eligible jobs'),
    maxJobsPerCompany: z.number().int().min(1).max(100).default(20).describe('Maximum jobs to extract per company board (1-100)'),
    includeDescription: z.boolean().default(false).describe('Include full job description text'),
  },
  async ({ targets, keywordFilter, locationFilter, remoteOnly, maxJobsPerCompany, includeDescription }) => {
    const slug = 'mirtung/ats-jobs-scraper-greenhouse-ashby-lever';
    const items = await runApifyActor(slug, {
      targets,
      keywordFilter: keywordFilter || '',
      locationFilter: locationFilter || '',
      remoteOnly,
      maxJobsPerCompany,
      includeDescription,
    });
    return formatResult(slug, items);
  }
);

// 3. Website Contact, Social & Tech Stack Finder
server.tool(
  'enrich_company_website_contacts',
  'Enrich company websites with extracted contact emails (verified via live DNS MX & email provider detection), social media profiles, and 45+ detected marketing/analytics/payment tech stack tools. Use when qualifying B2B leads or auditing a domain stack. Do not use for Shopify product catalogs (use search_shopify_store_catalog).',
  {
    urls: z.array(z.string()).min(1).describe('Company domains or URLs to enrich (e.g., ["https://apify.com", "https://n8n.io"])'),
    maxPagesPerSite: z.number().int().min(1).max(10).default(4).describe('Pages to crawl per site including contact/about pages (1-10)'),
    verifyEmails: z.boolean().default(true).describe('Verify extracted emails via live DNS MX and detect ESP'),
    detectTechStack: z.boolean().default(true).describe('Detect CMS, analytics, CRM, payment, and JS frameworks'),
  },
  async ({ urls, maxPagesPerSite, verifyEmails, detectTechStack }) => {
    const slug = 'mirtung/website-contact-techstack-finder';
    const items = await runApifyActor(slug, {
      urls,
      maxPagesPerSite,
      verifyEmails,
      detectTechStack,
      concurrency: 5,
    });
    return formatResult(slug, items);
  }
);

// 4. Shopify Products, Pricing & Inventory Scraper
server.tool(
  'search_shopify_store_catalog',
  'Extract structured products, SKU variants, prices, discount percentages, and live stock availability from public Shopify storefronts. Use for e-commerce price monitoring, competitor catalog tracking, and inventory checks. Do not use for mobile apps (use search_apple_app_store).',
  {
    storeUrls: z.array(z.string()).min(1).describe('Public Shopify store URLs (e.g., ["https://www.allbirds.com"])'),
    mode: z.enum(['products', 'variants', 'collections']).default('products').describe('Output granularity: products, variants, or collections'),
    keywordFilter: z.string().optional().describe('Optional product title or tag keyword filter'),
    onlyInStock: z.boolean().default(false).describe('Return only in-stock items'),
    onlyOnSale: z.boolean().default(false).describe('Return only discounted/on-sale items'),
    maxProductsPerStore: z.number().int().min(1).max(200).default(25).describe('Maximum products to extract per store (1-200)'),
  },
  async ({ storeUrls, mode, keywordFilter, onlyInStock, onlyOnSale, maxProductsPerStore }) => {
    const slug = 'mirtung/shopify-products-pricing-inventory-scraper';
    const items = await runApifyActor(slug, {
      storeUrls,
      mode,
      keywordFilter: keywordFilter || '',
      onlyInStock,
      onlyOnSale,
      maxProductsPerStore,
    });
    return formatResult(slug, items);
  }
);

// 5. Apple App Store Scraper & Reviews
server.tool(
  'search_apple_app_store',
  'Search iOS apps, fetch Apple App Store top charts, inspect app metadata/pricing, and extract user reviews with star-rating filters. Use for mobile market research, ASO analysis, and competitor review mining. Do not use for web domains or Shopify stores.',
  {
    mode: z.enum(['search', 'appDetails', 'topCharts', 'reviews']).default('search').describe('Operation mode: search, appDetails, topCharts, or reviews'),
    queries: z.array(z.string()).optional().describe('Search keywords when mode is search (e.g., ["AI note taker"])'),
    appIdsOrUrls: z.array(z.string()).optional().describe('Apple App IDs or App Store URLs when mode is appDetails or reviews (e.g., ["6448311069"])'),
    country: z.enum(['us', 'gb', 'ca', 'au', 'kr', 'jp', 'de', 'fr', 'es', 'it', 'br', 'in', 'sg', 'tw', 'mx', 'nl']).default('us').describe('App Store storefront country code'),
    maxItems: z.number().int().min(1).max(100).default(20).describe('Maximum apps or reviews to return (1-100)'),
    includeReviews: z.boolean().default(false).describe('Also fetch recent user reviews for matched apps'),
  },
  async ({ mode, queries, appIdsOrUrls, country, maxItems, includeReviews }) => {
    const slug = 'mirtung/apple-app-store-scraper-reviews';
    const items = await runApifyActor(slug, {
      mode,
      queries: queries || ['AI assistant'],
      appIdsOrUrls: appIdsOrUrls || [],
      country,
      maxItems,
      includeReviews,
    });
    return formatResult(slug, items);
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error('Fatal MCP server error:', err);
  process.exit(1);
});
