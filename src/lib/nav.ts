import { countyName, labels } from './labels';
import { sitePrefix } from './guides-href';
import { t, type Locale } from './i18n';
import { TOOL_GROUP_ORDER, toolHref, toolsFor, type ToolGroup } from './tools';
import { COUNTIES, type County } from './schema';

export const COUNTY_SLUGS: Record<County, string> = {
  臺北市: 'taipei', 新北市: 'new-taipei', 桃園市: 'taoyuan', 臺中市: 'taichung', 臺南市: 'tainan',
  高雄市: 'kaohsiung', 基隆市: 'keelung', 新竹市: 'hsinchu-city', 新竹縣: 'hsinchu-county',
  嘉義市: 'chiayi-city', 嘉義縣: 'chiayi-county', 苗栗縣: 'miaoli', 彰化縣: 'changhua',
  南投縣: 'nantou', 雲林縣: 'yunlin', 屏東縣: 'pingtung', 宜蘭縣: 'yilan', 花蓮縣: 'hualien',
  臺東縣: 'taitung', 澎湖縣: 'penghu', 金門縣: 'kinmen', 連江縣: 'lienchiang',
};

export const MAIN_CITIES: County[] = ['臺北市', '新北市', '桃園市', '臺中市', '臺南市', '高雄市'];

export function countyFromSlug(slug: string): County | null {
  return COUNTIES.find((c) => COUNTY_SLUGS[c] === slug) ?? null;
}

export interface NavLink { label: string; href: string; desc?: string; external?: boolean }
export interface NavGroup { title: string; links: NavLink[] }
export interface NavItem { label: string; href: string; groups: NavGroup[] }

const TEXT = {
  zh: {
    subsidies: '補助攻略', check: '資格檢查', checkLink: '一般資格檢查', checkDesc: '回答幾個問題，看你可能符合哪些補助',
    plans: '情境規劃', byCategory: '依分類', byCounty: '依縣市', otherCounties: '其他縣市', picks: '精選',
    closing: '即將截止', closingDesc: '30 天內截止', recent: '最近新增', recentDesc: '最近核對的補助',
    tools: '工具與試算', compare: '比較', guides: '旅遊攻略', allGuides: '全部文章', allGuidesDesc: '入境、簽證、退稅與行李規定',
    life: '生活攻略', allLife: '全部生活攻略', about: '關於本站', sources: '資料來源與方法', report: '回報錯誤', privacy: '隱私權政策',
    birthCompare: '六都生育補助比較', birthCompareDesc: '金額與申請方式並列',
    birth: '我要生小孩', birthDesc: '輸入預產期或出生日，產出時間軸與截止日',
    laidOff: '被資遣了', laidOffDesc: '輸入離職日，列出失業給付等申請期限',
    scenarios: [['育兒家庭', '生育、托育、育兒津貼'], ['長者', '年滿 65 歲可看的補助'], ['租屋與購屋', '租金補貼、貸款利息'], ['失業與就業', '失業給付、求職補助'], ['身心障礙', '生活補助、輔具、照顧']],
  },
  en: {
    subsidies: 'Subsidies', check: 'Eligibility check', checkLink: 'General eligibility check', checkDesc: 'Answer a few questions to see which subsidies may apply',
    plans: 'Planners', byCategory: 'By category', byCounty: 'By county or city', otherCounties: 'Other areas', picks: 'Highlights',
    closing: 'Closing soon', closingDesc: 'Deadlines within 30 days', recent: 'Recently added', recentDesc: 'Most recently checked',
    tools: 'Tools & calculators', compare: 'Compare', guides: 'Travel guides', allGuides: 'All articles', allGuidesDesc: 'Entry, visas, tax refunds and baggage rules',
    life: 'Life guides', allLife: 'All life guides', about: 'About', sources: 'Sources and method', report: 'Report an error', privacy: 'Privacy policy',
    birthCompare: 'Birth subsidies in six cities', birthCompareDesc: 'Amounts and how to apply, side by side',
    birth: 'Having a baby', birthDesc: 'Enter the due date or birth date to get a timeline with deadlines',
    laidOff: 'Laid off', laidOffDesc: 'Enter your last working day to list deadlines for unemployment benefit and more',
    scenarios: [['Families with children', 'Birth, daycare and childcare allowances'], ['Seniors', 'Subsidies from age 65'], ['Renting or buying a home', 'Rent subsidy, loan interest'], ['Job loss and job search', 'Unemployment benefit, job search help'], ['Disability', 'Living allowance, assistive devices, care']],
  },
} as const;

const SCENARIO_KEYS = ['family', 'senior', 'housing', 'employment', 'disability'];

function birthCompareLink(locale: Locale): NavLink {
  return { label: TEXT[locale].birthCompare, href: `${sitePrefix(locale)}/tools/birth-compare/`, desc: TEXT[locale].birthCompareDesc };
}

export const BIRTH_COMPARE_LINK: NavLink = birthCompareLink('zh');

export function planLinks(locale: Locale = 'zh'): Record<string, NavLink> {
  const x = TEXT[locale];
  const base = `${sitePrefix(locale)}/plan`;
  return {
    birth: { label: x.birth, href: `${base}/birth/`, desc: x.birthDesc },
    'laid-off': { label: x.laidOff, href: `${base}/laid-off/`, desc: x.laidOffDesc },
  };
}

export const PLAN_LINKS: Record<string, NavLink> = planLinks('zh');
export { birthCompareLink };

function toolGroups(locale: Locale): NavGroup[] {
  const nav = t(locale).nav;
  const s = t(locale).tools;
  const titles: Record<ToolGroup, string> = {
    labor: nav.laborGroup, life: nav.lifeGroup, convert: nav.convertGroup, file: nav.fileGroup, travel: nav.travelGroup,
  };
  return TOOL_GROUP_ORDER.flatMap((g) => {
    const links = toolsFor(locale).filter((x) => x.group === g).map((x) => ({
      label: s.items[x.id]!.name, href: toolHref(x.id, locale), desc: s.items[x.id]!.desc,
    }));
    return links.length ? [{ title: titles[g], links }] : [];
  });
}

export function buildNav(planIds: readonly string[], locale: Locale = 'zh', hasGuides = false, guideGroups: NavGroup[] = [], lifeGroups: NavGroup[] = [], featured: NavItem[] = []): NavItem[] {
  const x = TEXT[locale];
  const base = sitePrefix(locale);
  const plans = planLinks(locale);
  const planned = planIds.flatMap((id) => (plans[id] ? [plans[id]!] : []));
  const subsidies: NavItem = {
    label: x.subsidies, href: `${base}/subsidies/`,
    groups: [
      {
        title: x.check,
        links: [
          { label: x.checkLink, href: `${base}/check/`, desc: x.checkDesc },
          ...SCENARIO_KEYS.map((key, i) => ({ label: x.scenarios[i]![0], href: `${base}/check/?scenario=${key}`, desc: x.scenarios[i]![1] })),
        ],
      },
      ...(planned.length ? [{ title: x.plans, links: planned }] : []),
      {
        title: x.byCategory,
        links: Object.entries(labels(locale).category).map(([key, label]) => ({ label, href: `${base}/category/${key}/` })),
      },
      {
        title: x.byCounty,
        links: [
          ...MAIN_CITIES.map((c) => ({ label: countyName(c, locale), href: `${base}/county/${COUNTY_SLUGS[c]}/` })),
          { label: x.otherCounties, href: `${base}/subsidies/#counties` },
        ],
      },
      {
        title: x.picks,
        links: [
          { label: x.closing, href: `${locale === 'en' ? '/en' : ''}/#closing`, desc: x.closingDesc },
          { label: x.recent, href: `${locale === 'en' ? '/en' : ''}/#recent`, desc: x.recentDesc },
        ],
      },
    ],
  };
  const tools: NavItem = {
    label: x.tools, href: `${base}/tools/`,
    groups: [...toolGroups(locale), { title: x.compare, links: [birthCompareLink(locale)] }],
  };
  const guides: NavItem = {
    label: x.guides, href: `${base}/guides/`,
    groups: [{ title: x.guides, links: [{ label: x.allGuides, href: `${base}/guides/`, desc: x.allGuidesDesc }] }, ...guideGroups],
  };
  const life: NavItem = {
    label: x.life, href: `${base}/life/`,
    groups: [{ title: x.life, links: [{ label: x.allLife, href: `${base}/life/` }] }, ...lifeGroups],
  };
  const root = locale === 'en' ? '/en' : '';
  const about: NavItem = {
    label: x.about, href: `${root}/about/`,
    groups: [{
      title: x.about,
      links: [
        { label: x.sources, href: `${root}/about/` },
        { label: x.report, href: 'mailto:contact@nowgist.com' },
        { label: x.privacy, href: `${root}/privacy/` },
      ],
    }],
  };
  return [subsidies, tools, ...(hasGuides ? [guides] : []), ...(lifeGroups.length ? [life] : []), ...featured, about];
}

// Full nav as shipped when every known plan exists (used by tests).
export const NAV: NavItem[] = buildNav(Object.keys(PLAN_LINKS));

// Flat list of every link in the 工具與試算 menu (homepage tool cards).
export const TOOL_LINKS: NavLink[] = (NAV.find((n) => n.href === '/zh-tw/tools/')?.groups ?? []).flatMap((g) => g.links);
