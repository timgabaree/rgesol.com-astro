# RGE Solutions page guide

Reviewed December 23, 2026. All 23 canonical pages in the [XML sitemap](https://rgesol.com/sitemap.xml) returned HTTP 200. Their HTML matched the local build after trimming surrounding whitespace. This is a release snapshot. Search engines decide separately which pages to index.

[Site operations](SITE.md) · [Project overview](../README.md)

Each listed HTML page also has [plain text](https://rgesol.com/text/index.txt) and [JSON](https://rgesol.com/sources/index.json). The links at the bottom of the page point to its own alternatives. Use the HTML URL when citing or sharing.

## Core pages

| Page and route | Purpose | Editing entry point |
| --- | --- | --- |
| [RGE Solutions](https://rgesol.com/)<br>`/` | Work with Tim Gabaree on business operations, program recovery, technology, product growth, executive leadership and website development. | [`src/pages/index.astro`](../src/pages/index.astro) |
| [About Tim Gabaree](https://rgesol.com/about)<br>`/about` | Tim Gabaree describes how he helped recover a $115 million federal program and identified $25 million in projected savings over three years in earlier leadership roles. | [`src/pages/about.astro`](../src/pages/about.astro) |
| [AI assistant tools](https://rgesol.com/assistant-tools)<br>`/assistant-tools` | Try an example, copy the visible question for a web assistant or review optional connection instructions. | [`src/pages/assistant-tools.astro`](../src/pages/assistant-tools.astro) |
| [Talk with Tim Gabaree](https://rgesol.com/contact)<br>`/contact` | Review the suggested engagement and send an inquiry to Tim. | [`src/pages/contact.astro`](../src/pages/contact.astro) |
| [How We Work](https://rgesol.com/how-we-work)<br>`/how-we-work` | Work directly with Tim Gabaree on a focused review, a project, implementation, ongoing advice or interim leadership. | [`src/pages/how-we-work.astro`](../src/pages/how-we-work.astro) |
| [Privacy Policy](https://rgesol.com/privacy)<br>`/privacy` | Review information handling, analytics choices and contact options for privacy questions. | [`src/pages/privacy.astro`](../src/pages/privacy.astro) |
| [Services](https://rgesol.com/services)<br>`/services` | Explore twelve ways RGE Solutions helps businesses improve operations, make technology decisions and grow. | [`src/pages/services/index.astro`](../src/pages/services/index.astro) |
| [Sitemap](https://rgesol.com/sitemap)<br>`/sitemap` | RGE Solutions pages, contact information, and image gallery. | [`src/pages/sitemap.astro`](../src/pages/sitemap.astro) |
| [Website Design & Online Presence](https://rgesol.com/websites)<br>`/websites` | Try a sample booking page, quote tool and IT cost calculator. Work with Tim Gabaree to design and launch a website for your business. | [`src/pages/websites.astro`](../src/pages/websites.astro) |

## MSP renewal tools

| Page and route | Purpose | Editing entry point |
| --- | --- | --- |
| [MSP vs. In-House IT Cost Calculator](https://rgesol.com/msp-cost-calculator)<br>`/msp-cost-calculator` | Compare renewing an MSP, sharing support or bringing IT in-house. Calculate three-year costs, payback and the price that changes the decision. | [`src/pages/msp-cost-calculator.astro`](../src/pages/msp-cost-calculator.astro) |
| [MSP Renewal Guide for IT Leaders](https://rgesol.com/msp-renewal-guide)<br>`/msp-renewal-guide` | See how an after-hours coverage charge can reverse an MSP renewal decision. Use a three-year example to compare costs and agree on a handover. | [`src/pages/msp-renewal-guide.astro`](../src/pages/msp-renewal-guide.astro) |
| [MSP Renewal Decision Kit](https://rgesol.com/msp-renewal-kit)<br>`/msp-renewal-kit` | Compare MSP quotes and plan an IT handover with an 11-page fillable PDF. Preview a free example or buy the kit for $49 with email delivery. | [`src/pages/msp-renewal-kit.astro`](../src/pages/msp-renewal-kit.astro) |

## Consulting services

| Page and route | Purpose | Editing entry point |
| --- | --- | --- |
| [AI and Automation](https://rgesol.com/services/ai-automation)<br>`/services/ai-automation` | Decide where automation earns its keep. | [`src/data/services.json`](../src/data/services.json) |
| [Business Transformation](https://rgesol.com/services/business-transformation)<br>`/services/business-transformation` | Build the organization your next stage of growth requires. | [`src/data/services.json`](../src/data/services.json) |
| [Cost Optimization](https://rgesol.com/services/cost-optimization)<br>`/services/cost-optimization` | Find savings you can verify without weakening service. | [`src/data/services.json`](../src/data/services.json) |
| [Fractional and Interim Executive Leadership](https://rgesol.com/services/executive-leadership)<br>`/services/executive-leadership` | Give your team experienced leadership through a transition. | [`src/data/services.json`](../src/data/services.json) |
| [IT Service and Vendor Optimization](https://rgesol.com/services/it-vendor-optimization)<br>`/services/it-vendor-optimization` | Know what you’re buying before you renew IT support. | [`src/data/services.json`](../src/data/services.json) |
| [Mergers, Acquisitions and Integration](https://rgesol.com/services/mergers-acquisitions)<br>`/services/mergers-acquisitions` | Keep customers served while two businesses come together. | [`src/data/services.json`](../src/data/services.json) |
| [Operational Excellence](https://rgesol.com/services/operational-excellence)<br>`/services/operational-excellence` | Serve more customers without making every order harder to deliver. | [`src/data/services.json`](../src/data/services.json) |
| [Private Equity and Portfolio Operations](https://rgesol.com/services/portfolio-operations)<br>`/services/portfolio-operations` | Turn the investment thesis into operating decisions. | [`src/data/services.json`](../src/data/services.json) |
| [Product and Service Development](https://rgesol.com/services/product-development)<br>`/services/product-development` | Improve the product to win and keep customers. | [`src/data/services.json`](../src/data/services.json) |
| [Program and Project Recovery](https://rgesol.com/services/program-recovery)<br>`/services/program-recovery` | Give customers a delivery date they can count on. | [`src/data/services.json`](../src/data/services.json) |
| [Technology Strategy and Modernization](https://rgesol.com/services/technology-strategy)<br>`/services/technology-strategy` | Choose technology investments that help the business grow. | [`src/data/services.json`](../src/data/services.json) |

## Other responses

The [404 template](../src/pages/404.astro) helps visitors recover from broken links. It stays outside the sitemap. The confirmation page at `/thank-you` stays out of search. Check successful form handling separately from actual inbox delivery. The [website demonstration](../src/pages/website-demo.astro) is a working example outside the canonical page set.
