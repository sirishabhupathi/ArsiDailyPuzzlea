import React, { useState, useRef, useEffect } from 'react';
import {
  StyleSheet, Text, View, TouchableOpacity, SafeAreaView,
  Platform, StatusBar, Animated, Modal, Switch, ScrollView,
  useWindowDimensions, Vibration, Image,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import WORD_LIST from './words';

const STORAGE_KEY = '@arsi_daily_puzzles_v1';
const WORDS = new Set(WORD_LIST.split(' '));
const LOGO_URI = 'https://upload.wikimedia.org/wikipedia/commons/0/00/Transparent_placeholder.png'; // Replace with your hosted 130440b9.png URL when ready
const LIGHT_BLUE = '#A9D6F5';
const BRAND = {
  mint: '#2EC4B6',
  blue: '#7FB5FF',
  red: '#FF595E',
  greySoft: '#EEF1F4',
  greyBorder: '#CBD2D9',
};
const CONFETTI_COLORS = [BRAND.mint, BRAND.blue, BRAND.red, '#FFCA3A', '#8AC926', '#FFFFFF'];
const LEAP_GREEN_CELLS = new Set([0, 1, 4, 5, 10, 11, 14, 15]);
const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const EST_EPOCH_DAY_NUM = Math.floor(Date.UTC(2026, 11, 23) / 86400000); // Dec 23, 2026 EST

const PUZZLE_BANK = [
  { classic: { path: ['BRICK', 'TRICK', 'TRACK', 'TRACE', 'TRADE', 'GRADE', 'GLADE'], start: 'BRICK', end: 'GLADE', hints: ['Magic prank', 'Path for runners', 'Follow an outline', 'Swap goods', 'School mark', 'Open space in a forest'] }, leap: { path: ['BLACK', 'BRICK', 'TRICE', 'TWINE'], start: 'BLACK', end: 'TWINE', hints: ['Building block', 'In a ___ (very quickly)', 'Strong string'] } },
  { classic: { path: ['BLACK', 'CLACK', 'CLICK', 'CHICK', 'CHINK', 'THINK', 'THING'], start: 'BLACK', end: 'THING', hints: ['Sharp knocking sound', 'Mouse button sound', 'Baby hen', 'Narrow gap', 'Use your brain', 'An object'] }, leap: { path: ['SHORE', 'SHARK', 'SPANK', 'BLANK'], start: 'SHORE', end: 'BLANK', hints: ['Ocean hunter', 'Swat on the bottom', 'Empty space'] } },
  { classic: { path: ['SPORT', 'SPORE', 'SHORE', 'SHARE', 'SHALE', 'WHALE', 'WHILE'], start: 'SPORT', end: 'WHILE', hints: ['Seed of a fungus', 'Edge of the sea', 'Split with others', 'Layered rock', 'Largest sea animal', 'During the time that'] }, leap: { path: ['BREAD', 'TREND', 'TRUNK', 'CHUNK'], start: 'BREAD', end: 'CHUNK', hints: ['What is in fashion', "Elephant's nose", 'Thick piece'] } },
  { classic: { path: ['CLOCK', 'CLICK', 'SLICK', 'SLICE', 'SPICE', 'SPINE', 'SHINE'], start: 'CLOCK', end: 'SHINE', hints: ['Mouse button sound', 'Smooth and glossy', 'Piece of pie', 'Cinnamon, for one', 'Backbone', 'Give off light'] }, leap: { path: ['STONE', 'SHORE', 'CHORD', 'CHARM'], start: 'STONE', end: 'CHARM', hints: ['Edge of the sea', 'Notes played together', 'Lucky trinket'] } },
  { classic: { path: ['BRAVE', 'BRACE', 'TRACE', 'TRICE', 'TRICK', 'THICK'], start: 'BRAVE', end: 'THICK', hints: ['Support for a weak joint', 'Follow an outline', 'In a ___ (very quickly)', 'Magic prank', 'Not thin'] }, leap: { path: ['CLOUD', 'FLOUR', 'FLAIR', 'STAIR'], start: 'CLOUD', end: 'STAIR', hints: ['Baking powder', 'Natural style', 'One step of a flight'] } },
  { classic: { path: ['SWING', 'SLING', 'CLING', 'CLUNG', 'CLUNK', 'CLUCK', 'CHUCK'], start: 'SWING', end: 'CHUCK', hints: ['Arm support', 'Hold on tight', 'Held on tight', 'Dull metallic thud', 'Sound a hen makes', 'Toss casually'] }, leap: { path: ['FLAME', 'SLATE', 'SPITE', 'SPINY'], start: 'FLAME', end: 'SPINY', hints: ['Gray roofing rock', 'Petty ill will', 'Covered in prickles'] } },
  { classic: { path: ['SNAIL', 'SNARL', 'SNARE', 'SHARE', 'SHORE', 'CHORE'], start: 'SNAIL', end: 'CHORE', hints: ['Angry growl', 'Animal trap', 'Split with others', 'Edge of the sea', 'Household task'] }, leap: { path: ['GRAPE', 'BRACE', 'BLACK', 'CLICK'], start: 'GRAPE', end: 'CLICK', hints: ['Support for a weak joint', 'Darkest color', 'Mouse button sound'] } },
];

const EST_FMT = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

function getEstParts(dateObj) {
  const map = {};
  for (const p of EST_FMT.formatToParts(dateObj)) {
    if (p.type !== 'literal') map[p.type] = Number(p.value);
  }
  return {
    year: map.year,
    month: map.month - 1,
    day: map.day,
    hour: map.hour % 24,
    minute: map.minute,
    second: map.second,
  };
}

function toDayKeyFromYMD(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function dayNumFromYMD(year, month, day) {
  return Math.floor(Date.UTC(year, month, day) / 86400000);
}

function ymdFromDayNum(dayNum) {
  const d = new Date(dayNum * 86400000);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth(), day: d.getUTCDate(), weekday: d.getUTCDay() };
}

function buildDailyScheduleEst(nowDate, count = 7) {
  const estNow = getEstParts(nowDate);
  const todayDayNum = dayNumFromYMD(estNow.year, estNow.month, estNow.day);
  return Array.from({ length: count }, (_, offset) => {
    const dNum = todayDayNum - offset;
    const { year, month, day, weekday } = ymdFromDayNum(dNum);
    const dayIndex = Math.max(0, dNum - EST_EPOCH_DAY_NUM);
    const bank = PUZZLE_BANK[dayIndex % PUZZLE_BANK.length];
    return {
      key: toDayKeyFromYMD(year, month, day),
      dayNum: dNum,
      year,
      month,
      dayOfMonth: day,
      short: `${MONTH_NAMES[month].slice(0, 3)} ${day}`,
      date: `${MONTH_NAMES[month].slice(0, 3)} ${day}, ${year}`,
      day: WEEKDAYS[weekday],
      available: true,
      classic: bank.classic,
      leap: bank.leap,
    };
  });
}

function msUntilNextEstMidnight(nowDate) {
  const est = getEstParts(nowDate);
  const secsSinceMidnight = est.hour * 3600 + est.minute * 60 + est.second;
  const remainingMs = (86400 - secsSinceMidnight) * 1000 - nowDate.getMilliseconds() + 500;
  return Math.max(1000, remainingMs);
}

const KEY_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['SUBMIT', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'DEL'],
];

const THEMES = {
  dark: { bg: '#12151C', surface: '#1C222D', text: '#F8F8F8', subText: '#8E99A8', border: '#343D4B', activeBorder: '#C7CFD9', bannerBg: '#1C222D', keyBg: '#3A4352' },
  light: { bg: '#F8FAFC', surface: '#FFFFFF', text: '#121213', subText: '#5F6B7A', border: '#D3D6DA', activeBorder: '#121213', bannerBg: '#FFFFFF', keyBg: '#D3D6DA' },
};

function countMatches(a, b) {
  let n = 0;
  for (let i = 0; i < 5; i++) if (a[i] === b[i]) n++;
  return n;
}

// ---- Adaptive hints ----
function countDiff(a, b) {
  let n = 0;
  for (let i = 0; i < 5; i++) if (a[i] !== b[i]) n++;
  return n;
}

function neighbors(word, changes, words) {
  const out = [];
  if (changes === 1) {
    for (let i = 0; i < 5; i++) {
      for (let c = 65; c <= 90; c++) {
        const w = word.slice(0, i) + String.fromCharCode(c) + word.slice(i + 1);
        if (w !== word && words.has(w)) out.push(w);
      }
    }
  } else {
    for (const w of words) if (countDiff(word, w) === changes) out.push(w);
  }
  return out;
}

// Searches from both ends. Returns the next word on a shortest route, or null.
function findNextWord(from, to, changes, maxSteps, words) {
  const dict = new Set(words).add(to);
  const a = { seen: new Map([[from, null]]), frontier: [from] };
  const b = { seen: new Map([[to, null]]), frontier: [to] };
  for (let steps = 0; steps < maxSteps; steps++) {
    const side = a.frontier.length <= b.frontier.length ? a : b;
    const other = side === a ? b : a;
    const next = [];
    for (const word of side.frontier) {
      for (const w of neighbors(word, changes, dict)) {
        if (side.seen.has(w)) continue;
        side.seen.set(w, word);
        if (other.seen.has(w)) {
          if (a.seen.get(w) === null) return b.seen.get(w);
          let cur = w;
          while (a.seen.get(cur) !== from && a.seen.get(cur) !== null) cur = a.seen.get(cur);
          return cur;
        }
        next.push(w);
      }
    }
    if (!next.length) return null;
    side.frontier = next;
  }
  return null;
}

function getAdaptiveHint(puzzle, current, triesLeft, changes, words) {
  const { path, hints } = puzzle;
  // 1 & 2: use a written clue if the player is on the route, or one move from it.
  const at = path.indexOf(current);
  for (let j = path.length - 1; j > 0; j--) {
    const movesNeeded = 1 + (path.length - 1 - j);
    const reachable = at >= 0 ? j === at + 1 : countDiff(current, path[j]) === changes;
    if (reachable && movesNeeded <= triesLeft) return `Hint: ${hints[j - 1]}`;
  }
  // 3: otherwise work out a new route from the player's word.
  const next = findNextWord(current, puzzle.end, changes, triesLeft, words);
  if (!next) return `No route to ${puzzle.end} in ${triesLeft} ${triesLeft === 1 ? 'try' : 'tries'} from here.`;
  const spots = [0, 1, 2, 3, 4].filter((i) => next[i] !== current[i]);
  if (spots.length === 1) return `Hint: change letter ${spots[0] + 1} to ${next[spots[0]]}.`;
  return `Hint: change letters ${spots[0] + 1} and ${spots[1] + 1}. Letter ${spots[0] + 1} becomes ${next[spots[0]]}.`;
}

function getSolveLabel(moves, maxTries) {
  if (moves <= 2) return 'Genius';
  if (moves <= maxTries - 2) return 'Brilliant';
  if (moves < maxTries) return 'Sharp';
  return 'Clutch';
}

function getWinPhrase(moves, maxTries) {
  return `${getSolveLabel(moves, maxTries)}! Solved in ${moves} ${moves === 1 ? 'try' : 'tries'}.`;
}

function ArsiLogo() {
  const [imgFailed, setImgFailed] = useState(false);
  return (
    <View style={styles.logoWrap}>
      {!imgFailed ? (
        <Image source={{ uri: LOGO_URI }} style={styles.logoImage} resizeMode="contain" onError={() => setImgFailed(true)} />
      ) : (
        <View style={styles.logoBadge}>
          <View style={[styles.pieceDot, { backgroundColor: BRAND.mint }]} />
          <View style={[styles.pieceDot, { backgroundColor: BRAND.blue }]} />
          <View style={[styles.pieceDot, { backgroundColor: BRAND.red }]} />
          <Text style={styles.logoText}>ARSI</Text>
        </View>
      )}
      <Text style={styles.logoSub}>DAILY PUZZLES</Text>
    </View>
  );
}

function GridIcon({ size, isGreenCell }) {
  const cells = Array.from({ length: size * size });
  const cellPx = size === 3 ? 11 : 8;
  return (
    <View style={{ width: size * (cellPx + 2) - 2, flexDirection: 'row', flexWrap: 'wrap', gap: 2 }}>
      {cells.map((_, idx) => {
        const r = Math.floor(idx / size);
        const c = idx % size;
        const filled = isGreenCell(r, c, idx);
        return <View key={idx} style={{ width: cellPx, height: cellPx, borderRadius: 2, backgroundColor: filled ? BRAND.mint : '#DCE8FF', borderWidth: 1, borderColor: filled ? BRAND.mint : '#9BB8F0' }} />;
      })}
    </View>
  );
}

function playPopSound() {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx(), osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.frequency.setValueAtTime(520, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.055);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.065);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(); osc.stop(ctx.currentTime + 0.07);
    } catch (_) {}
  } else {
    try { Vibration.vibrate(10); } catch (_) {}
  }
}
export default function App() {
  const { width, height } = useWindowDimensions();
  const [nowDate, setNowDate] = useState(() => new Date());
  const [screen, setScreen] = useState('HOME');
  const [selectedDay, setSelectedDay] = useState(0);
  const [gameMode, setGameMode] = useState('classic');
  const [rows, setRows] = useState([]);
  const [currentInput, setCurrentInput] = useState('');
  const [status, setStatus] = useState('PLAYING');
  const [bannerMsg, setBannerMsg] = useState('');
  const [bannerType, setBannerType] = useState('info');
  const [gameDarkMode, setGameDarkMode] = useState(false);
  const [archiveMode, setArchiveMode] = useState(null);
  const [monthOffset, setMonthOffset] = useState(0);
  const [endModalOpen, setEndModalOpen] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [acceptedRowIdx, setAcceptedRowIdx] = useState(-1);
  const words = WORDS;
  const [stats, setStats] = useState({ solved: 0, moves: 0, best: 0 });
  const [completed, setCompleted] = useState({});
  const [storageReady, setStorageReady] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setNowDate(new Date());
      setSelectedDay(0);
    }, msUntilNextEstMidnight(nowDate));
    return () => clearTimeout(timer);
  }, [nowDate]);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!active || !raw) return;
        const saved = JSON.parse(raw);
        if (saved.completed && typeof saved.completed === 'object') setCompleted(saved.completed);
        if (saved.stats && typeof saved.stats === 'object') {
          setStats({
            solved: Number(saved.stats.solved) || 0,
            moves: Number(saved.stats.moves) || 0,
            best: Number(saved.stats.best) || 0,
          });
        }
        if (typeof saved.gameDarkMode === 'boolean') setGameDarkMode(saved.gameDarkMode);
      })
      .catch(() => {})
      .finally(() => { if (active) setStorageReady(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!storageReady) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ completed, stats, gameDarkMode })).catch(() => {});
  }, [completed, stats, gameDarkMode, storageReady]);

  const shakeAnim = useRef(new Animated.Value(0)).current;
  const popAnims = useRef([0, 1, 2, 3, 4].map(() => new Animated.Value(1))).current;
  const acceptAnims = useRef([0, 1, 2, 3, 4].map(() => new Animated.Value(0))).current;
  const confettiPieces = useRef(
    Array.from({ length: 30 }).map((_, i) => ({
      id: i, leftPct: (i * 17 + 5) % 94, color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      size: 8 + (i % 3) * 3, delay: (i % 10) * 80, duration: 1900 + (i % 5) * 300,
      fallY: new Animated.Value(-40), driftX: new Animated.Value(0), rotate: new Animated.Value(0),
      driftTarget: (i % 2 === 0 ? 1 : -1) * (20 + (i % 4) * 12),
    }))
  ).current;

  const dailySchedule = buildDailyScheduleEst(nowDate, 7);
  const isGameScreen = screen !== 'HOME';
  const theme = isGameScreen && gameDarkMode ? THEMES.dark : THEMES.light;
  const dayData = dailySchedule[selectedDay] || dailySchedule[0];
  const isLeap = gameMode === 'leap';
  const puzzle = isLeap ? dayData.leap : dayData.classic;
  const maxTries = isLeap ? 4 : 6;
  const requiredMatches = isLeap ? 3 : 4;
  const previousWord = rows.length > 0 ? rows[rows.length - 1] : puzzle.start;
  const gap = 5;
  const widthSize = Math.floor((Math.min(width - 84, 260) - gap * 4) / 5);
  const tileSize = Math.max(30, Math.min(widthSize, Math.floor((height - 390) / (maxTries + 2))));

  const triggerPop = (idx) => {
    popAnims[idx].setValue(1);
    Animated.sequence([
      Animated.timing(popAnims[idx], { toValue: 1.15, duration: 60, useNativeDriver: true }),
      Animated.timing(popAnims[idx], { toValue: 1, duration: 70, useNativeDriver: true }),
    ]).start();
  };
  const triggerAcceptWave = (rowIdx) => {
    setAcceptedRowIdx(rowIdx);
    acceptAnims.forEach((a) => a.setValue(0));
    Animated.stagger(60, acceptAnims.map((a) => Animated.sequence([
      Animated.timing(a, { toValue: -9, duration: 100, useNativeDriver: true }),
      Animated.timing(a, { toValue: 0, duration: 120, useNativeDriver: true }),
    ]))).start(() => setAcceptedRowIdx(-1));
  };
  const triggerWobble = () => {
    shakeAnim.setValue(0);
    Animated.sequence([-10, 10, -8, 8, 0].map((v) => Animated.timing(shakeAnim, { toValue: v, duration: 48, useNativeDriver: true }))).start();
  };
  const triggerConfetti = () => {
    setShowConfetti(true);
    confettiPieces.forEach((p) => { p.fallY.setValue(-40); p.driftX.setValue(0); p.rotate.setValue(0); });
    Animated.parallel(
      confettiPieces.map((p) => Animated.sequence([
        Animated.delay(p.delay),
        Animated.parallel([
          Animated.timing(p.fallY, { toValue: height + 80, duration: p.duration, useNativeDriver: true }),
          Animated.timing(p.driftX, { toValue: p.driftTarget, duration: p.duration, useNativeDriver: true }),
          Animated.timing(p.rotate, { toValue: 1, duration: p.duration, useNativeDriver: true }),
        ]),
      ]))
    ).start(() => setShowConfetti(false));
  };

  const showBanner = (msg, type = 'info') => { setBannerMsg(msg); setBannerType(type); };
  const fail = (msg) => { showBanner(msg, 'error'); triggerWobble(); };

  const launchGame = (mode, dayIdx) => {
    setArchiveMode(null); setGameMode(mode); setSelectedDay(dayIdx);
    setRows([]); setCurrentInput(''); setStatus('PLAYING'); setBannerMsg('');
    setEndModalOpen(false); setShowConfetti(false); setScreen('GAME');
  };
  const handleHint = () => {
    if (status !== 'PLAYING') return;
    showBanner(getAdaptiveHint(puzzle, previousWord, maxTries - rows.length, isLeap ? 2 : 1, words), 'info');
  };
  const handleSubmit = () => {
    if (status !== 'PLAYING') { setScreen('HOME'); return; }
    const guess = currentInput;
    if (guess.length !== 5) { fail('Enter 5 letters.'); return; }
    if (!words.has(guess) && guess !== puzzle.end) { fail('Not in word list.'); return; }
    if (countMatches(previousWord, guess) !== requiredMatches) {
      fail(isLeap ? 'Change two letters at a time.' : 'Change one letter at a time.'); return;
    }
    const nextRows = [...rows, guess];
    setRows(nextRows); setCurrentInput(''); triggerAcceptWave(nextRows.length - 1);
    if (guess === puzzle.end) {
      const n = nextRows.length, label = getSolveLabel(n, maxTries);
      setStatus('WON');
      setStats((s) => ({ solved: s.solved + 1, moves: s.moves + n, best: s.best ? Math.min(s.best, n) : n }));
      setCompleted((prev) => ({ ...prev, [`${gameMode}_${dayData.key}`]: { moves: n, label } }));
      showBanner(`${label} — ${n}/${maxTries} tries!`, 'success');
      triggerConfetti();
      setTimeout(() => setEndModalOpen(true), 800);
      return;
    }
    if (nextRows.length >= maxTries) {
      setStatus('LOST');
      showBanner(`Out of tries! Target was ${puzzle.end}.`, 'error');
      setTimeout(() => setEndModalOpen(true), 600);
      return;
    }
    showBanner('');
  };
  const handleKeyPress = (key) => {
    if (key === 'SUBMIT') { handleSubmit(); return; }
    if (status !== 'PLAYING') return;
    if (bannerType === 'error') setBannerMsg('');
    if (key === 'DEL') { setCurrentInput((p) => p.slice(0, -1)); return; }
    if (currentInput.length < 5) { triggerPop(currentInput.length); setCurrentInput((p) => p + key); playPopSound(); }
  };
  const renderRow = (word, opts = {}) => {
    const { compareWord, isActive = false, isSubmitted = false, rowIndex = -2 } = opts;
    const isAccepted = rowIndex === acceptedRowIdx;
    const rowContent = (
      <View style={[styles.row, { gap }]}>
        {word.padEnd(5, ' ').split('').map((ch, i) => {
          const isGreen = isSubmitted && ch === puzzle.end[i];
          const isChanged = Boolean(compareWord) && ch !== ' ' && ch !== compareWord[i];
          const fill = isGreen ? BRAND.mint : isChanged ? LIGHT_BLUE : 'transparent';
          return (
            <Animated.View key={i} style={[styles.tile, {
              width: tileSize, height: tileSize, backgroundColor: fill,
              borderColor: fill !== 'transparent' ? fill : isActive ? theme.activeBorder : theme.border,
              transform: [{ translateY: isAccepted ? acceptAnims[i] : 0 }, { scale: isActive ? popAnims[i] : 1 }],
            }]}>
              <Text style={[styles.tileText, { color: isGreen ? '#FFFFFF' : isChanged ? '#121213' : theme.text }]}>{ch.trim()}</Text>
            </Animated.View>
          );
        })}
      </View>
    );
    return isActive ? <Animated.View style={{ transform: [{ translateX: shakeAnim }] }}>{rowContent}</Animated.View> : rowContent;
  };
  const topPad = Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 4 : 4;
  const average = stats.solved ? (stats.moves / stats.solved).toFixed(1) : '-';
  const textColor = { color: theme.text };

  const renderArchiveModal = () => {
    const mode = archiveMode || 'classic';
    const estNow = getEstParts(nowDate);
    const todayDayNum = dayNumFromYMD(estNow.year, estNow.month, estNow.day);
    const refDate = new Date(Date.UTC(estNow.year, estNow.month - monthOffset, 1));
    const year = refDate.getUTCFullYear();
    const month = refDate.getUTCMonth();
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const startWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay();

    const cells = [
      ...Array.from({ length: startWeekday }, (_, i) => ({ type: 'pad', key: `p_${i}` })),
      ...Array.from({ length: daysInMonth }, (_, idx) => {
        const dayOfMonth = idx + 1;
        const dNum = dayNumFromYMD(year, month, dayOfMonth);
        const key = toDayKeyFromYMD(year, month, dayOfMonth);
        const available = dNum >= EST_EPOCH_DAY_NUM && dNum <= todayDayNum;
        const schedIdx = dailySchedule.findIndex((s) => s.key === key);
        const done = available && completed[`${mode}_${key}`];
        return { type: 'day', key, dayNum: dayOfMonth, dNum, year, month, weekday: (startWeekday + idx) % 7, available, done, schedIdx };
      }),
    ];
    const availableCount = cells.filter((c) => c.type === 'day' && c.available).length;
    const completedCount = cells.filter((c) => c.type === 'day' && c.done).length;

    return (
      <Modal visible={Boolean(archiveMode)} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={[styles.calendarCard, { backgroundColor: '#FFFFFF' }]}>
            <View style={styles.winTop}>
              <View style={styles.backBtn} />
              <Text style={styles.calendarTitle}>{mode === 'leap' ? 'WordBridge Leap' : 'WordBridge'}</Text>
              <TouchableOpacity onPress={() => setArchiveMode(null)} style={styles.backBtn}><Text style={styles.closeIcon}>✕</Text></TouchableOpacity>
            </View>
            <View style={styles.monthNav}>
              <TouchableOpacity onPress={() => setMonthOffset((m) => m + 1)}>
                <Text style={styles.monthArrow}>◀</Text>
              </TouchableOpacity>
              <Text style={styles.monthLabel}>{MONTH_NAMES[month]} {year}</Text>
              <TouchableOpacity disabled={monthOffset <= 0} onPress={() => setMonthOffset((m) => Math.max(0, m - 1))}>
                <Text style={[styles.monthArrow, monthOffset <= 0 && styles.monthArrowDisabled]}>▶</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.calendarMeta}>{availableCount} available · {completedCount} completed</Text>
            <View style={styles.weekHeader}>
              {WEEKDAYS.map((w) => <Text key={w} style={styles.weekDayText}>{w}</Text>)}
            </View>
            <View style={styles.calendarGrid}>
              {cells.map((cell) => {
                if (cell.type === 'pad') return <View key={cell.key} style={styles.calPad} />;
                return (
                  <TouchableOpacity
                    key={cell.key}
                    disabled={!cell.available}
                    onPress={() => {
                      if (cell.schedIdx >= 0) launchGame(mode, cell.schedIdx);
                      else {
                        const dayIndex = Math.max(0, cell.dNum - EST_EPOCH_DAY_NUM);
                        const bank = PUZZLE_BANK[dayIndex % PUZZLE_BANK.length];
                        const idx = dailySchedule.length;
                        dailySchedule.push({
                          key: cell.key, dayNum: cell.dNum, year: cell.year, month: cell.month, dayOfMonth: cell.dayNum,
                          short: `${MONTH_NAMES[cell.month].slice(0, 3)} ${cell.dayNum}`,
                          date: `${MONTH_NAMES[cell.month].slice(0, 3)} ${cell.dayNum}, ${cell.year}`,
                          day: WEEKDAYS[cell.weekday], available: true, classic: bank.classic, leap: bank.leap,
                        });
                        launchGame(mode, idx);
                      }
                    }}
                    style={[styles.calCell, cell.done && styles.calCellDone, !cell.available && styles.calCellBlank]}
                  >
                    {cell.done ? <Text style={styles.calTick}>✓</Text> : cell.available ? <View style={styles.calPuzzleIcon}><View style={styles.calPuzzleDot} /></View> : null}
                    <Text style={[styles.calDayNum, cell.done && styles.calDayNumDone]}>{cell.dayNum}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>
    );
  };

  const renderDayStrip = (mode) => (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cardDayStrip}>
      {dailySchedule.map((d, i) => {
        const done = completed[`${mode}_${d.key}`];
        return (
          <TouchableOpacity
            key={`${mode}_${d.key}`}
            onPress={() => launchGame(mode, i)}
            style={[styles.cardDayPill, done ? styles.cardDayPillDone : styles.cardDayPillTodo]}
          >
            {done ? <View style={styles.doneTickBadge}><Text style={styles.doneTickText}>✓</Text></View> : null}
            <Text style={[styles.cardDayDate, done && styles.cardDayTextDone]}>{i === 0 ? 'Today' : d.short}</Text>
            <Text style={[styles.cardDayName, done && styles.cardDayTextDone]}>{done ? `${d.day} · ${done.label}` : d.day}</Text>
          </TouchableOpacity>
        );
      })}
      <TouchableOpacity onPress={() => { setMonthOffset(0); setArchiveMode(mode); }} style={styles.archivePill}>
        <Text style={styles.archivePillText}>Archive →</Text>
      </TouchableOpacity>
    </ScrollView>
  );

  if (screen === 'HOME') {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: THEMES.light.bg, paddingTop: topPad }]}>
        <StatusBar barStyle="dark-content" />
        <ScrollView contentContainerStyle={styles.homeScroll}>
          <ArsiLogo />
          <View style={[styles.blueCard, { backgroundColor: BRAND.blue }]}>
            <View style={styles.cardTopRow}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={styles.whiteCardTitle}>WordBridge</Text>
                <Text style={styles.whiteCardSub}>Change one letter at a time.</Text>
              </View>
              <GridIcon size={3} isGreenCell={(r, c) => r >= c} />
            </View>
            {renderDayStrip('classic')}
          </View>
          <View style={[styles.blueCard, { backgroundColor: BRAND.blue }]}>
            <View style={styles.cardTopRow}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={styles.whiteCardTitle}>WordBridge Leap</Text>
                <Text style={styles.whiteCardSub}>Change two letters at a time.</Text>
              </View>
              <GridIcon size={4} isGreenCell={(_, __, idx) => LEAP_GREEN_CELLS.has(idx)} />
            </View>
            {renderDayStrip('leap')}
          </View>
          <View style={[styles.comingCard, { backgroundColor: BRAND.greySoft, borderColor: BRAND.greyBorder }]}>
            <Text style={styles.comingTitle}>More daily puzzles coming soon</Text>
          </View>
        </ScrollView>
        {renderArchiveModal()}
      </SafeAreaView>
    );
  }

  if (screen === 'STATS' || screen === 'SETTINGS') {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.bg, paddingTop: topPad }]}>
        <StatusBar barStyle={gameDarkMode ? 'light-content' : 'dark-content'} />
        <View style={styles.subHeader}>
          <TouchableOpacity onPress={() => setScreen('GAME')} style={styles.backBtn}><Text style={[styles.backIcon, textColor]}>←</Text></TouchableOpacity>
          <Text style={[styles.subHeaderTitle, textColor]}>{isLeap ? 'WordBridge Leap' : 'WordBridge'} · {screen === 'STATS' ? 'Statistics' : 'Settings'}</Text>
          <View style={styles.backBtn} />
        </View>
        {screen === 'STATS' ? (
          <View style={styles.body}>
            <View style={styles.statRow}>
              {[[stats.solved, 'Solved'], [average, 'Avg moves'], [stats.best || '-', 'Best']].map(([val, lbl]) => (
                <View key={lbl} style={styles.statItem}><Text style={[styles.statNum, textColor]}>{val}</Text><Text style={[styles.statLabel, { color: theme.subText }]}>{lbl}</Text></View>
              ))}
            </View>
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.body}>
            <View style={[styles.settingsRow, { backgroundColor: theme.surface }]}>
              <Text style={[styles.settingsLabel, textColor]}>Dark mode</Text>
              <Switch value={gameDarkMode} onValueChange={setGameDarkMode} trackColor={{ false: '#767577', true: BRAND.mint }} thumbColor="#FFFFFF" />
            </View>
            <Text style={[styles.subHeaderTitle, textColor, { textAlign: 'center', marginVertical: 16 }]}>How to Play</Text>
            <Text style={[styles.rulesP, textColor]}>WordBridge: Change one letter at a time. Six tries max.</Text>
            <Text style={[styles.rulesP, textColor]}>WordBridge Leap: Change two letters at a time. Four tries max.</Text>
            <Text style={[styles.rulesP, textColor]}>New puzzles unlock at 12:00 AM EST daily. Tap 💡 for a hint.</Text>
          </ScrollView>
        )}
      </SafeAreaView>
    );
  }

  const bannerBorder = bannerType === 'error' ? BRAND.red : bannerType === 'success' ? BRAND.mint : theme.border;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.bg, paddingTop: topPad }]}>
      <StatusBar barStyle={gameDarkMode ? 'light-content' : 'dark-content'} />
      <View style={styles.inner}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => setScreen('HOME')} style={styles.backBtn}><Text style={[styles.backIcon, textColor]}>←</Text></TouchableOpacity>
          <Text style={[styles.title, textColor]}>{isLeap ? 'WordBridge Leap' : 'WordBridge'}</Text>
          <View style={styles.headerIcons}>
            <TouchableOpacity onPress={handleHint} style={styles.iconBtn}><Text style={[styles.iconText, textColor]}>💡</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => setScreen('STATS')} style={styles.iconBtn}><Text style={[styles.iconText, textColor]}>📊</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => setScreen('SETTINGS')} style={styles.iconBtn}><Text style={[styles.iconText, textColor]}>⚙</Text></TouchableOpacity>
          </View>
        </View>
        <View style={styles.bannerSlot}>
          {bannerMsg ? (
            <View style={[styles.banner, { backgroundColor: theme.bannerBg, borderColor: bannerBorder }]}>
              <Text style={[styles.bannerText, textColor]}>{bannerMsg}</Text>
            </View>
          ) : null}
        </View>
        <View style={[styles.board, { gap }]}>
          {renderRow(puzzle.start)}
          {Array.from({ length: maxTries }).map((_, i) => {
            if (i < rows.length) return <React.Fragment key={i}>{renderRow(rows[i], { compareWord: i === 0 ? puzzle.start : rows[i - 1], isSubmitted: true, rowIndex: i })}</React.Fragment>;
            if (i === rows.length && status === 'PLAYING') return <React.Fragment key={i}>{renderRow(currentInput, { compareWord: previousWord, isActive: true, rowIndex: i })}</React.Fragment>;
            return <React.Fragment key={i}>{renderRow('', { rowIndex: i })}</React.Fragment>;
          })}
          <View style={{ marginTop: 8 }}>{renderRow(puzzle.end)}</View>
        </View>
        <View style={styles.keyboard}>
          {KEY_ROWS.map((rowKeys, rIdx) => (
            <View key={rIdx} style={styles.keyRow}>
              {rowKeys.map((k) => {
                const lit = k === 'SUBMIT' && (currentInput.length === 5 || status !== 'PLAYING');
                return (
                  <TouchableOpacity key={k} activeOpacity={0.5} onPress={() => handleKeyPress(k)} style={[styles.key, { flex: k.length > 1 ? 1.85 : 1, backgroundColor: lit ? BRAND.mint : theme.keyBg }]}>
                    <Text style={[styles.keyText, { fontSize: k === 'SUBMIT' ? 9.5 : 14, color: lit ? '#FFFFFF' : theme.text }]}>{k === 'DEL' ? '⌫' : k}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ))}
        </View>
      </View>
      {showConfetti ? (
        <View pointerEvents="none" style={styles.confettiLayer}>
          {confettiPieces.map((p) => (
            <Animated.View key={p.id} style={{
              position: 'absolute', left: `${p.leftPct}%`, top: 0, width: p.size, height: p.size * 0.65,
              borderRadius: 2, backgroundColor: p.color,
              transform: [{ translateY: p.fallY }, { translateX: p.driftX }, { rotate: p.rotate.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '720deg'] }) }],
            }} />
          ))}
        </View>
      ) : null}
      <Modal visible={endModalOpen} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={[styles.winCard, { backgroundColor: theme.surface }]}>
            <View style={styles.winTop}>
              <View style={styles.backBtn} />
              <Text style={[styles.winTitle, textColor]}>{status === 'WON' ? 'Congratulations!' : 'Out of Tries'}</Text>
              <TouchableOpacity onPress={() => setEndModalOpen(false)} style={styles.backBtn}><Text style={[styles.closeIcon, textColor]}>✕</Text></TouchableOpacity>
            </View>
            <Text style={[styles.winPhrase, textColor]}>{status === 'WON' ? getWinPhrase(rows.length, maxTries) : `Target word was ${puzzle.end}`}</Text>
            <Text style={{ color: theme.subText }}>{dayData.date} · {puzzle.start} → {puzzle.end}</Text>
            <TouchableOpacity onPress={() => setScreen('HOME')} style={[styles.playBtn, { backgroundColor: BRAND.mint }]}><Text style={styles.playBtnText}>Back to ARSI DAILY PUZZLES</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  container: { flex: 1 },
  homeScroll: { padding: 18, paddingBottom: 48 },
  logoWrap: { alignItems: 'center', marginBottom: 16, marginTop: 2 },
  logoImage: { width: 220, height: 64 },
  logoBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12, gap: 6 },
  pieceDot: { width: 12, height: 12, borderRadius: 3 },
  logoText: { color: '#0F2447', fontSize: 22, fontWeight: '900', letterSpacing: 2.5 },
  logoSub: { color: '#475569', fontSize: 12, fontWeight: '800', letterSpacing: 2.2, marginTop: 4 },
  blueCard: { borderRadius: 16, padding: 18, marginBottom: 14 },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  whiteCardTitle: { color: '#FFFFFF', fontSize: 22, fontWeight: '900', marginBottom: 3 },
  whiteCardSub: { color: '#E8F0FF', fontSize: 13, fontWeight: '600' },
  cardDayStrip: { gap: 8, paddingRight: 6, paddingTop: 4 },
  cardDayPill: { minWidth: 74, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  cardDayPillTodo: { backgroundColor: 'rgba(255,255,255,0.92)', borderWidth: 1, borderColor: '#FFFFFF' },
  cardDayPillDone: { backgroundColor: BRAND.mint, borderWidth: 2, borderColor: '#FFFFFF' },
  cardDayDate: { color: '#0F2447', fontSize: 12, fontWeight: '800' },
  cardDayName: { color: '#334155', fontSize: 10, fontWeight: '700', marginTop: 1 },
  cardDayTextDone: { color: '#FFFFFF' },
  archivePill: { minWidth: 86, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14, backgroundColor: '#12151C', alignItems: 'center', justifyContent: 'center' },
  archivePillText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  doneTickBadge: { position: 'absolute', top: -6, right: -6, width: 18, height: 18, borderRadius: 9, backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: BRAND.mint, alignItems: 'center', justifyContent: 'center' },
  doneTickText: { color: BRAND.mint, fontSize: 11, fontWeight: '900', lineHeight: 13 },
  comingCard: { borderRadius: 16, borderWidth: 1.5, padding: 18, alignItems: 'center' },
  comingTitle: { fontSize: 15, fontWeight: '800', color: '#475569' },
  inner: { flex: 1, alignItems: 'center', paddingHorizontal: 10, paddingBottom: 74, justifyContent: 'space-between' },
  header: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4, paddingVertical: 2 },
  title: { fontSize: 19, fontWeight: '900' },
  headerIcons: { flexDirection: 'row', gap: 4 },
  iconBtn: { padding: 4 },
  iconText: { fontSize: 19 },
  bannerSlot: { width: '100%', minHeight: 22, justifyContent: 'center', paddingHorizontal: 8, marginBottom: 2 },
  banner: { borderWidth: 1, borderRadius: 6, paddingVertical: 4, paddingHorizontal: 10, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 8 },
  bannerText: { fontSize: 12, fontWeight: '700', textAlign: 'center', flexShrink: 1 },
  retryBtn: { backgroundColor: BRAND.red, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  retryText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  board: { alignItems: 'center', marginTop: 4, marginBottom: 14 },
  row: { flexDirection: 'row' },
  tile: { borderWidth: 2, borderRadius: 5, alignItems: 'center', justifyContent: 'center' },
  tileText: { fontSize: 20, fontWeight: '800' },
  keyboard: { width: '100%', gap: 5, paddingHorizontal: 2 },
  keyRow: { flexDirection: 'row', gap: 4 },
  key: { height: 53, borderRadius: 5, alignItems: 'center', justifyContent: 'center' },
  keyText: { fontWeight: '800' },
  subHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12 },
  backBtn: { width: 34, alignItems: 'center' },
  backIcon: { fontSize: 23, fontWeight: '700' },
  closeIcon: { fontSize: 20, fontWeight: '700', color: '#121213' },
  subHeaderTitle: { fontSize: 17, fontWeight: '800' },
  body: { paddingHorizontal: 20, paddingTop: 12 },
  statRow: { flexDirection: 'row' },
  statItem: { alignItems: 'center', flex: 1 },
  statNum: { fontSize: 28, fontWeight: '800' },
  statLabel: { fontSize: 12, marginTop: 4 },
  settingsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 12, paddingHorizontal: 18, paddingVertical: 16, marginBottom: 10 },
  settingsLabel: { fontSize: 16, fontWeight: '600', flex: 1, paddingRight: 10 },
  rulesP: { fontSize: 15, lineHeight: 22, textAlign: 'center', marginBottom: 16 },
  playBtn: { borderRadius: 8, paddingVertical: 14, alignItems: 'center', width: '100%', marginTop: 16 },
  playBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  confettiLayer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 99, elevation: 99 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  winCard: { width: '100%', maxWidth: 340, borderRadius: 14, padding: 20, alignItems: 'center' },
  winTop: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  winTitle: { fontSize: 20, fontWeight: '900' },
  winPhrase: { fontSize: 15, fontWeight: '700', textAlign: 'center', marginBottom: 6 },
  calendarCard: { width: '100%', maxWidth: 360, borderRadius: 16, padding: 18 },
  calendarTitle: { fontSize: 18, fontWeight: '900', color: '#121213' },
  monthNav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, marginBottom: 4 },
  monthLabel: { fontSize: 14, fontWeight: '800', color: '#0F2447' },
  monthArrow: { fontSize: 16, fontWeight: '900', color: BRAND.blue, paddingHorizontal: 8 },
  monthArrowDisabled: { color: '#CBD5E1' },
  calendarMeta: { fontSize: 12, fontWeight: '700', color: '#5F6B7A', textAlign: 'center', marginBottom: 10 },
  weekHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6, paddingHorizontal: 2 },
  weekDayText: { width: 38, textAlign: 'center', fontSize: 10, fontWeight: '800', color: '#64748B' },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'flex-start' },
  calPad: { width: 38, height: 42 },
  calCell: { width: 38, height: 42, borderRadius: 6, borderWidth: 1.5, borderColor: '#CBD2D9', backgroundColor: '#F8FAFC', alignItems: 'center', justifyContent: 'center' },
  calCellDone: { backgroundColor: BRAND.mint, borderColor: BRAND.mint },
  calCellBlank: { backgroundColor: '#F1F5F9', borderColor: '#E2E8F0' },
  calPuzzleIcon: { width: 16, height: 16, borderRadius: 3, borderWidth: 1.5, borderColor: BRAND.blue, alignItems: 'center', justifyContent: 'center' },
  calPuzzleDot: { width: 6, height: 6, borderRadius: 1, backgroundColor: BRAND.mint },
  calTick: { color: '#FFFFFF', fontSize: 13, fontWeight: '900', lineHeight: 14 },
  calDayNum: { fontSize: 9, fontWeight: '800', color: '#475569', marginTop: 1 },
  calDayNumDone: { color: '#FFFFFF' },
});
