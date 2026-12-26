// Meeting gap finder: reads a calendar file (.ics) or typed times IN THE BROWSER and suggests a two-minute move between
// meetings. Only start and end times are ever read: titles, places, notes and people are skipped line by line, and
// nothing here is sent anywhere. Pure functions (tools/ui/gaps_test.mjs runs them in node).
//   readCalendar(text, day) -> {busy: [[startMin, endMin]], zoneGuess, count}     minutes since midnight, local time
//   readTimes(text) -> {busy, bad: [pieces it could not read]}
//   findGaps(busy, {from, to, not}) -> [{at, len, start, end}]    at = when to move
//   calendarFile(day, slots) -> an .ics the player can add to their own calendar

const WINDOWS_ZONES = { // Outlook writes Windows zone names; the ones offices use most
  'Eastern Standard Time': 'America/New_York', 'US Eastern Standard Time': 'America/Indiana/Indianapolis', 'Central Standard Time': 'America/Chicago',
  'Canada Central Standard Time': 'America/Regina', 'Mountain Standard Time': 'America/Denver', 'US Mountain Standard Time': 'America/Phoenix',
  'Pacific Standard Time': 'America/Los_Angeles', 'Alaskan Standard Time': 'America/Anchorage', 'Atlantic Standard Time': 'America/Halifax',
  'Newfoundland Standard Time': 'America/St_Johns', 'Hawaiian Standard Time': 'Pacific/Honolulu', 'E. South America Standard Time': 'America/Sao_Paulo',
  'GMT Standard Time': 'Europe/London', 'Greenwich Standard Time': 'Atlantic/Reykjavik', 'W. Europe Standard Time': 'Europe/Berlin',
  'Romance Standard Time': 'Europe/Paris', 'Central Europe Standard Time': 'Europe/Budapest', 'Central European Standard Time': 'Europe/Warsaw',
  'FLE Standard Time': 'Europe/Kiev', 'GTB Standard Time': 'Europe/Bucharest', 'E. Europe Standard Time': 'Europe/Chisinau', 'Russian Standard Time': 'Europe/Moscow',
  'Turkey Standard Time': 'Europe/Istanbul', 'Israel Standard Time': 'Asia/Jerusalem', 'South Africa Standard Time': 'Africa/Johannesburg',
  'Arabian Standard Time': 'Asia/Dubai', 'India Standard Time': 'Asia/Kolkata', 'China Standard Time': 'Asia/Shanghai', 'Singapore Standard Time': 'Asia/Singapore',
  'Tokyo Standard Time': 'Asia/Tokyo', 'Korea Standard Time': 'Asia/Seoul', 'AUS Eastern Standard Time': 'Australia/Sydney', 'E. Australia Standard Time': 'Australia/Brisbane',
  'W. Australia Standard Time': 'Australia/Perth', 'New Zealand Standard Time': 'Pacific/Auckland', UTC: 'UTC',
};
const DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const DAY = 86400000, MIN = 60000;

// "2026-12-28 09:00 on the wall in zone" -> a real moment. Wall times are kept as UTC numbers so that repeating
// meetings stay at 09:00 when the clocks change.
function wallToTime(wall, zone) {
  if (zone === 'UTC') return wall;
  if (!zone) { const d = new Date(wall); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes()).getTime(); }
  const f = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' });
  const shown = (t) => { const p = Object.fromEntries(f.formatToParts(new Date(t)).map((x) => [x.type, +x.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute); };
  let t = wall;
  for (let i = 0; i < 3; i++) t += wall - shown(t);
  return t;
}

function parseStamp(value, params) {
  const m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?$/.exec(value.trim());
  if (!m) return null;
  const wall = Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0));
  let zone = m[7] ? 'UTC' : null, guess = false;
  const tz = !m[7] && /TZID="?([^";:]+)"?/i.exec(params);
  if (tz) {
    zone = WINDOWS_ZONES[tz[1]] || tz[1].replace(/^\/[^/]+\/[^/]+\//, '');
    try { new Intl.DateTimeFormat('en-US', { timeZone: zone }); } catch (e) { zone = null; guess = true; }
  }
  return { wall, zone, guess, allDay: !m[4] };
}

function parseDuration(v) {
  const m = /^\+?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:\d+S)?)?$/.exec(v.trim());
  return m ? ((+m[1] || 0) * 7 * 24 * 60 + (+m[2] || 0) * 24 * 60 + (+m[3] || 0) * 60 + (+m[4] || 0)) * MIN : 0;
}

// Wall-clock starts of a repeating meeting between lo and hi (wall numbers). Daily, weekly (BYDAY), monthly and yearly
// on the same date or the nth weekday: what calendars write for work meetings.
function repeats(start, rule, lo, hi, zone) {
  const r = Object.fromEntries(rule.split(';').map((x) => x.split('=').map((y) => y.trim().toUpperCase())));
  const step = Math.max(1, +r.INTERVAL || 1), max = r.COUNT ? +r.COUNT : Infinity;
  let until = Infinity;
  if (r.UNTIL) {
    const u = parseStamp(r.UNTIL, '');
    if (u) until = u.allDay ? u.wall + DAY - 1 : u.zone === 'UTC' ? { t: u.wall } : u.wall;
  }
  const past = (w) => (typeof until === 'object' ? wallToTime(w, zone) > until.t : w > until);
  const by = (r.BYDAY || '').split(',').filter(Boolean).map((x) => { const m = /^([+-]?\d+)?(SU|MO|TU|WE|TH|FR|SA)$/.exec(x); return m && { n: +(m[1] || 0), d: DAYS.indexOf(m[2]) }; }).filter(Boolean);
  const out = [], s = new Date(start), clock = start % DAY;
  let n = 0;
  const add = (w) => { // false = stop
    if (w < start) return true;
    if (past(w) || n >= max || w > hi) return false;
    n++;
    if (w >= lo) out.push(w);
    return true;
  };
  if (r.FREQ === 'DAILY') {
    for (let w = start, i = 0; i < 20000; i++, w += step * DAY) {
      if (by.length && !by.some((b) => b.d === new Date(w).getUTCDay())) { if (w > hi) break; continue; }
      if (!add(w)) break;
    }
  } else if (r.FREQ === 'WEEKLY') {
    const wk = r.WKST === 'SU' ? 0 : 1, days = (by.length ? by.map((b) => b.d) : [s.getUTCDay()]).map((d) => (d - wk + 7) % 7).sort((a, b) => a - b);
    const first = start - clock - ((s.getUTCDay() - wk + 7) % 7) * DAY;
    out: for (let i = 0; i < 4000; i++) for (const d of days) if (!add(first + i * step * 7 * DAY + d * DAY + clock)) break out;
  } else if (r.FREQ === 'MONTHLY' || r.FREQ === 'YEARLY') {
    const jump = r.FREQ === 'YEARLY' ? 12 * step : step;
    const dates = (r.BYMONTHDAY || '').split(',').filter(Boolean).map(Number), pos = +r.BYSETPOS || 0;
    outer: for (let i = 0; i < 1200; i++) {
      const y = s.getUTCFullYear(), mo = s.getUTCMonth() + i * jump, last = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
      let list = [];
      if (by.length) {
        for (const b of by) {
          const f = 1 + ((b.d - new Date(Date.UTC(y, mo, 1)).getUTCDay() + 7) % 7), all = [];
          for (let d = f; d <= last; d += 7) all.push(d);
          if (!b.n) list.push(...all); else { const d = b.n > 0 ? all[b.n - 1] : all[all.length + b.n]; if (d) list.push(d); }
        }
        list.sort((a, b) => a - b);
        if (pos) list = [pos > 0 ? list[pos - 1] : list[list.length + pos]].filter(Boolean);
      } else list = (dates.length ? dates.map((d) => (d < 0 ? last + 1 + d : d)) : [s.getUTCDate()]).filter((d) => d >= 1 && d <= last).sort((a, b) => a - b);
      if (Date.UTC(y, mo, 1) > hi) break;
      for (const d of list) if (!add(Date.UTC(y, mo, d) + clock)) break outer;
    }
  } else add(start);
  return out;
}

export function readCalendar(text, day = new Date()) {
  const lines = String(text || '').replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n');
  if (!lines.some((l) => /^BEGIN:VCALENDAR/i.test(l))) throw new Error('That does not look like a calendar file. Choose one that ends in .ics.');
  const events = [];
  let ev = null, depth = 0, zoneGuess = false;
  for (const l of lines) {
    const up = l.slice(0, 40).toUpperCase();
    if (up.startsWith('BEGIN:VEVENT')) { ev = { ex: [] }; depth = 0; continue; }
    if (!ev) continue;
    if (up.startsWith('END:VEVENT')) { if (ev.start) events.push(ev); ev = null; continue; }
    if (up.startsWith('BEGIN:')) { depth++; continue; }
    if (up.startsWith('END:')) { depth--; continue; }
    if (depth) continue; // alarms inside a meeting
    const m = /^(DTSTART|DTEND|DURATION|RRULE|EXDATE|RDATE|RECURRENCE-ID|UID|STATUS|TRANSP|X-MICROSOFT-CDO-BUSYSTATUS)((?:;(?:"[^"]*"|[^":])*)?):(.*)$/i.exec(l);
    if (!m) continue; // titles, people, places, notes: never looked at
    const key = m[1].toUpperCase(), par = m[2] || '', v = m[3];
    if (key === 'DTSTART') { ev.start = parseStamp(v, par); if (ev.start && ev.start.guess) zoneGuess = true; }
    else if (key === 'DTEND') ev.end = parseStamp(v, par);
    else if (key === 'DURATION') ev.dur = parseDuration(v);
    else if (key === 'RRULE') ev.rule = v;
    else if (key === 'EXDATE') v.split(',').forEach((x) => { const s = parseStamp(x, par); if (s) ev.ex.push(s); });
    else if (key === 'RECURRENCE-ID') ev.rid = parseStamp(v, par);
    else if (key === 'UID') ev.uid = v;
    else if (key === 'STATUS') ev.off = ev.off || /CANCELLED/i.test(v);
    else if (/TRANSPARENT|^FREE$/i.test(v.trim())) ev.free = true;
  }
  const time = (s) => wallToTime(s.wall, s.zone);
  const d0 = new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime(), d1 = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1).getTime();
  const moved = {}; // uid -> original times of single meetings that were moved or cancelled
  for (const e of events) if (e.rid) (moved[e.uid] = moved[e.uid] || []).push(e.rid.allDay ? { day: e.rid.wall } : { t: time(e.rid) });
  const busy = [];
  for (const e of events) {
    if (e.off || e.free || e.start.allDay) continue; // all-day entries (birthdays, "working from home") are not meetings
    const t0 = time(e.start), len = e.end ? time(e.end) - t0 : e.dur || 0;
    if (len <= 0) continue;
    const lo = Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) - 2 * DAY - len, hi = lo + 5 * DAY + 2 * len;
    const walls = e.rule && !e.rid ? repeats(e.start.wall, e.rule, lo, hi, e.start.zone) : [e.start.wall];
    for (const w of walls) {
      const t = wallToTime(w, e.start.zone);
      if (t >= d1 || t + len <= d0) continue;
      const dayOf = w - (w % DAY);
      if (e.ex.some((x) => (x.allDay ? x.wall === dayOf : time(x) === t))) continue;
      if (!e.rid && (moved[e.uid] || []).some((x) => ('day' in x ? x.day === dayOf : x.t === t))) continue;
      const mins = (x) => { const d = new Date(x); return d.getHours() * 60 + d.getMinutes(); };
      busy.push([t <= d0 ? 0 : mins(t), t + len >= d1 ? 1440 : mins(t + len)]);
    }
  }
  return { busy: tidy(busy), zoneGuess, count: busy.length };
}

// "9-10, 10:30 to 11:15, 1pm-2pm, 14h-15h30"
export function readTimes(text) {
  const busy = [], bad = [];
  const one = (h, m, ap) => { h = +h; m = +(m || 0); if (ap && (h < 1 || h > 12)) return NaN; if (ap) h = (h % 12) + (/p/i.test(ap) ? 12 : 0); return h > 24 || m > 59 || h * 60 + m > 1440 ? NaN : h * 60 + m; };
  for (const piece of String(text || '').split(/[,;\n]+|\band\b/i).map((x) => x.trim()).filter(Boolean)) {
    const m = /^(\d{1,2})(?:[:.h](\d{2})?)?\s*([ap]\.?m?\.?)?\s*(?:-|–|—|to|until|till)\s*(\d{1,2})(?:[:.h](\d{2})?)?\s*([ap]\.?m?\.?)?$/i.exec(piece);
    if (!m) { bad.push(piece); continue; }
    let a = one(m[1], m[2], m[3] || (m[6] && +m[1] <= 12 && +m[1] <= +m[4] && +m[4] !== 12 ? m[6] : '')), b = one(m[4], m[5], m[6]);
    if (!m[3] && !m[6]) { // "1-2" in an office means the afternoon
      if (+m[1] >= 1 && +m[1] <= 6) a += 720;
      if (b <= a && b + 720 <= 1440) b += 720;
    }
    if (!(b > a)) { bad.push(piece); continue; }
    busy.push([a, b]);
  }
  return { busy: tidy(busy), bad };
}

export function tidy(list) {
  const out = [];
  for (const [a, b] of [...list].sort((x, y) => x[0] - y[0])) {
    const last = out[out.length - 1];
    if (last && a <= last[1]) last[1] = Math.max(last[1], b);
    else out.push([a, b]);
  }
  return out;
}

// One suggestion per gap of 5 minutes or more, two minutes after the meeting before it, never in the last 2 minutes
// before the next one; long gaps get one move every 90 minutes. At most 6 a day: nobody needs more nagging than that.
export function findGaps(busy, { from = 540, to = 1020, now = 0, max = 6 } = {}) {
  const list = tidy(busy).filter(([a, b]) => b > from && a < to);
  const free = [];
  let t = from;
  for (const [a, b] of list) { if (a > t) free.push([t, a]); t = Math.max(t, b); }
  if (t < to) free.push([t, to]);
  const out = [];
  for (const [a, b] of free) {
    if (b - a < 5) continue;
    const lead = b - a >= 10 ? 2 : 1;
    for (let at = a === from && a !== 0 && !list.some((x) => x[1] === a) ? a + Math.min(60, Math.floor((b - a) / 2)) : a + lead; at + 4 <= b; at += 90) {
      if (at < now) continue;
      const room = b - at - 2;
      out.push({ at, start: a, end: b, len: room >= 6 ? 3 : 1 });
    }
  }
  if (out.length <= max) return out;
  return Array.from({ length: max }, (_, i) => out[Math.round((i * (out.length - 1)) / (max - 1))]);
}

export const clock = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

export function calendarFile(day, slots, link = 'https://poundfighter.com') {
  const p = (n) => String(n).padStart(2, '0');
  const at = (min) => `${day.getFullYear()}${p(day.getMonth() + 1)}${p(day.getDate())}T${p(Math.floor(min / 60))}${p(min % 60)}00`;
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const rows = slots.flatMap((s) => ['BEGIN:VEVENT', `UID:pf-${at(s.at)}@poundfighter.com`, `DTSTAMP:${stamp}`, `DTSTART:${at(s.at)}`, `DTEND:${at(s.at + 2)}`,
    'SUMMARY:Two-minute move', `DESCRIPTION:${link}`, 'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Two-minute move', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT']);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PoundFighter//Gap finder//EN', ...rows, 'END:VCALENDAR', ''].join('\r\n');
}
