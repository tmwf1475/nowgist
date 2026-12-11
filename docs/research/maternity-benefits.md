# Research notes: 勞保生育給付 and 育嬰（育兒）留職停薪津貼 calculator

- Purpose: verified source file for the later task that writes a calculator for (A) 勞工保險生育給付 (plus the 勞工生育補助 paid with it) and (B) 就業保險 育嬰留職停薪津貼 (called 育兒留職停薪津貼 in the amended, not-yet-in-force text, plus the 育嬰留職停薪薪資補助 paid with it). Every rule below is copied verbatim from an official page fetched in this session. Nothing here may be "filled in" from memory; gaps are listed under `## Unclear`.
- Retrieval date: 2026-12-11 (all pages below were fetched on this date; `date +%F` = 2026-12-11).
- Fetch method: `curl -sL` of each URL; HTML converted to text with a small Python script (script/style removed, tags stripped, HTML entities unescaped, runs of spaces collapsed). Quotes were copied from that text. law.moj.gov.tw 歷史法規 pages (`LawOldVer.aspx`) and the laws.mol.gov.tw page hard-wrap articles at a fixed width in mid-sentence; quotes from those pages join the wrapped lines with no added characters. The two 勞保局 calculator scripts (`lb01.js`, `lb10.js`) are quoted from the raw file.
- Verification: every blockquote below was checked by script to be a substring of its source page's text after removing all whitespace from both sides (see `## Verification`).
- pcodes confirmed from the fetched pages' 法規名稱: N0050001 勞工保險條例, N0050002 勞工保險條例施行細則, N0050021 就業保險法, N0050022 就業保險法施行細則, S0070001 公教人員保險法, D0050084 農民健康保險條例.

## Version status (read this first)

Summary:
- 勞工保險條例 (修正日期 115-01-21): the fetched page has **no** 「生效狀態」 line (checked by script), and the 115-01-21 amendment touched only 第29、66、69條. The current text is used for 生育給付 (第19、20、31、32、76-1條).
- 勞工保險條例施行細則 (修正日期 114-01-06): no 「生效狀態」 line; current text used.
- 就業保險法: **two versions.** The 115-12-02 amendment (renames the benefit to 育兒留職停薪津貼, changes 第11條第1項第4款 conditions, adds 第19-3條) is **NOT YET IN FORCE** (「最後生效日期：未定」). The version in force for 第10、11、19-2條 is the 111-01-12 text on the 歷史法規 page. Articles not in the amendment list (第22-1、24、40條) are the same in both.
- 就業保險法施行細則 (修正日期 114-12-02): in force since 115-01-01 (per its own 第26條 and 沿革). Its 第19-2條 changed the part-month rule from 「以一個月計」 to 「以三十日為一個月，按比例計算發給」.

### 就業保險法 — current page header (amended text)
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050021
- Article: page header (修正日期 / 生效狀態)

> 修正日期： 民國 115 年 12 月 02 日 生效狀態： ※本法規部分或全部條文尚未生效，最後生效日期：未定

> 一百十五年十二月二日修正之第 3～5、10～12、17、18、19-2、20、25、34 條條文；增訂第 9-1、19-3、32-1、38-1 條條文，施行日期，由行政院定之。

> 法規整編資料截止日：民國 115 年 12 月 04 日

### 就業保險法 — 沿革
- Source: https://law.moj.gov.tw/LawClass/LawHistory.aspx?pcode=N0050021
- Article: 沿革 entries 11 and 10

> 11. 中華民國一百十五年十二月二日總統華總一義字第 11500119071 號令修正公布第 3～5、10～12、17、18、19-2、20、25、34 條條文；增訂第 9-1、19-3、32-1、38-1 條條文；施行日期，由行政院定之

> 10. 中華民國一百十一年一月十二日總統華總一義字第 11100001921 號令修正公布第 19-2 條條文；施行日期，由行政院定之中華民國一百十一年一月十七日行政院院臺勞字第 1110001042 號令發布定自一百十一年一月十八日施行

### 就業保險法 — in-force (歷史法規) page header
- Source: https://law.moj.gov.tw/LawClass/LawOldVer.aspx?pcode=N0050021
- Article: page header of 歷史法規所有條文

> 歷史法規所有條文 法規名稱： 就業保險法 修正日期： 民國 111 年 01 月 12 日

### 勞工保險條例 — current page header and 沿革
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050001
- Article: page header; 第79條 第1項

> 修正日期： 民國 115 年 01 月 21 日

> 本條例自公布日施行。

### 勞工保險條例 — latest 沿革 entry
- Source: https://law.moj.gov.tw/LawClass/LawHistory.aspx?pcode=N0050001
- Article: 沿革 entry 24

> 24. 中華民國一百十五年一月二十一日總統華總一義字第 11500003951 號令修正公布第 29、66、69 條條文

### 勞工保險條例施行細則 — page header
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050002
- Article: page header

> 修正日期： 民國 114 年 01 月 06 日

### 就業保險法施行細則 — page header, effective date, 沿革
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050022
- Article: page header; 第26條

> 修正日期： 民國 114 年 12 月 02 日

> 本細則修正條文，除中華民國一百十一年四月十九日修正發布之條文，自一百十一年五月一日施行；一百十四年十二月二日修正發布之條文，自一百十五年一月一日施行外，自發布日施行。

### 就業保險法施行細則 — 沿革 entry 11
- Source: https://law.moj.gov.tw/LawClass/LawHistory.aspx?pcode=N0050022
- Article: 沿革 entry 11

> 11. 中華民國一百十四年十二月二日勞動部勞動保 1 字第 1140157878 號令修正發布第 8-1、13、15、16-1、19、19-2、26 條條文；並自一百十五年一月一日施行

# Part A: 勞工保險生育給付

### Who may claim: insured-period conditions (勞工保險條例)
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050001
- Article: 第31條

> 被保險人合於左列情形之一者，得請領生育給付：
> 一、參加保險滿二百八十日後分娩者。
> 二、參加保險滿一百八十一日後早產者。
> 三、參加保險滿八十四日後流產者。
> 被保險人之配偶分娩、早產或流產者，比照前項規定辦理。

### Amount: 分娩費, 生育補助費, multiple births, choose one scheme
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050001
- Article: 第32條

> 生育給付標準，依下列各款辦理：
> 一、被保險人或其配偶分娩或早產者，按被保險人平均月投保薪資一次給與分娩費三十日，流產者減半給付。
> 二、被保險人分娩或早產者，除給與分娩費外，並按其平均月投保薪資一次給與生育補助費六十日。
> 三、分娩或早產為雙生以上者，分娩費及生育補助費比例增給。
> 被保險人難產已申領住院診療給付者，不再給與分娩費。
> 被保險人同時符合相關社會保險生育給付或因軍公教身分請領國家給與之生育補助請領條件者，僅得擇一請領。但農民健康保險者，不在此限。

### 分娩費 / spouse / miscarriage parts stopped after 全民健康保險
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050001
- Article: 第76-1條

> 本條例第二條、第三十一條、第三十二條及第三十九條至第五十二條有關生育給付分娩費及普通事故保險醫療給付部分，於全民健康保險施行後，停止適用。

### Official explanation: only the insured woman, 60 days (勞保局 FAQ 4)
- Source: https://www.bli.gov.tw/0102647.html
- Article: 勞保局常見問答「4. 先生有勞保太太無勞保，可否請領生育給付？」(page 最後更新日期：2014-02-16)

> 自84年3月1日全民健保實施後，分娩費改由健保署以醫療給付方式給付，只有女性被保險人得請領生育給付，男性被保險人不得請領。

### Official explanation: 流產 not payable; 早產 definition (勞保局 FAQ 6)
- Source: https://www.bli.gov.tw/0102655.html
- Article: 勞保局常見問答「6. 流產是否可以申請生育給付？」(page 最後更新日期：2016-03-17)

> 不可。依照勞工保險條例第31條、第32條暨第76條之1規定， 84年3月1日全民健康保險施行後，原屬勞工保險生育給付之流產分娩費部分改由健保署以醫療給付方式給付，本局不再給付；但勞保女性被保險人參加保險年資合計滿280日後分娩或滿181日後早產者，得按其分娩或早產當月起前6個月之平均月投保薪資請領生育給付之生育補助費60日。

> 早產之定義，為胎兒產出時妊娠週數20週以上(含140天)但未滿37週(不含259天)。如妊娠週數不明確時，可採胎兒產出時體重超過500公克但未滿2,500公克為判斷標準。據此，妊娠20週以下(不含140天)之懷孕流產（包括葡萄胎及子宮外孕），依上開規定不得請領生育給付。

### Official 請領資格 page (勞保局)
- Source: https://www.bli.gov.tw/0004844.html
- Article: 勞保局「生育給付-請領資格」(page 最後更新日期：2025-12-24)

> 一、女性被保險人參加保險滿280日後分娩者。
> 二、女性被保險人參加保險滿181日後早產者。
> 三、女性被保險人在保險有效期間懷孕，且符合1或2規定之參加保險日數，於保險效力停止後一年內因同一懷孕事故而分娩或早產者。

> ※ 全民健康保險施行後，男性被保險人之配偶分娩、早產、流產及女性被保險人流產者，均不得請領生育給付，僅女性被保險人分娩或早產可以請領生育給付。

> ※ 所謂【早產】係指胎兒產出時妊娠週數20週以上(含140天)但未滿37週(不含259天)。如妊娠週數不明確時，可採胎兒產出時體重超過500公克但未滿2,500公克為判斷標準---依照勞動部105年3月11日勞動保2字第1050140098號函釋規定。

> 最後更新日期：2025-12-24

### Official 給付標準 page (勞保局)
- Source: https://www.bli.gov.tw/0004845.html
- Article: 勞保局「生育給付-給付標準」(page 最後更新日期：2025-12-24)

> 一、按被保險人分娩或早產當月 (退保後生產者為退保當月)起，前6個月之平均月投保薪資一次給與生育給付60日。（給付金額試算）
> 二、雙生以上者，按比例增給。

> ※符合「勞工生育補助要點」之補助對象條件者，政府加計生育補助至10萬元，與生育給付合併發給，無須另行申請。

### Official FAQ 1: eligibility and standard (勞保局)
- Source: https://www.bli.gov.tw/0102644.html
- Article: 勞保局常見問答「1. 生育給付的請領資格及給付標準各如何？」(page 最後更新日期：2025-10-31)

> (1)按被保險人分娩或早產當月（退保後生產者為退保當月）起，前6個月之平均月投保薪資一次給與生育給付60日。（給付金額試算）
> (2)雙生以上者，按比例增給。

### Birth after leaving insurance (勞工保險條例)
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050001
- Article: 第20條 第2項

> 被保險人在保險有效期間懷孕，且符合本條例第三十一條第一項第一款或第二款規定之參加保險日數，於保險效力停止後一年內，因同一懷孕事故而分娩或早產者，得請領生育給付。

### Insured days are cumulative across employers (勞保局 FAQ 7)
- Source: https://www.bli.gov.tw/0102656.html
- Article: 勞保局常見問答「7. 申請生育給付是否一定要在同一個單位加保滿280日或181日以上？」(page 最後更新日期：2015-09-24)

> 有關「保險年資合計滿 280日後分娩或滿181日後早產」之規定，係指自始參加勞工保險迄分娩當日之累計有效年資，並不因更換單位而有所影響。

### Re-insured during pregnancy (勞保局 FAQ 8)
- Source: https://www.bli.gov.tw/0102658.html
- Article: 勞保局常見問答「8. 勞保女性被保險人在停保期間懷孕…可否申請生育給付？」(page 最後更新日期：2015-12-11)

> 所謂保險日數是指生產前「曾經」參加過勞保合計的年資。因此被保險人只要是在保險有效期間懷孕，且生產時符合上述參加保險日數之規定，雖然是在懷孕期間才重新加保，還是可以請領生育給付。

### 平均月投保薪資 basis (勞工保險條例)
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050001
- Article: 第19條 第2項、第3項（序文及第2款）、第4項

> 以現金發給之保險給付，其金額按被保險人平均月投保薪資及給付標準計算。被保險人同時受僱於二個以上投保單位者，其普通事故保險給付之月投保薪資得合併計算，不得超過勞工保險投保薪資分級表最高一級。但連續加保未滿三十日者，不予合併計算。

> 前項平均月投保薪資之計算方式如下：

> 二、其他現金給付之平均月投保薪資：按被保險人發生保險事故之當月起前六個月之實際月投保薪資平均計算；其以日為給付單位者，以平均月投保薪資除以三十計算。

> 第二項保險給付標準之計算，於保險年資未滿一年者，依其實際加保月數按比例計算；未滿三十日者，以一個月計算。

### 平均月投保薪資 computation (施行細則)
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050002
- Article: 勞工保險條例施行細則 第44條 第2項 第3款、第3項；第45條

> 三、其他現金給付：按被保險人發生保險事故之當月起最近六個月之月投保薪資合計額除以六計算；參加保險未滿六個月者，按其實際投保年資之平均月投保薪資計算。

> 被保險人在同一月份有二個以上月投保薪資時，於計算保險給付時，除依本條例第十九條第二項規定合併計算者外，應以最高者為準，與其他各月份之月投保薪資平均計算。

> 本條例第十九條第四項所定保險年資未滿一年，依其實際加保月數按比例計算，計算至小數第二位，第三位四捨五入。

### Rounding of benefit amounts (施行細則)
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050002
- Article: 勞工保險條例施行細則 第55條

> 保險給付金額以新臺幣元為單位，角以下四捨五入。

### Documents; 死產 certificate (施行細則)
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050002
- Article: 勞工保險條例施行細則 第56條

> 依本條例第三十一條規定請領生育給付者，應備下列書件：
> 一、生育給付申請書及給付收據。
> 二、醫院、診所或領有執業執照之醫師、助產人員所出具之嬰兒出生證明書或死產證明書。
> 已辦理出生登記者，得免附前項第二款所定文件。

### 死產 certificate contents (勞保局 請領手續)
- Source: https://www.bli.gov.tw/0004846.html
- Article: 勞保局「生育給付-請領手續」四、（三）(page 最後更新日期：2026-05-25)

> （三） 死產者，應檢附醫院、診所或領有執業執照之醫師、助產人員所出具之死產證明書（需載明產婦姓名、身分證字號、出生日期、懷孕週數或最終月經日期、死產日期及原因）。

### Claim time limit (勞工保險條例) — re-verifies birth.json step `claim-labor-maternity`
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050001
- Article: 第30條

> 領取保險給付之請求權，自得請領之日起，因五年間不行使而消滅。

Note: `data/plans/birth.json` step `claim-labor-maternity` quotes 「領取保險給付之請求權，自得請領之日起，因五年間不行使而消滅」 with sourceUrl `…pcode=N0050001`; re-verified above against the page fetched today (same text, the stored quote lacks only the final 「。」).

### Claim time limit (勞保局 FAQ 9)
- Source: https://www.bli.gov.tw/0102657.html
- Article: 勞保局常見問答「9. 生育給付之請領時效有多久？」(page 最後更新日期：2018-03-16)

> 生育給付之請求權，自得請領之日起，因5年間不行使而消滅。

### Payment deadline (勞工保險條例; 勞保局)
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050001
- Article: 第29-1條

> 依本條例以現金發給之保險給付，經保險人核定後，應在十五日內給付之；年金給付應於次月底前給付。如逾期給付可歸責於保險人者，其逾期部分應加給利息。

### Payment timing (勞保局)
- Source: https://www.bli.gov.tw/0020019.html
- Article: 勞保局「生育給付-給付之核發」(page 最後更新日期：2024-05-15)

> 經本局審查申請手續完備，符合請領規定應予發給者，給付款於核定後15日內匯入申請人所指定之本人金融機構帳戶。

### Same benefit not twice for one event (勞工保險條例)
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050001
- Article: 第22條

> 同一種保險給付，不得因同一事故而重複請領。

## A2: 勞工生育補助 (top-up to 10萬元, paid with the 生育給付)

### 勞工生育補助要點 (as reproduced by 勞保局)
- Source: https://www.bli.gov.tw/0109619.html
- Article: 勞工生育補助要點 第四點、第五點、第六點、第八點 (page 最後更新日期：2025-12-22)

> 四、本要點之補助對象，為具中華民國國籍或與在中華民國境內設有戶籍之國民結婚之外國人、大陸地區人民、香港居民或澳門居民，其於中華民國一百十五年一月一日以後分娩或早產，並符合下列資格條件之一者：
> （一） 依勞工保險條例（以下簡稱本條例）規定請領生育給付。
> （二） 在勞工保險有效期間分娩或早產，未合於本條例第三十一條第一項第一款或第二款規定而無法請領生育給付，且未符合本條例第三十二條第三項所定相關社會保險生育給付或因軍公教身分請領國家給與之生育補助請領條件。

> 五、本補助金額如下:
> （一） 前點第一項第一款補助對象：勞工保險生育給付加計本補助，合計發給新臺幣（以下同）十萬元。
> （二） 前點第一項第二款之補助對象：發給十萬元。 前點補助對象分娩或早產為雙生以上者，本補助比例增給。

> 六、第四點所定補助對象，應於分娩或早產之翌日起五年內，依本條例或本要點規定，向勞保局申請勞工保險生育給付或本補助。

> 八、同一分娩或早產事故，同時符合本要點、相關社會保險或未參加社會保險者之同性質生育補助請領條件者，僅得擇一請領。

### 勞工生育補助要點 第一點: issuer (added 2026-12-11, fix round 1)
- Source: https://www.bli.gov.tw/0109619.html
- Article: 勞工生育補助要點 第一點 (as reproduced by 勞保局; page re-fetched 2026-12-11)

> 一、勞動部（以下簡稱本部）為執行「我國少子女化對策計畫」，鼓勵國人生育，減輕家庭育兒經濟負擔，以發給勞工生育補助（以下簡稱本補助）予以協助，特訂定本要點。

### 補助方式 (勞保局)
- Source: https://www.bli.gov.tw/0109620.html
- Article: 勞保局「勞工生育補助-補助方式」(page 最後更新日期：2025-12-19)

> 符合勞工生育補助要點之補助對象條件者，政府加計生育補助至10萬元，與生育給付合併發給，無須另行申請。

### 勞工生育補助 Q&A (勞保局 FAQ 19)
- Source: https://www.bli.gov.tw/0109642.html
- Article: 勞保局常見問答「19. 勞工生育補助Q&A？」(page 最後更新日期：2026-07-08)

> 答：勞工生育補助對象僅限本國人及外籍配偶(含大陸及港澳配偶)，如身分為外國人，其分娩時符合勞保生育給付請領條件，僅可領取勞保生育給付，不另加發生育補助至10萬元。

> 答：勞工保險生育給付加給生育補助至10萬元，與生育給付合併發給，無須另行申請。

> 答：符合勞工生育補助要點之補助對象，應於分娩或早產之翌日起5年內，向本局提出申請。
> 例：符合勞工生育補助要點之補助對象於115年3月1日分娩，則其應於120年3月1日前向本局提出申請。

## A3: Official 生育給付 calculator (non-normative)

### 勞保局「簡易試算 — 生育給付」page
- Source: https://www.bli.gov.tw/0100393.html
- Article: 勞保局 給付金額試算「生育給付」相關規定 (page 最後更新日期：2025-12-31)

> (1)平均月投保薪資，按被保險人發生保險事故前最近6個月(含當月)之月投保薪資合計額除以6計算;加保未滿6個月者，按實際投保年資之平均月投保薪資計算。
> (2)被保險人分娩或早產者，按其平均月投保薪資一次給與生育給付60日。分娩或早產為雙生以上者，按比例增給。(相關規定)
> (3)115年1月1日(含)以後分娩或早產的女性被保險人(含本國籍、外籍配偶、陸港澳地區配偶)，並符合勞保生育給付條件，由政府加計生育補助至10萬元，與生育給付合併發給。

### 勞保局 生育給付 calculator script
- Source: https://www.bli.gov.tw/common/cal/lb01.js
- Article: none (JavaScript loaded by https://www.bli.gov.tw/0100393.html; not a legal text). `#ddlAmount` options on that page are 1 單胎 … 8 八胞胎.

> intamount=parseInt($("#ddlAmount").val());
> intsalary=parseInt($("#txbSalary").val());
> $("#txbMoney").val(mRound(intamount*2*intsalary));

> if (intsalary > 45800) {

# Part B: 就業保險 育嬰（育兒）留職停薪津貼

## B1: Eligibility

### Benefit list — version in force (111-01-12 text)
- Source: https://law.moj.gov.tw/LawClass/LawOldVer.aspx?pcode=N0050021
- Article: 第10條 第1項 第4款

> 四、育嬰留職停薪津貼。

### Benefit list — amended 115-12-02, NOT YET IN FORCE
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050021
- Article: 第10條 第1項 第4款

> 四、育兒留職停薪津貼。

### Conditions — version in force (111-01-12 text)
- Source: https://law.moj.gov.tw/LawClass/LawOldVer.aspx?pcode=N0050021
- Article: 第11條 第1項 第4款

> 四、育嬰留職停薪津貼：被保險人之保險年資合計滿一年以上，子女滿三歲前，依性別工作平等法之規定，辦理育嬰留職停薪。

### Conditions — amended 115-12-02, NOT YET IN FORCE
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050021
- Article: 第11條 第1項 第4款

> 四、育兒留職停薪津貼：被保險人之保險年資合計滿六個月以上，於子女八歲以下，依性別平等工作法之規定，辦理育兒留職停薪，期間至該子女滿九歲止。

### Official 請領資格 (勞保局; matches the in-force text)
- Source: https://www.bli.gov.tw/0015726.html
- Article: 勞保局「育嬰留職停薪津貼-請領資格」(page 最後更新日期：2023-08-22)

> 被保險人同時具備下列條件，得請領育嬰留職停薪津貼：
> 一、保險年資合計滿1年以上。
> 二、子女滿3歲前。
> 三、依性別平等工作法之規定，辦理育嬰留職停薪。

> 被保險人確有向受僱單位辦妥育嬰留職停薪請假手續，並確實親自撫育子女者始能申請津貼。

> 育嬰留職停薪期間另有工作，或參加職業訓練領有職業訓練生活津貼，不得繼續請領育嬰留職停薪津貼。

> 育嬰留職停薪期間於農會參加農保者，不得繼續請領育嬰留職停薪津貼。

### Child reaches 3 during the claim (勞保局 FAQ 9)
- Source: https://www.bli.gov.tw/0102817.html
- Article: 勞保局常見問答「9. 被保險人請領育嬰留職停薪津貼期間子女已滿3歲，可否繼續請領育嬰留職停薪津貼？」(page 最後更新日期：2023-06-17)

> 不可以，育嬰留職停薪津貼請領資格為子女滿3歲前，故被保險人請領育嬰留職停薪津貼期間子女滿3歲者，津貼應發放至子女滿3歲前1日之當期止。

## B2: Rate, months per child, several children

### Rate and maximum months — version in force (111-01-12 text)
- Source: https://law.moj.gov.tw/LawClass/LawOldVer.aspx?pcode=N0050021
- Article: 第19-2條 第1項、第2項、第3項

> 育嬰留職停薪津貼，以被保險人育嬰留職停薪之當月起前六個月平均月投保薪資百分之六十計算，於被保險人育嬰留職停薪期間，按月發給津貼，每一子女合計最長發給六個月。

> 前項津貼，於同時撫育子女二人以上之情形，以發給一人為限。

> 依家事事件法、兒童及少年福利與權益保障法相關規定與收養兒童先行共同生活之被保險人，其共同生活期間得依第十一條第一項第四款及前二項規定請領育嬰留職停薪津貼。但因可歸責於被保險人之事由，致未經法院裁定認可收養者，保險人應通知限期返還其所受領之津貼，屆期未返還者，依法移送強制執行。

### Rate and maximum months — amended 115-12-02, NOT YET IN FORCE
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050021
- Article: 第19-2條 第1項、第2項、第4項

> 育兒留職停薪津貼，以被保險人育兒留職停薪之當月起前六個月平均月投保薪資百分之六十計算，於被保險人育兒留職停薪期間，按月發給津貼，每一子女合計最長發給六個月。

> 前項津貼，於同時撫育子女二人以上之情形，以發給一人為限。

> 被保險人經法院選定或改定為兒童之監護人時，得依第十一條第一項第四款及第一項、第二項規定，請領育兒留職停薪津貼。

### Up to 9 months combined — NEW 第19-3條, amended 115-12-02, NOT YET IN FORCE
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050021
- Article: 第19-3條 第1項、第2項

> 被保險人有下列情形之一者，其於育兒留職停薪期間，合併領取前條第一項所定育兒留職停薪津貼，最長發給九個月：
> 一、撫育同一子女之雙親，均為本保險被保險人，且均已依前條規定，領滿六個月育兒留職停薪津貼。
> 二、撫育同一子女之雙親，其中一人為本保險被保險人，另一人為公教人員保險或軍人保險之被保險人，且均已依各該法規，領滿六個月育兒留職停薪津貼。
> 三、撫育同一子女之雙親，其中一人死亡，或有其他特殊事由，致無法共同撫育子女者，另一人為本保險被保險人，且已依前條規定，領滿六個月育兒留職停薪津貼。

> 被保險人依前項請領第七個月育兒留職停薪津貼，其育兒留職停薪期間跨越本法中華民國一百十五年十一月十三日修正之條文施行前後者，其津貼依修正施行後之日數，按比例發給。

### Official 給付標準及期間 (勞保局)
- Source: https://www.bli.gov.tw/0015727.html
- Article: 勞保局「育嬰留職停薪津貼-給付標準及期間」(page 最後更新日期：2026-10-27)

> 按被保險人育嬰留職停薪之當月起前6個月平均月投保薪資60%計算，於被保險人育嬰留職停薪期間，按月發給津貼，每一子女合計最長發給6個月。（110年7月1日起政府加發20%育嬰留職停薪薪資補助，與育嬰留職停薪津貼合併發給，無須另行申請，相關資訊詳見育嬰留職停薪薪資補助專區）（給付金額試算）

> 自育嬰留職停薪之日起至期滿之日止，按月於期初發給。但請領期間子女滿3歲者，計至子女滿3歲之前1日止；被保險人提前復職者，計至復職之前1日止；中途離職者，計至離職當日止。未滿1個月者，以30日為1個月，按比例計算發給。（發給育嬰留職停薪津貼之起始日為115年1月1日前，且請領期間持續至115年1月1日後者，其津貼發給之方式，仍適用修正前之規定，即未滿1個月者，以1個月計。）

> （一） 被保險人同時撫育2名以上未滿3歲子女，育嬰留職停薪津貼以發給1人為限，故先申請較年長子女較有利。
> （二） 自111年1月18日起，父母同為被保險人，可同時請領育嬰留職停薪津貼，同一名子女父母可分別請領6個月津貼，合計最多可請領12個月。

> （四） 領取勞工保險傷病給付期間，不得同時請領育嬰留職停薪津貼。

### Both parents at the same time (勞保局 FAQ 4)
- Source: https://www.bli.gov.tw/0102815.html
- Article: 勞保局常見問答「4. 父母同為被保險人，可否同時請領育嬰留職停薪津貼？1名子女可請領幾個月呢？」(page 最後更新日期：2024-06-25)

> 可以，自111年1月18日起，父母均為被保險人並符合請領條件者，可同時請領育嬰留職停薪津貼，同一名子女父母可分別請領6個月津貼，合計最長可請領12個月。

### Twins: one child at a time (勞保局 FAQ 5)
- Source: https://www.bli.gov.tw/0102816.html
- Article: 勞保局常見問答「5. 被保險人辦理育嬰留職停薪同時撫育雙胞胎，可否同時請領2名子女的育嬰留職停薪津貼？」(page 最後更新日期：2023-06-17)

> 不可以，被保險人符合請領條件，有同時撫養2名子女以上之情形，每次以請領1人為限，應先後個別提出申請，期間不得重疊。得於育嬰留職停薪開始時，先申請其中1名子女之育嬰留職停薪津貼，領完6個月後再行提出申請另1名子女之津貼請領手續。

## B3: 平均月投保薪資 basis

### Reference to 勞工保險條例 for 月投保薪資 (same wording in both versions)
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050021
- Article: 第40條

> 本保險保險效力之開始及停止、月投保薪資、投保薪資調整、保險費負擔、保險費繳納、保險費寬限期與滯納金之徵收及處理、基金之運用與管理，除本法另有規定外，準用勞工保險條例及其相關規定辦理。

### 平均月投保薪資 = sum of 6 months / 6 (勞保局 calculator page)
- Source: https://www.bli.gov.tw/0100408.html
- Article: 勞保局 給付金額試算「育嬰留職停薪津貼(含薪資補助)」相關規定 (page 最後更新日期：2026-01-02)

> 平均月投保薪資，按被保險人辦理育嬰留職停薪之當月起前6個月就業保險之月投保薪資合計額除以6計算；加保未滿6個月者，按實際投保年資之平均月投保薪資計算。

> 育嬰留職停薪津貼於被保險人育嬰留職停薪期間按月發給，每一子女合計最長發給6個月。同時撫育子女2人以上之情形，以發給1人為限，同一名子女父母可分別請領6個月津貼，合計最多可請領12個月。(相關規定)

> （以上金額係按被保險人育嬰留職停薪之當月起前6個月平均月投保薪資60%計算，並加計自110年7月1日起政府加發20%育嬰留職停薪薪資補助，該補助與育嬰留職停薪津貼合併發給，無須另行申請。）

> 試算結果僅供參考，實際領取金額仍以本局核定為準。

### Two employers: no combining (勞保局 FAQ 18)
- Source: https://www.bli.gov.tw/0102826.html
- Article: 勞保局常見問答「18. 同時受僱於2個投保單位，應如何辦理育嬰留職停薪津貼？投保薪資是否會合併計算？」(page 最後更新日期：2023-08-22)

> 又計算津貼平均月投保薪資時，如同一月份有2個以上之月投保薪資，是以該月份最高者之月投保薪資與其他各月份之月投保薪資平均計算，不得合併計算。

## B4: 育嬰留職停薪薪資補助 (extra 20%)

### 育嬰留職停薪薪資補助要點 (勞動部法令查詢系統)
- Source: https://laws.mol.gov.tw/FLAW/FLAWDAT0202.aspx?id=FL096621
- Article: 育嬰留職停薪薪資補助要點 (民國 110 年 06 月 04 日訂定) 第四點、第五點、第六點

> 育嬰留職停薪薪資補助要點 (民國 110 年 06 月 04 日訂定)

> 四、本要點之補助對象，為依就業保險法第十一條第一項第四款及第十九條之二等規定請領育嬰留職停薪津貼（以下簡稱育嬰津貼）之被保險人。

> 五、本補助由勞保局按育嬰津貼所依據之平均月投保薪資百分之二十計算後，與育嬰津貼合併發給。

> 六、被保險人請領育嬰津貼期間跨越本要點生效日者，其生效日以後之日數依前點規定，按比例計給。

> 法規資料截止日：民國 115 年 11 月 30 日

### 育嬰留職停薪薪資補助要點 第一點: issuer (added 2026-12-11, fix round 1)
- Source: https://laws.mol.gov.tw/FLAW/FLAWDAT0202.aspx?id=FL096621
- Article: 育嬰留職停薪薪資補助要點 第一點 (page re-fetched 2026-12-11; the page hard-wraps the point, the lines are joined with no added characters)

> 一、勞動部（以下簡稱本部）為落實「國家跟你一起養」政策，提升就業保險法之被保險人於育嬰留職停薪期間之生活，加強經濟安全，以發給育嬰留職停薪薪資補助（以下簡稱本補助）予以協助，特訂定本要點。

### 補助方式 (勞保局)
- Source: https://www.bli.gov.tw/0105471.html
- Article: 勞保局「育嬰留職停薪薪資補助-補助方式」(page 最後更新日期：2021-06-25)

> 110年7月1日起政府加發20%育嬰留職停薪薪資補助，與育嬰留職停薪津貼合併發給，凡是依「就業保險法」相關規定請領育嬰留職停薪津貼之被保險人，即可享有育嬰留職停薪薪資補助，無須另行申請。

## B5: Payment period and part months

### Payment period and part months — 施行細則 in force since 115-01-01
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050022
- Article: 就業保險法施行細則 第19-2條

> 本法第十九條之二第一項規定之育嬰留職停薪津貼，給付期間自育嬰留職停薪之日起至期滿之日止。但被保險人提前復職者，計至復職之前一日止。

> 前項津貼，按月於期初發給；未滿一個月者，以三十日為一個月，按比例計算發給。

> 被保險人請領第一項津貼之期間未滿一個月者，得選擇於累計滿三十日後，一併向保險人提出申請，或分次提出申請。

> 依第一項規定發給育嬰留職停薪津貼之起始日，為本細則中華民國一百十五年一月一日修正施行前，且請領期間持續至修正施行後者，其津貼發給之方式，仍適用修正前之規定。

### Part months — previous 施行細則 text (111-04-19 version, applies only to the transition case above)
- Source: https://law.moj.gov.tw/LawClass/LawOldVer.aspx?pcode=N0050022
- Article: 就業保險法施行細則 第19-2條 第2項 (歷史法規, 修正日期 民國 111 年 04 月 19 日)

> 前項津貼，按月於期初發給；未滿一個月者，以一個月計。

### Pro-rating FAQ (勞保局 FAQ 23)
- Source: https://www.bli.gov.tw/0102835.html
- Article: 勞保局常見問答「23. 育嬰留職停薪津貼未滿1個月者改「按比例」計算發給相關Q&A？」(page 最後更新日期：2026-10-27)

> 答：「按比例」計算發給包含育嬰津貼及薪資補助。薪資補助與育嬰津貼合併發給，無須另行申請，故仍可「按比例」領取平均月投保薪資8成之津貼及補助。

> 例：申請114年11月1日至115年1月15日育嬰津貼，因其發給育嬰津貼之起始日為114年11月1日，且請領期間持續至修正施行（115年1月1日）後，故最後1期(即第3期)發給期間雖未滿1個月（115年1月1日至同年1月15日），津貼仍按修正前規定發給1個月。

> (2) 例：小葵雖同時申請「114年12月1日至114年12月31日」及「115年1月5日至115年1月21日」之育嬰津貼，但因期間並未連續，第2段期間之起始日係於施行日後，故115年1月5日至115年1月21日之津貼應按比例計算發給，共計發給17/30個月。

## B6: Application time limit and payment

### Limitation period (same wording in both versions)
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050021
- Article: 第24條

> 領取保險給付之請求權，自得請領之日起，因二年間不行使而消滅。

### Limitation period — in-force text check
- Source: https://law.moj.gov.tw/LawClass/LawOldVer.aspx?pcode=N0050021
- Article: 第24條

> 領取保險給付之請求權，自得請領之日起，因二年間不行使而消滅。

### When to apply (勞保局 FAQ 3)
- Source: https://www.bli.gov.tw/0102814.html
- Article: 勞保局常見問答「3. 育嬰留職停薪津貼應於何時提出申請？」(page 最後更新日期：2023-08-22)

> 申請人必須確實依照性別平等工作法向投保單位辦妥育嬰留職停薪請假手續後，才可提出申請津貼；至請領育嬰留職停薪津貼之請求權時效為2年，符合請領規定者，其請求權時效自得請領之日起因2年間不行使而消滅。

### Payment deadline (same wording in both versions)
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050021
- Article: 第22-1條

> 依本法發給之保險給付，經保險人核定後，應在十五日內給付之。如逾期給付可歸責於保險人者，其逾期部分應加給利息。

### Payment timing (勞保局)
- Source: https://www.bli.gov.tw/0020044.html
- Article: 勞保局「育嬰留職停薪津貼-給付之核發」(page 最後更新日期：2021-11-22)

> 本局收到育嬰留職停薪津貼申請書件後，按月於每期期初之日起開始審核（第1期於育嬰留職停薪起日開始審核；惟如送件時間已逾育嬰留職停薪起日，則於收件後），如經審核手續完備符合請領資格者，會於15個工作日內將給付款匯入申請人所指定國內金融機構之本人名義帳戶。

### Documents (施行細則)
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050022
- Article: 就業保險法施行細則 第16-1條 (序文、第1款至第3款)

> 被保險人依本法第十一條第一項第四款規定請領育嬰留職停薪津貼者，應備具下列書件：
> 一、育嬰留職停薪津貼申請書及給付收據。
> 二、被保險人及子女之戶口名簿影本或其他身分證明文件影本。
> 三、育嬰留職停薪證明。

## B7: Official 育嬰 calculator (non-normative)

### 勞保局 育嬰留職停薪津貼 calculator script
- Source: https://www.bli.gov.tw/common/cal/lb10.js
- Article: none (JavaScript loaded by https://www.bli.gov.tw/0100408.html; not a legal text)

> var months=(intMonths)+(intDays/30);
> if(months>6){months=6;}
> intsalary = parseInt($("#txbSalary").val());
> var intamount=mRound(0.8*intsalary*months);

### 勞保局 calculator rounding helper (shared by both calculators)
- Source: https://www.bli.gov.tw/common/cal/cal.js
- Article: none (JavaScript)

> if(mRound>0 && mRound<1){mRound=1;}
> else
> {
> mRound=Math.round(mRound);
> }

# Other schemes (not calculated here)

### 公教人員保險 生育給付 (two months) and 育嬰留職停薪津貼
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=S0070001
- Article: 公教人員保險法 第36條 第1項至第4項；第12條 第1項 第2款、第3款；第35條 第1項 (修正日期 民國 113 年 01 月 03 日)

> 被保險人有下列情形之一者，得請領生育給付：
> 一、在保險有效期間分娩或早產。
> 二、在保險有效期間懷孕，且於保險效力停止後一年內，因同一懷孕事故而分娩或早產。
> 被保險人符合前項規定者，給與二個月生育給付。
> 第一項被保險人分娩或早產為雙生以上者，生育給付按前項標準比例增給。
> 被保險人同時符合相關社會保險生育給付或因軍公教身分請領國家給與之生育補助請領條件者，僅得擇一請領。

> 二、育嬰留職停薪津貼：按被保險人育嬰留職停薪當月起，往前推算六個月保險俸（薪）額之平均數百分之六十計算。

> 三、失能給付、生育給付及眷屬喪葬津貼：按被保險人發生保險事故當月起，往前推算六個月保險俸（薪）額之平均數計算。但加保未滿六個月者，按其實際加保月數之平均保險俸（薪）額計算。

> 被保險人加保年資滿一年以上，養育三足歲以下子女，辦理育嬰留職停薪並選擇繼續加保者，得請領育嬰留職停薪津貼。

### 公教人員保險 claim limit — re-verifies birth.json step `claim-civil-servant-maternity`
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=S0070001
- Article: 公教人員保險法 第38條 第1項

> 請領本保險給付之權利，自請求權可行使之日起，因十年間不行使而當然消滅。

### 農民健康保險 生育給付 (three months of 投保金額)
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0050084
- Article: 農民健康保險條例 第24條 第1項；第25條 第1項、第2項 (修正日期 民國 112 年 02 月 08 日)

> 被保險人或其配偶合於下列情形之一者，得請領生育給付：
> 一、參加保險後分娩。
> 二、參加保險後早產。

> 生育給付標準，依下列各款規定辦理：
> 一、分娩或早產者，按其事故發生當月之投保金額一次給與三個月。
> 二、雙生以上者，比例增給。
> 被保險人同時符合相關社會保險生育給付之請領條件者，僅得擇一請領。

### 農民健康保險 claim limit — re-verifies birth.json step `claim-farmer-maternity`
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0050084
- Article: 農民健康保險條例 第23條 第1項

> 領取保險給付之請求權，自得請領之日起，因五年間不行使而消滅。

Note: the 生育給付 of 農保 is in 第24、25條; 第23條 is the claim time limit that birth.json cites. 勞工保險條例 第32條第3項 (quoted in Part A) lets a 勞保 insured person receive both 勞保 and 農保 生育給付 (「但農民健康保險者，不在此限」), but 農民健康保險條例 第25條第2項 says 「僅得擇一請領」 — see `## Unclear`.

## Worked examples (official)

### 勞保局: 育嬰留職停薪 period split and pro-rating (小花)
- Source: https://www.bli.gov.tw/0102832.html
- Article: 勞保局常見問答「1. 育嬰留職停薪津貼的請領資格、給付標準及給付期間各如何？」(page 最後更新日期：2026-10-27); the same example appears on https://www.bli.gov.tw/0015727.html, https://www.bli.gov.tw/0100637.html and https://www.bli.gov.tw/0102835.html.

> 例：小花平均月投保薪資為36,300元，育嬰留停期間為115年2月5日至同年4月20日，每期區間及可領金額如下：
> (1) 第1期：2月5日至3月4日，可領29,040元。
> (2) 第2期：3月5日至4月4日，可領29,040元。
> (3) 第3期：4月5日至4月20日，計16日，按比例計算為16/30個月，可領15,488元。（29,040元×16/30個月）

### 小花 example — same text on the 給付標準及期間 page
- Source: https://www.bli.gov.tw/0015727.html
- Article: 勞保局「育嬰留職停薪津貼-給付標準及期間」

> 例：小花平均月投保薪資為36,300元，育嬰留停期間為115年2月5日至同年4月20日，每期區間及可領金額如下：

### 勞保局: one day of leave
- Source: https://www.bli.gov.tw/0102835.html
- Article: 勞保局常見問答「23. …按比例計算發給相關Q&A？」問1

> (2) 例：只申請1日育嬰津貼，可發給1/30個月，如平均月投保薪資為42,000元，則可請領1,120元（42000元×80%×1/30個月）。

Test cases these give (copied numbers only; arithmetic checked by hand: 36,300 × 0.8 = 29,040; 29,040 × 16 / 30 = 15,488; 42,000 × 0.8 / 30 = 1,120):
- 平均月投保薪資 36,300, full period (e.g. 2月5日–3月4日) → 29,040 (60% 津貼 + 20% 薪資補助).
- 平均月投保薪資 36,300, 16 days (4月5日–4月20日) → 15,488.
- 平均月投保薪資 42,000, 1 day → 1,120.
- These amounts are 80% (津貼 60% + 薪資補助 20%); no official example splits the 60% part alone.

### 勞保局 生育給付: no numeric example found
No fetched 勞保局 page (0004836, 0004844, 0004845, 0004846, 0020019, 0100393, 0102644–0102658, 0109618–0109642) gives a worked 生育給付 example with numbers. The only computation available is the non-normative calculator script (`mRound(intamount*2*intsalary)`, quoted above).

## Computation summary (derived, for the implementer)

"In force" for 就業保險法 = 111-01-12 text (LawOldVer.aspx); "amended" = 115-12-02 text, NOT in force. 勞工保險條例 / 施行細則 and 就業保險法施行細則 (114-12-02, in force since 115-01-01) have a single in-force text.

### (A) 勞保生育給付
- Who: in practice only the insured woman for 分娩 or 早產. 第31條 still lists 配偶 and 流產, but the 分娩費 part (which is the only part payable for 配偶 and 流產 under 第32條第1項第1款) stopped after 全民健康保險 (第76-1條); 勞保局 FAQ 4, FAQ 6 and 0004844 say spouse cases and 流產 are not payable.
- Insured-days condition: 分娩 — 參加保險滿二百八十日後 (第31條第1項第1款); 早產 — 滿一百八十一日後 (第31條第1項第2款). Days are cumulative over all 勞保 periods up to the birth (勞保局 FAQ 7, FAQ 8).
- 早產 = 妊娠週數20週以上(含140天)但未滿37週(不含259天); if weeks unknown, 體重超過500公克但未滿2,500公克 (勞保局 0004844, FAQ 6, citing 勞動部 105-03-11 函). Pregnancy loss under 20 weeks (不含140天) = not payable (FAQ 6).
- Birth within one year after leaving insurance, for a pregnancy that began while insured, still qualifies if the day condition is met (第20條第2項; 0004844 item 三).
- 平均月投保薪資: sum of the 月投保薪資 of the 6 months counting back from (and including) the month of the birth (退保後生產者 the month of 退保), divided by 6; if insured under 6 months, the average over the actual insured period (第19條第3項第2款; 施行細則第44條第2項第3款; 0004845). Same month with two 月投保薪資: use the highest, except where 第19條第2項 allows combining (施行細則第44條第3項).
- Daily unit = 平均月投保薪資 ÷ 30 (第19條第3項第2款).
- Amount payable today = 平均月投保薪資 × 60日 ÷ 30 = 平均月投保薪資 × 2 (第32條第1項第2款 「生育補助費六十日」 with 第19條第3項第2款; 0004845 「一次給與生育給付60日」; calculator `intamount*2*intsalary`).
- Multiple births: 「比例增給」 (第32條第1項第3款; 0004845). The calculator multiplies by the number of babies (1–8) — non-normative.
- Rounding: 元為單位，角以下四捨五入 (施行細則第55條).
- Cap: when combining insured salaries from two employers, not above the highest grade of the 投保薪資分級表 (第19條第2項). The calculator script rejects salaries above 45800 (non-normative; the 分級表 itself was not fetched).
- 勞工生育補助 (births on or after 115-01-01, nationality conditions in 要點第四點): 生育給付 + 補助 = 100,000 in total (要點第五點第一款); insured women who fail the day condition but give birth while insured and have no other scheme: 100,000 (第五點第二款); multiple births: 「本補助比例增給」 (第五點). Foreign nationals (not 外籍配偶) get only the 生育給付 (FAQ 19).
- Time limit: 5 years from 得請領之日 (第30條; already in birth.json `claim-labor-maternity`); 勞工生育補助: within 5 years from the day after the birth (要點第六點).
- Choose one (第32條第3項): a person who at the same time meets the conditions for 「相關社會保險生育給付或因軍公教身分請領國家給與之生育補助」 may claim only one (「僅得擇一請領」); the paragraph ends 「但農民健康保險者，不在此限」 (see Unclear #12). *Corrected 2026-12-11: this line previously read "Only one of 勞保 / 公保 / 軍公教 生育補助", which over-stated the article.*

### (B) 育嬰留職停薪津貼 — IN FORCE
- Conditions: 保險年資合計滿一年以上; 子女滿三歲前; 育嬰留職停薪 under 性別（平等）工作法 (第11條第1項第4款, in force; 勞保局 0015726).
- 平均月投保薪資: the law says 「育嬰留職停薪之當月起前六個月平均月投保薪資」 (第19-2條第1項); 勞保局 0100408 says 「育嬰留職停薪之當月起前6個月」 就業保險之月投保薪資合計額除以6, and under 6 months insured → average over actual period. Neither text says in so many words whether the month the leave starts is included (「含當月」 is stated only on 勞保局 page 0100393, for 生育給付). Two employers: highest per month, not combined (FAQ 18). *Corrected 2026-12-11: this line previously said "counting back from (and including) the month the leave starts", which no fetched 育嬰 source states.*
- Monthly 津貼 = 平均月投保薪資 × 60% (第19-2條第1項). Plus 薪資補助 = 平均月投保薪資 × 20% (育嬰留職停薪薪資補助要點 第五點), paid together → 80% per month in total (0015727; worked examples).
- Maximum: 「每一子女合計最長發給六個月」 (第19-2條第1項). The law does not say "per parent"; the per-parent reading comes from 勞保局 (FAQ 4 / 0015727, below). *Corrected 2026-12-11: this line previously said "6 months per child per insured parent (第19-2條第1項)", attributing the 勞保局 wording to the law.* Both parents insured: each 6 months for the same child, may be at the same time, total 12 months (勞保局 FAQ 4, 0015727 — stated by 勞保局 since 111-01-18; the in-force law text does not itself mention parents claiming at the same time).
- Two or more children at the same time: paid for one child only (第19-2條第2項); twins one after another, no overlap (FAQ 5).
- Period: from the first day of leave to the end; ends the day before early return to work (施行細則第19-2條第1項), the day before the child turns 3, or the day of leaving the job (0015727).
- Part month (施行細則 in force since 115-01-01): 30 days = 1 month, pro-rated (第19-2條第2項); i.e. amount for d days = monthly amount × d / 30 (worked examples). Transition: if the paid period started before 115-01-01 and continues after, a part month counts as a full month (第19-2條第4項; FAQ 23). The 20% 薪資補助 is pro-rated the same way (FAQ 23 問5).
- Months are counted 「按月於期初發給」 from the leave start date (e.g. 2月5日–3月4日 is one period) (worked example).
- Rounding: no rule found in 就業保險法 / 施行細則; calculator uses `Math.round` (non-normative). See Unclear.
- Time limit: 2 years from 得請領之日 (第24條; FAQ 3). Leave must first be arranged with the employer (FAQ 3).
- Not payable while receiving 勞工保險傷病給付, while working elsewhere, while receiving 職業訓練生活津貼, or while insured in 農保 (0015726, 0015727).

### (B') 育兒留職停薪津貼 — AMENDED 115-12-02, NOT YET IN FORCE
- Name changes to 育兒留職停薪津貼 (第10條、第11條、第19-2條, amended).
- Conditions: 保險年資合計滿六個月以上; 子女八歲以下; leave 「期間至該子女滿九歲止」 (第11條第1項第4款, amended).
- Rate unchanged at 60%; 6 months per child (第19-2條第1項, amended).
- New 第19-3條: up to 9 months 合併領取 when (1) both parents are 就業保險 insured and each has received 6 months, (2) one parent is 就業保險 insured and the other 公保/軍保 insured and both have received 6 months, or (3) one parent dead or cannot raise the child and the other has received 6 months. A 7th month spanning the effective date is pro-rated by days after it (第19-3條第2項).
- Whether the 20% 薪資補助 continues under the amendment: the 要點 refers to 「就業保險法第十一條第一項第四款及第十九條之二」 and 「育嬰留職停薪津貼」; no fetched page says. See Unclear.

## Unclear

1. **Effective date of the 就業保險法 115-12-02 amendment.** 「施行日期，由行政院定之」 / 「最後生效日期：未定」 (data cut-off 115-12-04). Until announced, use the in-force 111-01-12 rules (1 year insured, child under 3, no 第19-3條). The calculator must be re-checked when the date is announced.
2. **Meaning of 「最長發給九個月」 in amended 第19-3條.** Not stated whether 9 months is per parent (i.e. 3 more months each after 6) or a total; nor how case 三 (one parent) works. Also not stated how the 第2項 「第七個月」 transition applies.
3. **Date mismatch in amended 第19-3條第2項.** It refers to 「本法中華民國一百十五年十一月十三日修正之條文」, while the 修正公布 date shown is 115-12-02. Not explained on the page.
4. **Whether the 20% 育嬰留職停薪薪資補助 applies to the renamed 育兒留職停薪津貼** after the amendment, or to the extra months under 第19-3條: no fetched page says. 要點 was fetched from laws.mol.gov.tw (訂定 110-06-04, 法規資料截止日 115-11-30); 勞保局 0105470 links to it. The 要點 does not state its own effective date in the fetched text; 「110年7月1日起」 appears only on 勞保局 pages.
5. **Both parents at the same time.** The rule 「父母同為被保險人，可同時請領…合計最多可請領12個月」 is only on 勞保局 pages (FAQ 4, 0015727, 0100408); the in-force law text 第19-2條 does not mention it. The underlying legal change (111-01-12 沿革 entry 10 amended 第19-2條) was seen only as a 沿革 entry; the pre-111 text was not fetched.
6. **Averaging rule for 育嬰津貼.** 「合計額除以6」 for 就業保險 is only on the 勞保局 calculator page 0100408; the law refers 月投保薪資 to 勞工保險條例 (第40條), whose 施行細則第44條 gives the same rule for 勞保 cash benefits. Whether 施行細則第44條 applies to 就業保險 via 第40條 is not stated explicitly.
7. **Rounding of 育嬰津貼 and 薪資補助.** No rounding rule for the 津貼 in 就業保險法 or its 施行細則 (the only 「角以下四捨五入」 in 就業保險法施行細則 is in 第12-1條, about late-payment interest; not quoted above). Whether the 60% and 20% parts are rounded separately or together is not stated. Calculator: `Math.round` of 0.8 × salary × months (non-normative). Worked examples all come out to whole 元.
8. **勞保 生育給付 and 第19條第4項 (保險年資未滿一年 → 依實際加保月數按比例計算).** The paragraph applies to 「第二項保險給付標準之計算」; no fetched page says whether it reduces the 生育給付 for someone insured under one year (who can still meet 280/181 days only if insured ≥ 280/181 days). 勞保局 pages do not mention it. Do not apply it without confirmation.
9. **Multiple births and the 10萬 勞工生育補助.** 要點第五點 says 「本補助比例增給」 for 雙生以上; not stated whether the total becomes 100,000 × number of babies or (100,000 − 生育給付) × number, etc. No worked example found.
10. **Rounding of 生育給付** is 角以下四捨五入 (施行細則第55條); the calculator's `Math.round` matches this for positive numbers, but whether the multiple-birth amount is rounded per baby or once is not stated.
11. **Maximum / minimum 月投保薪資.** The 投保薪資分級表 was not fetched (not found by the law.moj search helper). The value 45800 appears only in the calculator script as 「依現行投保薪資分級表規定，月投保薪資最高為45800元」 — non-normative; do not hard-code.
12. **勞保 vs 農保 double claim.** 勞工保險條例第32條第3項 says the 擇一 rule does not apply to 農民健康保險 (「但農民健康保險者，不在此限」), while 農民健康保險條例第25條第2項 says the farmer insured person must choose one when also eligible for another social-insurance 生育給付. The fetched pages do not reconcile these; the calculator should not combine them.
13. **No official numeric worked example for 勞保生育給付** was found; test cases for (A) can only be derived from the formula (salary × 2), which is a derivation, not an official example.
14. **birth.json `parental-leave-allowance-step` summary** says 「就業保險法已於 115 年 11 月 13 日三讀修正」; the 115-11-13 date appears in the fetched law only inside amended 第19-3條第2項; the 修正公布 date is 115-12-02. The 三讀 date itself is not on any fetched page.
    - Resolved 2026-12-11: the 勞動部 PDF 「就業保險法修法 Q&A」 (dated 115.11.18; https://www.mol.gov.tw/media/pvoj102c/%E5%B0%B1%E6%A5%AD%E4%BF%9D%E9%9A%AA%E6%B3%95%E9%83%A8%E5%88%86%E6%A2%9D%E6%96%87%E4%BF%AE%E6%AD%A3%E6%96%B0%E5%88%B6q-a.pdf?mediaDL=true) states 「在 115 年 11 月 13 日經立法院三讀通過」 and 「預計於 116 年 1 月 1 日上路」. The law page (fetched the same day) still shows 「最後生效日期：未定」, so the summary now gives the 修正公布 date, the 未生效 status and the Q&A's 預計 date as 勞動部's expectation only.
15. **Age-3 cutoff and pro-rating together.** 0015727 says the payment ends the day before the child turns 3; how the last part-period is pro-rated in that case is not shown by a worked example (assume the 30-day rule of 施行細則第19-2條第2項, but unconfirmed).

## Verification

Method: a local verification script (not committed). For each `### ` section it reads the `- Source:` URL, maps it to the page downloaded on 2026-12-11 into a local scratch directory (HTML converted to text with the same HTML-to-text script; the three JavaScript files are compared raw), joins the lines of each blockquote (stripping the leading `> `), removes all whitespace from both the quote and the page text, and asserts the quote is a substring. It also asserts that the 勞工保險條例 (N0050001), 勞工保險條例施行細則 (N0050002) and 就業保險法施行細則 (N0050022) pages contain no 「生效狀態」 line, and that the N0050021 page does.

Result of the run on 2026-12-11: `TOTAL 121 PASS 121 FAIL 0` — 117 blockquotes across 69 sections plus the 4 生效狀態 status-line checks. Sources (41 files): law.moj.gov.tw N0050001 current text and 沿革, N0050002, N0050021 current text, 歷史法規 and 沿革, N0050022 current text, 歷史法規 and 沿革, S0070001, D0050084; laws.mol.gov.tw FL096621 (育嬰留職停薪薪資補助要點); bli.gov.tw pages 0004844, 0004845, 0004846, 0015726, 0015727, 0020019, 0020044, 0100393, 0100408, 0102644, 0102647, 0102655, 0102656, 0102657, 0102658, 0102814, 0102815, 0102816, 0102817, 0102826, 0102832, 0102835, 0105471, 0109619, 0109620, 0109642; bli.gov.tw `lb01.js`, `lb10.js`, `cal.js`.

The first run reported `FAIL 1` (勞保局 FAQ 9: the quote had an extra 「之」 in 「滿3歲之前1日」); the quote was corrected to the page text and the re-run passed.

Extra checks run on the same day:
- Quotes in sections marked "same wording in both versions" (就業保險法 第22-1、24、40條, taken from the current page) were also checked against the 歷史法規 (111-01-12) page text: 3 of 3 found.
- 勞工保險條例 第30條, 第31條第1項第1款, 第32條第1項第2款 and 第19條第3項第2款 were also found unchanged in the 勞工保險條例 歷史法規 page (修正日期 民國 110 年 04 月 28 日): 4 of 4 found.
- Negative control: changing one character in one quote (勞工保險條例第31條 八十四日 → 八十五日) made the script report `FAIL` for that quote (`TOTAL 121 PASS 120 FAIL 1`), so the check does detect altered text.

### Fix round 1 re-check (2026-12-11)
Method: the three pages below were downloaded again on 2026-12-11 into a new empty local directory (`curl -sL`), converted to text with the same HTML-to-text method (a local script, not committed, run with `python3 -I`), and each quote was checked to be a substring of the page text after removing all whitespace from both sides (a local verification script, not committed, run with `python3 -I`).
- 勞工生育補助要點 第一點 (bli.gov.tw 0109619): found. It names 勞動部 as the issuer (「勞動部（以下簡稱本部）…特訂定本要點」).
- 育嬰留職停薪薪資補助要點 第一點 (laws.mol.gov.tw FL096621): found. It names 勞動部 as the issuer.
- 0015727 「但請領期間子女滿3歲者，計至子女滿3歲之前1日止」 (already quoted above in the 0015727 section, page 最後更新日期 2026-10-27): still found on the re-fetched page. It is newer than FAQ 9 (0102817, 2023-06-17), which says 「發放至子女滿3歲前1日之當期止」.
- 勞工生育補助要點 第四點（二） and 第五點（二） (quoted above in the A2 section): still found on the re-fetched 0109619 page.
- Result: `TOTAL 5 FAIL 0`.
- English law titles: https://law.moj.gov.tw/ENG/LawClass/LawAll.aspx?pcode=D0050084 shows the title 「Farmer Health Insurance Act」. The English page for S0070001 (公教人員保險法) returned an empty body, and an English-site keyword search for 公教人員保險法 returned 「No Data」; no official English title was confirmed for it.

