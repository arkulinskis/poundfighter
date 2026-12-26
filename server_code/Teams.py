"""Teams, the office challenge, the team boss and breaks in Slack or Teams.

The promise on the join page is kept here, not in the browser:

  * Nobody gets individual figures. A member's hits wait in teams.state["pend"] and are added to the team total only
    when at least MIN_PEOPLE different people besides the organiser are waiting. Then they are added in one go and the
    list of who is forgotten. So every change of a total holds five people or more, and nothing can be worked out by
    subtracting: not over time, and not when somebody joins or leaves.
  * Team size is given in steps of five ("10 or more"), for the same reason.
  * Leaving deletes the person's row and whatever of theirs is still waiting. What was already added stays in the total:
    taking it out would show exactly how much it was.
  * Nicknames are only sent for people who switched "show my nickname" on, never together with a figure.
  * What is sent about who joined a break is only what each person chose for that break; breaks are deleted after a day.
  Limit, said openly on the join page: an organiser who joins again under made-up nicknames could still get
  round any threshold. No tool can rule that out.

People need no account to join: the browser keeps a random key, the table only its hash. Someone signed in is also
found by their account. Weeks run Monday to Sunday in the team's own time zone and roll over when somebody opens the
page: there are no background jobs.

    _view(team)      what members AND the organiser may see (the same dict for both)
    _tick(team)      in a transaction: start a new week if there is one, let the boss grow with the team
    teams.state      {week, boss, hp, hits, won, upd, pend: {member id: hits}, hist: [{week, boss, hp, hits, won}]}
    teams.plan       {start: Monday or None, guests: may members start a break}
"""
import datetime as dt
import functools
import hashlib
import http.client
import ipaddress
import json
import re
import secrets
import socket
import time
from typing import Any
from urllib.parse import urlparse

import anvil.server
import anvil.tables as tables
import anvil.users
from anvil.tables import app_tables

from . import Lifetime
from . import lifetime_config as CFG

MIN_PEOPLE = 5            # different people behind every change of a total
DAILY_HITS = 3            # what one person can add in a day (data.js TEAM_DAILY_HITS): no reason to overdo it
HP_PER_PERSON = 4         # the boss's strength per person, counted in steps of five people
FREE_PEOPLE = 10          # a team this size needs no payment
MAX_PEOPLE = 100
MAX_TEAMS = 5             # teams one account can run at the same time
WEEKS = 4
POSTS_PER_DAY = 12
MEMBER_POST_GAP = 15      # minutes between two posts started by members
CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'  # nothing that reads like something else

# The four weeks of the challenge, then round again: monster id, name, week title, what the week is about
BOSSES = [
  ('meeting-kraken', 'Meeting Kraken', 'Get up between meetings', 'One short move after a meeting. The gap finder shows where it fits.'),
  ('printer-poltergeist', 'Printer Poltergeist', 'Your own way', 'Seated, standing or low impact: pick the version that suits you. All of them count the same.'),
  ('reply-all-hydra', 'Reply-All Hydra', 'Out for lunch', 'Fresh air if you can, a window if you cannot. Both bring outdoor monsters home.'),
  ('the-deadline', 'The Deadline', 'Move and rest', 'Rest days count too. Finish the way you would like to carry on.'),
]


def _transaction(fn):
  """tables.in_transaction, which already tries again when two people write at once, plus the one clash it lets through:
  "current transaction is aborted". The database has undone the whole call by then, so running it again is safe."""
  inner = tables.in_transaction(fn)

  @functools.wraps(fn)
  def run(*args, **kwargs):
    for pause in (0.2, 0.7):
      try:
        return inner(*args, **kwargs)
      except tables.TableError as e:
        if 'transaction is aborted' not in str(e):
          raise
        time.sleep(pause)
    return inner(*args, **kwargs)
  return run


def _now():
  return dt.datetime.now(dt.timezone.utc)


def _fail(message):
  return {'ok': False, 'error': message}


def _clean(text, limit):
  """Names go into chat messages and onto posters: letters, digits, spaces and a little punctuation."""
  text = re.sub(r"[^\w\s.'!?&+-]|_", ' ', str(text or ''))
  return re.sub(r'\s+', ' ', text).strip()[:limit].strip()


def _nick(text):
  if '@' in str(text or ''):
    return None, 'Pick a nickname, not an email address.'
  nick = _clean(text, 20)
  return (nick, None) if len(nick) >= 2 else (None, 'Pick a nickname of 2 to 20 letters.')


def _ref(row):
  return re.sub(r'[^0-9]+', '_', row.get_id()).strip('_')


def _by_ref(ref):
  m = re.fullmatch(r'(\d+)_(\d+)', str(ref or ''))
  return app_tables.teams.get_by_id('[%s,%s]' % m.groups()) if m else None


def _hash(key):
  return hashlib.sha256(('pf-team:' + key).encode('utf-8')).hexdigest() if isinstance(key, str) and re.fullmatch(r'[0-9a-f]{32,64}', key) else None


def _member(key):
  """The caller's row in team_members: by this browser's key, or by their account."""
  h, user = _hash(key), anvil.users.get_user()
  row = app_tables.team_members.get(key_hash=h) if h else None
  if row is None and user is not None:
    found = list(app_tables.team_members.search(user=user))
    row = found[0] if found else None
  return row


def _today(team):
  return (_now() - dt.timedelta(minutes=team['tz'] or 0)).date()


def _monday(day):
  return day - dt.timedelta(days=day.weekday())


def _iso(day):
  return day.strftime('%Y-%m-%d')


def _date(text):
  try:
    return dt.datetime.strptime(str(text), '%Y-%m-%d').date()
  except ValueError:
    return None


def _step(n):
  return max(MIN_PEOPLE, n // MIN_PEOPLE * MIN_PEOPLE)


def _people(n):
  return 'fewer than %d people' % MIN_PEOPLE if n < MIN_PEOPLE else '%d or more people' % _step(n)


def _boss_for(team, week):
  """Week 1 to 4 of the challenge have their own boss; outside a challenge they simply take turns."""
  start = _date((team['plan'] or {}).get('start'))
  first = start if start and start <= week else dt.date(2026, 1, 5)
  return ((week - first).days // 7) % len(BOSSES)


def _tick(team):
  """The team's state for today. Call it inside a transaction; it saves only when something changed."""
  before = team['state'] or {}
  st: Any = dict(before)
  today = _today(team)
  week = _monday(today)
  n = len(app_tables.team_members.search(team=team))
  if st.get('week') != _iso(week):
    hist = list(st.get('hist') or [])
    if st.get('week'):
      hist.append({k: st.get(k) for k in ('week', 'boss', 'hp', 'hits', 'won')})
    # Hits still waiting move into the new week: they are too few to show on their own
    st = {'week': _iso(week), 'boss': _boss_for(team, week), 'hp': 0, 'hits': 0, 'won': None, 'upd': None,
          'pend': st.get('pend') or {}, 'hist': hist[-60:]}
  if not st['won']:
    if not st['hits']:
      st['boss'] = _boss_for(team, week)
    was: Any = st['hp']
    st['hp'] = max(was, HP_PER_PERSON * _step(n))
  if st != before:
    team['state'] = st
  return st, n


def _release(team, st, today):
  """Add the waiting hits to the total, but only when enough different people are behind them."""
  mine = {m.get_id() for m in app_tables.team_members.search(team=team, user=team['owner'])} if team['owner'] else set()
  if len([m for m in st['pend'] if m not in mine]) < MIN_PEOPLE:
    return False
  st['hits'] += sum(st['pend'].values())
  st['pend'] = {}
  st['upd'] = _iso(today)
  if st['hits'] >= st['hp'] and not st['won']:
    st['won'] = _iso(today)
  return True


def _week_view(w):
  b = BOSSES[int(w['boss']) % len(BOSSES)]
  return {'week': w['week'], 'monster': b[0], 'name': b[1], 'hp': w['hp'], 'hits': w['hits'], 'won': w['won'], 'shown': bool(w['hits'])}


def _view(team, st, n):
  """Everything anyone may know about a team. Members and the organiser get exactly this."""
  today = _today(team)
  plan = team['plan'] or {}
  start = _date(plan.get('start'))
  weeks, phase, number = [], 'none', 0
  if start:
    done = {w['week']: w for w in (st.get('hist') or []) + [st]}
    for i in range(WEEKS):
      k = _iso(start + dt.timedelta(days=7 * i))
      b = BOSSES[i]
      w = done.get(k)
      weeks.append(dict({'number': i + 1, 'title': b[2], 'about': b[3], 'week': k, 'monster': b[0], 'name': b[1],
                         'state': 'now' if k == st['week'] else 'done' if k < st['week'] else 'next', 'hits': 0, 'hp': 0, 'won': None, 'shown': False},
                        **(_week_view(w) if w else {})))
    end = start + dt.timedelta(days=7 * WEEKS)
    phase = 'before' if today < start else 'after' if today >= end else 'now'
    number = (today - start).days // 7 + 1 if phase == 'now' else 0
  boss = _week_view(st)
  boss.update(updated=st['upd'], left=max(0, st['hp'] - st['hits']), days=7 - today.weekday())
  shown = sorted(m['nick'] for m in app_tables.team_members.search(team=team, show=True))
  return {'id': _ref(team), 'name': team['name'], 'people': _people(n), 'boss': boss, 'min': MIN_PEOPLE, 'daily': DAILY_HITS,
          'phase': phase, 'week': number, 'weeks': weeks, 'start': plan.get('start'), 'shown': shown,
          'past': [_week_view(w) for w in (st.get('hist') or [])[-8:]][::-1],
          'channel': team['hook_kind'] or '', 'can_post': bool(team['hook'] and plan.get('guests', True))}


def _member_view(team, m, st, n):
  day = m['day'] or {}
  mine = day.get('n', 0) if day.get('d') == _iso(_today(team)) else 0
  joined = _iso((m['joined'] - dt.timedelta(minutes=team['tz'] or 0)).date())
  won = [w for w in (st.get('hist') or [])[-8:] + [st] if w.get('won') and w['won'] >= joined]
  v = _view(team, st, n)
  v.update(ok=True, member=True, nick=m['nick'], show=bool(m['show']), today=mine, waiting=bool(st['pend'].get(m.get_id())),
           rewards=[{'id': '%s:%s' % (_ref(team), w['week']), 'name': BOSSES[int(w['boss']) % len(BOSSES)][1]} for w in won],
           code=team['code'], breaks=_breaks(team, m), owner=bool(team['owner'] and team['owner'] == anvil.users.get_user()))
  return v


# ---------------------------------------------------------------- joining, being in, leaving

def _team_by_code(code):
  code = re.sub(r'[^A-Z0-9]', '', str(code or '').upper())
  return app_tables.teams.get(code=code) if len(code) == 8 else None


def _places(team):
  return MAX_PEOPLE if _paid(team) else FREE_PEOPLE


@anvil.server.callable
def team_peek(code):
  """What someone sees before joining: the team's name and the rules. No numbers, no people."""
  team = _team_by_code(code)
  if team is None:
    return _fail('No team has this code. Check the link, or ask whoever sent it.')
  full = len(app_tables.team_members.search(team=team)) >= _places(team)
  return {'ok': True, 'name': team['name'], 'min': MIN_PEOPLE, 'full': full, 'start': (team['plan'] or {}).get('start')}


@anvil.server.callable
@_transaction
def team_join(code, nick, show, key):
  team = _team_by_code(code)
  if team is None:
    return _fail('No team has this code. Check the link, or ask whoever sent it.')
  nick, problem = _nick(nick)
  if problem:
    return _fail(problem)
  h = _hash(key)
  if h is None:
    return _fail('This browser could not make a key for the team. Reload the page and try again.')
  old = _member(key)
  if old is not None:
    if old['team'] == team:
      return _me(old)
    return _fail('You are already in another team. Leave it first, on the Team page.')
  if len(app_tables.team_members.search(team=team)) >= _places(team):
    return _fail('This team is full. The organiser can open more places.')
  m = app_tables.team_members.add_row(team=team, user=anvil.users.get_user(), key_hash=h, nick=nick, show=bool(show),
                                      joined=_now(), day={})
  return _me(m)


def _me(m):
  team = m['team']
  st, n = _tick(team)
  return _member_view(team, m, st, n)


@anvil.server.callable
@_transaction
def my_team(key):
  m = _member(key)
  if m is None or m['team'] is None:
    return {'ok': True, 'member': False}
  user = anvil.users.get_user()
  if user is not None and m['user'] is None:
    m['user'] = user  # joined as a guest, signed in later: the account finds the team on other devices too
  return _me(m)


@anvil.server.callable
@_transaction
def team_me(key, nick, show):
  m = _member(key)
  if m is None:
    return _fail('You are not in a team.')
  nick, problem = _nick(nick)
  if problem:
    return _fail(problem)
  m.update(nick=nick, show=bool(show))
  return _me(m)


@anvil.server.callable
@_transaction
def team_leave(key):
  m = _member(key)
  if m is not None:
    _remove(m)
  return {'ok': True}


def _remove(m):
  team, mid = m['team'], m.get_id()
  if team is not None:
    st = dict(team['state'] or {})
    if mid in (st.get('pend') or {}):
      st['pend'] = {k: v for k, v in st['pend'].items() if k != mid}
      team['state'] = st
    for b in app_tables.team_breaks.search(team=team):
      if mid in (b['going'] or {}):
        b['going'] = {k: v for k, v in b['going'].items() if k != mid}
  m.delete()


@anvil.server.callable
@_transaction
def team_hit(key, hits):
  """A finished fight, walk or rest day. The reply is the caller's own view: nobody else's figures."""
  m = _member(key)
  if m is None or m['team'] is None:
    return {'ok': True, 'member': False}
  team = m['team']
  st, n = _tick(team)
  today = _today(team)
  day = m['day'] or {}
  had = day.get('n', 0) if day.get('d') == _iso(today) else 0
  asked = int(hits) if isinstance(hits, (int, float)) and not isinstance(hits, bool) else 0
  add = max(0, min(DAILY_HITS - had, asked))
  if add:
    m['day'] = {'d': _iso(today), 'n': had + add}
    st = dict(st, pend=dict(st['pend']))
    st['pend'][m.get_id()] = st['pend'].get(m.get_id(), 0) + add
    _release(team, st, today)
    team['state'] = st
  v = _member_view(team, m, st, n)
  v['added'] = add
  return v


# ---------------------------------------------------------------- the organiser

def _own(ref):
  user = anvil.users.get_user()
  team = _by_ref(ref)
  if user is None or team is None or team['owner'] != user:
    raise anvil.server.PermissionDenied('Only the organiser can do that.')
  return team


def _purchase_active(session):
  row = app_tables.lifetime_purchases.get(session=session) if session else None
  return row is not None and Lifetime._active(row, Lifetime.settings())


def _paid(team):
  """Is the office kit open for this team's current challenge? Always while payments are off."""
  if not Lifetime.gate_on():
    return True
  owner = team['owner']
  return Lifetime.C.is_admin(owner) or _purchase_active(team['paid'])


def _org_view(team, st, n):
  v = _view(team, st, n)
  paid = _paid(team)
  plan = team['plan'] or {}
  v.update(ok=True, code=team['code'], paid=paid, price=CFG.OFFICE_PRICE, gate=Lifetime.gate_on(), places=MAX_PEOPLE if paid else FREE_PEOPLE,
           free_places=FREE_PEOPLE, max_places=MAX_PEOPLE, guests=bool(plan.get('guests', True)), hook=team['hook_kind'] or '',
           hook_added=plan.get('hook_added') or '', next_monday=_iso(_monday(_today(team)) + dt.timedelta(days=7)), this_monday=_iso(_monday(_today(team))),
           texts=_texts(team, v) if paid else [], test_mode=Lifetime.gate_on() and Lifetime.test_mode())
  return v


@anvil.server.callable
def office_price():
  """What the public office page says about money."""
  return {'gate': Lifetime.gate_on(), 'price': CFG.OFFICE_PRICE, 'free': FREE_PEOPLE, 'max': MAX_PEOPLE}


@anvil.server.callable(require_user=True)
@_transaction
def team_create(name, tz):
  user = anvil.users.get_user()
  name = _clean(name, 40)
  if len(name) < 2:
    return _fail('Give the team a name of 2 to 40 letters.')
  if len(app_tables.teams.search(owner=user)) >= MAX_TEAMS:
    return _fail('You already run %d teams. Close one first.' % MAX_TEAMS)
  code = ''
  while not code or app_tables.teams.get(code=code) is not None:
    code = ''.join(secrets.choice(CODE_LETTERS) for _ in range(8))
  tz = int(tz) if isinstance(tz, (int, float)) and abs(tz) <= 900 else 0
  team = app_tables.teams.add_row(name=name, code=code, owner=user, created=_now(), tz=tz, state={}, plan={'guests': True}, sends={})
  st, n = _tick(team)
  return _org_view(team, st, n)


@anvil.server.callable(require_user=True)
def org_teams():
  user = anvil.users.get_user()
  return [{'id': _ref(t), 'name': t['name']} for t in app_tables.teams.search(tables.order_by('created'), owner=user)]


@anvil.server.callable(require_user=True)
@_transaction
def org_team(ref):
  team = _own(ref)
  st, n = _tick(team)
  return _org_view(team, st, n)


@anvil.server.callable(require_user=True)
@_transaction
def org_save(ref, changes):
  """name, start (a Monday, or '' for no plan), guests (may members start a break), tz."""
  team = _own(ref)
  changes = changes if isinstance(changes, dict) else {}
  plan: Any = dict(team['plan'] or {})
  if 'name' in changes:
    name = _clean(changes['name'], 40)
    if len(name) < 2:
      return _fail('Give the team a name of 2 to 40 letters.')
    team['name'] = name
  if 'guests' in changes:
    plan['guests'] = bool(changes['guests'])
  if 'start' in changes:
    if not _paid(team):
      return _fail('The four-week plan is part of the office challenge.')
    old, new = _date(plan.get('start')), _date(changes['start'])
    monday = _monday(_today(team))
    if new is None or new.weekday() != 0 or new < monday or new > monday + dt.timedelta(days=182):
      return _fail('Pick a Monday: this week or in the next six months.')
    if old and old != new and _today(team) >= old:
      if _today(team) < old + dt.timedelta(days=7 * WEEKS):
        return _fail('The challenge has already started. It runs until the four weeks are over.')
      if Lifetime.gate_on() and not Lifetime.C.is_admin(team['owner']):
        team['paid'] = None  # one payment is one challenge: the next one starts with the free size again
        team['plan'] = dict(plan, start=None)
        st, n = _tick(team)
        return dict(_org_view(team, st, n), notice='That challenge is finished. The next one needs its own office kit.')
    plan['start'] = _iso(new)
  team['plan'] = plan
  st, n = _tick(team)
  return _org_view(team, st, n)


@anvil.server.callable(require_user=True)
@_transaction
def org_hide_name(ref, nick):
  """Take a shown nickname off the team page (it was rude, say). The person stays in and can pick another."""
  team = _own(ref)
  for m in app_tables.team_members.search(team=team, show=True, nick=str(nick)):
    m.update(nick='Fighter', show=False)
  st, n = _tick(team)
  return _org_view(team, st, n)


@anvil.server.callable(require_user=True)
@_transaction
def org_new_code(ref):
  team = _own(ref)
  code = ''
  while not code or app_tables.teams.get(code=code) is not None:
    code = ''.join(secrets.choice(CODE_LETTERS) for _ in range(8))
  team['code'] = code
  st, n = _tick(team)
  return _org_view(team, st, n)


@anvil.server.callable(require_user=True)
@_transaction
def org_close(ref):
  """Close the team for good: members, waiting hits, breaks and the channel address go with it."""
  team = _own(ref)
  for b in list(app_tables.team_breaks.search(team=team)):
    b.delete()
  for m in list(app_tables.team_members.search(team=team)):
    m.delete()
  team.delete()
  return {'ok': True}


# ---------------------------------------------------------------- paying for one office challenge

@anvil.server.callable(require_user=True)
def office_checkout(ref):
  """Stripe Checkout for one four-week office challenge. Recorded with the other one-time purchases (Lifetime.py), so
  capture, cancel and refund work in Admin -> Lifetime sales; the team remembers which payment is its own."""
  team = _own(ref)
  user: Any = anvil.users.get_user()
  s = Lifetime.settings()
  if not Lifetime.gate_on(s) or _paid(team):
    return _fail('This team already has the office kit.')
  origin = (anvil.server.get_app_origin() or '').rstrip('/')
  fields = [('mode', 'payment'), ('success_url', origin + '/#office-paid/{CHECKOUT_SESSION_ID}/' + _ref(team)),
            ('cancel_url', origin + '/#organise/' + _ref(team)), ('client_reference_id', Lifetime.user_ref(user)),
            ('customer_email', user['email'] or ''), ('payment_method_types[0]', 'card'), ('line_items[0][quantity]', '1'),
            ('line_items[0][price_data][currency]', s['currency']),
            ('line_items[0][price_data][unit_amount]', str(int(round(float(CFG.OFFICE_PRICE) * 100)))),
            ('line_items[0][price_data][product_data][name]', 'PoundFighter: office challenge'),
            ('line_items[0][price_data][product_data][description]', 'One four-week challenge for one team of up to %d people. One payment.' % MAX_PEOPLE),
            ('payment_intent_data[capture_method]', s['capture']), ('payment_intent_data[description]', 'PoundFighter office challenge'),
            ('payment_intent_data[metadata][lifetime]', '1'), ('payment_intent_data[metadata][office]', _ref(team)),
            ('metadata[lifetime]', '1'), ('metadata[office]', _ref(team)), ('allow_promotion_codes', 'true')]
  try:
    r = Lifetime._stripe('checkout/sessions', fields)
  except Exception as e:
    print('Office checkout failed: %r' % (e,))
    return _fail("We couldn't reach the payment page. Please try again in a minute.")
  url = str(r.get('url') or '') if isinstance(r, dict) else ''
  return {'ok': True, 'url': url} if url.startswith('https://') else _fail("We couldn't reach the payment page.")


@anvil.server.callable(require_user=True)
def office_confirm(session_id, ref):
  """Back from Stripe: check that this payment is for THIS team, then open the kit."""
  team = _own(ref)
  sid = str(session_id or '')[:120]
  if not re.fullmatch(r'cs_(live|test)_\w+', sid) or not Lifetime.stripe_key():
    return _fail("That payment link isn't valid.")
  try:
    session = Lifetime._stripe('checkout/sessions/' + sid, [('expand[]', 'payment_intent')], method='GET')
  except Exception as e:
    print('Office confirm failed: %r' % (e,))
    return _fail("We couldn't check the payment yet. Refresh in a minute.")
  if (session.get('metadata') or {}).get('office') != _ref(team):
    return _fail('That payment belongs to something else.')
  used = app_tables.teams.get(paid=sid)
  if used is not None and used != team:
    return _fail('That payment belongs to another team.')
  if sid in ((team['plan'] or {}).get('spent') or []):
    return _fail('That payment was for an earlier challenge.')
  pi = session.get('payment_intent') if isinstance(session.get('payment_intent'), dict) else None
  row = Lifetime._record(session, pi)
  if row is None:
    return _fail("Stripe hasn't confirmed this payment. If you were charged, it will show up soon.")
  row['note'] = 'Office challenge: ' + team['name']
  plan = dict(team['plan'] or {})
  plan['spent'] = ((plan.get('spent') or []) + [sid])[-20:]
  team.update(paid=sid, plan=plan)
  return {'ok': True, 'paid': _paid(team)}


# ---------------------------------------------------------------- the organiser's ready-made words

def _link(team):
  return (anvil.server.get_app_origin() or 'https://poundfighter.com').rstrip('/') + '/#join/' + team['code']


VOLUNTARY = 'Joining is up to you. Nobody sees who does what, not even me: the app only shows team totals.'


def _the(name):
  return name if name.startswith('The ') else 'the ' + name


def _texts(team, v):
  """Texts to copy. None of them may push anyone, name anyone or link taking part to pay, insurance or performance."""
  link, name = _link(team), team['name']
  out = [{'id': 'invite', 'title': 'Invitation', 'when': 'A few days before the start',
          'text': 'Hi all,\n\nfor four weeks, %s takes on a monster a week. One short move (about a minute, at your desk, standing or lying down) lands a hit, '
                  'and the whole team wears the monster down together. Rest days count too, and every move has a seated, a standing and a low-impact version.\n\n%s '
                  'No work email, no weight, no health questions. A nickname is enough.\n\n%s\n\nIf you have pain or a health condition, ask your doctor or physio what suits you.' % (name, VOLUNTARY, link)}]
  for w in v['weeks']:
    out.append({'id': 'week%d' % w['number'], 'title': 'Week %d: %s' % (w['number'], w['title']), 'when': _date(w['week']).strftime('Monday, %d %B').replace(' 0', ' '),
                'text': 'Week %d: %s has moved in. %s\n\nOpen to anyone who feels like it, whenever it suits you: %s' % (w['number'], _the(w['name']), w['about'], link)})
  won, hits = [w for w in v['weeks'] if w['won']], sum(w['hits'] for w in v['weeks'])
  done = 'Together, %s landed %d hits and sent home %d of 4 monsters.' % (name, hits, len(won)) if hits else 'The four weeks are over.'
  out.append({'id': 'thanks', 'title': 'Thank you', 'when': 'After week 4',
              'text': '%s Thank you to everyone who joined in, and to everyone who cheered. Your own monsters stay yours: the app keeps working without the challenge.' % done})
  return out


# ---------------------------------------------------------------- Slack and Microsoft Teams

SLACK_PATH = re.compile(r'/services/T[A-Z0-9]+/B[A-Z0-9]+/[A-Za-z0-9]+')
TEAMS_HOST = re.compile(r'[a-z0-9.-]+\.environment\.api\.powerplatform\.com')


def _hook_kind(url):
  """'slack' or 'teams' for an address we may post to, else a message. Only these two services, over https, on the
  normal port, with no user name in the address: nothing here can be pointed at an inside address."""
  url = str(url or '').strip()
  if len(url) > 2000 or re.search(r'[\s\\\x00-\x1f]', url):
    return None, 'That address does not look right. Copy it again from Slack or Teams.'
  try:
    u = urlparse(url)
    host, port = (u.hostname or '').lower(), u.port
  except ValueError:
    return None, 'That address does not look right. Copy it again from Slack or Teams.'
  if u.scheme != 'https' or u.username or u.password or port not in (None, 443) or u.fragment or '@' in u.netloc:
    return None, 'That address does not look right. It should start with https:// and come straight from Slack or Teams.'
  if host == 'hooks.slack.com':
    return ('slack', None) if SLACK_PATH.fullmatch(u.path) and not u.query else (None, 'This Slack address is not an incoming webhook. It should contain /services/.')
  if TEAMS_HOST.fullmatch(host) and '..' not in host:
    return ('teams', None) if '/workflows/' in u.path and '/triggers/' in u.path else (None, 'This is not a Teams workflow address. Copy the link that the workflow shows after saving.')
  if host.endswith('.webhook.office.com') or host == 'outlook.office.com':
    return None, 'Microsoft switched off this kind of address (Office 365 connectors) in 2026. Make a new one with the Workflows app in Teams.'
  if host.endswith('.logic.azure.com'):
    return None, 'Microsoft replaced this kind of address. Open your workflow in Teams and copy the new link (it contains powerplatform.com).'
  return None, 'Only Slack incoming webhooks and Microsoft Teams workflow links work here.'


def _public_ip(host):
  """Even for these two hosts: never connect if the name leads to an address inside a network."""
  for info in socket.getaddrinfo(host, 443, proto=socket.IPPROTO_TCP):
    if not ipaddress.ip_address(info[4][0]).is_global:
      return False
  return True


def _connect(host):
  return http.client.HTTPSConnection(host, 443, timeout=8)


def _post(url, payload):
  """(status, short answer). Never follows a redirect; never puts the address in a message or a log."""
  u = urlparse(url)
  if not _public_ip(u.hostname):
    raise ValueError('not a public address')
  con = _connect(u.hostname)
  try:
    con.request('POST', u.path + ('?' + u.query if u.query else ''), body=json.dumps(payload).encode('utf-8'),
                headers={'Content-Type': 'application/json', 'User-Agent': 'PoundFighter'})
    r = con.getresponse()
    return r.status, r.read(300).decode('utf-8', 'replace')
  finally:
    con.close()


def _payload(kind, title, text, link, button):
  if kind == 'slack':
    def esc(s):
      return s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
    return {'text': '%s %s %s' % (esc(title), esc(text), link),
            'blocks': [{'type': 'section', 'text': {'type': 'mrkdwn', 'text': '*%s*\n%s\n<%s|%s>' % (esc(title), esc(text), link, esc(button))}}]}
  return {'type': 'message', 'attachments': [{'contentType': 'application/vnd.microsoft.card.adaptive', 'contentUrl': None, 'content': {
    '$schema': 'http://adaptivecards.io/schemas/adaptive-card.json', 'type': 'AdaptiveCard', 'version': '1.2',
    'body': [{'type': 'TextBlock', 'text': title, 'weight': 'Bolder', 'size': 'Medium', 'wrap': True}, {'type': 'TextBlock', 'text': text, 'wrap': True}],
    'actions': [{'type': 'Action.OpenUrl', 'title': button, 'url': link}]}}]}


@_transaction
def _reserve(team, member):
  """Count a post before it goes out, so two clicks at once can't get past the limits."""
  now = _now()
  s: Any = dict(team['sends'] or {})
  today = _iso(_today(team))
  if s.get('d') != today:
    s = {'d': today, 'n': 0, 'last': s.get('last')}
  if s['n'] >= POSTS_PER_DAY:
    return 'That is enough messages for one day. The channel will thank you.'
  if member and s.get('last') and now - dt.datetime.fromisoformat(str(s['last'])) < dt.timedelta(minutes=MEMBER_POST_GAP):
    return 'Someone posted a break a moment ago. Join that one, or try again in a few minutes.'
  s.update(n=s['n'] + 1, last=now.isoformat())
  team['sends'] = s
  return None


def _send(team, title, text, button='Join in', member=False):
  if not team['hook']:
    return _fail('No channel is connected yet.')
  if not _paid(team):
    return _fail('Posting to a channel is part of the office challenge.')
  kind, problem = _hook_kind(team['hook'])  # checked again on every post, not only when it was saved
  if problem:
    return _fail(problem)
  problem = _reserve(team, member)
  if problem:
    return _fail(problem)
  try:
    status, answer = _post(team['hook'], _payload(kind, title, text, _link(team), button))
  except Exception as e:
    print('Channel post failed: %s' % type(e).__name__)  # the address must not reach the log
    return _fail("The channel didn't answer. Try again in a minute.")
  if 200 <= status < 300:
    return {'ok': True}
  print('Channel post refused: HTTP %s' % status)
  if status == 429:
    return _fail('The channel is busy. Try again in a minute.')
  return _fail('The channel refused the message (HTTP %s). The address may have been switched off: connect it again.' % status)


@anvil.server.callable(require_user=True)
@_transaction
def org_hook(ref, url):
  """Save the channel's secret address ('' forgets it). It is never sent back to any browser."""
  team = _own(ref)
  plan: Any = dict(team['plan'] or {})
  if not str(url or '').strip():
    team.update(hook=None, hook_kind=None, plan=dict(plan, hook_added=None))
  else:
    if not _paid(team):
      return _fail('Posting to a channel is part of the office challenge.')
    kind, problem = _hook_kind(url)
    if problem:
      return _fail(problem)
    team.update(hook=str(url).strip(), hook_kind=kind, plan=dict(plan, hook_added=_iso(_today(team))))
  st, n = _tick(team)
  return _org_view(team, st, n)


@anvil.server.callable(require_user=True)
def org_post(ref, what):
  """The organiser's click: post one of the ready-made messages to the channel."""
  team = _own(ref)
  st, n = _state(team)
  v = _view(team, st, n)
  b = BOSSES[int(st['boss']) % len(BOSSES)]
  if what == 'hello':
    return _send(team, '%s takes on a monster a week' % team['name'], 'One short move lands a hit. ' + VOLUNTARY, 'Have a look')
  if what == 'week':
    return _send(team, 'This week: %s' % _the(b[1]), '%s. %s' % (b[2], b[3]), 'Land a hit')
  if what == 'result':
    w = v['boss']
    if not w['shown']:
      return _fail('There is no team total to share yet. It appears once %d different people have joined in.' % MIN_PEOPLE)
    text = 'We wore it down together: %d hits.' % w['hits'] if w['won'] else '%d hits so far, %d to go. If it wanders off on Sunday, nothing is lost.' % (w['hits'], w['left'])
    return _send(team, 'Team against %s' % _the(w['name']), text, 'Land a hit')
  return _fail('Unknown message.')


@_transaction
def _state(team):
  return _tick(team)


# ---------------------------------------------------------------- two-minute breaks

def _breaks(team, m):
  """Breaks of the last hour. Names only as each person chose for that break; the rest is not counted out loud."""
  out = []
  for b in app_tables.team_breaks.search(tables.order_by('started', ascending=False), team=team):
    age = (_now() - b['started']).total_seconds() / 60
    if age > 60:
      continue
    going = b['going'] or {}
    quiet = len([x for x in going.values() if not x])
    out.append({'id': _ref(b), 'minutes': int(age), 'names': sorted(x for x in going.values() if x),
                'others': quiet >= MIN_PEOPLE, 'mine': bool(m is not None and m.get_id() in going)})
  return out[:3]


@_transaction
def _open_break(team, m, named):
  for b in list(app_tables.team_breaks.search(team=team)):
    if _now() - b['started'] > dt.timedelta(days=1):
      b.delete()
  app_tables.team_breaks.add_row(team=team, started=_now(), going={m.get_id(): m['nick'] if named else ''})


@anvil.server.callable
def break_start(key, named, post):
  """Start a two-minute break: on the team page, and in the channel when the person asked for that."""
  m = _member(key)
  if m is None or m['team'] is None:
    return _fail('Join a team first.')
  team = m['team']
  if [b for b in _breaks(team, m) if b['minutes'] < 5]:
    return _fail('A break has just started. Join that one.')
  posted = None
  if post:
    if not (team['plan'] or {}).get('guests', True) and team['owner'] != anvil.users.get_user():
      return _fail('The organiser keeps channel posts to themselves. You can still start a break here.')
    who = m['nick'] if named else 'Someone'
    posted = _send(team, 'Two-minute break', '%s is taking a two-minute break. Anyone else? Seated, standing or low impact, all good.' % who, 'Join in', member=True)
    if not posted['ok']:
      return posted
  _open_break(team, m, named)
  v = _again(m)
  v['posted'] = bool(posted)
  return v


@_transaction
def _again(m):
  return _me(m)


@anvil.server.callable
@_transaction
def break_join(key, ref, how):
  """how: 'name' (show my nickname), 'quiet' (join without a name) or 'out' (not joining after all)."""
  m = _member(key)
  match = re.fullmatch(r'(\d+)_(\d+)', str(ref or ''))
  b = app_tables.team_breaks.get_by_id('[%s,%s]' % match.groups()) if match else None
  if m is None or b is None or b['team'] != m['team']:
    return _fail('That break is over.')
  going = {k: v for k, v in (b['going'] or {}).items() if k != m.get_id()}
  if how in ('name', 'quiet'):
    going[m.get_id()] = m['nick'] if how == 'name' else ''
  b['going'] = going
  return _me(m)
