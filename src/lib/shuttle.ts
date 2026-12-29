import type { Guide } from './guide-schema';
import { quoteEn } from './quote-en';
import type { Locale } from './i18n/format';

/** Preserve repeated stops on circular routes. Only use individually sourced stops. */
export function shuttleRoutes(guides: Guide[], locale: Locale) {
  return guides.filter(g => g.slug.startsWith('taiwan-tourist-shuttle-')).map(g => {
    const source = g.sources[0]!;
    const route = new URL(source.url).searchParams.get('RouteID');
    const stops = source.quotes.filter(q => /^站\d+：/.test(q)).map(q => {
      const name = q.replace(/^站\d+：/,'').trim();
      const label = locale === 'zh' ? name : quoteEn(q)?.replace(/^stop \d+:\s*/i,'');
      if (!label) throw new Error(`Missing stop translation: ${g.slug}`);
      return { name, label };
    });
    const fare = g.sections.find(s => /票價|fare/i.test(s.heading))?.blocks[0];
    return {
      slug: g.slug, title:g.title, checked:g.checked, stops, source:source.url,
      label:g.title.split(/[：:]/)[0]!.replace(/^(台灣好行|Taiwan Tourist Shuttle)\s*/i,''),
      schedule:route ? `https://www.taiwantrip.com.tw/Frontend/Route/Schedule?routeId=${route}` : null,
      fares:fare?.type === 'list' ? fare.items : g.summary.slice(1,4),
      summary:g.summary[0],
    };
  }).sort((a,b) => a.slug.localeCompare(b.slug));
}
