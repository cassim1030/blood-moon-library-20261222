# BLOOD-MOON LIBRARY 血月圖書館

[![make.fun](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/c/best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/cassim1030/blood-moon-library-20261222/rank.svg)](https://make.fun/c/best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/cassim1030/blood-moon-library-20261222/reward.svg)](https://make.fun/c/best-escape-room-game-20261221-1600)

**Break three seals before dawn, or become a specimen on the shelf.**
A gothic painterly point-and-click escape room: the little shark librarian
is locked inside a clocktower library under a blood moon. Search the
library, trade with the crow in the clocktower, align the stars in the
observatory — every clue hides in the scene, and no puzzle panel prints
its answer.

Brief mapping: **one room fills the single frame at a time** (library,
clocktower and observatory in turn, ◀ ▶ in the bottom corners);
**three locks** to break (sealed door, observatory gate, final seal);
**clues hidden in plain sight** (carpet manuscript, librarian's log,
star-chart edge, telescope view); **dials and keypads** (book-sequence
keypad, clock-hand dial, star-alignment keypad, six-symbol seal dial);
and an **inventory** bar of everything you have found, where items
combine. The cover screenshot shows the library frame with its lock,
plain-sight clue and inventory. The game is static files under `game/`
with no network request at runtime — it plays fully offline.

試玩 Play: https://cassim1030.github.io/blood-moon-library-20261222/game/

比賽 Bounty: https://make.fun/bounty/best-escape-room-game-20261221-1600

## 玩法 / How to Play

- 點場景中發光的熱點探索（滑鼠／觸控皆可）；青色光點藏著血月碎頁。
  Tap glowing hotspots to explore; teal glints hide blood-moon fragments.
- 道具進下方物品欄：先選道具，再點場景使用；選道具後點另一道具可組合
  （黃銅鑰匙＋油壺），組合完成自動選取。再點一次已選的星圖頁可查看刻字。
  Select an item, then tap a target; tap another item to combine
  (brass key + oil). Combinations auto-select. Tap a selected star chart
  again to read its inscription.
- 三房連鎖：書架顏色順序（地毯手稿）→ 鐘樓齒輪、指針（館長日誌）、
  烏鴉交易、敲鐘、天文台門 → 星圖對位（星圖頁邊緣）、望遠鏡符號、最終封印。
  Three chained rooms: book colors (manuscript) → gears, clock hands
  (the log), crow trade, bell, observatory gate → star alignment
  (chart edge), telescope symbols, final seal.
- 錯序立即回饋並重置；提示 💡／睡貓有 15 秒冷卻。
  Wrong sequences reset at once with feedback; hints cool down for 15s.
- 計時星級（3 星：7 分鐘內且提示 ≤2 次）、最佳紀錄、每局謎題隨機
  （`?seed=數字` 指定、`?lang=en` 英文版）；集滿三張碎頁有睡貓結局，
  暫停選單可回顧碎頁。
  Timed star rating (3 stars: under 7:00, ≤2 hints), best record,
  reshuffled puzzles each run (`?seed=` / `?lang=en`); collect all three
  fragments for the cat ending and re-read them from the pause menu.
- 按鍵 Keys: P/Esc 暫停 pause · M 靜音 mute · H 提示 hint · ←/→ 切房 rooms.
  切後台或失焦自動暫停。Backgrounding or losing focus auto-pauses.
- 手機：橫式一屏免捲動、直式提示可見、熱點至少 44px；對話框自動收成
  底條（點 ▾ 立即收起、點底條重看），不擋必點熱點；切房 ◀ ▶ 在下角，
  不擋藥水架碎頁。
  Mobile: landscape fits one screen, portrait keeps the selection hint
  visible, hotspots are at least 44px; dialogue auto-collapses to a
  bottom strip (▾ dismisses, tap the strip to re-read) so it never
  covers must-click hotspots, and the ◀ ▶ room nav sits in the bottom
  corners, clear of the potion-shelf fragment.

## 實測 / Measured

- Validator：200/200 seeds 可解、零死局（BFS 依賴圖）。
  200/200 seeds solvable, zero dead-end states (BFS over the dependency graph).
- Headless Chromium 全通關（標題→三房→ESCAPED，碎頁 3/3 睡貓結局），
  零 page/console error。
  Headless Chromium full playthrough, all 3 fragments, zero errors.
- Mobile 模擬視口：844×390 橫式物品欄一屏可見免捲動；
  390×844 直式選取提示可見、最小熱點 44px、黃銅鑰匙中心可點；
  對話框收起後直／橫／桌機必點熱點中心命中實測，含直式第 3 房
  藥水架中心點按取得碎頁③。
  Emulated viewports only — real-device touch feel not measured.
  Dialogue-collapse centre-hit checks pass on desktop, landscape and
  portrait, including the portrait potion-shelf tap for fragment 3.
- 離線掃描：`game/` 無 runtime 外部請求（唯一 http 字串是 data URI
  favicon 內的 SVG xmlns 命名空間識別字，不會被抓取）。
  Offline scan: no runtime external request in `game/` (the only http
  string is the SVG xmlns namespace identifier in a data-URI favicon).
- BGM/SFX 為程序 WebAudio（四和弦 pad＋事件音效），聽感未實測。
  Procedural WebAudio BGM/SFX; subjective listening not measured.

## 執行 / Run

靜態檔案，無建置步驟：`node serve.ts` 後開 http://127.0.0.1:8137/
（或任何靜態伺服器指向 `game/`）。`main.ts` 為 make.fun 交件入口，
把 `game/` 與 `screenshots/` 複製到 `/output` 並寫 `dossier.json`。

Static files, no build step: `node serve.ts`, then open
http://127.0.0.1:8137/ (or point any static server at `game/`).
`main.ts` is the make.fun hand-in entrypoint.
