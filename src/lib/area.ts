// 坪 ↔ 平方公尺. Source and reasoning: docs/research/ping.md.
// The 地政 pages state 1平方公尺 = 0.3025坪 and 1坪 = 3.3058平方公尺; the two decimals are not exact
// inverses, so a round-tripping converter uses one of them: 0.3025 (written with "=" where 3.3058 is "≒").

const PING_PER_SQM = 0.3025;

export const PING_SOURCE = {
  factor: '1 平方公尺 = 0.3025 坪 (坪 → 平方公尺 divides by 0.3025)',
  pingPerSqm: PING_PER_SQM,
  quotes: [
    '一坪≒3.3058平方公尺，一平方公尺=0.3025坪',
    '例:100平方公尺換算成坪，則100平方公尺*0.3025=30.25(坪)',
    '1平方公尺 = 0.3025坪 10平方公尺 = 0.1公畝 = 3.025坪 100平方公尺 = 1公畝 = 30.25坪 1坪 = 3.3058平方公尺',
  ],
  urls: [
    'https://www.sanchong.land.ntpc.gov.tw/News_Content.aspx?n=13680&s=734177',
    'https://drivethru.e-land.gov.tw/query/areachange.jsp?menu=true&type=M',
    'https://www.land.tycg.gov.tw/chaspx/Ssearch01.aspx/42',
  ],
  /** Each quote with the page it comes from (index into `urls`; the same index selects the localized page name). */
  entries: [
    { quote: '一坪≒3.3058平方公尺，一平方公尺=0.3025坪', source: 0 },
    { quote: '例:100平方公尺換算成坪，則100平方公尺*0.3025=30.25(坪)', source: 0 },
    { quote: '1平方公尺 = 0.3025坪 10平方公尺 = 0.1公畝 = 3.025坪 100平方公尺 = 1公畝 = 30.25坪 1坪 = 3.3058平方公尺', source: 1 },
  ],
} as const;

/** Registration practice: the cadastre records areas in square metres (docs/research/ping.md, (b)). */
export const REGISTRATION_SOURCE = {
  quote: '宗地之面積，以平方公尺為單位，採四捨五入法計算至小數點以下第二位為止。',
  url: 'https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0060053',
} as const;

const valid = (x: number) => Number.isFinite(x) && x >= 0;

/** 坪 → 平方公尺. Returns null for non-finite or negative input. */
export function pingToSqm(p: number): number | null {
  return valid(p) ? p / PING_PER_SQM : null;
}

/** 平方公尺 → 坪. Returns null for non-finite or negative input. */
export function sqmToPing(m: number): number | null {
  return valid(m) ? m * PING_PER_SQM : null;
}
