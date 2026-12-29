// Content of the new homepage top. When you change Chinese text here, regenerate public/fonts/wenkai-home.woff2
// (headings font subset); a missing character just falls back to the system serif.
// Every figure and date comes from an existing guide in data/ and the
// official page linked next to it. Order in `slides` is the priority order. To change what the carousel
// shows, edit this file only. Slugs must exist in the guides of that language (tests/home-content.test.ts).
import type { Locale } from './i18n';

export type Tone = 'travel' | 'work' | 'family' | 'fraud';
export interface Src { name: string; url: string }
export interface Slide { tone: Tone; slug: string; kicker: string; fig: string; unit: string; title: string; text: string; sources: Src[]; expires: string }
export interface Num { tone: Tone; slug: string; fig: string; unit: string; title: string; source: Src }
export interface GoItem { slug: string; title: string; text: string; source: Src }
export interface CountItem { date: string; label: string; tone: Tone; slug: string; title: string; source: Src }
export interface FreshItem { slug: string; title: string; tone: Tone; img: string; tag: string }
export interface Category { tone: Tone; name: string; links: { slug: string; title: string }[] }
export interface HomeContent {
  slides: Slide[]; numbers: Num[]; go: GoItem[]; countdown: CountItem[]; fresh: FreshItem[]; categories: Category[];
  ui: Record<'goHeading' | 'countHeading' | 'countNote' | 'freshHeading' | 'freshNote' | 'catHeading' | 'days' | 'source' | 'prev' | 'next' | 'pause' | 'play' | 'carousel' | 'story' | 'numbers' | 'ad' | 'heroAlt' | 'unitSep' | 'h1' | 'join', string>;
}

/** The ad slot stays hidden until the AdSense review passes. */
export const HOME_AD_ENABLED = false;

const SRC = {
  bli: { zh: '勞保局', en: 'Bureau of Labor Insurance', url: 'https://www.bli.gov.tw/0110324.html' },
  dgpa: { zh: '人事行政總處', en: 'Personnel Administration', url: 'https://www.dgpa.gov.tw/information?uid=30&pid=12982' },
  mol1955: { zh: '勞動部', en: 'Ministry of Labor', url: 'https://www.mol.gov.tw/1607/1632/1640/19077/' },
  proc: { zh: '刑事訴訟法', en: 'Code of Criminal Procedure', url: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=C0010001' },
  road: { zh: '道路交通管理處罰條例', en: 'Road Traffic Penalty Act', url: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=K0040012' },
  cpa: { zh: '消費者保護法', en: 'Consumer Protection Act', url: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=J0170001' },
  schengen: { zh: '歐盟執委會', en: 'European Commission', url: 'https://home-affairs.ec.europa.eu/policies/schengen/schengen-visas/short-stay-calculator_en' },
  duty: { zh: '全國法規資料庫', en: 'Laws & Regulations Database', url: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?PCode=G0350003' },
  mol: { zh: '勞動部', en: 'Ministry of Labor', url: 'https://www.mol.gov.tw/1607/1632/1633/99195/post' },
  civil: { zh: '民法', en: 'Civil Code', url: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=B0000001' },
  kanko: { zh: '日本觀光廳', en: 'Japan Tourism Agency', url: 'https://www.mlit.go.jp/kankocho/tax-free/page01_000001_00021.html' },
  kia: { zh: '高雄國際航空站', en: 'Kaohsiung Airport', url: 'https://kol.kia.gov.tw/zh_tw/news/-%E9%87%8D%E8%A6%81%E5%85%AC%E5%91%8A-2026%E5%B9%B44%E6%9C%888%E6%97%A5%E8%B5%B7-%E6%97%85%E5%AE%A2%E6%90%AD%E6%A9%9F%E9%99%90%E5%B8%B6-2-%E5%80%8B%E8%A1%8C%E5%8B%95%E9%9B%BB%E6%BA%90%E4%B8%A6%E5%9A%B4%E7%A6%81%E6%A9%9F%E4%B8%8A%E4%BD%BF%E7%94%A8-22212285' },
  vjw: { zh: '日本數位廳', en: 'Japan Digital Agency', url: 'https://services.digital.go.jp/visit-japan-web/' },
  mofa: { zh: '外交部', en: 'Ministry of Foreign Affairs', url: 'https://www.mofa.gov.tw/CountryInfo.aspx?CASN=5&n=5&sms=33&s=186&tabs=FB09C9C041E34414' },
  gov: { zh: 'GOV.UK', en: 'GOV.UK', url: 'https://www.gov.uk/eta/apply' },
  jma: { zh: '日本氣象廳', en: 'Japan Meteorological Agency', url: 'https://www.data.jma.go.jp/sakura/data/sakura_kaika.html' },
  korea: { zh: 'Korea.net', en: 'Korea.net', url: 'https://www.korea.net/NewsFocus/policies/view?articleId=303446' },
  ceec: { zh: '大考中心', en: 'CEEC', url: 'https://www.ceec.edu.tw/' },
  law: { zh: '全國法規資料庫', en: 'Laws & Regulations Database', url: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=G0340083' },
  itax: { zh: '所得稅法', en: 'Income Tax Act', url: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=G0340003' },
  cash: { zh: '財政部關務署', en: 'Customs Administration', url: 'https://web.customs.gov.tw/singlehtml/2881?cntId=cus1_128145_2881' },
  suica: { zh: 'JR 東日本', en: 'JR East', url: 'https://www.jreast.co.jp/kippu/yakkan/pdf/ic_card.pdf' },
} as const;
type SrcKey = keyof typeof SRC;
const s = (k: SrcKey, l: Locale): Src => ({ name: SRC[k][l], url: SRC[k].url });

const ZH: HomeContent = {
  slides: [
    { tone: 'work', slug: 'minimum-wage-2027', kicker: '1 月 1 日起', fig: '30,900', unit: '元', title: '最低月薪調高，1 月薪水單要核對', text: '比原本多 1,400 元，時薪同步調到 205 元。', sources: [s('mol', 'zh'), s('bli', 'zh')], expires: '2027-03-31' },
    { tone: 'family', slug: 'holidays-2027', kicker: '2/4 起放假', fig: '7', unit: '天', title: '2027 春節連假，訂票前先看日期', text: '2/4 到 2/10。公司行事曆可能和政府版本不同。', sources: [s('dgpa', 'zh')], expires: '2027-02-10' },
    { tone: 'travel', slug: 'japan-tax-free-refund', kicker: '日本退稅新制', fig: '5,000', unit: '日圓', title: '日本購物改成出境後才退稅', text: '同一家店同一天未稅滿 5,000 日圓才適用。', sources: [s('kanko', 'zh')], expires: '2027-12-31' },
    { tone: 'work', slug: 'labor-dispute-1955', kicker: '新文章', fig: '1955', unit: '專線', title: '被欠薪或違法解僱，先打這支', text: '免付費諮詢與申訴，再向縣市政府申請調解。', sources: [s('mol1955', 'zh')], expires: '2027-12-31' },
    { tone: 'family', slug: 'car-accident-mediation', kicker: '新文章', fig: '6', unit: '個月', title: '車禍受傷要提告，別超過這個期限', text: '過失傷害告訴期從知道對方是誰起算。', sources: [s('proc', 'zh')], expires: '2027-12-31' },
  ],
  numbers: [
    { tone: 'work', slug: 'waive-inheritance', fig: '3', unit: '個月', title: '拋棄繼承的期限', source: s('civil', 'zh') },
    { tone: 'travel', slug: 'power-bank-on-planes', fig: '2', unit: '個', title: '搭機行動電源上限', source: s('kia', 'zh') },
    { tone: 'family', slug: 'traffic-points-suspension', fig: '12', unit: '點', title: '一年記滿就吊扣駕照', source: s('road', 'zh') },
    { tone: 'fraud', slug: 'seven-day-return-right', fig: '7', unit: '天', title: '網購解約期限', source: s('cpa', 'zh') },
  ],
  go: [
    { slug: 'visit-japan-web', title: 'Visit Japan Web', text: '免費，要收費的是假站', source: s('vjw', 'zh') },
    { slug: 'thailand-arrival-card', title: '泰國免簽 30 天', text: '入境卡也要先填', source: s('mofa', 'zh') },
    { slug: 'uk-eta', title: '英國 ETA', text: '每人 20 英鎊', source: s('gov', 'zh') },
    { slug: 'europe-ees-etias', title: '歐洲申根停留', text: '180 天內最多 90 天', source: s('schengen', 'zh') },
  ],
  countdown: [
    { date: '2027-01-22', label: '1/22', tone: 'family', slug: 'gsat-exam-dates-2027', title: '學科能力測驗', source: s('ceec', 'zh') },
    { date: '2027-01-25', label: '1/25', tone: 'work', slug: 'uniform-invoice-lottery', title: '統一發票開獎', source: s('law', 'zh') },
    { date: '2027-03-24', label: '3/24', tone: 'travel', slug: 'japan-sakura-2027', title: '東京櫻花開花（平年值）', source: s('jma', 'zh') },
    { date: '2027-05-01', label: '5/1', tone: 'work', slug: 'tax-filing-2027', title: '所得稅開始申報', source: s('itax', 'zh') },
    { date: '2027-12-31', label: '12/31', tone: 'travel', slug: 'korea-e-arrival', title: '韓國 K-ETA 暫免到期', source: s('korea', 'zh') },
  ],
  fresh: [
    { slug: 'japan-pre-departure-checklist', title: '日本行前清單：上網、保險、緊急電話', tone: 'travel', img: 't-n1', tag: '旅遊' },
    { slug: 'after-a-death-checklist', title: '親人過世要辦什麼', tone: 'family', img: 't-n2', tag: '家庭' },
    { slug: 'compulsory-car-insurance-claim', title: '強制險理賠怎麼申請', tone: 'family', img: 't-n3', tag: '保險' },
    { slug: 'labor-old-age-benefit', title: '勞保老年給付怎麼領', tone: 'work', img: 't-n4', tag: '勞工' },
    { slug: 'traffic-ticket-pay-appeal', title: '交通罰單怎麼查、繳、申訴', tone: 'family', img: 't-n5', tag: '交通' },
  ],
  categories: [
    { tone: 'travel', name: '旅遊', links: [{ slug: 'travel-insurance-types', title: '出國保險怎麼選' }, { slug: 'lost-passport-abroad', title: '國外護照遺失' }, { slug: 'suica-card', title: 'Suica 與日本交通' }] },
    { tone: 'work', name: '勞工薪水', links: [{ slug: 'severance-pay-how-to', title: '資遣費怎麼算' }, { slug: 'overtime-pay-how-to', title: '加班費與特休折現' }, { slug: 'unemployment-benefit-how-to', title: '失業給付怎麼申請' }] },
    { tone: 'family', name: '家庭大事', links: [{ slug: 'newborn-checklist', title: '生小孩要辦什麼' }, { slug: 'estate-tax-filing', title: '遺產稅怎麼報' }, { slug: 'car-accident-steps', title: '車禍現場怎麼處理' }] },
    { tone: 'fraud', name: '防詐', links: [{ slug: 'suspicious-sms-check-165', title: '可疑簡訊辨識' }, { slug: 'scammed-what-to-do', title: '被詐騙了怎麼辦' }] },
  ],
  ui: {
    goHeading: '出發前查', countHeading: '倒數日曆', countNote: '天數每天自動更新', freshHeading: '精選辦事指南', freshNote: '生活與旅遊', catHeading: '遇到事情，先查這裡',
    days: '天後', source: '來源：', prev: '上一則', next: '下一則', pause: '暫停', play: '播放', carousel: '熱門文章', story: '第 {n} 則', numbers: '重要數字', ad: '廣告',
    heroAlt: '原創水墨山水畫：積雪的玉山與雲海、天燈、台灣藍鵲、阿里山小火車和紅瓦三合院', unitSep: '', h1: '生活大小事，一次查清楚', join: '、',
  },
};

const EN: HomeContent = {
  slides: [
    { tone: 'work', slug: 'minimum-wage-2027', kicker: 'From January 1', fig: '30,900', unit: 'NT$ a month', title: 'Minimum wage goes up. Check your January payslip', text: 'Up NT$1,400. The hourly rate becomes NT$205.', sources: [s('mol', 'en'), s('bli', 'en')], expires: '2027-03-31' },
    { tone: 'family', slug: 'holidays-2027', kicker: 'From February 4', fig: '7', unit: 'days', title: 'Lunar New Year 2027: check dates before booking', text: 'February 4 to 10. Your company calendar may differ.', sources: [s('dgpa', 'en')], expires: '2027-02-10' },
    { tone: 'work', slug: 'labor-dispute-1955', kicker: 'Free helpline', fig: '1955', unit: 'hotline', title: 'Unpaid wages or unfair dismissal? Call first', text: 'For workers, including foreign workers.', sources: [s('mol1955', 'en')], expires: '2027-12-31' },
    { tone: 'family', slug: 'car-accident-mediation', kicker: 'Road accidents', fig: '6', unit: 'months', title: 'Hurt in a crash? The deadline to file a complaint', text: 'Counted from when you learn who was at fault.', sources: [s('proc', 'en')], expires: '2027-12-31' },
  ],
  numbers: [
    { tone: 'travel', slug: 'power-bank-on-planes', fig: '2', unit: 'max', title: 'Power banks per flyer', source: s('kia', 'en') },
    { tone: 'family', slug: 'traffic-points-suspension', fig: '12', unit: 'points', title: 'In a year and your licence is suspended', source: s('road', 'en') },
    { tone: 'fraud', slug: 'seven-day-return-right', fig: '7', unit: 'days', title: 'To return an online order', source: s('cpa', 'en') },
    { tone: 'travel', slug: 'japan-tax-free-refund', fig: '5,000', unit: 'yen', title: 'Japan tax refund minimum', source: s('kanko', 'en') },
  ],
  go: [
    { slug: 'taiwan-duty-free', title: 'What you can bring into Taiwan', text: 'Allowances and banned items', source: s('duty', 'en') },
    { slug: 'taiwan-cash-limit', title: 'Carrying cash in or out', text: 'Check the declaration limits first', source: s('cash', 'en') },
    { slug: 'visit-japan-web', title: 'Visit Japan Web', text: 'It is free. Sites that charge are fake', source: s('vjw', 'en') },
    { slug: 'suica-card', title: 'Suica and getting around Japan', text: 'Transit card basics', source: s('suica', 'en') },
  ],
  countdown: [
    { date: '2027-01-25', label: 'Jan 25', tone: 'work', slug: 'uniform-invoice-lottery', title: 'Uniform invoice lottery draw', source: s('law', 'en') },
    { date: '2027-03-24', label: 'Mar 24', tone: 'travel', slug: 'japan-sakura-2027', title: 'Tokyo cherry blossoms open (average date)', source: s('jma', 'en') },
    { date: '2027-04-03', label: 'Apr 3', tone: 'family', slug: 'leave-planning-2027', title: 'Four-day spring holiday starts', source: s('dgpa', 'en') },
    { date: '2027-05-01', label: 'May 1', tone: 'work', slug: 'tax-filing-2027', title: 'Income tax filing season opens', source: s('itax', 'en') },
  ],
  fresh: [
    { slug: 'japan-pre-departure-checklist', title: 'Japan checklist: data, insurance, emergency numbers', tone: 'travel', img: 't-n1', tag: 'Travel' },
    { slug: 'compulsory-car-insurance-claim', title: 'How to claim compulsory car insurance', tone: 'family', img: 't-n3', tag: 'Daily life' },
    { slug: 'labor-old-age-benefit', title: 'Claiming the labour insurance old-age benefit', tone: 'work', img: 't-n4', tag: 'Work' },
    { slug: 'traffic-ticket-pay-appeal', title: 'Traffic tickets: check, pay or appeal', tone: 'family', img: 't-n5', tag: 'Daily life' },
  ],
  categories: [
    { tone: 'travel', name: 'Travel', links: [{ slug: 'travel-insurance-types', title: 'Which travel insurance' }, { slug: 'japan-emergency', title: 'Emergencies in Japan' }, { slug: 'korea-transport-card', title: 'Korea transit cards' }] },
    { tone: 'work', name: 'Work and pay', links: [{ slug: 'severance-pay-how-to', title: 'How severance pay works' }, { slug: 'overtime-pay-how-to', title: 'Overtime and unused leave' }, { slug: 'work-injury-compensation', title: 'If you are hurt at work' }] },
    { tone: 'family', name: 'Daily life', links: [{ slug: 'nhi-copayment', title: 'Health insurance co-payments' }, { slug: 'car-accident-steps', title: 'What to do after a crash' }, { slug: 'typhoon-day-rules', title: 'Typhoon days and your pay' }] },
    { tone: 'fraud', name: 'Scams', links: [{ slug: 'suspicious-sms-check-165', title: 'Spotting scam texts' }, { slug: 'scammed-what-to-do', title: 'If you have been scammed' }] },
  ],
  ui: {
    goHeading: 'Travel and arrivals', countHeading: 'Coming up', countNote: 'Updates daily', freshHeading: 'Selected guides', freshNote: 'Life and travel', catHeading: 'When something happens, start here',
    days: 'days', source: 'Source: ', prev: 'Previous', next: 'Next', pause: 'Pause', play: 'Play', carousel: 'Featured', story: 'Story {n}', numbers: 'Key numbers', ad: 'Advertisement',
    heroAlt: 'Original ink landscape of Taiwan: snowy Yushan above clouds, sky lanterns, blue magpies, the Alishan forest train and a red-brick courtyard house', unitSep: ' ', h1: 'Everyday rules, checked in one place', join: ', ',
  },
};

export function homeContent(locale: Locale): HomeContent { return locale === 'en' ? EN : ZH; }

/** Every guide slug the new homepage top links to, in page order. */
export function homeSlugs(c: HomeContent): string[] {
  return [...c.slides, ...c.numbers, ...c.go, ...c.countdown, ...c.fresh].map((x) => x.slug).concat(c.categories.flatMap((k) => k.links.map((l) => l.slug)));
}
