import { CATEGORY_LABELS } from './labels';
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

export interface NavLink { label: string; href: string; desc?: string; external?: boolean; soon?: boolean }
export interface NavGroup { title: string; links: NavLink[] }
export interface NavItem { label: string; href: string; groups: NavGroup[]; soon?: boolean }

const SCENARIO_LINKS: NavLink[] = [
  { label: '育兒家庭', href: '/zh-tw/check/?scenario=family', desc: '生育、托育、育兒津貼' },
  { label: '長者', href: '/zh-tw/check/?scenario=senior', desc: '年滿 65 歲可看的補助' },
  { label: '租屋與購屋', href: '/zh-tw/check/?scenario=housing', desc: '租金補貼、貸款利息' },
  { label: '失業與就業', href: '/zh-tw/check/?scenario=employment', desc: '失業給付、求職補助' },
  { label: '身心障礙', href: '/zh-tw/check/?scenario=disability', desc: '生活補助、輔具、照顧' },
];

const CITY_LINKS: NavLink[] = MAIN_CITIES.map((c) => ({ label: c, href: `/zh-tw/county/${COUNTY_SLUGS[c]}/` }));

export const NAV: NavItem[] = [
  {
    label: '資格審查', href: '/zh-tw/check/',
    groups: [
      { title: '資格檢查', links: [{ label: '一般資格檢查', href: '/zh-tw/check/', desc: '回答幾個問題，看你可能符合哪些補助' }] },
      { title: '依情境', links: SCENARIO_LINKS },
    ],
  },
  {
    label: '補助查詢', href: '/zh-tw/subsidies/',
    groups: [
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
    label: '時事新聞', href: '/zh-tw/news/', soon: true,
    groups: [{
      title: '即將推出',
      links: [
        { label: '補助新規', href: '/zh-tw/news/', soon: true },
        { label: '法規修正', href: '/zh-tw/news/', soon: true },
        { label: '截止提醒', href: '/zh-tw/news/', soon: true },
      ],
    }],
  },
  {
    label: '娛樂消息', href: '/zh-tw/entertainment/', soon: true,
    groups: [{ title: '即將推出', links: [{ label: '敬請期待', href: '/zh-tw/entertainment/', soon: true }] }],
  },
  {
    label: '關於', href: '/about/',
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
