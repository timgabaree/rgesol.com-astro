// Each pattern describes a separate signal. An ambiguous request stays general.
const rules = {
  'business-transformation': ['expanding|expansion|scaling|restructur(?:e|ing)|reorgani[sz]\\w*|transformation','(?:another|second|new|more) (?:office|location|branch|store)s?', 'founder|decision rights|org chart|operating model'],
  'operational-excellence': ['operations|operational|process(?:es)?|workflow[s]?|efficiency|streamline','bottlenecks?|rework|handoffs?|backlog|duplicat(?:e|ed) work|slow delivery','orders?|fulfillment|capacity|throughput'],
  'program-recovery': ['projects?|programs?|rollout|implementation|release|launch','late|delays?|delayed|slipped|slipping|stalled|behind|overrun|missed|off track|recovery|rescue','milestones?|deadlines?|schedule|back on track'],
  'cost-optimization': ['costs?|spend(?:ing)?|savings|expenses?|overhead|budget|waste','cut|reduce|lower|rising|duplicate|overspending','licenses?|subscriptions?'],
  'technology-strategy': ['technology|tech stack|it strategy|moderni[sz]\\w*|digital strategy|legacy','infrastructure|cloud|erp|crm|cybersecurity|platforms?|systems?|migration','roadmap|replace|upgrade|migrate'],
  'ai-automation': ['ai|artificial intelligence|chatgpt|machine learning|agents?|llms?','automat\\w*|bots?|chatbots?','manual|repetitive|data entry'],
  'it-vendor-optimization': ['vendors?|msp|managed services?|it support|outsourc\\w*','renew(?:ing|als?)?|contracts?|sla|providers?','coverage|help desk|service levels?'],
  'mergers-acquisitions': ['acqui(?:re|ring|red|sition|sitions)|merg(?:e|er|ers|ing|ed)|m&a|buying a company','integrat(?:e|ion|ing)|due diligence|post.close|day one','two (?:companies|businesses|teams)'],
  'portfolio-operations': ['private equity|portfolio|operating partner','investment thesis|value creation|ebitda|holdings?','margins?|profitability'],
  'product-development': ['products?|new service|features?|prototype','churn|retention|onboarding|adoption|customer feedback','product.market fit|customer experience|usability'],
  'executive-leadership': ['cio|coo|cto|chief (?:information|technology|operating) officer','fractional|interim|executive|leadership|succession','vacan(?:t|cy)|transition|mentor(?:ing)?'],
  websites: ['web ?sites?|web design|online presence|web pages?|landing page','seo|search visibility|online booking|web traffic|online store','visitors?|leads?|conversions?']
};
const signals = Object.entries(rules).map(([slug, groups]) =>
  [slug, groups.map(group => new RegExp('\\b(?:' + group + ')\\b','i'))]);

export function recommend(text) {
  const ranked = signals.map(([slug, patterns]) => {
    const hits = patterns.map(pattern => pattern.test(text));
    return {slug, score: (hits[0]?3:0) + (hits[1]?2:0) + (hits[2]?1:0)};
  }).sort((a,b) => b.score - a.score);
  return ranked.filter(item => item.score >= 2 && item.score >= ranked[0].score-1).slice(0,2).map(item=>item.slug);
}

export function draft(situation, detail, timing, request) {
  return ['Hi Tim,',situation.trim(),detail.trim(),timing.trim() && 'Timing: '+timing.trim(),request].filter(Boolean).join('\n\n');
}
