import { CATEGORY_LABELS } from './labels';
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

const SCENARIO_LINKS: NavLink[] = [
  { label: '育兒家庭', href: '/zh-tw/check/?scenario=family', desc: '生育、托育、育兒津貼' },
  { label: '長者', href: '/zh-tw/check/?scenario=senior', desc: '年滿 65 歲可看的補助' },
  { label: '租屋與購屋', href: '/zh-tw/check/?scenario=housing', desc: '租金補貼、貸款利息' },
  { label: '失業與就業', href: '/zh-tw/check/?scenario=employment', desc: '失業給付、求職補助' },
  { label: '身心障礙', href: '/zh-tw/check/?scenario=disability', desc: '生活補助、輔具、照顧' },
];

const CITY_LINKS: NavLink[] = MAIN_CITIES.map((c) => ({ label: c, href: `/zh-tw/county/${COUNTY_SLUGS[c]}/` }));

export const BIRTH_COMPARE_LINK: NavLink = { label: '六都生育補助比較', href: '/zh-tw/tools/birth-compare/', desc: '金額與申請方式並列' };

export const PLAN_LINKS: Record<string, NavLink> = {
  birth: { label: '我要生小孩', href: '/zh-tw/plan/birth/', desc: '輸入預產期或出生日，產出時間軸與截止日' },
  'laid-off': { label: '被資遣了', href: '/zh-tw/plan/laid-off/', desc: '輸入離職日，列出失業給付等申請期限' },
};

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

export function buildNav(planIds: readonly string[], locale: Locale = 'zh', hasGuides = false, guideGroups: NavGroup[] = []): NavItem[] {
  if (locale === 'en') {
    const s = t('en');
    return [{
      label: s.nav.tools, href: '/en/tools/',
      groups: toolGroups('en'),
    }, {
      label: s.nav.about, href: '/about/',
      groups: [{
        title: s.nav.about,
        links: [
          { label: s.nav.aboutSources, href: '/about/' },
          { label: s.nav.reportError, href: 'https://github.com/tmwf1475/nowgist/issues', external: true },
          { label: s.nav.privacy, href: '/privacy/' },
        ],
      }],
    }];
  }
  const planLinks = planIds.flatMap((id) => (PLAN_LINKS[id] ? [PLAN_LINKS[id]] : []));
  const items = hasGuides ? [...NAV_BASE.slice(0, -1), { ...GUIDES_NAV, groups: [...GUIDES_NAV.groups, ...guideGroups] }, ...NAV_BASE.slice(-1)] : NAV_BASE;
  return items.map((item) => ({
    ...item,
    groups: item.groups.flatMap((g) => (g.title === '情境規劃' ? (planLinks.length ? [{ ...g, links: planLinks }] : []) : [g])),
  }));
}

const GUIDES_NAV: NavItem = {
  label: '旅遊攻略', href: '/zh-tw/guides/',
  groups: [{ title: '旅遊攻略', links: [{ label: '全部文章', href: '/zh-tw/guides/', desc: '入境、簽證、退稅與行李規定' }] }],
};

const NAV_BASE: NavItem[] = [
  {
    label: '補助查詢', href: '/zh-tw/subsidies/',
    groups: [
      {
        title: '資格檢查',
        links: [{ label: '一般資格檢查', href: '/zh-tw/check/', desc: '回答幾個問題，看你可能符合哪些補助' }, ...SCENARIO_LINKS],
      },
      {
        title: '情境規劃',
        links: [],
      },
      {
        title: '依分類',
        links: Object.entries(CATEGORY_LABELS).map(([key, label]) => ({ label, href: `/zh-tw/category/${key}/` })),
      },
      {
        title: '依縣市',
        links: [
          ...CITY_LINKS,
          { label: '其他縣市', href: '/zh-tw/subsidies/#counties' },
        ],
      },
      {
        title: '精選',
        links: [
          { label: '即將截止', href: '/zh-tw/#closing', desc: '30 天內截止' },
          { label: '最近新增', href: '/zh-tw/#recent', desc: '最近核對的補助' },
        ],
      },
    ],
  },
  {
    label: '工具與試算', href: '/zh-tw/tools/',
    groups: [
      ...toolGroups('zh'),
      {
        title: '比較',
        links: [BIRTH_COMPARE_LINK],
      },
    ],
  },
  {
    label: '關於本站', href: '/about/',
    groups: [{
      title: '關於本站',
      links: [
        { label: '資料來源與方法', href: '/about/' },
        { label: '回報錯誤', href: 'https://github.com/tmwf1475/nowgist/issues', external: true },
        { label: '隱私權政策', href: '/privacy/' },
      ],
    }],
  },
];

// Full nav as shipped when every known plan exists (used by tests).
export const NAV: NavItem[] = buildNav(Object.keys(PLAN_LINKS));

// Flat list of every link in the 工具與試算 menu (homepage tool cards).
export const TOOL_LINKS: NavLink[] = (NAV_BASE.find((n) => n.href === '/zh-tw/tools/')?.groups ?? []).flatMap((g) => g.links);
