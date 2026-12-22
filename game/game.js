'use strict';
/* Blood-Moon Library — a gothic painterly escape room.
   Brief mapping: one room fills the single frame at a time (library,
   clocktower, observatory in turn); three locks to break (the sealed door,
   the observatory gate, the final seal); every clue hides in plain sight
   in the scene (carpet manuscript, librarian's log, star-chart edge,
   telescope) and no puzzle panel prints its answer; dials and keypads do
   the locking work (book-sequence keypad, clock-hand dial, star-alignment
   keypad, six-symbol seal dial); found items collect in the inventory bar
   below the frame and combine there. Palette V2-01 as a set: HERO #EAE4D3,
   MOON #9B1D20, MID #2B2133, GROUND #0D0B12, ACCENT #FFB703. Pure DOM,
   procedural WebAudio, no assets beyond the three room paintings and no
   network request of any kind, so the game plays offline from game/. */
const el = id => document.getElementById(id);
const query = new URLSearchParams(location.search);
const seed = (parseInt(query.get('seed') || '', 10) ||
  Math.floor(Math.random() * 1e9)) >>> 0;

/* Deterministic per-run puzzles: same seed, same locks. */
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(seed);
function shuffled(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const BOOK_COLORS = ['red', 'gold', 'violet', 'teal'];
const BOOK_HEX = { red: '#9B1D20', gold: '#b8860b', violet: '#5b3a8e', teal: '#1f6f6b' };
const BOOK_MARK = { red: '🌹', gold: '⭐', violet: '🌙', teal: '🦉' };
const BOOK_NAME_ZH = { red: '紅', gold: '金', violet: '紫', teal: '青' };
const SEAL_SYMBOLS = ['🌙', '⭐', '🗝️', '🔔', '🦉', '🌹'];
const LOCK = {
  bookOrder: shuffled(BOOK_COLORS),
  clockHour: 1 + Math.floor(rand() * 12),
  starOrder: shuffled([0, 1, 2, 3, 4]),
  seal: [0, 1, 2].map(() => SEAL_SYMBOLS[Math.floor(rand() * SEAL_SYMBOLS.length)]),
};

let lang = query.get('lang') === 'en' ? 'en' : 'zh';
const TEXT = {
  zh: {
    start: '🕯️ 開始逃脫', how: '📖 操作說明', howTitle: '操作說明',
    pause: '暫停', resume: '▶ 繼續', restart: '↻ 重新開始', toTitle: '⌂ 回標題',
    again: '↻ 再玩一次（新謎題）',
    story: '午夜，血月升起，鐘樓圖書館的大門被三道封印鎖死。' +
      '小鯊魚管理員必須在天亮前解開圖書館、鐘樓與天文台的機關——' +
      '否則將成為書架上的標本。',
    rooms: ['① 圖書館', '② 鐘樓機房', '③ 天文台'],
    inv: '物品欄', invEmpty: '（空）點亮處探索，拾取道具',
    selected: n => `已選「${n}」：點場景使用，或點另一道具組合`,
    best: (t, s) => `最佳紀錄 ${t} · ${'★'.repeat(s)}`,
    credit: '三道封印 · 天亮前逃出',
    rotate: '📱 建議橫向遊玩 · Landscape recommended',
    howBody: '<p><b>探索</b>：點場景中發光的熱點（PC 滑鼠／手機觸控皆可），' +
      '青色光點藏著血月碎頁。</p>' +
      '<p><b>道具</b>：拾取後進入下方物品欄；先點選道具，再點場景目標使用。' +
      '點選道具後再點另一道具可嘗試<b>組合</b>；再點一次已選的星圖頁可查看刻字。</p>' +
      '<p><b>謎題</b>：三間房連鎖——書架順序、鐘樓齒輪與指針、天文台星圖與封印符號。' +
      '線索都藏在場景裡（書、紙、望遠鏡），謎題面板不直接給答案。</p>' +
      '<p><b>提示</b>：💡 或睡貓可給提示（15 秒冷卻），用越少星級越高。' +
      '對話框會自動收成底條不擋熱點，點 ▾ 立即收起、點底條重看。</p>' +
      '<p><b>按鍵</b>：P／Esc 暫停、M 靜音、H 提示、←/→ 切換已解鎖房間。</p>' +
      '<p><b>目標</b>：解開三道封印逃出（3 星：7 分鐘內且提示 ≤2 次），' +
      '集滿三張碎頁有睡貓結局；每局謎題隨機，可重玩速通。</p>',
    winTitle: '🌅 天亮前逃出了！',
    winStats: (t, h, s) => `用時 ${t} · 提示 ${h} 次 · ${s} 星。` +
      '鯊魚管理員把血月鑰匙掛回門邊，睡貓還在打呼。',
    items: { brassKey: '黃銅鑰匙', oil: '油壺', oiledKey: '上油鑰匙', gear: '銀齒輪',
      chart: '星圖頁', coin: '閃亮金幣', crowKey: '烏鴉鑰匙', lens: '血月鏡片' },
  },
  en: {
    start: '🕯️ Begin the Escape', how: '📖 How to Play', howTitle: 'How to Play',
    pause: 'Paused', resume: '▶ Resume', restart: '↻ Restart', toTitle: '⌂ Title',
    again: '↻ Play Again (new puzzles)',
    story: 'At midnight the blood moon rises and three seals lock the clocktower ' +
      'library. The little shark librarian must solve the library, clocktower and ' +
      'observatory before dawn — or become a specimen on the shelf.',
    rooms: ['① Library', '② Clocktower', '③ Observatory'],
    inv: 'ITEMS', invEmpty: '(empty) Tap glowing spots to explore',
    selected: n => `Selected “${n}”: tap a scene target, or another item to combine`,
    best: (t, s) => `Best ${t} · ${'★'.repeat(s)}`,
    credit: 'Break three seals before dawn',
    rotate: '📱 Landscape recommended',
    howBody: '<p><b>Explore</b>: tap glowing hotspots (mouse or touch); ' +
      'teal glints hide blood-moon fragments.</p>' +
      '<p><b>Items</b>: pickups go to the bar below; select an item, then tap a ' +
      'scene target to use it. Select one item and tap another to <b>combine</b>; ' +
      'tap a selected star chart again to read its inscription.</p>' +
      '<p><b>Puzzles</b>: three chained rooms — book order, gears and clock hands, ' +
      'star chart and seal symbols. Every clue hides in the scene; puzzle panels ' +
      'never print the answer.</p>' +
      '<p><b>Hints</b>: 💡 and the cat help (15s cooldown); fewer hints, more stars. ' +
      'Dialogue auto-collapses to a bottom strip so it never covers hotspots; ' +
      'tap ▾ to dismiss it, tap the strip to re-read.</p>' +
      '<p><b>Keys</b>: P/Esc pause, M mute, H hint, ←/→ switch unlocked rooms.</p>' +
      '<p><b>Goal</b>: break three seals and escape (3 stars: under 7:00, ≤2 hints); ' +
      'collect all three fragments for the cat ending. Puzzles reshuffle each run.</p>',
    winTitle: '🌅 Escaped before dawn!',
    winStats: (t, h, s) => `Time ${t} · ${h} hints · ${s} stars. ` +
      'The shark hangs the blood-moon key by the door; the cat is still snoring.',
    items: { brassKey: 'Brass Key', oil: 'Oil Can', oiledKey: 'Oiled Key',
      gear: 'Silver Gear', chart: 'Star Chart', coin: 'Shiny Coin',
      crowKey: 'Crow Key', lens: 'Moon Lens' },
  },
};
const ITEM_ICON = { brassKey: '🗝️', oil: '🛢️', oiledKey: '🔑', gear: '⚙️',
  chart: '🗺️', coin: '🪙', crowKey: '🐦‍⬛', lens: '🔭' };
const ROOM_ART = ['assets/room1-library.jpg', 'assets/room2-clocktower.jpg',
  'assets/room3-observatory.jpg'];
const S = { room: 1, started: false, paused: false, won: false, seconds: 0,
  hints: 0, hintReadyAt: 0, selected: null, inv: [], flags: {},
  bookSeq: [], clock: { h: 6, m: 0 }, starSeq: [], sealIdx: [0, 0, 0], muted: false };
const clockText = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' +
  String(s % 60).padStart(2, '0');
const bestStore = {
  read() { try { return JSON.parse(localStorage.getItem('bloodMoonBest') || 'null'); }
    catch (e) { return null; } },
  write(v) { try { localStorage.setItem('bloodMoonBest', JSON.stringify(v)); }
    catch (e) { /* private mode: best record simply does not persist */ } },
};
const has = item => S.inv.includes(item);
const flag = key => !!S.flags[key];
function setFlag(key) { S.flags[key] = true; renderHud(); renderHotspots(); }

/* ---- procedural audio: four-chord pad BGM plus event SFX, no audio files ---- */
let audioCtx = null, masterGain = null, bgmTimer = null, chordStep = 0;
function ensureAudio() {
  if (audioCtx) return audioCtx;
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = S.muted ? 0 : 0.9;
    masterGain.connect(audioCtx.destination);
  } catch (e) { audioCtx = null; }
  return audioCtx;
}
function tone(freq, dur = 0.18, type = 'sine', gain = 0.12, delay = 0, slide = 0) {
  if (!ensureAudio()) return;
  const t = audioCtx.currentTime + delay;
  const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g); g.connect(masterGain);
  osc.start(t); osc.stop(t + dur + 0.05);
}
const sfx = {
  click: () => tone(660, 0.07, 'triangle', 0.06),
  pickup: () => { tone(880, 0.12, 'triangle', 0.1); tone(1320, 0.16, 'triangle', 0.08, 0.07); },
  unlock: () => [392, 523, 659, 784].forEach((f, i) => tone(f, 0.22, 'triangle', 0.1, i * 0.09)),
  error: () => tone(160, 0.25, 'sawtooth', 0.05, 0, -60),
  bell: () => [523, 784, 1046].forEach((f, i) => tone(f, 1.4, 'sine', 0.12, i * 0.02)),
  page: () => tone(320, 0.12, 'triangle', 0.05, 0, 140),
  meow: () => tone(740, 0.28, 'sine', 0.09, 0, 260),
  caw: () => { tone(420, 0.14, 'square', 0.04, 0, -180);
    tone(420, 0.14, 'square', 0.04, 0.16, -180); },
};
const CHORDS = [[220, 261.6, 329.6], [174.6, 220, 261.6],
  [196, 246.9, 293.7], [164.8, 196, 261.6]];
function startBgm() {
  if (bgmTimer || !ensureAudio()) return;
  const play = () => {
    if (S.paused || S.won) return;
    const chord = CHORDS[chordStep % 4];
    chord.forEach(f => tone(f, 3.8, 'triangle', 0.028));
    tone(chord[0] / 2, 3.8, 'sine', 0.04);
    chordStep++;
  };
  play();
  bgmTimer = setInterval(play, 4000);
}
function setMuted(m) {
  S.muted = m;
  el('muteBtn').textContent = m ? '🔇' : '🔊';
  if (masterGain) masterGain.gain.value = m ? 0 : 0.9;
}

/* ---- dialogue, toast, inventory ----
   Dialogue expands to be read, then auto-collapses to a slim strip along
   the bottom edge so it never keeps covering must-click hotspots (key,
   drawer, papers, coin, star table); ▾ collapses it at once and tapping
   the strip re-expands the last line. Clue lines stay re-readable by
   tapping their hotspot again. */
let dialogueTimer = null;
function expandDialogue() {
  el('dialogue').classList.remove('collapsed');
  clearTimeout(dialogueTimer);
  dialogueTimer = setTimeout(
    () => el('dialogue').classList.add('collapsed'), 5500);
}
function collapseDialogue() {
  clearTimeout(dialogueTimer);
  el('dialogue').classList.add('collapsed');
}
function say(who, zh, en) {
  el('dialogueWho').textContent = who;
  el('dialogueText').textContent = lang === 'zh' ? zh : en;
  expandDialogue();
}
el('dialogue').onclick = () => {
  if (el('dialogue').classList.contains('collapsed')) expandDialogue();
  else collapseDialogue();
};
let toastTimer = null;
function toast(zh, en) {
  const node = el('toast');
  node.textContent = lang === 'zh' ? zh : en;
  node.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove('show'), 2400);
}
function clearToast() {
  clearTimeout(toastTimer);
  el('toast').classList.remove('show');
}
function give(item) {
  if (has(item)) return;
  S.inv.push(item);
  sfx.pickup();
  toast('獲得：' + TEXT.zh.items[item], 'Got: ' + TEXT.en.items[item]);
  renderInv();
}
function take(item) {
  S.inv = S.inv.filter(i => i !== item);
  if (S.selected === item) S.selected = null;
  renderInv();
}
function renderInv() {
  const box = el('inventory');
  box.innerHTML = '';
  if (!S.inv.length) {
    box.innerHTML = `<span class="invEmpty">${TEXT[lang].invEmpty}</span>`;
  }
  S.inv.forEach(item => {
    const b = document.createElement('button');
    b.className = 'invItem' + (S.selected === item ? ' selected' : '');
    b.dataset.item = item;
    b.innerHTML = `${ITEM_ICON[item]}<small>${TEXT[lang].items[item]}</small>`;
    b.title = TEXT[lang].items[item];
    b.onclick = () => onItem(item);
    box.appendChild(b);
  });
  el('invLabel').textContent = TEXT[lang].inv;
  el('selectedHint').textContent = S.selected
    ? TEXT[lang].selected(TEXT[lang].items[S.selected]) : '';
}
function onItem(item) {
  sfx.click();
  if (S.selected && S.selected !== item) {
    const pair = [S.selected, item].sort().join('+');
    if (pair === 'brassKey+oil') {
      take('brassKey'); take('oil'); give('oiledKey');
      S.selected = 'oiledKey'; renderInv();
      say('🦈', '鑰匙上油了（已選取）——直接點大門封印鎖。',
        'Oiled and selected — tap the sealed door.');
      return;
    }
    say('🦈', '這兩個組合不起來。', 'Those do not combine.');
    sfx.error();
    S.selected = item; renderInv();
    return;
  }
  if (S.selected === item && item === 'chart') {
    sfx.page();
    say('🗺️', '星圖頁邊緣刻著連線順序：' +
      LOCK.starOrder.map(i => '★' + (i + 1)).join(' → ') + '。記住它，再去星圖桌。',
      'Edge inscription: ' + LOCK.starOrder.map(i => '★' + (i + 1)).join(' → ') +
      '. Memorise it for the star table.');
    return;
  }
  S.selected = S.selected === item ? null : item;
  renderInv();
}

/* ---- hotspots: centre-based, at least 44px touch targets ---- */
const HOTSPOTS = {
  1: [
    { id: 'cat1', x: 4, y: 62, w: 9, h: 14, zh: '睡貓', en: 'Sleeping Cat' },
    { id: 'books', x: 13, y: 38, w: 20, h: 52, zh: '書架', en: 'Bookshelf' },
    { id: 'papers', x: 58, y: 84, w: 22, h: 14, zh: '地毯上的紙', en: 'Papers' },
    /* deskBook/brassKey centres staggered apart (was same x, 11% apart):
       on a portrait stage that is ~24px, inside the 44px touch target,
       so the key covered the open book's centre (Claude advisor note). */
    { id: 'deskBook', x: 80, y: 58, w: 13, h: 11, zh: '攤開的書', en: 'Open Book' },
    { id: 'brassKey', x: 88, y: 80, w: 8, h: 9, zh: '黃銅鑰匙', en: 'Brass Key',
      hide: () => has('brassKey') || has('oiledKey') || flag('door1') },
    { id: 'drawer', x: 73, y: 80, w: 12, h: 12, zh: '書桌抽屜', en: 'Desk Drawer' },
    { id: 'padlock', x: 50, y: 60, w: 11, h: 16, zh: '大門封印鎖', en: 'Sealed Door' },
    { id: 'wallClock', x: 74, y: 35, w: 11, h: 26, zh: '落地鐘', en: 'Grandfather Clock' },
    { id: 'shark', x: 24, y: 82, w: 15, h: 24, zh: '鯊魚管理員', en: 'Shark Librarian' },
  ],
  2: [
    { id: 'moonWin', x: 9, y: 34, w: 13, h: 44, zh: '血月窗', en: 'Blood-Moon Window' },
    { id: 'gears', x: 43, y: 52, w: 30, h: 44, zh: '齒輪機關', en: 'Gear Mechanism' },
    { id: 'crow', x: 54, y: 38, w: 9, h: 13, zh: '烏鴉', en: 'Crow' },
    { id: 'coin', x: 82, y: 81, w: 8, h: 8, zh: '閃亮的東西', en: 'Something Shiny',
      hide: () => has('coin') || flag('crowFed') },
    { id: 'oil', x: 71, y: 68, w: 8, h: 11, zh: '油壺', en: 'Oil Can',
      hide: () => has('oil') || flag('leverOiled') },
    { id: 'lever', x: 64, y: 63, w: 9, h: 16, zh: '生鏽拉桿', en: 'Rusty Lever' },
    { id: 'gateDoor', x: 81, y: 42, w: 13, h: 48, zh: '天文台門', en: 'Observatory Gate' },
    { id: 'bench', x: 88, y: 65, w: 18, h: 11, zh: '工作桌', en: 'Workbench' },
    { id: 'shark', x: 24, y: 82, w: 15, h: 24, zh: '鯊魚管理員', en: 'Shark Librarian' },
  ],
  3: [
    { id: 'cat3', x: 10.5, y: 86, w: 13, h: 13, zh: '睡貓', en: 'Sleeping Cat' },
    { id: 'potions', x: 14, y: 44, w: 22, h: 52, zh: '藥水架', en: 'Potion Shelf' },
    { id: 'telescope', x: 46, y: 48, w: 15, h: 42, zh: '望遠鏡', en: 'Telescope' },
    { id: 'starTable', x: 84, y: 76, w: 26, h: 22, zh: '星圖桌', en: 'Star Table' },
    { id: 'dome', x: 55, y: 24, w: 30, h: 20, zh: '血月穹頂', en: 'Blood-Moon Dome' },
    { id: 'sealDoor', x: 58, y: 60, w: 14, h: 24, zh: '最終封印', en: 'Final Seal' },
    { id: 'shark', x: 24, y: 82, w: 15, h: 24, zh: '鯊魚管理員', en: 'Shark Librarian' },
  ],
};
const DONE = { books: () => flag('booksDone'), padlock: () => flag('door1'),
  drawer: () => flag('drawer'), gears: () => flag('gearPlaced'),
  crow: () => flag('crowFed'), lever: () => flag('bell'),
  gateDoor: () => flag('gate2'), telescope: () => flag('telescopeSeen'),
  starTable: () => flag('starsDone'), sealDoor: () => S.won };
const LORE_SPOT = { wallClock: 'lore1', bench: 'lore2', potions: 'lore3' };
function renderHotspots() {
  const box = el('hotspots');
  box.innerHTML = '';
  HOTSPOTS[S.room].slice().sort((a, b) => b.w * b.h - a.w * a.h).forEach(h => {
    if (h.hide && h.hide()) return;
    const b = document.createElement('button');
    const loreKey = LORE_SPOT[h.id];
    b.className = 'hotspot' + (DONE[h.id] && DONE[h.id]() ? ' done' : '') +
      (loreKey && !flag(loreKey) ? ' lore' : '');
    b.dataset.hotspot = h.id;
    b.setAttribute('aria-label', lang === 'zh' ? h.zh : h.en);
    b.style.left = h.x + '%'; b.style.top = h.y + '%';
    b.style.width = h.w + '%'; b.style.height = h.h + '%';
    b.innerHTML = `<span class="ring"></span><span class="dot"></span>` +
      `<span class="tag">${lang === 'zh' ? h.zh : h.en}</span>`;
    b.onclick = () => onHotspot(h.id);
    box.appendChild(b);
  });
  el('prevRoom').disabled = S.room <= 1;
  el('nextRoom').disabled = !(S.room === 1 ? flag('door1')
    : S.room === 2 ? flag('gate2') : false);
}
function renderHud() {
  el('roomName').textContent = TEXT[lang].rooms[S.room - 1];
  el('seals').textContent = [flag('door1'), flag('gate2'), S.won]
    .map(s => s ? '🔓' : '🔒').join('');
  el('timer').textContent = clockText(S.seconds);
}

/* ---- room changes: preload first, never show the old room under new UI ---- */
ROOM_ART.forEach(src => { const i = new Image(); i.src = src; });
let roomToken = 0;
function gotoRoom(n) {
  S.room = n;
  const img = el('roomImg');
  const tok = ++roomToken;
  img.style.opacity = 0;
  const pre = new Image();
  pre.onload = () => {
    if (tok !== roomToken) return;
    setTimeout(() => {
      if (tok !== roomToken) return;
      img.src = ROOM_ART[n - 1];
      img.style.opacity = 1;
    }, 160);
  };
  pre.onerror = () => {
    if (tok === roomToken) { img.src = ROOM_ART[n - 1]; img.style.opacity = 1; }
  };
  pre.src = ROOM_ART[n - 1];
  el('stage').classList.add('zooming');
  setTimeout(() => el('stage').classList.remove('zooming'), 900);
  renderHud(); renderHotspots();
  say('🦈',
    ['圖書館。書架、書桌，還有一扇封印大門。',
     '鐘樓機房。齒輪停了，烏鴉盯著我。',
     '天文台。血月正對著穹頂。'][n - 1],
    ['The library. Shelves, a desk, and the sealed door.',
     'Clocktower. Dead gears, and a crow watching me.',
     'Observatory. The blood moon fills the dome.'][n - 1]);
}

function onHotspot(id) {
  if (!S.started || S.paused || S.won) return;
  sfx.click();
  const sel = S.selected;
  const need = (item, zh, en) => {
    if (sel !== item) { say('🦈', zh, en); sfx.error(); return false; }
    return true;
  };
  switch (id) {
    case 'shark':
      say('🦈', '天亮前一定要出去。先找線索，再動機關。',
        'Out before dawn. Clues first, mechanisms second.');
      break;
    case 'cat1': case 'cat3':
      sfx.meow(); giveHint(true); break;
    case 'papers':
      sfx.page();
      say('📄', '散落的手稿寫著：「書架聽顏色說話——' +
        LOCK.bookOrder.map(c => BOOK_NAME_ZH[c]).join('、') + '，依序喚醒。」',
        'A manuscript reads: “The shelf listens to colors — ' +
        LOCK.bookOrder.join(', ') + ', in order.”');
      break;
    case 'deskBook':
      sfx.page();
      say('📖', '館長日誌：「封印鎖生鏽了，鑰匙得先上油。' +
        '鐘樓的鐘停在血月時刻——' + LOCK.clockHour + ' 點整。烏鴉只認閃亮的東西。」',
        'The log: “The seal lock is rusty; oil the key first. The tower clock ' +
        'stopped at the blood-moon hour — ' + LOCK.clockHour +
        " o'clock. The crow only trades for shiny things.”");
      break;
    case 'brassKey':
      give('brassKey');
      say('🦈', '書桌上的黃銅鑰匙。齒口有點鏽。',
        'A brass key on the desk. Slightly rusty teeth.');
      break;
    case 'drawer':
      if (flag('drawer')) {
        say('🦈', '抽屜空了，只剩灰塵和一顆鈕扣。', 'Empty but for dust and a button.');
        break;
      }
      setFlag('drawer'); give('gear'); give('oil');
      say('🦈', '抽屜沒鎖！裡面有銀齒輪和一壺油。',
        'Unlocked! A silver gear and an oil can inside.');
      break;
    case 'books': openBooks(); break;
    case 'wallClock':
      if (!flag('lore1')) {
        setFlag('lore1'); sfx.page();
        say('🕰️', '鐘殼裡塞著碎頁①：「血月升起時，圖書館會挑一個管理員留下。」（碎頁 1/3）',
          'Fragment 1/3 in the clock case: “When the blood moon rises, ' +
          'the library keeps one librarian.”');
        break;
      }
      say('🕰️', '落地鐘停在 12 點，鐘擺不動了。真正的機關在鐘樓。',
        'Stopped at twelve. The real mechanism is in the tower.');
      break;
    case 'padlock':
      if (flag('door1')) { gotoRoom(2); break; }
      if (sel === 'brassKey') {
        say('🦈', '鑰匙卡住了——鎖太鏽，得先上油。（選鑰匙再點油壺組合）',
          'It sticks — too rusty. Oil the key first (select key, tap oil can).');
        sfx.error(); break;
      }
      if (!need('oiledKey', '封印鎖又大又鏽，需要一把上過油的鑰匙。',
        'A huge rusty seal lock. It needs an oiled key.')) break;
      if (!flag('booksDone') || !has('gear')) {
        say('🦈', '等等——先把圖書館搜完，鐘樓那邊缺零件就回不來了。（書架＋抽屜）',
          'Wait — search the library first. (Shelf + drawer)');
        break;
      }
      take('oiledKey'); setFlag('door1'); sfx.unlock();
      toast('🔓 第一道封印解開！', '🔓 First seal broken!');
      say('🦈', '喀嚓——門開了，往鐘樓機房走。', 'Click — open. Into the clocktower.');
      setTimeout(() => { if (S.room === 1 && !S.paused) gotoRoom(2); }, 1200);
      break;
    case 'moonWin': case 'dome':
      say('🌕', '血月比剛才更大了。天亮前，必須出去。',
        'The blood moon grows. Out before dawn.');
      break;
    case 'coin':
      give('coin');
      say('🦈', '工作桌上的閃亮金幣。烏鴉的眼睛都直了。',
        'A shiny coin. The crow is staring.');
      break;
    case 'oil':
      give('oil');
      say('🦈', '工作桌邊的油壺，還剩半壺。', 'Half a can of oil by the bench.');
      break;
    case 'bench':
      if (!flag('lore2')) {
        setFlag('lore2'); sfx.page();
        say('🦈', '工具下壓著碎頁②：「烏鴉不是守衛，是上一任管理員的信差。」（碎頁 2/3）',
          'Fragment 2/3 under the tools: “The crow is not a guard, ' +
          'but the last librarian’s messenger.”');
        break;
      }
      say('🦈', '工具、鑰匙、齒輪……能拿的我都拿了。',
        'Tools and gears — I took what matters.');
      break;
    case 'crow':
      if (flag('crowFed')) {
        sfx.caw();
        say('🐦‍⬛', '烏鴉滿意地把玩金幣，不再理我。',
          'The crow admires its coin, ignoring me.');
        break;
      }
      if (sel === 'coin') {
        take('coin'); setFlag('crowFed'); give('crowKey'); sfx.caw();
        say('🐦‍⬛', '烏鴉叼走金幣，丟下一把黑鑰匙。成交！',
          'It snatches the coin and drops a black key. Deal!');
        break;
      }
      sfx.caw();
      say('🐦‍⬛', '烏鴉嘴裡叼著黑鑰匙，眼睛盯著閃亮的東西。',
        'A black key in its beak; it wants something shiny.');
      break;
    case 'gears':
      if (flag('gearPlaced')) { openClock(); break; }
      if (!need('gear', '齒輪組缺了一顆銀齒輪，軸心空著。',
        'A silver gear is missing from the train.')) break;
      take('gear'); setFlag('gearPlaced'); sfx.unlock();
      say('⚙️', '銀齒輪咬合了！現在把指針撥到血月時刻。',
        'The gear meshes! Now set the hands to the blood-moon hour.');
      openClock();
      break;
    case 'gateDoor':
      if (flag('gate2')) { gotoRoom(3); break; }
      if (!flag('bell')) {
        say('🦈', '天文台門被鐘樓機關扣住——先敲鐘，暗格與門栓才會鬆。',
          'The gate is held by the tower mechanism — ring the bell first.');
        sfx.error(); break;
      }
      if (has('crowKey')) {
        take('crowKey'); setFlag('gate2'); sfx.unlock();
        toast('🔓 第二道封印解開！', '🔓 Second seal broken!');
        say('🦈', '烏鴉鑰匙轉開天文台門，往天文台走。',
          'The crow key opens the gate. Into the observatory.');
        setTimeout(() => { if (S.room === 2 && !S.paused) gotoRoom(3); }, 1200);
        break;
      }
      say('🦈', '門栓鬆了，但還差烏鴉那把黑鑰匙。',
        'The bolt is loose, but it still needs the crow key.');
      break;
    case 'lever':
      if (flag('bell') && !flag('gate2')) {
        if (has('crowKey')) {
          take('crowKey'); setFlag('gate2'); sfx.unlock();
          toast('🔓 第二道封印解開！', '🔓 Second seal broken!');
          say('🦈', '烏鴉鑰匙轉開天文台門，往天文台走。',
            'The crow key opens the gate. Into the observatory.');
          setTimeout(() => { if (S.room === 2 && !S.paused) gotoRoom(3); }, 1200);
          break;
        }
        say('🦈', '鐘敲過了——點右側「天文台門」，用烏鴉鑰匙開門。',
          'The bell rang — tap the Observatory Gate on the right with the crow key.');
        break;
      }
      if (flag('bell')) {
        say('🦈', '鐘已經敲過了，餘音還在樑上。',
          'The bell has rung; echoes remain.');
        break;
      }
      if (!flag('leverOiled')) {
        if (sel === 'oil') {
          take('oil'); setFlag('leverOiled');
          say('🦈', '拉桿上油了，滑順多了。', 'Oiled. Much smoother.');
          break;
        }
        say('🦈', '拉桿鏽死了，硬拉會斷。需要油。', 'Rusty solid. It needs oil.');
        sfx.error(); break;
      }
      if (!flag('clockSet')) {
        say('🦈', '拉桿能動了，但指針沒對準血月時刻，機關不會響。',
          'It moves, but the hands must show the blood-moon hour first.');
        break;
      }
      setFlag('bell'); sfx.bell(); give('lens');
      say('🔔', '鐘聲震落灰塵——暗格彈開，裡面是血月鏡片！',
        'The bell shakes dust loose — a compartment pops open: the Moon Lens!');
      break;
    case 'potions':
      if (!flag('lore3')) {
        setFlag('lore3'); sfx.page();
        say('🧪', '藥水後藏著碎頁③：「天亮前敲鐘的人，可以帶走睡貓。」（碎頁 3/3）',
          'Fragment 3/3 behind the potions: “Whoever rings the bell ' +
          'before dawn may take the cat.”');
        break;
      }
      say('🧪', '藥水標籤寫著：「勿飲。尤其鯊魚。」好吧。',
        'Labels say: “Do not drink. Especially sharks.” Fine.');
      break;
    case 'starTable':
      if (flag('starsDone')) {
        say('⭐', '星圖亮著，星座已經對位。', 'The chart glows, aligned.');
        break;
      }
      if (!flag('chartPlaced')) {
        if (!need('chart', '星圖桌缺了一頁星圖，凹槽形狀很眼熟。',
          'The table is missing its chart page.')) break;
        take('chart'); setFlag('chartPlaced');
        say('🗺️', '星圖頁嵌進桌面，星星浮了起來。', 'The page slots in; stars rise.');
      }
      openStars();
      break;
    case 'telescope':
      if (!flag('lensIn')) {
        if (!need('lens', '望遠鏡缺了主鏡片，只剩空筒。',
          'The telescope is missing its main lens.')) break;
        take('lens'); setFlag('lensIn');
        say('🔭', '血月鏡片裝好了。再點一次望遠鏡看。',
          'Lens fitted. Tap the telescope again to look.');
        break;
      }
      setFlag('telescopeSeen'); sfx.page();
      say('🔭', '鏡片裡的血月浮現三個符號：' + LOCK.seal.join(' ') +
        ' ——這是封印的順序！',
        'Three symbols surface in the moon: ' + LOCK.seal.join(' ') +
        ' — the seal order!');
      break;
    case 'sealDoor':
      if (!flag('starsDone')) {
        say('🦈', '封印紋絲不動。星圖桌還沒對位。',
          'The seal will not budge. Align the star table first.');
        sfx.error(); break;
      }
      if (!flag('telescopeSeen')) {
        say('🦈', '我還不知道符號順序。望遠鏡應該能告訴我。',
          'I do not know the symbol order yet. The telescope should tell me.');
        break;
      }
      openSeal();
      break;
  }
  renderHotspots(); renderInv();
}

/* ---- puzzle panels: clues live in the scene, panels never print answers ---- */
function openPuzzle(titleZh, titleEn, textZh, textEn, build) {
  clearToast();
  el('puzzleTitle').textContent = lang === 'zh' ? titleZh : titleEn;
  el('puzzleText').textContent = lang === 'zh' ? textZh : textEn;
  el('puzzleClose').textContent = lang === 'zh' ? '← 返回房間' : '← Back';
  const body = el('puzzleBody');
  body.innerHTML = '';
  build(body);
  el('puzzleScreen').classList.remove('hidden');
}
function closePuzzle() {
  el('puzzleScreen').classList.add('hidden');
  renderHotspots();
}
el('puzzleClose').onclick = () => { sfx.click(); closePuzzle(); };

function openBooks() {
  if (flag('booksDone')) {
    say('📚', '暗格已經開了，星圖頁我拿走了。',
      'The compartment is open; I took the chart.');
    return;
  }
  S.bookSeq = [];
  openPuzzle('📚 書架機關', '📚 Bookshelf Mechanism',
    '四本書微微發光。地毯手稿說，依顏色順序喚醒它們。',
    'Four books glow faintly. The manuscript gave a color order.', body => {
      const dots = document.createElement('div');
      dots.className = 'seqDots'; dots.id = 'bookDots';
      dots.textContent = '○ ○ ○ ○';
      const row = document.createElement('div');
      row.className = 'bookRow';
      BOOK_COLORS.forEach(color => {
        const b = document.createElement('button');
        b.className = 'bookBtn'; b.dataset.book = color;
        b.style.background = `linear-gradient(180deg,${BOOK_HEX[color]},#171021)`;
        b.textContent = BOOK_MARK[color];
        b.setAttribute('aria-label', color);
        b.onclick = () => {
          sfx.page(); b.classList.add('lit'); S.bookSeq.push(color);
          if (LOCK.bookOrder[S.bookSeq.length - 1] !== color) {
            sfx.error(); S.bookSeq = []; dots.textContent = '○ ○ ○ ○';
            row.querySelectorAll('.bookBtn').forEach(x => x.classList.remove('lit'));
            toast('這本書沉下去了——順序不對，從頭喚醒',
              'That book sinks — wrong order, start again');
            return;
          }
          dots.textContent = S.bookSeq.map(() => '●').join(' ') + ' ' +
            '○ '.repeat(4 - S.bookSeq.length);
          if (S.bookSeq.length === 4) {
            setFlag('booksDone'); sfx.unlock(); closePuzzle(); give('chart');
            say('📚', '書架滑開暗格——星圖頁！天文台用得上。',
              'A compartment slides open — the Star Chart page!');
          }
        };
        row.appendChild(b);
      });
      body.append(dots, row);
    });
}

function openClock() {
  openPuzzle('🕰️ 鐘樓指針', '🕰️ Tower Clock',
    '把指針撥到館長日誌寫的血月時刻（圖書館攤開的書），分針歸零，再拉拉桿敲鐘。',
    'Set the hands to the blood-moon hour from the log ' +
    '(open book in the library), minutes at zero.', body => {
      const face = document.createElement('div');
      face.className = 'clockFace';
      face.innerHTML = '<div class="hand" id="hourHand"></div>' +
        '<div class="hand" id="minHand"></div><div class="clockPin"></div>';
      const label = document.createElement('div');
      label.className = 'seqDots'; label.id = 'clockLabel';
      const row = document.createElement('div');
      row.className = 'dialRow';
      const draw = () => {
        el('hourHand').style.transform = `rotate(${(S.clock.h % 12) * 30}deg)`;
        el('minHand').style.transform = `rotate(${S.clock.m * 6}deg)`;
        label.textContent = String(S.clock.h).padStart(2, '0') + ':' +
          String(S.clock.m).padStart(2, '0');
      };
      const mk = (txt, fn, id) => {
        const b = document.createElement('button');
        b.className = 'dialBtn'; b.textContent = txt;
        if (id) b.dataset.dial = id;
        b.onclick = () => { sfx.click(); fn(); draw(); };
        return b;
      };
      row.append(
        mk(lang === 'zh' ? '時 +1' : 'Hour +1',
          () => S.clock.h = S.clock.h % 12 + 1, 'hourPlus'),
        mk(lang === 'zh' ? '時 −1' : 'Hour −1',
          () => S.clock.h = (S.clock.h + 10) % 12 + 1, 'hourMinus'),
        mk(lang === 'zh' ? '分 +15' : 'Min +15',
          () => S.clock.m = (S.clock.m + 15) % 60, 'minPlus'));
      const ok = document.createElement('button');
      ok.className = 'bigBtn'; ok.dataset.dial = 'clockOk';
      ok.textContent = lang === 'zh' ? '⚙️ 鎖定指針' : '⚙️ Lock the Hands';
      ok.onclick = () => {
        if (S.clock.h === LOCK.clockHour && S.clock.m === 0) {
          setFlag('clockSet'); sfx.unlock(); closePuzzle();
          say('🕰️', '指針咬合，齒輪開始轉動。去拉拉桿敲鐘！',
            'Hands lock, gears turn. Pull the lever!');
        } else {
          sfx.error();
          toast('時刻不對，機關不響', 'Wrong hour — no response');
        }
      };
      body.append(face, label, row, ok);
      draw();
    });
}

function openStars() {
  S.starSeq = [];
  openPuzzle('⭐ 星圖對位', '⭐ Star Alignment',
    '星圖頁浮起五顆星。順序刻在星圖頁邊緣——需要時點下方查看。',
    'Five stars rise. The order is inscribed on the chart edge — ' +
    'check below if needed.', body => {
      const field = document.createElement('div');
      field.className = 'starField';
      const pos = [[18, 26], [42, 14], [66, 30], [84, 16], [52, 62]];
      const orderLabel = document.createElement('div');
      orderLabel.className = 'seqDots';
      orderLabel.textContent = lang === 'zh'
        ? '✦ 依星圖頁的連線順序點亮 ✦' : '✦ Light them in the chart order ✦';
      pos.forEach((p, i) => {
        const b = document.createElement('button');
        b.className = 'starBtn'; b.dataset.star = i;
        b.style.left = p[0] + '%'; b.style.top = p[1] + '%';
        /* visible ★n badge: the chart order (★2 → ★5 …) must be
           matchable by eye, not only through the aria-label */
        b.innerHTML = '★<small class="starNum">' + (i + 1) + '</small>';
        b.setAttribute('aria-label', 'star ' + (i + 1));
        b.onclick = () => {
          tone(700 + i * 90, 0.2, 'sine', 0.09);
          b.classList.add('lit'); S.starSeq.push(i);
          if (LOCK.starOrder[S.starSeq.length - 1] !== i) {
            sfx.error(); S.starSeq = [];
            field.querySelectorAll('.starBtn').forEach(x => x.classList.remove('lit'));
            toast('星星散開了——這顆不對，從頭連線',
              'The stars scatter — wrong star, reconnect');
            return;
          }
          if (S.starSeq.length === 5) {
            setFlag('starsDone'); sfx.unlock(); closePuzzle();
            say('⭐', '星座連成鑰匙形狀，最終封印鬆動了！',
              'The constellation forms a key — the final seal loosens!');
          }
        };
        field.appendChild(b);
      });
      const peek = document.createElement('button');
      peek.className = 'ghostBtn'; peek.dataset.dial = 'chartPeek';
      peek.textContent = lang === 'zh' ? '🗺️ 查看星圖頁邊緣' : '🗺️ Read the chart edge';
      peek.onclick = () => {
        sfx.page();
        orderLabel.textContent = (lang === 'zh' ? '邊緣刻字：' : 'Inscription: ') +
          LOCK.starOrder.map(i => '★' + (i + 1)).join(' → ');
      };
      body.append(orderLabel, field, peek);
    });
}

function openSeal() {
  openPuzzle('🌕 最終封印', '🌕 Final Seal',
    '點符號盤循環切換（共 6 種符號），排出望遠鏡裡看到的三個。',
    'Tap each dial to cycle (6 symbols) and match the telescope trio.', body => {
      const row = document.createElement('div');
      row.className = 'sealRow';
      S.sealIdx.forEach((v, i) => {
        const wrap = document.createElement('div');
        wrap.className = 'sealDial';
        const b = document.createElement('button');
        b.className = 'sealSym'; b.dataset.seal = i;
        b.textContent = SEAL_SYMBOLS[v];
        const cnt = document.createElement('div');
        cnt.className = 'credit';
        cnt.textContent = (v + 1) + ' / ' + SEAL_SYMBOLS.length;
        b.onclick = () => {
          sfx.click();
          S.sealIdx[i] = (S.sealIdx[i] + 1) % SEAL_SYMBOLS.length;
          b.textContent = SEAL_SYMBOLS[S.sealIdx[i]];
          cnt.textContent = (S.sealIdx[i] + 1) + ' / ' + SEAL_SYMBOLS.length;
        };
        wrap.append(b, cnt);
        row.appendChild(wrap);
      });
      const ok = document.createElement('button');
      ok.className = 'bigBtn'; ok.dataset.dial = 'sealOk';
      ok.textContent = lang === 'zh' ? '🌕 解開封印' : '🌕 Break the Seal';
      ok.onclick = () => {
        const cur = S.sealIdx.map(i => SEAL_SYMBOLS[i]);
        if (cur.join() === LOCK.seal.join()) { closePuzzle(); win(); }
        else {
          sfx.error();
          toast('符號不對，封印震了一下', 'Wrong symbols — the seal shudders');
        }
      };
      body.append(row, ok);
    });
}

/* ---- hints: next objective only, 15 second cooldown ---- */
function objective() {
  const f = S.flags;
  if (!f.drawer) return ['書桌抽屜沒鎖，先搜搜看。',
    'The desk drawer is unlocked — search it.'];
  if (!f.booksDone) return ['看地毯上的紙，再去書架依顏色順序點書。',
    'Read the papers, then tap shelf books in color order.'];
  if (!has('oiledKey') && !f.door1) return ['選黃銅鑰匙，再點油壺組合上油。',
    'Select the brass key, then tap the oil can to combine.'];
  if (!f.door1) return ['用上油鑰匙開中央大門封印鎖。',
    'Use the oiled key on the sealed door.'];
  if (!f.crowFed) return ['工作桌有閃亮金幣，拿去跟烏鴉換鑰匙。',
    'Take the shiny coin; trade it to the crow.'];
  if (!f.gearPlaced) return ['把銀齒輪裝進齒輪機關。',
    'Fit the silver gear into the mechanism.'];
  if (!f.clockSet) return ['點齒輪機關，把指針撥到日誌寫的血月時刻。',
    'Tap the gears; set the blood-moon hour from the log.'];
  if (!f.leverOiled) return ['拉桿要上油（工作桌邊有油壺）。',
    'Oil the lever (can by the bench).'];
  if (!f.bell) return ['拉下拉桿敲鐘，暗格會彈開。',
    'Pull the lever; ring the bell.'];
  if (!f.gate2) return ['點右側「天文台門」熱點，用烏鴉鑰匙開門。',
    'Tap the Observatory Gate hotspot on the right with the crow key.'];
  if (!f.chartPlaced) return ['把星圖頁放到星圖桌上。',
    'Place the chart page on the star table.'];
  if (!f.starsDone) return ['點星圖桌，依順序點亮五顆星。',
    'Tap the star table; light five stars in order.'];
  if (!f.lensIn) return ['把血月鏡片裝進望遠鏡。',
    'Fit the Moon Lens into the telescope.'];
  if (!f.telescopeSeen) return ['再點望遠鏡，看血月裡的符號。',
    'Look through the telescope at the moon.'];
  return ['點最終封印，排出望遠鏡看到的符號。',
    'Tap the final seal; dial the telescope symbols.'];
}
function giveHint(fromCat) {
  if (!S.started || S.paused || S.won) return;
  if (!el('puzzleScreen').classList.contains('hidden')) return;
  const now = Date.now();
  if (now < S.hintReadyAt) {
    say('🐱', '貓打了個哈欠……提示冷卻中。', 'The cat yawns… hint cooling down.');
    return;
  }
  S.hintReadyAt = now + 15000;
  S.hints++;
  const [zh, en] = objective();
  say(fromCat ? (lang === 'zh' ? '🐱 睡貓' : '🐱 Cat')
    : (lang === 'zh' ? '💡 提示' : '💡 Hint'), zh, en);
}

/* ---- flow: win, language, pause, keys ---- */
function loreCount() {
  return ['lore1', 'lore2', 'lore3'].filter(k => flag(k)).length;
}
function win() {
  S.won = true;
  clearToast();
  clearTimeout(dialogueTimer);
  /* no dialogue residue under the win panel: drop the strip state and
     its text as well as visibility (Qwen portrait win-panel report) */
  el('dialogue').classList.remove('on', 'collapsed');
  el('dialogueWho').textContent = '';
  el('dialogueText').textContent = '';
  sfx.bell(); sfx.unlock();
  renderHud();
  const stars = S.seconds <= 420 && S.hints <= 2 ? 3
    : S.seconds <= 720 && S.hints <= 5 ? 2 : 1;
  const best = bestStore.read();
  const isBest = !best || S.seconds < best.seconds;
  if (isBest) bestStore.write({ seconds: S.seconds, stars });
  el('winTitle').textContent = TEXT[lang].winTitle;
  el('winStars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
  const lore = loreCount();
  el('winStats').textContent = TEXT[lang].winStats(clockText(S.seconds), S.hints, stars) +
    (lang === 'zh' ? ` 碎頁 ${lore}/3。` : ` Fragments ${lore}/3.`) +
    (lore === 3 ? (lang === 'zh' ? ' 🐱 睡貓跟著鯊魚一起逃出了！'
      : ' 🐱 The cat escaped with the shark!') : '') +
    (isBest ? (lang === 'zh' ? ' 🏆 新紀錄！' : ' 🏆 New best!') : '') +
    (lang === 'zh' ? '（3 星：7 分鐘內且提示 ≤2 次）'
      : '(3 stars: under 7:00, ≤2 hints)');
  el('againBtn').textContent = TEXT[lang].again;
  el('winTitleBtn').textContent = TEXT[lang].toTitle;
  el('winScreen').classList.remove('hidden');
}
function freshRun() {
  location.href = location.pathname + '?lang=' + lang +
    '&seed=' + Math.floor(Math.random() * 1e9);
}
function applyLang() {
  const t = TEXT[lang];
  document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : 'en';
  el('langBtn').textContent = lang === 'zh' ? 'EN' : '中文';
  el('storyText').textContent = t.story;
  el('startBtn').textContent = t.start;
  el('howBtn').textContent = t.how;
  el('howTitle').textContent = t.howTitle;
  el('howBody').innerHTML = t.howBody;
  el('howClose').textContent = lang === 'zh' ? '關閉' : 'Close';
  el('pauseTitle').textContent = t.pause;
  el('resumeBtn').textContent = t.resume;
  el('restartBtn').textContent = t.restart;
  el('toTitleBtn').textContent = t.toTitle;
  el('creditLine').textContent = t.credit;
  el('rotateHint').textContent = t.rotate;
  el('loreBtn').textContent = (lang === 'zh' ? '📄 已收集碎頁 ' : '📄 Fragments ') +
    loreCount() + '/3';
  const best = bestStore.read();
  el('bestLine').textContent = best ? t.best(clockText(best.seconds), best.stars) : '';
  renderHud(); renderHotspots(); renderInv();
}
el('startBtn').onclick = () => {
  ensureAudio();
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  startBgm(); sfx.unlock();
  S.started = true;
  el('dialogue').classList.add('on');
  el('titleScreen').classList.add('hidden');
  gotoRoom(1);
};
el('howBtn').onclick = () => {
  sfx.click();
  el('howTitle').textContent = TEXT[lang].howTitle;
  el('howBody').innerHTML = TEXT[lang].howBody;
  el('howScreen').classList.remove('hidden');
};
el('howClose').onclick = () => el('howScreen').classList.add('hidden');
el('loreBtn').onclick = () => {
  sfx.page();
  const lines = [
    ['① 落地鐘：「血月升起時，圖書館會挑一個管理員留下。」',
     '① Clock: “When the blood moon rises, the library keeps one librarian.”'],
    ['② 工作桌：「烏鴉不是守衛，是上一任管理員的信差。」',
     '② Bench: “The crow is the last librarian’s messenger.”'],
    ['③ 藥水架：「天亮前敲鐘的人，可以帶走睡貓。」',
     '③ Potions: “Whoever rings the bell before dawn may take the cat.”'],
  ];
  el('howTitle').textContent = lang === 'zh' ? '📄 血月碎頁' : '📄 Blood-Moon Fragments';
  el('howBody').innerHTML = lines.map((x, i) => '<p>' +
    (flag('lore' + (i + 1)) ? x[lang === 'zh' ? 0 : 1]
      : (lang === 'zh' ? '？？？（尚未找到）' : '??? (not found yet)')) + '</p>').join('');
  el('howScreen').classList.remove('hidden');
};
function setPaused(p) {
  if (!S.started || S.won) return;
  S.paused = p;
  if (p) applyLang();
  el('pauseScreen').classList.toggle('hidden', !p);
  if (p) sfx.click();
}
el('pauseBtn').onclick = () => setPaused(!S.paused);
el('resumeBtn').onclick = () => setPaused(false);
el('restartBtn').onclick = freshRun;
el('againBtn').onclick = freshRun;
el('toTitleBtn').onclick = freshRun;
el('winTitleBtn').onclick = freshRun;
el('muteBtn').onclick = () => { ensureAudio(); setMuted(!S.muted); };
el('langBtn').onclick = () => {
  lang = lang === 'zh' ? 'en' : 'zh';
  applyLang();
  say('🦈', '語言切換好了。', 'Language switched.');
};
el('hintBtn').onclick = () => { sfx.meow(); giveHint(false); };
el('prevRoom').onclick = () => { if (S.room > 1) gotoRoom(S.room - 1); };
el('nextRoom').onclick = () => { if (S.room < 3) gotoRoom(S.room + 1); };
document.addEventListener('keydown', e => {
  const puzzleOpen = !el('puzzleScreen').classList.contains('hidden');
  if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
    /* pause covers an open puzzle (auto-pause on blur mid-puzzle), so
       Esc/P resumes first and only closes the puzzle once unpaused */
    if (S.paused) setPaused(false);
    else if (puzzleOpen) closePuzzle();
    else setPaused(true);
  } else if (e.key === 'm' || e.key === 'M') {
    ensureAudio(); setMuted(!S.muted);
  } else if (!S.started || S.paused || S.won || puzzleOpen) {
    return; /* H and room arrows stay inert while paused or solving */
  } else if (e.key === 'h' || e.key === 'H') giveHint(false);
  else if (e.key === 'ArrowRight' && !el('nextRoom').disabled) gotoRoom(S.room + 1);
  else if (e.key === 'ArrowLeft' && S.room > 1) gotoRoom(S.room - 1);
});
setInterval(() => {
  if (S.started && !S.paused && !S.won) {
    S.seconds++;
    el('timer').textContent = clockText(S.seconds);
  }
}, 1000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && S.started && !S.won) setPaused(true);
});
window.addEventListener('blur', () => {
  if (S.started && !S.won && !S.paused) setPaused(true);
});
el('roomImg').src = ROOM_ART[0];
applyLang();
say('🦈', '午夜了……大門被封印鎖死。點「開始逃脫」。',
  'Midnight… the door is sealed. Tap Begin.');
window.__escape = () => ({ seed, room: S.room, started: S.started,
  paused: S.paused, won: S.won, seconds: S.seconds, hints: S.hints,
  inv: S.inv.slice(), flags: Object.assign({}, S.flags),
  puzzle: JSON.parse(JSON.stringify(LOCK)) });
