# 景點文章工作流程（台北、台南、台中共用）

給新對話用：照這份做，一次一篇，不用開 sub agent。

## 現況（2026-12-24）
- 目前分支 `draft/2026-12-27-attractions-2`（PR #80，未合併），工作樹 `/home/chieh/work/projects/uw/tc`。台中與高雄 20 篇已在 #79 合併上線。
- #80 內容：高雄（駁二、高雄燈塔）、新北（十三行、鶯歌陶瓷、黃金博物館、福隆與舊草嶺隧道、三貂角/鼻頭角/南雅、草嶺古道與桃源谷）、嘉義故宮南院、基隆海科館、臺東史前館、屏東海生館、南投（玉山遊客中心、日月潭停車與遊客中心、日月潭交通）。共 15 篇，新增「新北景點」分類；其他縣市用 region「台灣景點」。
- 已加旅遊目的地 `taichung`（台中景點）與 `kaohsiung`（高雄景點）在 `src/lib/guide-taxonomy.ts`（這個檔案不在 `ship.sh` 的 commit 範圍，要手動 commit）。
- 目標：每個縣市至少 10 篇，依流量由高到低寫（新北→桃園→花蓮→宜蘭→屏東→南投→嘉義→新竹→苗栗→臺東→基隆）。目前台北 41、台南 20、高雄 12、台中 10、新北 8 以上。可用來源：東北角及宜蘭海岸風景區 necoast-nsa.gov.tw（Articles.aspx?a=編號&l=1，有地址、時間、公車）、日月潭 sunmoonlake.gov.tw、交通部觀光署 taiwan.net.tw（只有地址、電話與簡介，內容偏薄，不要單獨成篇）。2026-12-28 完整檢查（typecheck、validate、test 570、build 1,667 頁、smoke）全過。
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
