# Research notes: 坪 ↔ 平方公尺 (ping and square metres)

- Purpose: verified source file for `src/lib/area.ts`. Every figure below is copied verbatim from an official page fetched in this session. Nothing here may be "filled in" from memory; gaps are listed under `## Unclear`.
- Retrieval date: 2026-12-11 (all pages below were fetched on this date).
- Fetch method: `curl -sL` of each URL; HTML converted to text with a small Python script (script/style removed, tags stripped, HTML entities unescaped). Quotes were copied from that text. Where a quote spans several lines of the page (e.g. a list of conversions), the lines are joined with spaces.
- Verification: every blockquote below was checked by script to be a substring of its source page's text after removing all whitespace from both sides (see `## Verification`).

## Summary

- No law fetched in this session mentions 坪. The 度量衡法 says legal units are SI units (plus 通用單位 the authority designates), and requires legal units in 交易或證明. Land and building areas in the cadastre are recorded in 平方公尺, to 2 decimals.
- The 坪 conversion is stated by government land-administration pages (地政事務所 FAQs and online calculators), not by a law. They all state the same two decimals: **1 平方公尺 = 0.3025 坪** and **1 坪 = 3.3058 平方公尺**. One page writes the 坪 → 平方公尺 figure with `≒` (approximately) and the 平方公尺 → 坪 figure with `=`.
- None of the pages calls the 坪 a 法定 or a 習慣 unit. One page (北斗地政事務所) calls it 民間常用單位, as opposed to the 平方公尺 that 地政事務所 use.

## (a) Official statement of the conversion

### 地政 online area calculator (e-land.gov.tw)
- Source: https://drivethru.e-land.gov.tw/query/areachange.jsp?menu=true&type=M
- Section: 地籍測量常用面積單位換算

> 地籍測量常用面積單位換算： 1公頃 = 1.0310甲 = 100公畝 = 10,000平方公尺 = 3,025坪 1平方公尺 = 0.3025坪 10平方公尺 = 0.1公畝 = 3.025坪 100平方公尺 = 1公畝 = 30.25坪 1坪 = 3.3058平方公尺

> 本查詢系統資料以各地政事務所為準，本系統資料僅供參考。

Note (from the page's own JavaScript, not quoted text): the calculator converts 平方公尺 → 坪 by `*0.3025` and 坪 → 平方公尺 by `*3.3058`, i.e. it uses each stated decimal in its own direction.

### 桃園市政府地政局 online area calculator
- Source: https://www.land.tycg.gov.tw/chaspx/Ssearch01.aspx/42
- Section: 面積換算 / 地籍測量常用面積單位換算

> 地籍測量常用面積單位換算 1平方公尺 = 0.3025坪 1坪 = 3.3058平方公尺 1公頃 = 10000平方公尺 = 3025坪 = 1.03102甲

### 新北市三重地政事務所 FAQ: 「平方公尺」與「坪」如何換算?
- Source: https://www.sanchong.land.ntpc.gov.tw/News_Content.aspx?n=13680&s=734177
- Section: answer text (page shows 最後更新日期:115-10-13)

> 一坪≒3.3058平方公尺，一平方公尺=0.3025坪

> 例:100平方公尺換算成坪，則100平方公尺*0.3025=30.25(坪)

### 新北市汐止地政事務所 FAQ: 「平方公尺」與「坪」如何換算? (page names 發布單位：新北市三重地政事務所)
- Source: https://www.xizhi.land.ntpc.gov.tw/News_Content.aspx?n=10310&s=52680
- Section: answer text

> 一坪=3.3058平方公尺，一平方公尺=0.3025坪

> 例:100平方公尺換算成坪，則100平方公尺*0.3025=30.25(坪)

### 彰化縣北斗地政事務所 FAQ: 換算成坪
- Source: https://landoffice.chcg.gov.tw/beidou/07other/main.aspx?main_id=3300
- Section: answer text

> 地政事務所計算單位以“平方公尺”為主，與民間常用單位“坪”不同，而１坪=3.3058平方公尺，1平方公尺=0.3025坪，例如要將100平方公尺換成坪，則要將100平方公尺*0.3025=30.25坪，公告現值每平方公尺10000元，則以10000元/㎡÷0.3025=33058元/坪，換算為每坪單價。

### 苗栗縣通霄地政事務所 FAQ: 坪與平方公尺如何換算面積？
- Source: https://tongsiao.land.miaoli.gov.tw/News_Content.aspx?n=2121&s=320266
- Section: answer text (page shows 上版日期：112-12-22)

> 1坪：3.3058平方公尺 1平方公尺：0.3025坪

## Is the 坪 a legal unit? (度量衡法)

### 度量衡法: legal units
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=J0100052
- Article: page header; 第10條; 第13條

> 法規名稱： 度量衡法 EN 修正日期： 民國 98 年 01 月 21 日

> 法定度量衡單位，以國際單位制之單位為準。但主管機關得就國際單位制以外之通用單位，指定為法定度量衡單位。

> 前二項基本單位、導出單位、通用單位之名稱、定義及代號，由主管機關公告之。

> 交易或證明有使用度量衡單位時，應使用法定度量衡單位；其推廣及輔導辦法，由主管機關定之。

### 度量衡法施行細則: SI defined
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=J0100053
- Article: 施行細則 (article defining 國際單位制)

> 本法第十條所稱國際單位制之單位，指國際度量衡大會所議定之單位，簡稱SI 。

The 度量衡法 and its 施行細則 pages do not contain the character 坪 at all.

## (b) Registration practice (地政): unit and rounding

### 地籍測量實施規則: land parcel area
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0060053
- Article: page header; 第152條

> 法規名稱： 地籍測量實施規則 修正日期： 民國 112 年 01 月 13 日

> 宗地之面積，以平方公尺為單位，採四捨五入法計算至小數點以下第二位為止。但以圖解法測量或有特殊情形者，得採四捨五入法計算至平方公尺為止。

### 地籍測量實施規則: building area
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0060053
- Article: 第276條 第3項

> 建物面積之單位為平方公尺，平方公尺以下記載至第二位，第三位以下四捨五入。

The 土地登記規則 (https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0060003) and the 地籍測量實施規則 pages do not contain the character 坪. Registration records areas in 平方公尺 only; the 坪 figures come from the FAQ/calculator pages in (a).

## Implementation choice (for area.ts)

The pages state two decimals that are not exact inverses of each other (3.3058 × 0.3025 ≠ 1). A converter that must round-trip has to use one of them in both directions. `area.ts` uses **0.3025** (坪 per 平方公尺): it is the figure every page above states, the figure the worked examples use (100平方公尺*0.3025=30.25(坪); 10000元/㎡÷0.3025=33058元/坪), and the 三重 page writes it with `=` while it writes the 3.3058 figure with `≒`. 坪 → 平方公尺 is then `p / 0.3025`, which for 1 坪 gives a value that rounds to the stated 3.3058 at 4 decimals.

## Unclear

- Whether the 坪 is (or is not) a designated 通用單位 under 度量衡法 第10條. The 度量衡法 text does not name it. The list of designated units is in an authority notice (法定度量衡單位及其所用之倍數、分數之名稱、定義及代號, law.moea.gov.tw GL000824) and in BSMI's 法定度量衡單位使用指南 PDF (https://www.bsmi.gov.tw/wSite/public/Attachment/f1736149048776.pdf). The law.moea.gov.tw page returned only a short page with no law text to curl, and the PDF could not be converted to text in this session (no PDF text tool available). So the legal status of the 坪 is not recorded here.
- No page states whether the 坪 is a 法定 or a 習慣 unit; the only description is 北斗地政事務所's 民間常用單位.
- No page states an exact definition (e.g. a ratio such as a fraction, or a definition via 尺 or 步). Only the decimals 0.3025 and 3.3058 are stated. Any exact ratio is NOT recorded here.
- Which of the two decimals is authoritative when they disagree (beyond the 5th significant figure) is not stated. The e-land calculator uses each in its own direction; `area.ts` uses 0.3025 for both (see Implementation choice). For 1 坪 the two give 3.3058 (stated) vs. 3.30578512… (1 / 0.3025); relative difference about 4.5e-6.
- No page states a rounding rule for 坪 values (the e-land calculator's JavaScript formats results with 5 decimals, but no text states a rule). Rounding rules found apply to 平方公尺 only (地籍測量實施規則 第152條, 第276條).

## Verification

- Script: maps each blockquote to the `- Source:` URL above it and checks that the quote, with all whitespace removed, is a substring of that page's text (also with all whitespace removed).
- Result (2026-12-11): 17 of 17 quotes found; script exit code 0.
- Negative control: the same script with the last character of the first quote changed to `X` reported `FAIL` for that quote, `16 of 17 quotes found`, exit code 1.
- Absence checks: the text of the 度量衡法, 度量衡法施行細則, 地籍測量實施規則 and 土地登記規則 pages each contains 0 occurrences of 坪.
