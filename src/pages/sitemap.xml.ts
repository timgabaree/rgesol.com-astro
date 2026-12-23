import type { APIRoute } from 'astro';

import {pages as catalog} from '../data/catalog';
const pages = [
  { route: '/assistant-tools', modified: '2026-12-23', images: [] },
  ...catalog.filter(p=>p.path!=='/websites').map(p=>({route:p.path, modified:'2026-12-23', images:[]})),
  { route: '/websites', modified: '2026-12-23', images: [] },
  { route: '/msp-cost-calculator', modified: '2026-12-13', images: [] },
  { route: '/msp-renewal-kit', modified: '2026-12-23', images: ['msp-example.webp'] },
  { route: '/msp-renewal-guide', modified: '2026-12-12', images: [] },

  { route: '/', modified: '2026-12-23', images: ['profile-pic-tim-gabaree-900x1200.webp'] },
  { route: '/about', modified: '2026-12-12', images: [] },
  { route: '/contact', modified: '2026-12-23', images: [] },
  { route: '/privacy', modified: '2026-12-12', images: [] },
  {
    route: '/sitemap', modified: '2026-12-23',
    images: [
      'rgesolutions-logo-1200x1200-transparent.webp', 'rgesolutions-og-descriptive-1200x630.webp',
      'signal-engineering-clarity-822x500.webp', 'signal-cloud-and-infrastructure-400x400.webp',
      'signal-cybersecurity-and-risk-400x400.webp', 'signal-vendor-and-spend-control-400x400.webp',
      'signal-ai-and-data-readiness-400x400.webp',
    ],
  },
];

export const GET: APIRoute = () => {
  const origin = 'https://rgesol.com';
  const entries = pages.map(({ route, modified, images }) => {
    const imageTags = images.map(file =>
      `<image:image><image:loc>${origin}/media/${file}</image:loc></image:image>`
    ).join('');
    return `<url><loc>${origin}${route}</loc><lastmod>${modified}</lastmod>${imageTags}</url>`;
  });
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">' +
    entries.join('') + '</urlset>';
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
