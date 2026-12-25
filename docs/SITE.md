# RGE Solutions · Design and operations

[Overview](../README.md) · [Page guide](PAGES.md) · [Release workflow](../WEBSITE-WORKFLOW/00-START-HERE.md)

## What a visitor needs

The site helps an organization identify a business problem, compare ways to engage RGE and start one conversation with Tim. Twelve service pages separate what the client needs from how long or how intensively RGE should help.

The inquiry guide suggests relevant services and prepares a starting point for the visitor. A focused review, implementation work and ongoing leadership meet different needs. Check the service, How We Work and Contact links together. The MSP calculator and renewal material support a concrete decision. Keep purchase and fulfillment separate from a consulting inquiry.

### An example of advice becoming action

A lower monthly quote can exclude the after-hours coverage a client actually uses. Compare equivalent coverage and transition costs first. A focused review should give the buyer questions and a recommendation. An implementation engagement needs an owner for the handover and a way to check service after the change. The [renewal guide](https://rgesol.com/msp-renewal-guide) and [calculator](https://rgesol.com/msp-cost-calculator) let a visitor examine that distinction before making contact.

**Implementation.** Trace a catalog entry from [service data](../src/data/services.json) through the [detail template](../src/pages/services/%5Bslug%5D.astro) and [guide logic](../public/js/guide.js). Test a vendor renewal against the recommendations and check that the visitor can still choose a different topic.

### Trying a proposed engagement

A client facing a contract renewal can describe the decision in one sentence. The [planner](../src/components/EngagementPilot.astro) shows what RGE could help deliver and asks a question to narrow the work. The client can edit the inquiry and decide whether to copy it into the contact form. No inquiry goes out automatically.

Run `npm run preview:a2a` and open [the local guide](http://127.0.0.1:8922/assistant-tools#engagement-pilot). Use sample data. Expand the technical view to see the request and response, including the original text. Contact runs in dry-run mode.

The [browser client](../src/components/engagement-pilot.js) reads `/.well-known/agent-card.json` and sends one text part to `POST /a2a/message:send` over HTTP+JSON. The [Worker](../worker/a2a.ts) uses the existing catalog matcher to keep suggestions consistent with the inquiry guide. It returns up to two options and marks the result for human review. The rules require no paid model. A missed match calls for more detail.

Run `npm run site:check` for the [contract tests](../tests/a2a-pilot.test.mjs) and production dry run. The [public pilot](https://rgesol.com/assistant-tools#engagement-pilot) accepts anonymous read-only requests on canonical HTTPS. The browser sends the example to RGE, while edits stay in the browser. The handler stores no message and has no task queue, callbacks or mail access. Cloudflare limits submissions to 30 per minute per client IP per edge location. A missing limiter disables the public routes. Use only generic examples. Verify the agent card, test all 12 catalog matches and check that each draft requires human review after release.

## How it works

### Public information and assistant access

A person can use the [assistant guide](https://rgesol.com/assistant-tools) without a connection. The example runs in the browser. The copy button copies the displayed question, including its starting URL. A web assistant still decides whether to retrieve a page. A connected client can instead request a structured result.

1. Astro builds public HTML and [catalog data](../src/pages/agent-catalog.json.js). [The source generator](../scripts/render-sources.mjs) follows the canonical sitemap and reads the main content. It omits forms, scripts and hidden elements. It writes a text copy, a JSON description and two indexes. This avoids a second editorial copy drifting from the page.
2. [WebMCP registration](../public/js/webmcp.js) detects browser support and registers tools from [the shared implementation](../public/js/agent-tools.js). Browsers without that interface still have regular links and the interactive example.
3. [The Worker](../worker/agents.ts) exposes `/.well-known/api-catalog`, `/agent-tools.json` and `/mcp`. The stateless MCP endpoint accepts JSON POST requests with a 16 KiB body limit. It rejects a supplied cross-origin Origin header. Responses use `no-store`. The public catalog contains no customer intake data.
4. The inquiry tool prepares a draft. The person reviews it and uses the normal contact form. Tool execution does not send mail, reserve time or authorize a purchase.

**Available tools** — `list_services`, `get_service_details`, `recommend_services`, `prepare_inquiry`, `compare_engagements`, `calculate_msp_costs`.

### Reproducing the release checks

Run `npm run site:check` under the pinned Node version. Review the production output in `dist-production/`. Check that each sitemap URL has an HTML page, a text alternate and a JSON source. For example, the homepage maps to `/text/home.txt` and `/sources/home.json`. The XML feed contains canonical HTML pages only.

After publication, [source verification](../scripts/verify-sources.mjs) compares live alternate files with the build using SHA-256 and checks response types. A byte match once passed while Chrome displayed broken punctuation. The response lacked a character encoding, so the Worker now declares UTF-8 and the check asserts it. Open a text page with curly punctuation in a browser as a final check.

On December 23, 2026, two MCP clients exercised every listed tool and read the public catalog. The visible copy question matched the pasted text. Repeat public search tests independently of connected tests so access through one route cannot mask failure on another.

### Google discovery and permission

[The site policy](../public/robots.txt) allows Google-Extended on public pages. Cloudflare Bot Preference Sync must remain off for this zone because it added a second group denying the same paths. The site now maintains the other named crawler restrictions and general content signals. Check the list as providers change. Keep enforcement rules separate. A crawler permission cannot guarantee retrieval or indexing. Revisit the exception if Google separates training from grounding.

Astro 7.5.3 fixes the dynamic tag and Node image endpoint advisories. SVGO uses scoped overrides for css-select and css-what to avoid vulnerable transitive versions. Revisit these when SVGO updates its supported ranges. Run npm audit, the SVG test and the production checks after any dependency change.

This decision accepts the [current link between training and non-Search grounding](https://developers.google.com/crawling/docs/google-extended). Reassess when independent training controls are supported. Keep other providers’ rules intact. Google accepted a robots recrawl request. Immediate Gemini tests still missed the requested pages, including when given the homepage. The request does not establish that Google has refreshed its stored policy.

### A calculation a client can check

Suppose the renewal costs $350,000 a year. Shared support costs $250,000 a year plus $80,000 to switch. Hiring internally costs $300,000 a year. Those are example inputs, not quotes.

| Option | Three-year calculation | Total |
| --- | --- | --- |
| Renew | 3 × $350,000 | $1,050,000 |
| Share support | 3 × $250,000 + $80,000 | $830,000 |
| Hire internally | 3 × $300,000 | $900,000 |

Shared support has a $70,000 advantage over the next lowest cost. An omitted annual charge of $25,000 would add $75,000 and reverse the decision. That is why the comparison starts with equal coverage.

The `calculate_msp_costs` tool takes annual amounts and optional setup costs in whole dollars. It returns three-year totals and all options tied for lowest cost. It excludes inflation and financing. The test fixture checks the arithmetic. A person still needs to check coverage, risk and handover terms.

### Focused verification

Check the example totals and inquiry recommendations. Run from the project root with the pinned Node version and dependencies installed.

```sh
node --test tests/agent-tools.test.mjs tests/inquiry.test.mjs
```

## What the checks establish

On December 23, 2026, all 23 entries in [the live sitemap](https://rgesol.com/sitemap.xml) returned 200 without following redirects. Canonical URLs matched and the HTML matched the local output after trimming surrounding whitespace. This check covers the page response. It cannot establish ranking, inbox delivery or whether an assistant will cite a page.

When a page changes, update [the page guide](PAGES.md), its inbound links, metadata and sitemap together. Verify publication before notifying search engines. Compare sitemap processing with individual URL inspection. Keep historical results dated and record any exceptions separately.
