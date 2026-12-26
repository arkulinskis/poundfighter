/* The meeting gap finder's rules (theme/assets/app/js/gaps.js) and the versions + rest rules of the round of December 2026.
    node tools/ui/gaps_test.mjs   -> GAPS TESTS PASSED   (tools/check.py runs it) */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

process.env.TZ = 'America/Toronto';
const JS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'theme', 'assets', 'app', 'js');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pf-gaps-'));
for (const n of ['store', 'data', 'monster-art', 'gaps', 'moves', 'figure']) {
  fs.writeFileSync(path.join(tmp, n + '.mjs'), fs.readFileSync(path.join(JS, n + '.js'), 'utf8').replace(/from '\.\/([\w-]+)\.js(?:\?v=\d+)?'/g, "from './$1.mjs'"));
}
const get = (n) => import(pathToFileURL(path.join(tmp, n + '.mjs')).href);
const G = await get('gaps'), D = await get('data'), V = await get('moves'), F = await get('figure'), S = await get('store');
let failed = 0;
const check = (what, ok, detail) => { if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + what + (ok ? '' : '  ' + JSON.stringify(detail))); };
const eq = (what, a, b) => check(what, JSON.stringify(a) === JSON.stringify(b), a);
const cal = (...ev) => 'BEGIN:VCALENDAR\r\n' + ev.map((e) => 'BEGIN:VEVENT\r\n' + e.join('\r\n') + '\r\nEND:VEVENT\r\n').join('') + 'END:VCALENDAR';
const mon = new Date(2026, 10, 16); // Monday 16 November 2026, Toronto (UTC-5)
const T = 'DTSTART;TZID=America/Toronto:', E = 'DTEND;TZID=America/Toronto:';

// ---- calendar files
eq('a meeting, UTC, with title and people ignored', G.readCalendar(cal(['SUMMARY:Secret merger', 'ATTENDEE;CN="Bob: x":mailto:bob@x.com', 'DTSTART:20261116T140000Z', 'DTEND:20261116T150000Z']), mon).busy, [[540, 600]]);
check('nothing from the title survives', !JSON.stringify(G.readCalendar(cal(['SUMMARY:Secret merger', 'DTSTART:20261116T140000Z', 'DTEND:20261116T150000Z']), mon)).includes('Secret'));
eq('weekly by day, started in summer time, keeps its wall clock', G.readCalendar(cal([T + '20260601T093000', E + '20260601T100000', 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE']), mon).busy, [[570, 600]]);
eq('every second week: not this one', G.readCalendar(cal([T + '20261109T090000', E + '20261109T100000', 'RRULE:FREQ=WEEKLY;INTERVAL=2']), mon).busy, []);
eq('UNTIL and COUNT end a series', G.readCalendar(cal([T + '20261102T090000', E + '20261102T100000', 'RRULE:FREQ=WEEKLY;UNTIL=20261115T000000Z'], [T + '20261102T110000', E + '20261102T120000', 'RRULE:FREQ=WEEKLY;COUNT=2']), mon).busy, []);
eq('a cancelled day (EXDATE)', G.readCalendar(cal([T + '20261102T090000', E + '20261102T100000', 'RRULE:FREQ=WEEKLY', 'EXDATE;TZID=America/Toronto:20261116T090000']), mon).busy, []);
eq('one meeting of a series moved to the afternoon', G.readCalendar(cal(['UID:a', T + '20261102T090000', E + '20261102T100000', 'RRULE:FREQ=WEEKLY'], ['UID:a', 'RECURRENCE-ID;TZID=America/Toronto:20261116T090000', T + '20261116T140000', E + '20261116T143000']), mon).busy, [[840, 870]]);
eq('third Monday of the month', G.readCalendar(cal([T + '20260119T100000', 'DURATION:PT45M', 'RRULE:FREQ=MONTHLY;BYDAY=3MO']), mon).busy, [[600, 645]]);
eq('Outlook zone name', G.readCalendar(cal(['DTSTART;TZID=W. Europe Standard Time:20261116T150000', 'DTEND;TZID=W. Europe Standard Time:20261116T160000']), mon).busy, [[540, 600]]);
check('an unknown zone is said, not hidden', G.readCalendar(cal(['DTSTART;TZID=Our Office:20261116T150000', 'DTEND;TZID=Our Office:20261116T160000']), mon).zoneGuess === true);
eq('all-day, cancelled and "free" entries are no meetings', G.readCalendar(cal(['DTSTART;VALUE=DATE:20261116', 'DTEND;VALUE=DATE:20261117'], [T + '20261116T090000', E + '20261116T100000', 'STATUS:CANCELLED'], [T + '20261116T100000', E + '20261116T110000', 'TRANSP:TRANSPARENT']), mon).busy, []);
eq('folded lines and alarms', G.readCalendar(cal(['DTSTART;TZID=America/Tor\r\n onto:20261116T090000', 'BEGIN:VALARM', 'DURATION:PT5M', 'END:VALARM', E + '20261116T093000']), mon).busy, [[540, 570]]);
let threw = false; try { G.readCalendar('hello'); } catch (e) { threw = true; } check('not a calendar file: a plain message', threw);

// ---- typed times and gaps
eq('typed times', G.readTimes('9-10, 10:30 to 11:15, 1pm-2pm; 14h-15h30').busy, [[540, 600], [630, 675], [780, 930]]);
eq('office hours without am/pm', G.readTimes('11-12, 1-2:30').busy, [[660, 720], [780, 870]]);
eq('unreadable pieces come back', G.readTimes('9-10, lunch').bad, ['lunch']);
const gaps = G.findGaps([[540, 600], [603, 660], [670, 720], [780, 1020]], { from: 540, to: 1020 });
eq('no move in a 3-minute gap, one after each longer one', gaps.map((g) => g.at), [662, 722]);
check('never into the next meeting', gaps.every((g) => g.at + 2 <= g.end - 2), gaps);
check('a free day gets at most six', G.findGaps([], { from: 480, to: 1140 }).length <= 6);
check('the calendar file has an alarm per move and no people', (() => { const t = G.calendarFile(mon, gaps); return (t.match(/BEGIN:VALARM/g) || []).length === 2 && !/ATTENDEE/.test(t) && t.includes('DTSTART:20261116T110200'); })());

// ---- everyone's version
const all = Object.entries(D.EXERCISES).flatMap(([pos, list]) => list.map((ex) => [pos, ex]));
const need = { bed: ['seated', 'standing', 'low'], standing: ['seated', 'low'], sitting: ['standing', 'low'], meeting: ['standing', 'low'], calm: ['standing', 'low'] };
check(`all ${all.length} exercises have every version`, all.every(([pos, ex]) => need[pos].every((v) => V.VERSIONS[ex.id] && V.VERSIONS[ex.id][v])), all.filter(([pos, ex]) => !need[pos].every((v) => (V.VERSIONS[ex.id] || {})[v])).map((x) => x[1].id));
check('a version never changes the target or the type', all.every(([pos, ex]) => ['seated', 'standing', 'low'].every((v) => { const x = V.versionOf(ex, pos, v); return x.id === ex.id && x.target === ex.target && x.type === ex.type; })));
check('every figure exists', all.every(([pos, ex]) => ['shown', 'seated', 'standing', 'low'].every((v) => F.hasMotion(V.versionOf(ex, pos, v).motion))));
check('gloves stay in line with the forearm in every figure', F.MOTION_IDS.every((id) => F.checkWrists(id)));
check('no version is called easy or weak', !/\b(easy|easier|weak|lazy version|beginner)\b/i.test(JSON.stringify(V.VERSIONS)));

// ---- rest days
const day = (d) => new Date(2026, 10, d, 12);
let s = S.fromData(null);
S.touchStreak(s, day(16)); S.touchStreak(s, day(17));
let r = S.takeRest(s, 'rest', day(18));
check('a rest day adds to the streak and pays', r.counted && s.streak.count === 3 && s.earned === D.REST.pounds, s.streak);
check('resting twice on one day changes nothing', S.takeRest(s, 'rest', day(18)).already && s.earned === D.REST.pounds);
S.takeRest(s, 'rest', day(19)); S.takeRest(s, 'rest', day(20)); r = S.takeRest(s, 'rest', day(23));
check('the fourth in seven days still protects', !r.counted && S.streakState(s, day(23)).alive && S.streakState(s, day(23)).today, S.streakState(s, day(23)));
S.touchStreak(s, day(24));
check('and the next move carries on without a shield', s.streak.count === 6 && !s.totals.shieldsUsed, s.streak);
const old = JSON.parse(JSON.stringify(S.defaults())); delete old.restDays; delete old.bossWins; delete old.settings.version; old.streakV = 2; old.xp = 50; old.caught = { 'desk-slug': 2 };
const o = S.fromData(old);
check('an old save loads as it was', o.xp === 50 && o.caught['desk-slug'] === 2 && o.settings.version === 'shown' && JSON.stringify(o.restDays) === '{}');
const m = S.mergeStates({ ...S.defaults(), restDays: { '2026-11-16': 'rest' }, bossWins: { 'a:1': '2026-11-20' }, days: { '2026-11-16': { walks: 2, teamHits: 1 } } }, { ...S.defaults(), restDays: { '2026-11-17': 'breath' }, bossWins: { 'a:1': '2026-11-19' }, days: { '2026-11-16': { walks: 1, teamHits: 3 } } });
check('rest days, boss wins, walks and hits merge without loss', Object.keys(m.restDays).length === 2 && m.bossWins['a:1'] === '2026-11-19' && m.days['2026-11-16'].walks === 2 && m.days['2026-11-16'].teamHits === 3, m);

fs.rmSync(tmp, { recursive: true, force: true });
console.log(failed ? `${failed} GAPS TEST(S) FAILED` : 'GAPS TESTS PASSED');
process.exit(failed ? 1 : 0);
