# Research notes: 失業給付 (unemployment benefit) calculator

- Purpose: verified source file for the later task that writes the 失業給付 calculator. Every rule below is copied verbatim from an official page fetched in this session. Nothing here may be "filled in" from memory; gaps are listed under `## Unclear`.
- Retrieval date: 2026-12-11 (all pages below were fetched on this date).
- Fetch method: `curl -sL` of each URL; HTML converted to text with a small Python script (tags stripped, HTML entities unescaped). Quotes were copied from that text. For the law.moj.gov.tw 歷史法規 page (`LawOldVer.aspx`) the site hard-wraps articles at a fixed width in the middle of sentences; quotes from that page join those wrapped lines with no added characters.
- Verification: every blockquote below was checked by script to be a substring of its source page's text after removing all whitespace from both sides (see `## Verification`).

## IMPORTANT: two versions of 就業保險法 exist right now

law.moj.gov.tw shows the 就業保險法 as amended 民國 115 年 12 月 02 日, but marks parts of it as **not yet in force**, with the effective date to be set by 行政院. Several articles a calculator depends on (第11、17、18、20、25條) differ between the version currently in force and the amended text. Both are quoted below, and each section says which version it is from.

### Law status (current page header)
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050021
- Article: page header (修正日期 / 生效狀態)

> 修正日期： 民國 115 年 12 月 02 日 生效狀態： ※本法規部分或全部條文尚未生效，最後生效日期：未定

> 一百十五年十二月二日修正之第 3～5、10～12、17、18、19-2、20、25、34 條條文；增訂第 9-1、19-3、32-1、38-1 條條文，施行日期，由行政院定之。

> 法規整編資料截止日：民國 115 年 12 月 04 日

### Law status (沿革 / amendment history)
- Source: https://law.moj.gov.tw/LawClass/LawHistory.aspx?pcode=N0050021
- Article: 沿革 entries 11 and 10

> 11. 中華民國一百十五年十二月二日總統華總一義字第 11500119071 號令修正公布第 3～5、10～12、17、18、19-2、20、25、34 條條文；增訂第 9-1、19-3、32-1、38-1 條條文；施行日期，由行政院定之

> 10. 中華民國一百十一年一月十二日總統華總一義字第 11100001921 號令修正公布第 19-2 條條文；施行日期，由行政院定之中華民國一百十一年一月十七日行政院院臺勞字第 1110001042 號令發布定自一百十一年一月十八日施行

### Previous (still-in-force) version: page header
- Source: https://law.moj.gov.tw/LawClass/LawOldVer.aspx?pcode=N0050021
- Article: page header of 歷史法規所有條文

> 歷史法規所有條文 法規名稱： 就業保險法 修正日期： 民國 111 年 01 月 12 日

Note: on this site this 111-01-12 text is the version that applies to the amended articles (第3～5、10～12、17、18、19-2、20、25、34條) until 行政院 sets the effective date of the 115-12-02 amendment. Articles not in that list (e.g. 第16條、第19-1條、第24條、第29條) read the same in both versions; compare the two quotes for 第16條 below.

## Eligibility (請領條件)

### Eligibility conditions — version in force (111-01-12 text)
- Source: https://law.moj.gov.tw/LawClass/LawOldVer.aspx?pcode=N0050021
- Article: 第11條 第1項 第1款

> 一、失業給付：被保險人於非自願離職辦理退保當日前三年內，保險年資合計滿一年以上，具有工作能力及繼續工作意願，向公立就業服務機構辦理求職登記，自求職登記之日起十四日內仍無法推介就業或安排職業訓練。

### Eligibility conditions — amended 115-12-02, NOT YET IN FORCE
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050021
- Article: 第11條 第1項 第1款

> 一、失業給付：被保險人於非自願離職辦理退保當日前三年內，保險年資合計滿一年以上，具有工作能力及繼續工作意願，向公立就業服務機構辦理求職登記，自求職登記之日起七日內仍無法推介就業或安排職業訓練。

### Fixed-term contract treated as involuntary; definition of 非自願離職 (same wording in both versions)
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050021
- Article: 第11條 第2項、第3項

> 被保險人因定期契約屆滿離職，逾一個月未能就業，且離職前一年內，契約期間合計滿六個月以上者，視為非自願離職，並準用前項之規定。

> 本法所稱非自願離職，指被保險人因投保單位關廠、遷廠、休業、解散、破產宣告離職；或因勞動基準法第十一條、第十三條但書、第十四條及第二十條規定各款情事之一離職。

### Who is insured — version in force (age range)
- Source: https://law.moj.gov.tw/LawClass/LawOldVer.aspx?pcode=N0050021
- Article: 第5條 第1項 (序文)

> 年滿十五歲以上，六十五歲以下之下列受僱勞工，應以其雇主或所屬機構為投保單位，參加本保險為被保險人：

### Who is insured — amended 115-12-02, NOT YET IN FORCE
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050021
- Article: 第5條 第1項 (序文)

> 年滿十五歲以上之下列受僱勞工，應以其雇主為投保單位，參加本保險為被保險人：

### Refusing referred work: when the benefit is still payable (same in both versions)
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050021
- Article: 第13條；第15條

> 申請人對公立就業服務機構推介之工作，有下列各款情事之一而不接受者，仍得請領失業給付：
> 一、工資低於其每月得請領之失業給付數額。
> 二、工作地點距離申請人日常居住處所三十公里以上。

> 被保險人有下列情形之一者，公立就業服務機構應拒絕受理失業給付之申請：
> 一、無第十三條規定情事之一不接受公立就業服務機構推介之工作。
> 二、無前條規定情事之一不接受公立就業服務機構之安排，參加就業諮詢或職業訓練。

### Official explanation of eligibility (勞保局)
- Source: https://www.bli.gov.tw/0015717.html
- Article: 勞保局「失業給付-請領資格」(page 最後更新日期：2026-08-25)

> 被保險人同時具備下列條件，得請領失業給付：
> 一、非自願離職。
> 二、離職退保當日前3年內，保險年資合計滿1年以上者。
> 三、具有工作能力及繼續工作意願。
> 四、向公立就業服務機構辦理求職登記，14日內仍無法推介就業或安排職業訓練。

> 最後更新日期：2026-08-25

### Official explanation of 非自願離職 (勞保局 FAQ 1)
- Source: https://www.bli.gov.tw/0102786.html
- Article: 勞保局常見問答「1. 何謂非自願離職？」

> 依職業災害勞工保護法第24條（現為勞工職業災害保險及保護法第85條）第2款、第3款或第4款終止勞動契約之情形。

## Benefit rate and 平均月投保薪資

### Rate and duration (same wording in both versions)
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050021
- Article: 第16條 第1項

> 失業給付按申請人離職辦理本保險退保之當月起前六個月平均月投保薪資百分之六十按月發給，最長發給六個月。但申請人離職辦理本保險退保時已年滿四十五歲或領有社政主管機關核發之身心障礙證明者，最長發給九個月。

### Rate and duration — check that the in-force text is identical
- Source: https://law.moj.gov.tw/LawClass/LawOldVer.aspx?pcode=N0050021
- Article: 第16條 第1項

> 失業給付按申請人離職辦理本保險退保之當月起前六個月平均月投保薪資百分之六十按月發給，最長發給六個月。但申請人離職辦理本保險退保時已年滿四十五歲或領有社政主管機關核發之身心障礙證明者，最長發給九個月。

### Dependants supplement (same in both versions)
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050021
- Article: 第19-1條 第1項、第2項

> 被保險人非自願離職退保後，於請領失業給付或職業訓練生活津貼期間，有受其扶養之眷屬者，每一人按申請人離職辦理本保險退保之當月起前六個月平均月投保薪資百分之十加給給付或津貼，最多計至百分之二十。

> 前項所稱受扶養眷屬，指受被保險人扶養之無工作收入之父母、配偶、未成年子女或身心障礙子女。

### Dependants supplement — 施行細則 limit
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050022
- Article: 就業保險法施行細則 第19-1條 (細則 修正日期：民國 114 年 12 月 02 日)

> 本法第十九條之一規定之受扶養眷屬於同一期間已請領本法給付或津貼，或已由其他被保險人申請加給給付或津貼者，不予加計。

### Meaning of 平均月投保薪資 (勞保局 calculator page)
- Source: https://www.bli.gov.tw/0100405.html
- Article: 勞保局「簡易試算 — 失業給付」相關規定 (page 最後更新日期：2026-09-23)

> 平均月投保薪資，按被保險人離職辦理就業保險退保之當月起往前推算最近6個月參加就業保險之月投保薪資合計額除以6計算。

> 失業給付每月按申請人平均月投保薪資60%發給，最長發給6個月。但申請人離職辦理退保時已年滿45歲或領有社政主管機關核發之身心障礙證明者，最長發給9個月。

> 試算結果僅供參考，實際領取金額仍以本局核定為準。

Note: neither 就業保險法 nor 就業保險法施行細則 (both fetched in full) contains a definition of how 平均月投保薪資 is averaged; the only explicit "合計額除以6" wording found is the 勞保局 page above. 就業保險法 第40條 refers 月投保薪資 to 勞工保險條例 (quoted next); 勞工保險條例 was not fetched.

### Insured salary: reference to 勞工保險條例
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050021
- Article: 第40條

> 本保險保險效力之開始及停止、月投保薪資、投保薪資調整、保險費負擔、保險費繳納、保險費寬限期與滯納金之徵收及處理、基金之運用與管理，除本法另有規定外，準用勞工保險條例及其相關規定辦理。

### Official explanation of rate and start day (勞保局)
- Source: https://www.bli.gov.tw/0005071.html
- Article: 勞保局「失業給付-給付標準及期間」(page 最後更新日期：2023-01-17)

> 失業給付每月按申請人離職辦理本保險退保之當月起前6個月平均月投保薪資60%發給，自申請人向公立就業服務機構辦理求職登記之第15日起算。

> 被保險人非自願離職退保後，於請領失業給付期間，有受其扶養之眷屬者，每1人按申請人離職辦理本保險退保之當月起前6個月平均月投保薪資10%加給給付，最多計至20%。

### Official explanation (勞動部)
- Source: https://www.mol.gov.tw/1607/28162/28472/28480/28482/29195/post
- Article: 勞動部「失業給付」(page 更新日期:2022-01-18)

> 失業給付每月按申請人離職辦理退保之當月起前6個月平均月投保薪資60％計算發給。

> 勞工於領取失業給付期間，如有扶養無工作收入之父母、配偶、未成年子女或身心障礙子女，每一人按申請人離職辦理本保險退保之當月起前6個月平均月投保薪資10％加給給付，最多計至20％。

## Maximum duration and its variations

### Extension, re-claims, halving, restart of insured period (same in both versions)
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050021
- Article: 第16條 第2項至第6項

> 中央主管機關於經濟不景氣致大量失業或其他緊急情事時，於審酌失業率及其他情形後，得延長前項之給付期間最長至九個月，必要時得再延長之，但最長不得超過十二個月。但延長給付期間不適用第十三條及第十八條之規定。

> 前項延長失業給付期間之認定標準、請領對象、請領條件、實施期間、延長時間及其他相關事項之辦法，由中央主管機關擬訂，報請行政院核定之。

> 受領失業給付未滿前三項給付期間再參加本保險後非自願離職者，得依規定申領失業給付。但合併原已領取之失業給付月數及依第十八條規定領取之提早就業獎助津貼，以發給前三項所定給付期間為限。

> 依前四項規定領滿給付期間者，自領滿之日起二年內再次請領失業給付，其失業給付以發給原給付期間之二分之一為限。

> 依前五項規定領滿失業給付之給付期間者，本保險年資應重行起算。

### Training period counts toward the same duration
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050021
- Article: 第28條

> 職業訓練期滿未能推介就業者，職業訓練單位應轉請公立就業服務機構完成失業認定；其未領取或尚未領滿失業給付者，並應轉請保險人核發失業給付，合併原已領取之失業給付，仍以第十六條規定之給付期間為限。

### 就業保險延長失業給付實施辦法 (extension rules)
- Source: https://www.bli.gov.tw/0100631.html
- Article: 就業保險延長失業給付實施辦法 第2條、第3條第1項、第5條第2項 (as reproduced on the 勞保局 page)

> 中華民國99年9月10日行政院勞工委員會勞保1字第0990081813號令訂定發布全文 7 條；並自發布日施行

> 中央主管機關於失業狀況符合下列情形時，得公告延長失業給付，最長發給九個月：
> 一、每月領取失業給付人數占每月領取失業給付人數加計每月底被保險人人數之比率，連續四個月達百分之三點三以上。
> 二、中央主計機關發布之失業率連續四個月未降低。
> 前項所定失業狀況加重達下列情形時，得再公告延長失業給付，合計最長發給十二個月：

> 中央主管機關依前條規定公告延長失業給付時，其實施期間為六個月。

> 申請人離職辦理就業保險退保時，已年滿四十五歲或領有社政主管機關核發之身心障礙證明者，保險人應先依本法第十六條第一項規定發給失業給付最長九個月，不適用第二條第一項及第三條規定。但於公告實施第二條第二項延長失業給付時，合計最長發給十二個月。

### Official FAQ on duration (勞保局 FAQ 10)
- Source: https://www.bli.gov.tw/0102795.html
- Article: 勞保局常見問答「10. 就業保險法修法施行後，哪些人可以請領最長至9個月的失業給付？」

> 就業保險被保險人非自願離職退保時已年滿45歲或領有社政主管機關核發之身心障礙證明者，即可請領最長至9個月的失業給付（身心障礙者，應檢附社政主管機關核發之身心障礙證明）。

## Waiting period / start day (等待期)

### Start day — version in force (111-01-12 text)
- Source: https://law.moj.gov.tw/LawClass/LawOldVer.aspx?pcode=N0050021
- Article: 第20條 第1項

> 失業給付自向公立就業服務機構辦理求職登記之第十五日起算。

### Start day — amended 115-12-02, NOT YET IN FORCE
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050021
- Article: 第20條 第1項

> 失業給付自向公立就業服務機構辦理求職登記之第八日起算。

### Referral window and 失業認定 — version in force (111-01-12 text)
- Source: https://law.moj.gov.tw/LawClass/LawOldVer.aspx?pcode=N0050021
- Article: 第25條 第2項

> 公立就業服務機構受理求職登記後，應辦理就業諮詢，並自求職登記之日起十四日內推介就業或安排職業訓練。未能於該十四日內推介就業或安排職業訓練時，公立就業服務機構應於翌日完成失業認定，並轉請保險人核發失業給付。

### Referral window and 失業認定 — amended 115-12-02, NOT YET IN FORCE
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050021
- Article: 第25條 第2項

> 公立就業服務機構受理求職登記後，應辦理就業諮詢，並自求職登記之日起七日內推介就業或安排職業訓練。未能於該七日內推介就業或安排職業訓練時，公立就業服務機構應於翌日完成失業認定，並轉請保險人核發失業給付。

## Application time limits

### First application within 2 years of 離職退保 (same wording in both versions)
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050021
- Article: 第25條 第1項

> 被保險人於離職退保後二年內，應檢附離職或定期契約證明文件及國民身分證或其他足資證明身分之證件，親自向公立就業服務機構辦理求職登記、申請失業認定及接受就業諮詢，並填寫失業認定、失業給付申請書及給付收據。

### Quote already used on this site (data/plans/laid-off.json)
- Source: https://www.mol.gov.tw/1607/28162/28472/28480/28482/29195/post
- Article: 勞動部「失業給付」3.失業給付的請求權

> 初次申請失業給付者，應於離職退保後2年內提出。

> 繼續請領失業給付者，應於前次領取失業給付期間末日之翌日起2年內辦理失業再認定。

### Monthly re-certification and job-search records (same in both versions)
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050021
- Article: 第29條 第1項、第2項；第30條

> 繼續請領失業給付者，應於前次領取失業給付期間末日之翌日起二年內，每個月親自前往公立就業服務機構申請失業再認定。但因傷病診療期間無法親自辦理者，得提出醫療機構出具之相關證明文件，以書面陳述理由委託他人辦理之。

> 未經公立就業服務機構為失業再認定者，應停止發給失業給付。

> 領取失業給付者，應於辦理失業再認定時，至少提供二次以上之求職紀錄，始得繼續請領。未檢附求職紀錄者，應於七日內補正；屆期未補正者，停止發給失業給付。

### Limitation period for claims (same in both versions)
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050021
- Article: 第24條

> 領取保險給付之請求權，自得請領之日起，因二年間不行使而消滅。

## Overlap with income, other benefits and re-employment

### Income while unemployed; overlapping allowances — version in force (111-01-12 text)
- Source: https://law.moj.gov.tw/LawClass/LawOldVer.aspx?pcode=N0050021
- Article: 第17條 第1項、第2項

> 被保險人於失業期間另有工作，其每月工作收入超過基本工資者，不得請領失業給付；其每月工作收入未超過基本工資者，其該月工作收入加上失業給付之總額，超過其平均月投保薪資百分之八十部分，應自失業給付中扣除。但總額低於基本工資者，不予扣除。

> 領取勞工保險傷病給付、職業訓練生活津貼、臨時工作津貼、創業貸款利息補貼或其他促進就業相關津貼者，領取相關津貼期間，不得同時請領失業給付。

### Income while unemployed; overlapping allowances — amended 115-12-02, NOT YET IN FORCE
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050021
- Article: 第17條 第1項、第2項

> 被保險人於失業期間另有工作，其每月工作收入達最低工資以上者，不得請領失業給付；其每月工作收入未達最低工資者，其該月工作收入加上失業給付之總額，超過其平均月投保薪資百分之八十部分，應自失業給付中扣除。但總額低於最低工資者，不予扣除。

> 領取勞工保險傷病給付、勞工職業災害保險傷病給付、職業訓練生活津貼、臨時工作津貼、創業貸款利息補貼或其他促進就業相關津貼者，領取相關津貼期間，不得同時請領失業給付。

### 施行細則 on 傷病給付 in 第17條第2項
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050022
- Article: 就業保險法施行細則 第18-1條

> 本法第十七條第二項所定勞工保險傷病給付，為勞工保險條例及勞工職業災害保險及保護法之傷病給付。

### Duty to report other income and re-employment (same in both versions)
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050021
- Article: 第31條；第32條

> 失業期間或受領失業給付期間另有其他工作收入者，應於申請失業認定或辦理失業再認定時，告知公立就業服務機構。

> 領取失業給付者，應自再就業之日起三日內，通知公立就業服務機構。

### Early re-employment allowance (提早就業獎助津貼) — version in force (111-01-12 text)
- Source: https://law.moj.gov.tw/LawClass/LawOldVer.aspx?pcode=N0050021
- Article: 第18條

> 符合失業給付請領條件，於失業給付請領期限屆滿前受僱工作，並依規定參加本保險為被保險人滿三個月以上者，得向保險人申請，按其尚未請領之失業給付金額之百分之五十，一次發給提早就業獎助津貼。

### Early re-employment allowance — amended 115-12-02, NOT YET IN FORCE
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050021
- Article: 第18條

> 符合失業給付請領條件，於失業給付請領期間屆滿前受僱工作，並依規定參加本保險為被保險人滿三個月以上者，得向保險人申請，按其尚未請領之失業給付金額之百分之六十，一次發給提早就業獎助津貼。

### 施行細則 on 提早就業獎助津貼
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050022
- Article: 就業保險法施行細則 第14-1條；第14-2條

> 依本法第十一條第二項規定，準用本法第十一條第一項第二款得請領提早就業獎助津貼之被保險人，不包括於失業給付請領期間屆滿前，再受僱於原投保單位參加本保險者。

> 本法第十一條第一項第二款所定參加本保險三個月以上，不計入領取失業給付期間參加本保險之年資。

### Labour dispute over the reason for leaving (same in both versions)
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050021
- Article: 第23條

> 申請人與原雇主間因離職事由發生勞資爭議者，仍得請領失業給付。

> 前項爭議結果，確定申請人不符失業給付請領規定時，應於確定之日起十五日內，將已領之失業給付返還。屆期未返還者，依法移送強制執行。

### Official explanation of income deduction (勞保局)
- Source: https://www.bli.gov.tw/0005071.html
- Article: 勞保局「失業給付-給付標準及期間」三、給付金額之扣除

> 申請人於受領失業給付期間另有工作者，其每月工作收入未超過基本工資者，其該月工作收入加上失業給付之總額，超過其平均月投保薪資 80 % 部分，應自失業給付中扣除。但總額低於基本工資者，不予扣除。

## Minimum / maximum amount
No article of 就業保險法 (either version) or 就業保險法施行細則 states a minimum or maximum 失業給付 amount in 元. See `## Unclear`.

## Procedure (official)

### Application documents and steps (勞保局)
- Source: https://www.bli.gov.tw/0005072.html
- Article: 勞保局「失業給付-請領手續」(page 最後更新日期：2025-12-31)

> 一、符合失業給付請領條件之申請人，應於離職退保後2年內，檢附下列文件，親自向公立就業服務機構辦理求職登記，申請失業認定及接受就業諮詢。

> 四、公立就業服務機構於申請之日起14日內無法推介就業或安排職業訓練時，公立就業服務機構應於翌日完成失業認定，並轉請保險人（即勞保局）核發失業給付。繼續請領失業給付者，應於前次領取失業給付期間末日之翌日起2年內，每個月親自前往公立就業服務機構申請失業再認定。

### Payment timing (勞保局)
- Source: https://www.bli.gov.tw/0020041.html
- Article: 勞保局「失業給付-給付之核發」(page 最後更新日期：2023-12-20)

> 經公立就業服務機構完成失業（再）認定傳送本局，本局於翌日受理，經審核手續完備符合請領資格者，於10個工作日內核付，並於核付後約3至5個工作日匯入申請人指定本人名義之國內金融機構帳戶。

### Payment deadline in the law (same in both versions)
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050021
- Article: 第22-1條

> 依本法發給之保險給付，經保險人核定後，應在十五日內給付之。如逾期給付可歸責於保險人者，其逾期部分應加給利息。

### Documents required (施行細則)
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050022
- Article: 就業保險法施行細則 第13條 (序文 and 第5款、第6款)

> 被保險人依本法第十一條第一項第一款規定請領失業給付者，應備具下列書件：

> 五、身心障礙者，另檢附社政主管機關核發之身心障礙證明。

> 六、有扶養眷屬者，另檢附下列證明文件：

### Job-search record content (施行細則)
- Source: https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=N0050022
- Article: 就業保險法施行細則 第23條 第2項

> 前項求職紀錄應為被保險人辦理失業再認定申請日前三十日內之求職資料。

## Worked examples (official)

### 勞保局 FAQ 11: dependants supplement
- Source: https://www.bli.gov.tw/0102796.html
- Article: 勞保局常見問答「11. 失業勞工要符合什麼條件才能申請眷屬加給給付或津貼？可加給多少？」(page 最後更新日期：2023-11-30)

> 例如：張先生平均月投保薪資為30,000元，扶養2名眷屬，他原請領失業給付18,000元（30,000×60%），現可加給20％，加給6,000元(30,000×10%×2)；所以合計失業給付及加給眷屬給付共可領取24,000元（也就是平均月投保薪資的80％）。

Test cases this gives (copied numbers only): average insured salary 30,000, 0 dependants -> 18,000; 2 dependants -> 24,000 (18,000 + 6,000).

### 勞保局 online calculator logic (non-normative, for cross-checking only)
- Source: https://www.bli.gov.tw/common/cal/lb07.js (script loaded by https://www.bli.gov.tw/0100405.html)
- Article: none (JavaScript of the official 失業給付 calculator; not a legal text)

> if(intRaise==1){floatmult=0.7;}
> else if(intRaise==2){floatmult=0.8;}
> else {floatmult=0.6;}
> $("#txbMoney").val(mRound(intsalary*floatmult));

### 勞保局 calculator rounding helper (non-normative)
- Source: https://www.bli.gov.tw/common/cal/cal.js
- Article: none (JavaScript)

> if(mRound>0 && mRound<1){mRound=1;}
> else
> {
> mRound=Math.round(mRound);
> }

No other official worked example (e.g. for the 第17條 income deduction) was found on the fetched pages.

## Computation summary (derived, for the implementer)

All items are derived from the quotes above. "In force" = 111-01-12 text from LawOldVer.aspx; "amended" = 115-12-02 text, not yet in force.

- Eligibility: 非自願離職 (第11條第1項第1款, 第3項); insured period 合計滿一年以上 within 退保當日前三年內 (第11條第1項第1款); fixed-term contract counts as involuntary if 逾一個月未能就業 and contracts in the year before leaving 合計滿六個月以上 (第11條第2項).
- Average insured salary (平均月投保薪資): sum of the 月投保薪資 of the 6 months counting back from (and including) the month of 退保, divided by 6 (勞保局 0100405 page; the law only says 「退保之當月起前六個月平均月投保薪資」, 第16條第1項).
- Monthly benefit = 平均月投保薪資 × 60% (第16條第1項).
- Dependants supplement: + 平均月投保薪資 × 10% per eligible dependant, capped at 20% (第19-1條第1項), i.e. at most 2 dependants count; dependants = 無工作收入之父母、配偶、未成年子女或身心障礙子女 (第19-1條第2項); not added if the dependant already receives a benefit for the same period or is already claimed by another insured person (施行細則第19-1條). Worked example: 30,000 → 18,000 / 24,000 (勞保局 FAQ 11).
- Maximum duration: 6 months; 9 months if at 退保 the applicant 已年滿四十五歲 or holds a 身心障礙證明 (第16條第1項). Possible government extension to 9, then at most 12 months (第16條第2項; 延長辦法第2條、第5條第2項) — only when publicly announced.
- Re-claim after re-employment without exhausting the period: combined months (plus 提早就業獎助津貼) capped at the period above (第16條第4項).
- Re-claim within 2 years of exhausting the full period: at most half of the original period (第16條第5項); after exhausting the period, the insured period restarts (第16條第6項).
- Start day: in force — 求職登記之第十五日 (第20條第1項, in force); amended — 第八日 (not yet in force).
- Application deadline: within 2 years after 離職退保 (第25條第1項); continuing claims: monthly 再認定 within 2 years from the day after the previous paid period ends (第29條第1項).
- Income while unemployed (in force, 第17條第1項): monthly work income above 基本工資 → no benefit; otherwise the part of (income + benefit) above 80% of 平均月投保薪資 is deducted, but no deduction when the total is below 基本工資. Amended text replaces 基本工資 with 最低工資 and 「超過/未超過」 with 「達…以上/未達」 (not yet in force). The amount of 基本工資/最低工資 is not in any fetched page.
- Cannot be received in the same period as the allowances listed in 第17條第2項.
- 提早就業獎助津貼: in force 50% of unpaid benefit (第18條, in force); amended 60% (not yet in force).
- Rounding: not stated in the law or 施行細則; 勞保局 calculator uses `Math.round` (and 1 for 0<x<1) — non-normative.

## Unclear

1. **Effective date of the 115-12-02 amendment.** The page says 「施行日期，由行政院定之」 and 「最後生效日期：未定」 (data cut-off 民國 115 年 12 月 04 日). Until 行政院 announces a date, the in-force text for 第11、17、18、20、25條 is the 111-01-12 version. The calculator must either use the in-force values (14 日 / 第十五日 / 基本工資 / 50%) or show both, and must be re-checked when the date is announced. Not stated anywhere fetched: whether the new start day applies by date of 退保, 求職登記 or payment month.
2. **Date mismatch in the amended text.** Amended 第19-3條第2項 refers to 「本法中華民國一百十五年十一月十三日修正之條文」, while the 修正日期/公布 date shown is 115-12-02. Which date the law means is not explained on the page (not relevant to 失業給付 amounts, but recorded).
3. **Definition of 平均月投保薪資.** Only the 勞保局 calculator page gives 「合計額除以6」. Not found in 就業保險法 or its 施行細則; 第40條 refers to 勞工保險條例, which was not fetched. Not stated: how months without insurance within the 6 months, or several employers in the same month (第5條 allows only one 就業保險), are treated.
4. **Rounding** of the monthly benefit, the supplement and the 第17條 deduction: not stated in the law or 施行細則. Only the non-normative calculator JS (`Math.round`) exists.
5. **Minimum/maximum amount in 元.** Not stated. It depends in practice on the 投保薪資分級表 (amended 第9-1條第3項, not yet in force; 第40條 in force refers to 勞工保險條例). The table was not fetched; do not hard-code bounds.
6. **基本工資 / 最低工資 amount** needed for the 第17條 rule: not in any fetched page. Which term applies at a given date follows item 1.
7. **Partial months.** 施行細則 has 30-day proration rules only for 職業訓練生活津貼 (第19條) and 育嬰留職停薪津貼 (第19-2條); no proration rule for 失業給付 was found.
8. **Age 45 test.** The law says 「離職辦理本保險退保時已年滿四十五歲」; how age is counted (birthday on/before the 退保 date) is not spelled out.
9. **Extended benefit currently announced?** 延長辦法 allows extension only by 公告; no fetched page says whether an extension is in effect now. Assume none unless an announcement is found.
10. **Extra 非自願離職 ground.** 勞保局 FAQ 1 lists termination under 職業災害勞工保護法第24條（現為勞工職業災害保險及保護法第85條） as 非自願離職; this ground is not in 就業保險法第11條第3項 text. Its legal basis was not fetched.
11. **Insured age range.** In-force 第5條 says 「年滿十五歲以上，六十五歲以下」; amended 第5條 drops the 65 upper limit (not yet in force). Effect on people over 65 who claim before/after the effective date is not stated.
12. **Official pages lag the amendment.** The 勞動部 page (更新日期 2022-01-18) states 14日 and the 60% rate; 第15日 and 基本工資 appear on the 勞保局 page 0005071 (quoted above), not on the 勞動部 page; 勞保局 pages 0015717 and 0005072 state 14日. These pages match the in-force text but will be outdated once the amendment takes effect. (Corrected 2026-12-11: an earlier wording attributed 第15日 / 基本工資 to the 勞動部 page as well.)

## Verification

Method: script `/tmp/claude-1000/s/683543053449/scratchpad/scripts/verify_quotes.py` (outside the repo). For each `### ` section it reads the `- Source:` URL, maps it to the page downloaded on 2026-12-11 (converted to text with the same HTML-to-text script; the two JavaScript files are compared raw), joins the lines of each blockquote (stripping the leading `> `), removes all whitespace from both the quote and the page text, and asserts the quote is a substring. Result recorded below.

Result of the run on 2026-12-11: `TOTAL 77 PASS 77 FAIL 0` (77 blockquotes across 48 sections, sources: law.moj.gov.tw N0050021 current text, N0050021 歷史法規, N0050021 沿革, N0050022; mol.gov.tw 失業給付 page; bli.gov.tw pages 0015717, 0005071, 0005072, 0020041, 0100405, 0100631, 0102786, 0102795, 0102796; bli.gov.tw `lb07.js` and `cal.js`).

Extra checks run on the same day:
- Every quote in a section marked "same wording in both versions" (taken from the current page) was also checked against the 歷史法規 (111-01-12) page text: 23 of 23 found, so those articles did not change.
- Negative control: changing one character in one quote (第十五日 → 第十四日) made the script report `FAIL` for that quote (`TOTAL 77 PASS 76 FAIL 1`), so the check does detect altered text.
