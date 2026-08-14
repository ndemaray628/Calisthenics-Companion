import React, { useState, useEffect, useRef, useMemo } from 'react';
import { LocalNotifications } from '@capacitor/local-notifications';
import { registerPlugin } from '@capacitor/core';

const NotifChannel = registerPlugin('NotifChannel');

const NOTIF_DONE_ID = 2;
const CHANNEL_ONGOING = 'rest-timer';
// Bumped id: channel sound/importance is immutable once created on a device,
// so a fresh id is the only way to pick up the switch to the real alarm
// sound for testers who already installed an earlier build's channel.
const CHANNEL_ALERT = 'rest-timer-alert-v3';

const fmt = (x) => { const r = Math.round(x * 10) / 10; return (Number.isInteger(r) ? r : r.toFixed(1)).toString(); };
const mmss = (s) => Math.floor(s / 60) + ':' + String(Math.max(0, s % 60)).padStart(2, '0');
const roundTo = (x, st) => Math.round(x / st) * st;

const LIFTS = [
  { id: 'dip', name: 'Dip', body: 'upper', bwBased: true, rest: 'super', step: 2.5 },
  { id: 'chin', name: 'Close Chinup', body: 'upper', bwBased: true, rest: 'super', step: 2.5 },
  { id: 'squat', name: 'Squat', body: 'lower', bwBased: false, rest: 'squat', step: 5 },
];

const TABS = [
  { id: 'session', label: 'Session', d: 'M248,120h-8V88a16,16,0,0,0-16-16H208V64a16,16,0,0,0-16-16H168a16,16,0,0,0-16,16v56H104V64A16,16,0,0,0,88,48H64A16,16,0,0,0,48,64v8H32A16,16,0,0,0,16,88v32H8a8,8,0,0,0,0,16h8v32a16,16,0,0,0,16,16H48v8a16,16,0,0,0,16,16H88a16,16,0,0,0,16-16V136h48v56a16,16,0,0,0,16,16h24a16,16,0,0,0,16-16v-8h16a16,16,0,0,0,16-16V136h8a8,8,0,0,0,0-16ZM32,168V88H48v80Zm56,24H64V64H88V192Zm104,0H168V64h24V192Zm32-24H208V88h16v80Z' },
  { id: 'week', label: 'Block', d: 'M208,32H184V24a8,8,0,0,0-16,0v8H88V24a8,8,0,0,0-16,0v8H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32ZM72,48v8a8,8,0,0,0,16,0V48h80v8a8,8,0,0,0,16,0V48h24V80H48V48ZM208,208H48V96H208V208Z' },
  { id: 'setup', label: 'Setup', d: 'M128,80a48,48,0,1,0,48,48A48.05,48.05,0,0,0,128,80Zm0,80a32,32,0,1,1,32-32A32,32,0,0,1,128,160Zm88-29.84q.06-2.16,0-4.32l14.92-18.64a8,8,0,0,0,1.48-7.06,107.21,107.21,0,0,0-10.88-26.25,8,8,0,0,0-6-3.93l-23.72-2.64q-1.48-1.56-3-3L186,40.54a8,8,0,0,0-3.94-6,107.71,107.71,0,0,0-26.25-10.87,8,8,0,0,0-7.06,1.49L130.16,40Q128,40,125.84,40L107.2,25.11a8,8,0,0,0-7.06-1.48A107.6,107.6,0,0,0,73.89,34.51a8,8,0,0,0-3.93,6L67.32,64.27q-1.56,1.49-3,3L40.54,70a8,8,0,0,0-6,3.94,107.71,107.71,0,0,0-10.87,26.25,8,8,0,0,0,1.49,7.06L40,126.16Q40,128,40,130.16L25.11,148.8a8,8,0,0,0-1.48,7.06,107.21,107.21,0,0,0,10.88,26.25,8,8,0,0,0,6,3.93l23.72,2.64q1.49,1.56,3,3L70,215.46a8,8,0,0,0,3.94,6,107.71,107.71,0,0,0,26.25,10.87,8,8,0,0,0,7.06-1.49L125.84,216q2.16.06,4.32,0l18.64,14.92a8,8,0,0,0,7.06,1.48,107.21,107.21,0,0,0,26.25-10.88,8,8,0,0,0,3.93-6l2.64-23.72q1.56-1.48,3-3L215.46,186a8,8,0,0,0,6-3.94,107.71,107.71,0,0,0,10.87-26.25,8,8,0,0,0-1.49-7.06Zm-16.1-6.5a73.93,73.93,0,0,1,0,8.68,8,8,0,0,0,1.74,5.48l14.19,17.73a91.57,91.57,0,0,1-6.23,15L187,173.11a8,8,0,0,0-5.1,2.64,74.11,74.11,0,0,1-5.86,5.86,8,8,0,0,0-2.64,5.1l-2.51,22.58a91.32,91.32,0,0,1-15,6.23L138.16,201.6a8,8,0,0,0-5-1.74h-.24a73.93,73.93,0,0,1-8.68,0,8,8,0,0,0-5.48,1.74L100.89,215.8a91.57,91.57,0,0,1-15-6.23L83.35,187a8,8,0,0,0-2.64-5.1,74.11,74.11,0,0,1-5.86-5.86,8,8,0,0,0-5.1-2.64L47.17,170.9a91.32,91.32,0,0,1-6.23-15L55.13,138.2a8,8,0,0,0,1.74-5.48,73.93,73.93,0,0,1,0-8.68,8,8,0,0,0-1.74-5.48L40.94,100.83a91.57,91.57,0,0,1,6.23-15L69.75,83.35a8,8,0,0,0,5.1-2.64,74.11,74.11,0,0,1,5.86-5.86A8,8,0,0,0,83.35,69.7L85.86,47.12a91.32,91.32,0,0,1,15-6.23L118.6,55.13a8,8,0,0,0,5.48,1.74,73.93,73.93,0,0,1,8.68,0,8,8,0,0,0,5.48-1.74L156,40.94a91.57,91.57,0,0,1,15,6.23l2.55,22.58a8,8,0,0,0,2.64,5.1,74.11,74.11,0,0,1,5.86,5.86,8,8,0,0,0,5.1,2.64l22.58,2.51a91.32,91.32,0,0,1,6.23,15Z' },
  { id: 'calc', label: '1RM', d: 'M72,12 L184,12 A20,20 0 0 1 204,32 L204,224 A20,20 0 0 1 184,244 L72,244 A20,20 0 0 1 52,224 L52,32 A20,20 0 0 1 72,12 Z M74,22 A12,12 0 0 0 62,34 L62,222 A12,12 0 0 0 74,234 L182,234 A12,12 0 0 0 194,222 L194,34 A12,12 0 0 0 182,22 Z M79,34 L177,34 A6,6 0 0 1 183,40 L183,72 A6,6 0 0 1 177,78 L79,78 A6,6 0 0 1 73,72 L73,40 A6,6 0 0 1 79,34 Z M79,96 L95,96 A6,6 0 0 1 101,102 L101,138 A6,6 0 0 1 95,144 L79,144 A6,6 0 0 1 73,138 L73,102 A6,6 0 0 1 79,96 Z M120,96 L136,96 A6,6 0 0 1 142,102 L142,138 A6,6 0 0 1 136,144 L120,144 A6,6 0 0 1 114,138 L114,102 A6,6 0 0 1 120,96 Z M161,96 L177,96 A6,6 0 0 1 183,102 L183,138 A6,6 0 0 1 177,144 L161,144 A6,6 0 0 1 155,138 L155,102 A6,6 0 0 1 161,96 Z M79,174 L95,174 A6,6 0 0 1 101,180 L101,216 A6,6 0 0 1 95,222 L79,222 A6,6 0 0 1 73,216 L73,180 A6,6 0 0 1 79,174 Z M120,174 L136,174 A6,6 0 0 1 142,180 L142,216 A6,6 0 0 1 136,222 L120,222 A6,6 0 0 1 114,216 L114,180 A6,6 0 0 1 120,174 Z M161,174 L177,174 A6,6 0 0 1 183,180 L183,216 A6,6 0 0 1 177,222 L161,222 A6,6 0 0 1 155,216 L155,180 A6,6 0 0 1 161,174 Z' },
];

const WEEKDAYS = [
  { day: 'Mon', body: 'upper', mode: 'volume' },
  { day: 'Tue', body: 'lower', mode: 'volume' },
  { day: 'Wed', body: null },
  { day: 'Thu', body: 'upper', mode: 'intensity' },
  { day: 'Fri', body: 'lower', mode: 'intensity' },
  { day: 'Sat', body: null },
  { day: 'Sun', body: null },
];

const RESET = { cur: 0, phase: 'work', restLeft: 0, restTotal: 0, restPaused: false };
const STORE_KEY = 'streetlifting.v2';
const SAVED = ['week', 'body', 'mode', 'bw', 'maxes', 'fiveRM', 'weeks', 'rest', 'rdl', 'backoff', 'round', 'names', 'cur', 'calc'];
const ON = { bg: 'color-mix(in srgb, var(--color-accent) 14%, transparent)', border: 'var(--color-accent)', fg: 'var(--color-accent-300)' };
const OFF = { bg: 'transparent', border: 'var(--color-neutral-800)', fg: 'var(--color-neutral-500)' };

const DEFAULT_STATE = {
  tab: 'session', week: 1, body: 'upper', mode: 'volume', bw: 178.4,
  maxes: { dip: 325, chin: 285, squat: 245 },
  fiveRM: { dip: 280, chin: 245, squat: 210 },
  weeks: { 1: { pct: 75, sets: 3, reps: 5 }, 2: { pct: 80, sets: 3, reps: 4 }, 3: { pct: 85, sets: 3, reps: 3 } },
  rest: { super: 90, squat: 180, rdl: 180 },
  rdl: { weight: 185, sets: 2, reps: 10 },
  backoff: 2, round: 0.5,
  calc: { chinAdded: 0, chinReps: 5, dipAdded: 0, dipReps: 5, squatWeight: 135, squatReps: 5 },
  names: { dip: 'Dip', chin: 'Close Chinup', squat: 'Squat' }, editName: null, nameDraft: '',
  cur: 0, phase: 'work', restLeft: 0, restTotal: 0, restPaused: false,
};

function loadInitialState() {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) return DEFAULT_STATE;
    const saved = JSON.parse(raw);
    const patch = {};
    SAVED.forEach((k) => { if (saved[k] !== undefined && saved[k] !== null) patch[k] = saved[k]; });
    return { ...DEFAULT_STATE, ...patch, phase: 'work', restLeft: 0, restTotal: 0, restPaused: false };
  } catch (e) {
    return DEFAULT_STATE;
  }
}

export default function App() {
  const [s, setS] = useState(loadInitialState);
  const [draft, setDraft] = useState({});
  const lastSave = useRef(null);

  const patch = (p) => setS((prev) => ({ ...prev, ...p }));
  const setPath = (path, val) => setS((prev) => {
    const [a, b] = path.split('.');
    return b ? { ...prev, [a]: { ...prev[a], [b]: val } } : { ...prev, [a]: val };
  });
  const bump = (path, delta, min, max) => setS((prev) => {
    const [a, b] = path.split('.');
    if (!b) return { ...prev, [a]: Math.min(max, Math.max(min, Math.round((prev[a] + delta) * 100) / 100)) };
    const next = { ...prev[a] };
    next[b] = Math.min(max, Math.max(min, Math.round((next[b] + delta) * 100) / 100));
    return { ...prev, [a]: next };
  });
  const bumpWeek = (wk, key, delta, min, max) => setS((prev) => {
    const weeks = { ...prev.weeks, [wk]: { ...prev.weeks[wk] } };
    weeks[wk][key] = Math.min(max, Math.max(min, Math.round((weeks[wk][key] + delta) * 100) / 100));
    return { ...prev, weeks, ...RESET };
  });

  const lname = (id) => s.names[id];

  const resetDefaults = () => {
    try { window.localStorage.removeItem(STORE_KEY); } catch (e) { /* ignore */ }
    lastSave.current = null;
    setDraft({});
    setS({ ...DEFAULT_STATE });
  };

  const alertRestDone = () => {
    // In-app sound was dropped — vibration plus the Android notification
    // (whose sound you pick under Setup → Notification sound) cover it now.
    try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) { /* ignore */ }
  };

  // ── rest-timer Android notification ──
  const [notifPerm, setNotifPerm] = useState('prompt');

  const toggleRestPause = () => setS((p) => ({ ...p, restPaused: !p.restPaused }));
  const resetRestTimer = () => setS((p) => ({ ...p, restLeft: p.restTotal, restPaused: false }));

  const enableNotif = async () => {
    try {
      const res = await LocalNotifications.requestPermissions();
      setNotifPerm(res.display);
    } catch (e) { /* unsupported */ }
  };

  const cancelDoneAlarm = async () => {
    try { await LocalNotifications.cancel({ notifications: [{ id: NOTIF_DONE_ID }] }); } catch (e) { /* ignore */ }
  };
  const cancelOngoing = async () => {
    try { await NotifChannel.cancelOngoing(); } catch (e) { /* ignore */ }
  };
  const scheduleDoneAlarm = async (secondsLeft) => {
    try {
      await LocalNotifications.schedule({
        notifications: [{
          id: NOTIF_DONE_ID,
          title: 'Rest timer',
          body: 'Rest complete — start your next set',
          channelId: CHANNEL_ALERT,
          schedule: { at: new Date(Date.now() + Math.max(1, secondsLeft) * 1000) },
          autoCancel: true,
        }],
      });
    } catch (e) { /* unsupported */ }
  };
  // Native chronometer notification: the OS ticks the displayed countdown
  // itself once posted, so we only need to post on real transitions
  // (start/pause/resume/reset) rather than every second.
  const syncOngoingNotif = async (restPaused, secondsLeft) => {
    try {
      await NotifChannel.showOngoing({
        channelId: CHANNEL_ONGOING,
        title: 'Rest timer',
        body: restPaused ? 'Paused · ' + mmss(secondsLeft) + ' left' : 'Tap Pause to hold, Reset to restart',
        counting: !restPaused,
        secondsLeft,
      });
    } catch (e) { /* unsupported */ }
  };

  useEffect(() => {
    (async () => {
      try {
        await LocalNotifications.createChannel({ id: CHANNEL_ONGOING, name: 'Rest timer progress', importance: 2, visibility: 1 });
        // Rings with the phone's actual default ALARM sound over the alarm
        // audio stream — same as the native Clock/Timer app — rather than a
        // generic notification chime.
        await NotifChannel.createAlarmChannel({ id: CHANNEL_ALERT, name: 'Rest timer complete', importance: 4, vibration: true });
        const res = await LocalNotifications.checkPermissions();
        setNotifPerm(res.display);
      } catch (e) { /* unsupported (e.g. web preview) */ }
    })();
    let handle;
    NotifChannel.addListener('restTimerAction', (n) => {
      if (n.actionId === 'pause') toggleRestPause();
      else if (n.actionId === 'reset') resetRestTimer();
    }).then((h) => { handle = h; }).catch(() => {});
    return () => { try { handle && handle.remove(); } catch (e) { /* ignore */ } };
  }, []);

  const prevNotif = useRef({ phase: 'work', restPaused: false, restLeft: 0 });
  useEffect(() => {
    const prev = prevNotif.current;
    const wasResting = prev.phase === 'rest' && prev.restLeft > 0;
    const nowResting = s.phase === 'rest' && s.restLeft > 0;
    if (nowResting) {
      const justStarted = !wasResting;
      const pauseToggled = prev.restPaused !== s.restPaused;
      const jumpedUp = s.restLeft > prev.restLeft; // reset pressed
      const changed = justStarted || pauseToggled || jumpedUp;
      if (changed) {
        if (!s.restPaused) scheduleDoneAlarm(s.restLeft);
        else cancelDoneAlarm();
        // Only re-post on real transitions — the native chronometer view
        // handles the live per-second ticking on its own from here.
        syncOngoingNotif(s.restPaused, s.restLeft);
      }
    } else if (wasResting) {
      cancelDoneAlarm();
      cancelOngoing();
    }
    prevNotif.current = { phase: s.phase, restPaused: s.restPaused, restLeft: s.restLeft };
  }, [s.phase, s.restLeft, s.restPaused]);

  useEffect(() => {
    const t = setInterval(() => {
      setS((prev) => {
        if (prev.phase === 'rest' && prev.restLeft > 0 && !prev.restPaused) {
          const left = prev.restLeft - 1;
          if (left === 0) setTimeout(alertRestDone, 0);
          return { ...prev, restLeft: left };
        }
        return prev;
      });
    }, 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    try {
      const out = {};
      SAVED.forEach((k) => { out[k] = s[k]; });
      const json = JSON.stringify(out);
      if (json !== lastSave.current) { lastSave.current = json; window.localStorage.setItem(STORE_KEY, json); }
    } catch (e) { /* ignore */ }
  }, [s]);

  const workWeight = (l, wk) => {
    const w = s.weeks[wk || s.week];
    return roundTo(s.maxes[l.id] * (w.pct / 100), s.round);
  };
  const loadLine = (l, total) => {
    if (!l.bwBased) return { load: fmt(total) + ' lb', total: fmt(total) + ' lb' };
    const added = roundTo(total - s.bw, 0.5);
    return { load: (added >= 0 ? '+' : '') + fmt(added) + ' lb', total: fmt(s.bw + added) + ' lb' };
  };

  const buildQueue = () => {
    const w = s.weeks[s.week];
    const q = [];
    const rounds = s.mode === 'intensity' ? 1 + s.backoff : w.sets;
    const add = (l, r) => {
      const opener = s.mode === 'intensity' && r === 0;
      const total = opener ? s.fiveRM[l.id] + l.step : workWeight(l);
      const reps = opener ? 5 : w.reps;
      const ll = loadLine(l, total);
      q.push({
        name: lname(l.id),
        set: opener ? '5RM opener' : s.mode === 'intensity' ? 'Backoff ' + r + ' of ' + s.backoff : 'Set ' + (r + 1) + ' of ' + w.sets,
        load: ll.load, total: ll.total, reps: reps + ' reps',
        note: opener ? 'PR attempt — last ' + fmt(s.fiveRM[l.id]) : '',
        rest: s.rest[l.rest],
      });
    };
    if (s.body === 'upper') {
      const pair = LIFTS.filter((l) => l.body === 'upper');
      for (let r = 0; r < rounds; r++) pair.forEach((l) => add(l, r));
    } else {
      const sq = LIFTS.find((l) => l.id === 'squat');
      for (let r = 0; r < rounds; r++) add(sq, r);
      for (let r = 0; r < s.rdl.sets; r++) {
        q.push({ name: 'Romanian Deadlift', set: 'Set ' + (r + 1) + ' of ' + s.rdl.sets,
          load: fmt(s.rdl.weight) + ' lb', total: fmt(s.rdl.weight) + ' lb',
          reps: s.rdl.reps + ' reps', note: '', rest: s.rest.rdl });
      }
    }
    return q;
  };

  const editRow = (label, sub, path, min, max, step) => {
    const [a, b] = path.split('.');
    const cur = b ? s[a][b] : s[a];
    return {
      label, sub, input: true, plain: false,
      raw: draft[path] != null ? draft[path] : fmt(cur),
      onChange: (e) => { const v = e.target.value; setDraft((p) => ({ ...p, [path]: v })); },
      onBlur: () => {
        const n = parseFloat(draft[path]);
        const val = isNaN(n) ? cur : Math.min(max, Math.max(min, Math.round(n * 100) / 100));
        setDraft((p) => { const d = { ...p }; delete d[path]; return d; });
        setPath(path, val);
      },
      onKey: (e) => { if (e.key === 'Enter') e.target.blur(); },
      dec: () => bump(path, -step, min, max),
      inc: () => bump(path, step, min, max),
    };
  };

  const w = s.weeks[s.week];
  const chip = (on) => (on ? ON : OFF);
  const scheme = (wk) => s.weeks[wk].sets + ' × ' + s.weeks[wk].reps;
  const schemeFull = (wk) => scheme(wk) + ' @ ' + fmt(s.weeks[wk].pct) + '%';

  const queue = useMemo(buildQueue, [s.week, s.body, s.mode, s.maxes, s.fiveRM, s.weeks, s.rest, s.rdl, s.backoff, s.round, s.names, s.bw, s.backoff]);
  const cur = Math.min(s.cur, queue.length);
  const finished = cur >= queue.length;
  const item = queue[cur] || null;
  const next = queue[cur + 1] || null;
  const resting = s.phase === 'rest';
  const restDone = resting && s.restLeft <= 0;
  const nextLabel = next ? next.name + ' · ' + next.set : 'The Last Set';
  const hot = finished || !resting || restDone;

  const primaryTap = finished
    ? () => setS((p) => ({ ...p, ...RESET }))
    : !resting
      ? () => setS((p) => ({ ...p, phase: 'rest', restLeft: item.rest, restTotal: item.rest, restPaused: false }))
      : () => setS((p) => ({ ...p, cur: cur + 1, phase: 'work', restLeft: 0, restTotal: 0, restPaused: false }));

  const bodyName = s.body === 'upper' ? 'Upper' : 'Lower';
  const modeName = s.mode === 'volume' ? 'Volume' : 'Intensity';

  const headTitle = s.tab === 'session' ? bodyName + ' — ' + modeName + ' day' : s.tab === 'week' ? 'Block' : s.tab === 'calc' ? '1RM Calculator' : 'Setup';
  const headSub = 'Week ' + s.week + ' · ' + schemeFull(s.week);

  const weekPills = [1, 2, 3].map((n) => ({ name: 'Week ' + n, scheme: scheme(n), ...chip(s.week === n), tap: () => setS((p) => ({ ...p, week: n, ...RESET })) }));

  const progPct = queue.length ? Math.round((cur / queue.length) * 100) + '%' : '0%';
  const progLabel = cur + '/' + queue.length + ' Sets';
  const queueTitle = bodyName + ' · ' + modeName;
  const queueRows = queue.map((q, i) => ({
    name: q.name, set: q.set, load: q.load, total: q.total,
    dot: i < cur ? 'var(--color-accent-800)' : i === cur ? 'var(--color-accent)' : 'var(--color-neutral-800)',
    nameFg: i === cur ? 'var(--color-text)' : i < cur ? 'var(--color-neutral-600)' : 'var(--color-neutral-400)',
    loadFg: i === cur ? 'var(--color-accent-300)' : i < cur ? 'var(--color-neutral-600)' : 'var(--color-neutral-400)',
    totalFg: i === cur ? 'var(--color-text)' : 'var(--color-neutral-600)',
  }));

  const nowKicker = finished ? 'Session complete' : resting ? 'Resting' : 'Now';
  const nowLift = finished ? 'All sets logged' : item.name;
  const nowSetLabel = finished ? queue.length + ' sets · ' + bodyName + ' ' + modeName : item.set + (item.note ? ' · ' + item.note : '');
  const clockText = finished ? '—' : resting ? mmss(s.restLeft) : mmss(item.rest);
  const clockPct = resting && s.restTotal ? Math.round((s.restLeft / s.restTotal) * 100) + '%' : '100%';
  const clockNote = finished ? 'Tap to run it again' : resting ? (restDone ? 'Rest complete' : s.restPaused ? 'Paused' : 'Next · ' + nextLabel) : 'Rest starts when you finish the set';
  const showRestControls = resting && !restDone && !finished;
  const showNotifEnable = resting && !finished && (notifPerm === 'prompt' || notifPerm === 'prompt-with-rationale');
  const primaryLabel = finished ? 'Start over' : !resting ? 'Set complete — rest ' + mmss(item.rest) : restDone ? (next ? 'Start ' + nextLabel : 'Finish session') : 'Skip rest';

  const schedule = WEEKDAYS.map((d) => {
    const rest = !d.body;
    const sel = !rest && d.body === s.body && d.mode === s.mode;
    const title = rest ? 'Rest' : (d.body === 'upper' ? 'Upper' : 'Lower') + ' — ' + (d.mode === 'volume' ? 'Volume' : 'Intensity');
    return {
      day: d.day, title,
      sub: rest ? 'Walk, mobility' : d.body === 'upper' ? lname('dip') + ' · ' + lname('chin') : lname('squat') + ' · Romanian Deadlift',
      tag: rest ? '' : d.mode === 'volume' ? scheme(s.week) : '5RM + ' + s.backoff + '×' + w.reps,
      tagFg: sel ? 'var(--color-accent)' : 'var(--color-neutral-600)',
      dayFg: sel ? 'var(--color-accent)' : 'var(--color-neutral-600)',
      titleFg: rest ? 'var(--color-neutral-600)' : 'var(--color-text)',
      edge: sel ? 'color-mix(in srgb, var(--color-accent) 45%, transparent)' : 'color-mix(in srgb, var(--color-text) 7%, transparent)',
      bg: sel ? 'color-mix(in srgb, var(--color-accent) 7%, transparent)' : rest ? 'transparent' : 'var(--color-surface)',
      cursor: rest ? 'default' : 'pointer',
      tap: rest ? () => {} : () => setS((p) => ({ ...p, tab: 'session', body: d.body, mode: d.mode, ...RESET })),
    };
  });

  const waveRows = [1, 2, 3].map((n) => ({
    name: 'Week ' + n, scheme: schemeFull(n), tag: n === s.week ? 'Current' : '',
    bg: n === s.week ? 'color-mix(in srgb, var(--color-accent) 7%, transparent)' : 'var(--color-surface)',
    edge: n === s.week ? 'color-mix(in srgb, var(--color-accent) 40%, transparent)' : 'color-mix(in srgb, var(--color-text) 7%, transparent)',
    loads: LIFTS.map((l) => ({ name: lname(l.id), value: fmt(workWeight(l, n)) })),
  }));

  const setupGroups = [
    { title: 'One rep maxes', rows: LIFTS.map((l) => ({
        ...editRow(lname(l.id), l.bwBased ? 'Bodyweight + added' : 'Bar weight', 'maxes.' + l.id, 0, 900, 2.5),
        hasName: true,
        nameEdit: s.editName === l.id, nameShow: s.editName !== l.id,
        nameRaw: s.editName === l.id ? s.nameDraft : lname(l.id),
        nameChange: (e) => patch({ nameDraft: e.target.value }),
        nameBlur: () => setS((p) => ({ ...p, names: { ...p.names, [l.id]: (p.nameDraft || '').trim() || p.names[l.id] }, editName: null, nameDraft: '' })),
        nameKey: (e) => { if (e.key === 'Enter') e.target.blur(); },
        pencilTap: () => patch({ editName: l.id, nameDraft: lname(l.id) }),
      })) },
    { title: '5RM PRs', rows: LIFTS.map((l) => editRow(lname(l.id), 'Next attempt ' + fmt(s.fiveRM[l.id] + l.step) + ' (+' + fmt(l.step) + ')', 'fiveRM.' + l.id, 0, 900, 2.5)) },
    { title: 'Romanian deadlift', rows: [
        editRow('Working weight', 'After ' + lname('squat') + ' on lower day', 'rdl.weight', 0, 700, 5),
        editRow('Sets', '', 'rdl.sets', 1, 8, 1),
        editRow('Reps', '', 'rdl.reps', 1, 20, 1),
      ] },
    { title: 'Rest', rows: [
        { label: 'Superset', sub: lname('dip') + ' + ' + lname('chin'), plain: true, value: mmss(s.rest.super), dec: () => bump('rest.super', -15, 15, 600), inc: () => bump('rest.super', 15, 15, 600) },
        { label: lname('squat'), sub: 'Between sets', plain: true, value: mmss(s.rest.squat), dec: () => bump('rest.squat', -15, 15, 600), inc: () => bump('rest.squat', 15, 15, 600) },
        { label: 'Romanian deadlift', sub: 'Between sets', plain: true, value: mmss(s.rest.rdl), dec: () => bump('rest.rdl', -15, 15, 600), inc: () => bump('rest.rdl', 15, 15, 600) },
        { label: 'Backoff sets', sub: 'After the 5RM opener', plain: true, value: String(s.backoff), dec: () => bump('backoff', -1, 0, 6), inc: () => bump('backoff', 1, 0, 6) },
      ] },
  ];

  const weekSettings = [1, 2, 3].map((n) => {
    const x = s.weeks[n];
    return { name: 'Week ' + n, knobs: [
      { label: 'Percent', value: fmt(x.pct) + '%', dec: () => bumpWeek(n, 'pct', -2.5, 30, 100), inc: () => bumpWeek(n, 'pct', 2.5, 30, 100) },
      { label: 'Sets', value: String(x.sets), dec: () => bumpWeek(n, 'sets', -1, 1, 10), inc: () => bumpWeek(n, 'sets', 1, 1, 10) },
      { label: 'Reps', value: String(x.reps), dec: () => bumpWeek(n, 'reps', -1, 1, 20), inc: () => bumpWeek(n, 'reps', 1, 1, 20) },
    ] };
  });

  const roundOpts = [0.5, 1, 2.5].map((v) => ({ label: v + ' lb', ...chip(s.round === v), tap: () => patch({ round: v }) }));

  // Epley formula: 1RM = weight × (1 + reps/30)
  const oneRM = (weight, reps) => weight * (1 + reps / 30);
  const calcSections = [
    { title: 'Chin-ups', result: fmt(oneRM(s.bw + s.calc.chinAdded, s.calc.chinReps)) + ' lb', rows: [
        editRow('Added weight', 'Plus bodyweight ' + fmt(s.bw) + ' lb', 'calc.chinAdded', -200, 400, 2.5),
        editRow('Reps', '', 'calc.chinReps', 1, 30, 1),
      ] },
    { title: 'Dips', result: fmt(oneRM(s.bw + s.calc.dipAdded, s.calc.dipReps)) + ' lb', rows: [
        editRow('Added weight', 'Plus bodyweight ' + fmt(s.bw) + ' lb', 'calc.dipAdded', -200, 400, 2.5),
        editRow('Reps', '', 'calc.dipReps', 1, 30, 1),
      ] },
    { title: 'Squats', result: fmt(oneRM(s.calc.squatWeight, s.calc.squatReps)) + ' lb', rows: [
        editRow('Barbell weight', '', 'calc.squatWeight', 0, 900, 5),
        editRow('Reps', '', 'calc.squatReps', 1, 30, 1),
      ] },
  ];

  const stepBtn = (label, onClick) => (
    <button onClick={onClick} style={{ width: 36, height: 36, flex: 'none', borderRadius: 10, border: '1px solid var(--color-neutral-800)', background: 'transparent', color: 'var(--color-text)', font: '400 18px/1 var(--font-heading)', cursor: 'pointer' }}>{label}</button>
  );

  return (
    <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--color-bg)', color: 'var(--color-text)', fontFamily: 'var(--font-body)' }}>

      <div style={{ padding: 'calc(env(safe-area-inset-top, 24px) + 12px) 16px 12px', display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ font: '500 19px/1.15 var(--font-heading)', letterSpacing: '-.02em' }}>{headTitle}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ font: '600 15px/1 var(--font-heading)', fontVariantNumeric: 'tabular-nums' }}>{fmt(s.bw)}</div>
          <div style={{ fontSize: 9.5, letterSpacing: '.08em', color: 'var(--color-neutral-600)', marginTop: 3 }}>lbs · with belt</div>
        </div>
      </div>

      <div style={{ flex: 1, overflow: 'auto', padding: '6px 16px 18px' }}>

        {s.tab === 'session' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 11, padding: '11px 13px', borderRadius: 14, background: 'var(--color-surface)', boxShadow: 'var(--shadow-sm)' }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 10, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--color-accent)' }}>Morning weigh-in</div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 6 }}>
                  <span style={{ font: '600 28px/1 var(--font-heading)', letterSpacing: '-.03em', fontVariantNumeric: 'tabular-nums' }}>{fmt(s.bw)}</span>
                  <span style={{ fontSize: 11, color: 'var(--color-neutral-600)' }}>lb</span>
                </div>
              </div>
              {stepBtn('−', () => bump('bw', -0.2, 80, 400))}
              {stepBtn('+', () => bump('bw', 0.2, 80, 400))}
            </div>

            <div style={{ display: 'flex', gap: 7 }}>
              <button onClick={() => setS((p) => ({ ...p, body: 'upper', ...RESET }))} style={{ flex: 1, padding: 10, borderRadius: 10, border: `1px solid ${chip(s.body === 'upper').border}`, background: chip(s.body === 'upper').bg, color: chip(s.body === 'upper').fg, font: '500 13px var(--font-heading)', cursor: 'pointer' }}>Upper</button>
              <button onClick={() => setS((p) => ({ ...p, body: 'lower', ...RESET }))} style={{ flex: 1, padding: 10, borderRadius: 10, border: `1px solid ${chip(s.body === 'lower').border}`, background: chip(s.body === 'lower').bg, color: chip(s.body === 'lower').fg, font: '500 13px var(--font-heading)', cursor: 'pointer' }}>Lower</button>
              <span style={{ width: 9 }}></span>
              <button onClick={() => setS((p) => ({ ...p, mode: 'volume', ...RESET }))} style={{ flex: 1, padding: 10, borderRadius: 10, border: `1px solid ${chip(s.mode === 'volume').border}`, background: chip(s.mode === 'volume').bg, color: chip(s.mode === 'volume').fg, font: '500 13px var(--font-heading)', cursor: 'pointer' }}>Volume</button>
              <button onClick={() => setS((p) => ({ ...p, mode: 'intensity', ...RESET }))} style={{ flex: 1, padding: 10, borderRadius: 10, border: `1px solid ${chip(s.mode === 'intensity').border}`, background: chip(s.mode === 'intensity').bg, color: chip(s.mode === 'intensity').fg, font: '500 13px var(--font-heading)', cursor: 'pointer' }}>Intensity</button>
            </div>

            <div style={{ display: 'flex', gap: 7 }}>
              {weekPills.map((wp) => (
                <button key={wp.name} onClick={wp.tap} style={{ flex: 1, padding: '9px 6px', borderRadius: 11, border: `1px solid ${wp.border}`, background: wp.bg, color: wp.fg, cursor: 'pointer', fontFamily: 'var(--font-body)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{wp.name}</span>
                  <span style={{ fontSize: 10.5, letterSpacing: '.02em', opacity: .8 }}>{wp.scheme}</span>
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ flex: 1, height: 4, borderRadius: 2, background: 'var(--color-neutral-900)', overflow: 'hidden' }}>
                <div style={{ height: '100%', borderRadius: 2, background: 'var(--color-accent)', width: progPct }}></div>
              </div>
              <span style={{ fontSize: 11, color: 'var(--color-neutral-500)', fontVariantNumeric: 'tabular-nums' }}>{progLabel}</span>
            </div>

            <div style={{ borderRadius: 16, background: 'var(--color-surface)', boxShadow: 'var(--shadow-md)', overflow: 'hidden' }}>
              <div style={{ padding: '14px 15px 13px', background: 'color-mix(in srgb, var(--color-accent) 7%, transparent)', display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 10, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--color-accent)' }}>{nowKicker}</div>
                  <div style={{ font: '500 22px/1.15 var(--font-heading)', letterSpacing: '-.02em', marginTop: 7 }}>{nowLift}</div>
                  <div style={{ fontSize: 12, color: 'var(--color-neutral-500)', marginTop: 5 }}>{nowSetLabel}</div>
                </div>
                {!finished && (
                  <div style={{ textAlign: 'right', flex: 'none' }}>
                    <div style={{ font: '600 30px/1 var(--font-heading)', color: 'var(--color-accent)', letterSpacing: '-.03em', fontVariantNumeric: 'tabular-nums' }}>{item.load}</div>
                    <div style={{ fontSize: 11, color: 'var(--color-neutral-500)', marginTop: 7 }}>{item.reps}</div>
                    <div style={{ fontSize: 11, color: 'var(--color-neutral-600)', marginTop: 4, fontVariantNumeric: 'tabular-nums' }}>{'Total load ' + item.total}</div>
                  </div>
                )}
              </div>

              <div style={{ padding: '18px 15px 15px', display: 'flex', flexDirection: 'column', gap: 13, alignItems: 'center' }}>
                <div style={{ font: '600 58px/1 var(--font-heading)', letterSpacing: '-.045em', fontVariantNumeric: 'tabular-nums', color: resting ? 'var(--color-accent)' : 'var(--color-neutral-600)' }}>{clockText}</div>
                <div style={{ width: '100%', height: 4, borderRadius: 2, background: 'var(--color-neutral-900)', overflow: 'hidden' }}><div style={{ height: '100%', borderRadius: 2, background: resting ? 'var(--color-accent)' : 'var(--color-neutral-600)', width: clockPct }}></div></div>
                <div style={{ fontSize: 12, color: 'var(--color-neutral-500)', textAlign: 'center' }}>{clockNote}</div>
                {showRestControls && (
                  <div style={{ display: 'flex', gap: 8, width: '100%' }}>
                    <button onClick={toggleRestPause} style={{ flex: 1, padding: 11, borderRadius: 10, border: '1px solid var(--color-neutral-800)', background: 'transparent', color: 'var(--color-neutral-300)', font: '500 13px var(--font-body)', cursor: 'pointer' }}>{s.restPaused ? 'Resume' : 'Pause'}</button>
                    <button onClick={resetRestTimer} style={{ flex: 1, padding: 11, borderRadius: 10, border: '1px solid var(--color-neutral-800)', background: 'transparent', color: 'var(--color-neutral-300)', font: '500 13px var(--font-body)', cursor: 'pointer' }}>Reset</button>
                  </div>
                )}
                <button onClick={primaryTap} style={{ width: '100%', padding: 18, borderRadius: 14, border: `1px solid ${hot ? 'var(--color-accent)' : 'var(--color-neutral-800)'}`, background: hot ? 'color-mix(in srgb, var(--color-accent) 12%, transparent)' : 'transparent', color: hot ? 'var(--color-accent)' : 'var(--color-neutral-500)', font: '500 16px var(--font-heading)', cursor: 'pointer' }}>{primaryLabel}</button>
                {!finished && cur > 0 && (
                  <button onClick={() => setS((p) => ({ ...p, cur: Math.max(0, cur - 1), phase: 'work', restLeft: 0, restTotal: 0, restPaused: false }))} style={{ border: 0, background: 'transparent', color: 'var(--color-neutral-600)', font: '400 12px var(--font-body)', cursor: 'pointer', padding: '2px 6px' }}>Back a set</button>
                )}
                {showNotifEnable && (
                  <button onClick={enableNotif} style={{ border: 0, background: 'transparent', color: 'var(--color-neutral-600)', font: '400 11px var(--font-body)', cursor: 'pointer', padding: '2px 6px' }}>Enable rest-timer notifications</button>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '2px 2px 8px' }}>
                <span style={{ flex: 1, fontSize: 10, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--color-neutral-600)' }}>{queueTitle}</span>
                <span style={{ width: 78, textAlign: 'right', fontSize: 9, letterSpacing: '.07em', textTransform: 'uppercase', color: 'var(--color-neutral-600)' }}>Added weight</span>
                <span style={{ width: 70, textAlign: 'right', fontSize: 9, letterSpacing: '.07em', textTransform: 'uppercase', color: 'var(--color-neutral-600)' }}>Total load</span>
              </div>
              {queueRows.map((q, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 2px', background: 'linear-gradient(to right,transparent,color-mix(in srgb, var(--color-text) 7%, transparent) 20px,color-mix(in srgb, var(--color-text) 7%, transparent) calc(100% - 20px),transparent) no-repeat bottom/100% 1px' }}>
                  <span style={{ width: 6, height: 6, flex: 'none', borderRadius: '50%', background: q.dot }}></span>
                  <span style={{ width: 88, flex: 'none', fontSize: 12.5, color: q.nameFg }}>{q.name}</span>
                  <span style={{ flex: 1, minWidth: 0, fontSize: 11, color: 'var(--color-neutral-600)' }}>{q.set}</span>
                  <span style={{ width: 78, textAlign: 'right', font: '500 13.5px var(--font-heading)', color: q.loadFg, fontVariantNumeric: 'tabular-nums' }}>{q.load}</span>
                  <span style={{ width: 70, textAlign: 'right', font: '500 13.5px var(--font-heading)', color: q.totalFg, fontVariantNumeric: 'tabular-nums' }}>{q.total}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {s.tab === 'week' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span style={{ fontSize: 10, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--color-neutral-600)' }}>{headSub}</span>
              {schedule.map((d, i) => (
                <button key={i} onClick={d.tap} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 13px', borderRadius: 12, border: `1px solid ${d.edge}`, background: d.bg, color: 'var(--color-text)', cursor: d.cursor, textAlign: 'left', fontFamily: 'var(--font-body)', width: '100%' }}>
                  <span style={{ width: 36, flex: 'none', fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', color: d.dayFg }}>{d.day}</span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', font: '500 14.5px var(--font-heading)', color: d.titleFg }}>{d.title}</span>
                    <span style={{ display: 'block', fontSize: 11, color: 'var(--color-neutral-600)', marginTop: 3 }}>{d.sub}</span>
                  </span>
                  <span style={{ fontSize: 11, color: d.tagFg, fontVariantNumeric: 'tabular-nums' }}>{d.tag}</span>
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span style={{ fontSize: 10, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--color-neutral-600)' }}>The wave</span>
              {waveRows.map((wr, i) => (
                <div key={i} style={{ padding: '12px 13px', borderRadius: 12, background: wr.bg, boxShadow: `0 0 0 1px ${wr.edge}`, display: 'flex', flexDirection: 'column', gap: 9 }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 9 }}>
                    <span style={{ font: '500 15px var(--font-heading)' }}>{wr.name}</span>
                    <span style={{ fontSize: 11.5, color: 'var(--color-neutral-500)' }}>{wr.scheme}</span>
                    <span style={{ flex: 1 }}></span>
                    <span style={{ fontSize: 10, letterSpacing: '.06em', textTransform: 'uppercase', color: 'var(--color-accent)' }}>{wr.tag}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {wr.loads.map((l, j) => (
                      <div key={j} style={{ flex: 1, padding: '8px 9px', borderRadius: 9, background: 'color-mix(in srgb, var(--color-text) 4%, transparent)' }}>
                        <div style={{ fontSize: 9.5, letterSpacing: '.06em', textTransform: 'uppercase', color: 'var(--color-neutral-600)' }}>{l.name}</div>
                        <div style={{ font: '600 15px/1 var(--font-heading)', marginTop: 6, fontVariantNumeric: 'tabular-nums' }}>{l.value}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {s.tab === 'setup' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {setupGroups.map((g, gi) => (
              <div key={gi} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <span style={{ fontSize: 10, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--color-neutral-600)' }}>{g.title}</span>
                {g.rows.map((r, ri) => (
                  <div key={ri} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 12, background: 'var(--color-surface)', boxShadow: 'var(--shadow-sm)' }}>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      {r.hasName ? (
                        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          {r.nameEdit ? (
                            <input className="input" type="text" value={r.nameRaw} onChange={r.nameChange} onBlur={r.nameBlur} onKeyDown={r.nameKey} autoFocus style={{ font: '500 14px var(--font-body)', padding: '5px 8px', minHeight: 30 }} />
                          ) : (
                            <span style={{ fontSize: 14, fontWeight: 500 }}>{r.label}</span>
                          )}
                          <button onClick={r.pencilTap} style={{ width: 26, height: 26, flex: 'none', display: 'grid', placeItems: 'center', border: 0, borderRadius: 7, background: 'transparent', color: 'var(--color-neutral-600)', cursor: 'pointer' }}>
                            <svg width="13" height="13" viewBox="0 0 256 256" fill="currentColor"><path d="M227.31,73.37,182.63,28.68a16,16,0,0,0-22.63,0L36.69,152A15.86,15.86,0,0,0,32,163.31V208a16,16,0,0,0,16,16H92.69A15.86,15.86,0,0,0,104,219.31L227.31,96a16,16,0,0,0,0-22.63ZM92.69,208H48V163.31l88-88L180.69,120ZM192,108.68,147.31,64l24-24L216,84.68Z"></path></svg>
                          </button>
                        </span>
                      ) : (
                        <span style={{ display: 'block', fontSize: 14, fontWeight: 500 }}>{r.label}</span>
                      )}
                      <span style={{ display: 'block', fontSize: 10.5, color: 'var(--color-neutral-600)', marginTop: 2 }}>{r.sub}</span>
                    </span>
                    <button onClick={r.dec} style={{ width: 36, height: 36, flex: 'none', borderRadius: 10, border: '1px solid var(--color-neutral-800)', background: 'transparent', color: 'var(--color-text)', font: '400 18px/1 var(--font-heading)', cursor: 'pointer' }}>−</button>
                    {r.input ? (
                      <input className="input" type="text" inputMode="decimal" value={r.raw} onChange={r.onChange} onBlur={r.onBlur} onKeyDown={r.onKey} style={{ width: 74, textAlign: 'center', font: '600 16px var(--font-heading)', fontVariantNumeric: 'tabular-nums', padding: '7px 4px', background: 'color-mix(in srgb, var(--color-text) 5%, transparent)' }} />
                    ) : (
                      <span style={{ width: 74, textAlign: 'center', font: '600 17px/1 var(--font-heading)', fontVariantNumeric: 'tabular-nums' }}>{r.value}</span>
                    )}
                    <button onClick={r.inc} style={{ width: 36, height: 36, flex: 'none', borderRadius: 10, border: '1px solid var(--color-neutral-800)', background: 'transparent', color: 'var(--color-text)', font: '400 18px/1 var(--font-heading)', cursor: 'pointer' }}>+</button>
                  </div>
                ))}
              </div>
            ))}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span style={{ fontSize: 10, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--color-neutral-600)' }}>Program parameters</span>
              {weekSettings.map((ws, i) => (
                <div key={i} style={{ padding: 12, borderRadius: 12, background: 'var(--color-surface)', boxShadow: 'var(--shadow-sm)', display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <span style={{ font: '500 14px var(--font-heading)' }}>{ws.name}</span>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {ws.knobs.map((k, j) => (
                      <div key={j} style={{ flex: 1, minWidth: 94, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, padding: '7px 3px', borderRadius: 10, background: 'color-mix(in srgb, var(--color-text) 4%, transparent)' }}>
                        <span style={{ fontSize: 9.5, letterSpacing: '.07em', textTransform: 'uppercase', color: 'var(--color-neutral-600)' }}>{k.label}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                          <button onClick={k.dec} style={{ width: 25, height: 25, flex: 'none', borderRadius: 8, border: '1px solid var(--color-neutral-800)', background: 'transparent', color: 'var(--color-text)', font: '400 14px/1 var(--font-heading)', cursor: 'pointer' }}>−</button>
                          <span style={{ minWidth: 32, textAlign: 'center', font: '600 15px/1 var(--font-heading)', fontVariantNumeric: 'tabular-nums' }}>{k.value}</span>
                          <button onClick={k.inc} style={{ width: 25, height: 25, flex: 'none', borderRadius: 8, border: '1px solid var(--color-neutral-800)', background: 'transparent', color: 'var(--color-text)', font: '400 14px/1 var(--font-heading)', cursor: 'pointer' }}>+</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span style={{ fontSize: 10, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--color-neutral-600)' }}>Round working weight to</span>
              <div style={{ display: 'flex', gap: 7 }}>
                {roundOpts.map((o, i) => (
                  <button key={i} onClick={o.tap} style={{ flex: 1, padding: 11, borderRadius: 10, border: `1px solid ${o.border}`, background: o.bg, color: o.fg, font: '500 13px var(--font-heading)', cursor: 'pointer' }}>{o.label}</button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 13px', borderRadius: 12, background: 'color-mix(in srgb, var(--color-text) 3%, transparent)', boxShadow: 'var(--shadow-sm)' }}>
              <span style={{ flex: 1, fontSize: 11.5, lineHeight: 1.5, color: 'var(--color-neutral-500)' }}>Everything here saves on this device and survives closing the app.</span>
              <button onClick={resetDefaults} style={{ flex: 'none', padding: '8px 12px', borderRadius: 9, border: '1px solid var(--color-neutral-800)', background: 'transparent', color: 'var(--color-neutral-400)', font: '500 11.5px var(--font-heading)', cursor: 'pointer' }}>Reset</button>
            </div>
          </div>
        )}

        {s.tab === 'calc' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {calcSections.map((g, gi) => (
              <div key={gi} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <span style={{ fontSize: 10, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--color-neutral-600)' }}>{g.title}</span>
                {g.rows.map((r, ri) => (
                  <div key={ri} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 12, background: 'var(--color-surface)', boxShadow: 'var(--shadow-sm)' }}>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: 'block', fontSize: 14, fontWeight: 500 }}>{r.label}</span>
                      <span style={{ display: 'block', fontSize: 10.5, color: 'var(--color-neutral-600)', marginTop: 2 }}>{r.sub}</span>
                    </span>
                    <button onClick={r.dec} style={{ width: 36, height: 36, flex: 'none', borderRadius: 10, border: '1px solid var(--color-neutral-800)', background: 'transparent', color: 'var(--color-text)', font: '400 18px/1 var(--font-heading)', cursor: 'pointer' }}>−</button>
                    <input className="input" type="text" inputMode="decimal" value={r.raw} onChange={r.onChange} onBlur={r.onBlur} onKeyDown={r.onKey} style={{ width: 74, textAlign: 'center', font: '600 16px var(--font-heading)', fontVariantNumeric: 'tabular-nums', padding: '7px 4px', background: 'color-mix(in srgb, var(--color-text) 5%, transparent)' }} />
                    <button onClick={r.inc} style={{ width: 36, height: 36, flex: 'none', borderRadius: 10, border: '1px solid var(--color-neutral-800)', background: 'transparent', color: 'var(--color-text)', font: '400 18px/1 var(--font-heading)', cursor: 'pointer' }}>+</button>
                  </div>
                ))}
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 15px', borderRadius: 14, background: 'color-mix(in srgb, var(--color-accent) 7%, transparent)', boxShadow: 'var(--shadow-sm)' }}>
                  <span style={{ flex: 1, fontSize: 11, letterSpacing: '.06em', textTransform: 'uppercase', color: 'var(--color-accent)' }}>Estimated 1RM</span>
                  <span style={{ font: '600 26px/1 var(--font-heading)', letterSpacing: '-.02em', color: 'var(--color-accent)', fontVariantNumeric: 'tabular-nums' }}>{g.result}</span>
                </div>
              </div>
            ))}
            <span style={{ fontSize: 10.5, lineHeight: 1.6, color: 'var(--color-neutral-600)' }}>Epley formula: weight × (1 + reps ÷ 30). Chin-ups and dips use bodyweight plus added weight; squats use barbell weight.</span>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', padding: '8px 10px calc(env(safe-area-inset-bottom, 8px) + 10px)', background: 'color-mix(in srgb, var(--color-surface) 40%, var(--color-bg))', boxShadow: '0 -1px 0 color-mix(in srgb, var(--color-text) 7%, transparent)' }}>
        {TABS.map((t) => (
          <button key={t.id} onClick={() => patch({ tab: t.id })} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, padding: '7px 0', border: 0, background: 'transparent', color: s.tab === t.id ? 'var(--color-accent)' : 'var(--color-neutral-600)', cursor: 'pointer', fontFamily: 'var(--font-body)' }}>
            <svg width="22" height="22" viewBox="0 0 256 256" fill="currentColor"><path d={t.d}></path></svg>
            <span style={{ fontSize: 10, letterSpacing: '.02em' }}>{t.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
