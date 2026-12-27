# 景點文章工作流程（台北、台南、台中共用）

給新對話用：照這份做，一次一篇，不用開 sub agent。

## 現況（2026-12-24）
- 分支 `draft/2026-12-23-taichung-tc`，工作樹 `/home/chieh/work/projects/uw/tc`，從 `draft/2026-12-22-uptogo-topics`（PR #78）分出。
- 已寫 20 篇（都已 commit）。台中 10 篇：自然科學博物館、國美館、國家歌劇院、文學館、高美濕地、放送局、漫畫博物館、文化資產園區（五酒廠）、鰲峰山營區與清水寺遺址、省府廳（鰲峰與省府廳還沒有照片）。高雄 10 篇：科工館、美術館、打狗英國領事館、歷史博物館、佛光山佛陀紀念館、左營舊城與見城館、電影館、市立圖書館總館、旗津渡輪與海上巴士、美濃客家文物館（slug 見 `data/guides/`）。
- 已加旅遊目的地 `taichung`（台中景點）與 `kaohsiung`（高雄景點）在 `src/lib/guide-taxonomy.ts`（這個檔案不在 `ship.sh` 的 commit 範圍，要手動 commit）。
- 2026-12-24 已跑過完整 validate、test、build、smoke，全過。還沒 push、沒開 PR。khcc.gov.tw 底下的網站（紅毛港、皮影戲館）從這台機器連不上。台中與高雄可拆成兩個 PR。台中剩下的候選很薄（臺中公園湖心亭、積善樓、泰安車站、樂成宮、路思義教堂，只有 tchac 歷史建築小頁）。失敗過的：彩虹眷村（只有部落格）、大坑（JS 網站）。官網是 JS 渲染、抓不到內容的有：travel.taichung.gov.tw、ntmc.gov.tw、npac-weiwuying.org、trimt-nsa.gov.tw。
- Commons 搜尋常被限流（回空）：改用 `cm.py "Category 名"`（列出分類內的檔案，也可用搜尋詞當分類名試），或等 30 秒再試 `cs.py`。

## 工具包（已複製到不會被清掉的位置）
`/home/chieh/work/projects/uw/kit-tc/`（全部指令都在這個目錄下用絕對路徑執行）
- `BRIEF.md`：完整寫作規則（鐵則、格式、照片流程）。**先讀它。**（裡面寫「台南」處改成「台中」；region 用 `lib.REGION="台中"`。）
- `arts/tc1b.py`：範例批次檔，照它的寫法（`WEB[...]`、`article(...)`、`done("批次名")`）。
- `f.sh 代號 網址`：下載網頁轉純文字到 `law/代號.txt`（需先 `cd` 到 kit 目錄）。**只用 Read 或 python 切出需要的段落看，不要整頁印出來，選單文字很浪費 token。**
- `r.sh 批次名 slug…`：執行批次檔、產生中英文與圖表、跑驗證與測試。它會先清掉 data/ 裡未 commit 的檔案，所以每篇寫完馬上 ship。
- `ship.sh "訊息"`：validate + test 通過就 commit（含 data 與 public/img/attractions）。
- `cs.py "關鍵字"`、`dl.py "File:…jpg" 輸出路徑`：找並下載 Commons 照片（每次請求之間等幾秒，空結果多半是被限流，等 8 秒再試）。

## 每篇的流程
1. 找官方網站（開放時間、票價、交通、須知各一頁），用 `f.sh` 下載。代號要和批次檔裡 `WEB['代號']` 一致。
2. 只挑要引用的段落讀。每個數字、日期、規定都要有官方原文逐字引用；官網沒寫就寫「官網沒有寫」。
3. 複製 `arts/tc1b.py` 改寫。slug 以景點英文名開頭，不可與 `data/guides/` 重名；`related` 填 2 個既有 slug。
4. `./r.sh 批次名 <slug>`，要看到 `1 of 1 ok` 和 `530 passed`，中文字數 ≥ 1,000。
5. 常見錯誤：表格純數字格要寫成 `"120|120"`；流程圖標題要拆成中、英兩個字串；中文有的數字（含人名地名裡的 921 這種）英文也要有；英文不可有中文字。
6. `./ship.sh "訊息"`。
7. 照片：`cs.py` 找外觀照，只用 CC0／公有領域／CC BY／CC BY-SA；`dl.py` 下載到 `uw/tc/public/img/attractions/<名稱>.jpg`；用 Read 看圖確認是該景點；寫 `data/photos/<slug>.json`（寬高用實際檔案尺寸）；再 ship。找不到就不放。

## 開 PR 前
在 `/home/chieh/work/projects/uw/tc`（Node 22：`source ~/.nvm/nvm.sh && nvm use 22`）：
`npm run validate && npm test && npm run build && npm run smoke -- dist` 全過，再 push 分支並開 PR（描述結尾加 `🤖 Generated with [Claude Code](https://claude.com/claude-code)`，commit 結尾加 `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`）。**不要合併 PR。**

## 規則提醒
- 只用官方來源；不編造數字；不寫個人經驗、推薦、餐廳；不上網搜尋帶使用者或專案資訊。
- 使用者的 email 不外送。
- 合併順序：#77 → #78 → 台中 PR；AdSense 審核結果出來前不要合併，要等使用者說才合併。
- 其他縣市（新北、高雄…）同樣做法：在 taxonomy 加目的地，kit 內 `REGION` 改縣市名。
