"""Server tests against the strict mock of Anvil (tools/testing/mock).

    python tools/testing/test_server.py          -> prints ALL OK, or the first failure

call(name, ...) runs a server function the way the browser does: by name, with require_user enforced, and the reply
must be JSON (a datetime or a row in a reply fails here, like it would break the page). push.py needs `cryptography`
and `requests` (installed on Anvil from server_code/requirements.txt); this PC may not have them, so they are stubbed:
the Web Push sender itself isn't tested here, the callables around it are.
"""
import importlib
import json
import os
import pathlib
import shutil
import sys
import tempfile
import types

HERE = pathlib.Path(__file__).resolve().parent
PROJECT = HERE.parents[1]
_tmp = pathlib.Path(tempfile.mkdtemp())
shutil.copytree(PROJECT / "server_code", _tmp / "app", ignore=shutil.ignore_patterns("__pycache__"))
(_tmp / "app" / "__init__.py").write_text("")
os.environ["ANVIL_APP_YAML"] = str(PROJECT / "anvil.yaml")  # the mock's tables follow the app's own schema
sys.path[:0] = [str(HERE / "mock"), str(_tmp)]


def _stub(name, **attrs):
    mod = types.ModuleType(name)
    mod.__dict__.update(attrs)
    sys.modules[name] = mod
    return mod


try:
    import cryptography  # noqa: F401
except ImportError:
    for n in ["cryptography", "cryptography.hazmat", "cryptography.hazmat.primitives", "cryptography.hazmat.primitives.asymmetric",
              "cryptography.hazmat.primitives.ciphers", "cryptography.hazmat.primitives.kdf"]:
        _stub(n)
    _stub("cryptography.hazmat.backends", default_backend=lambda: None)
    sys.modules["cryptography.hazmat.primitives"].__dict__.update(hashes=None, serialization=None)
    _stub("cryptography.hazmat.primitives.asymmetric.ec")
    sys.modules["cryptography.hazmat.primitives.asymmetric"].ec = sys.modules["cryptography.hazmat.primitives.asymmetric.ec"]
    _stub("cryptography.hazmat.primitives.asymmetric.utils", decode_dss_signature=None)
    _stub("cryptography.hazmat.primitives.ciphers.aead", AESGCM=None)
    _stub("cryptography.hazmat.primitives.kdf.hkdf", HKDF=None)
try:
    import requests  # noqa: F401
except ImportError:
    _stub("requests")

import anvil.server  # noqa: E402
import anvil.users  # noqa: E402
import anvil.secrets  # noqa: E402
anvil.secrets.SECRETS["admin_emails"] = "admin@example.com"  # the App Secret, faked
from anvil.tables import app_tables as T  # noqa: E402

M = {p.stem: importlib.import_module("app." + p.stem) for p in sorted((PROJECT / "server_code").glob("*.py"))}


def call(name, *args):
    r = anvil.server.call(name, *args)
    json.dumps(r)  # strict: must be JSON-able
    return r


def as_user(row):
    anvil.users.CURRENT[0] = row
    anvil.server.session.use(row.get_id() if row is not None else None)


def raises(exc_names, name, *args):
    try:
        call(name, *args)
    except Exception as e:
        return type(e).__name__ in exc_names
    return False


def person(email, admin=False):
    return T.users.add_row(email=email, enabled=True, is_admin=admin)


admin = person("admin@example.com", admin=True)
ana = person("ana@example.com")

# ---------------------------------------------------------------------------------- accounts
as_user(None)
assert call("get_account") is None
assert raises(("PermissionDenied", "AuthenticationFailed", "Exception"), "sync_progress", None), "sync needs a user"
as_user(ana)
assert call("get_account") == {"email": "ana@example.com", "is_admin": False}
as_user(admin)
assert call("get_account")["is_admin"] is True

# ---------------------------------------------------------------------------------- progress sync (merge, never overwrite)
as_user(ana)
assert call("sync_progress", None) is None, "no account copy yet"
phone = {"xp": 120, "earned": 50, "spent": 10, "caught": {"snoozle": 2}, "totals": {"reps": 30}, "arenas": ["dojo"],
         "badges": {"first-blood": "2026-11-01"}, "streak": {"last": "2026-11-07", "count": 3}, "days": {},
         "settings": {"mic": True}}
merged = call("sync_progress", phone)
assert merged["owner"] == "ana@example.com" and merged["xp"] == 120
laptop = {"xp": 80, "earned": 90, "spent": 0, "caught": {"snoozle": 1, "deskbat": 1}, "totals": {"reps": 40},
          "arenas": ["dojo", "neon"], "badges": {"first-blood": "2026-10-30"}, "streak": {"last": "2026-11-06", "count": 5},
          "days": {}, "settings": {"mic": False}}
merged = call("sync_progress", laptop)
assert merged["xp"] == 120 and merged["earned"] == 90 and merged["spent"] == 10, "counters only go up"
assert merged["caught"] == {"snoozle": 2, "deskbat": 1} and merged["totals"]["reps"] == 40
assert merged["arenas"] == ["dojo", "neon"] and merged["badges"]["first-blood"] == "2026-10-30"
assert merged["streak"]["last"] == "2026-11-07", "the later streak wins"
assert merged["settings"] == {"mic": False}, "preferences come from the syncing device"
assert call("sync_progress", None)["xp"] == 120
assert raises(("ValueError",), "sync_progress", "not a dict")
assert raises(("ValueError",), "sync_progress", {"blob": "x" * 400000}), "too large"

# ---------------------------------------------------------------------------------- feedback inbox (admins only)
as_user(None)
assert call("submit_feedback", "bug", "The mic counts my music", "guest@example.com") is True
as_user(ana)
assert call("submit_feedback", "idea", "More monsters please") is True
assert raises(("ValueError",), "submit_feedback", "idea", "   ")
assert raises(("PermissionDenied",), "admin_list_feedback")
as_user(admin)
inbox = call("admin_list_feedback", "new")
assert len(inbox["items"]) == 2 and inbox["counts"]["new"] == 2 and inbox["players"] == 2
item = [i for i in inbox["items"] if i["kind"] == "bug"][0]
assert item["email"] == "guest@example.com"
upd = call("admin_update_feedback", item["id"], "fixed", "Mic pauses music now")
assert upd["status"] == "fixed" and upd["admin_note"] == "Mic pauses music now"
assert call("admin_list_feedback", None)["counts"]["fixed"] == 1
assert call("admin_delete_feedback", item["id"]) is True
assert len(call("admin_list_feedback", None)["items"]) == 1
as_user(ana)
assert raises(("PermissionDenied",), "admin_delete_feedback", item["id"])

# ---------------------------------------------------------------------------------- push reminders (bookkeeping only)
sub = {"endpoint": "https://push.example.com/abc", "keys": {"p256dh": "k", "auth": "a"}}
assert raises(("ValueError",), "push_subscribe", {"endpoint": "http://insecure"}, {})
assert raises(("ValueError",), "push_subscribe", {"endpoint": "https://x", "keys": {}}, {})
assert call("push_subscribe", sub, {"start": 8, "end": 6, "every": 5}, 300) is True
row = T.push_subscriptions.get(endpoint=sub["endpoint"])
assert row["prefs"]["end"] == 9 and row["prefs"]["every"] == 30, "prefs are cleaned"
assert row["user"] == ana
assert call("push_update", sub["endpoint"], {"start": 10, "end": 16}, 240) is True
assert T.push_subscriptions.get(endpoint=sub["endpoint"])["tz_offset"] == 240
assert call("push_update", "https://unknown", None, None) is False
assert call("push_activity", sub["endpoint"]) is True
assert call("push_unsubscribe", sub["endpoint"]) is True
assert T.push_subscriptions.get(endpoint=sub["endpoint"]) is None

# ---------------------------------------------------------------------------------- Privacy & Terms
as_user(ana)
st = call("legal_state")
assert st["signedIn"] is True

# ---------------------------------------------------------------------------------- rest days in both mergers
r = M["ServerModule"].merge_progress({"restDays": {"2026-11-16": "rest"}, "days": {"2026-11-16": {"walks": 2}}}, {"restDays": {"2026-11-17": "breath"}, "bossWins": {"a:1": "2026-11-19"}, "days": {"2026-11-16": {"walks": 1, "teamHits": 3}}})
assert r["restDays"] == {"2026-11-16": "rest", "2026-11-17": "breath"} and r["bossWins"] == {"a:1": "2026-11-19"}
assert r["days"]["2026-11-16"]["walks"] == 2 and r["days"]["2026-11-16"]["teamHits"] == 3
many = {"2026-%02d-%02d" % (mo, d): "rest" for mo in (8, 9, 10) for d in range(1, 29)}
assert len(M["ServerModule"].merge_progress({"restDays": many}, {"xp": 1})["restDays"]) == 60
import datetime as dt  # noqa: E402
need = M["ServerModule"]._streak_needs_today
prog = {"streak": {"count": 4, "last": "2026-11-16"}, "restDays": {"2026-11-17": "rest"}}
assert need(prog, dt.date(2026, 11, 18)) == 4, "a rest day in between is not a missed day"
assert need(dict(prog, restDays={"2026-11-17": "rest", "2026-11-18": "rest"}), dt.date(2026, 11, 18)) == 0, "no streak nudge on a rest day"

# ---------------------------------------------------------------------------------- teams: only totals, only from five people
TM = M["Teams"]
CLOCK = [dt.datetime(2026, 11, 16, 15, 0, tzinfo=dt.timezone.utc)]  # a Monday
TM._now = lambda: CLOCK[0]
key = lambda n: "%032x" % n  # noqa: E731
as_user(None)
assert raises(("PermissionDenied",), "team_create", "The Third Floor", 300)
as_user(ana)
assert call("team_create", "  <b>", 300)["ok"] is False
team = call("team_create", "The Third Floor*_", 300)
assert team["ok"] and team["name"] == "The Third Floor" and team["people"] == "fewer than 5 people" and team["boss"]["hp"] == 20
tid, code = team["id"], team["code"]
as_user(None)
assert call("team_peek", "nope")["ok"] is False
assert sorted(call("team_peek", code.lower())) == ["full", "min", "name", "ok", "start"], "before joining: the name and the rules only"
assert "email" in call("team_join", code, "bob@corp.com", True, key(1))["error"]
assert call("team_join", code, "Bob", True, "short")["ok"] is False
people = ["Bob", "Cleo", "Dov", "Eli", "Fay", "Gus"]
for i, nm in enumerate(people):
    v = call("team_join", code, nm, nm == "Bob", key(i + 1))
    assert v["member"] and v["nick"] == nm
assert call("team_join", code, "Again", False, key(1))["nick"] == "Bob", "joining twice is one membership"


def organiser():
    as_user(ana)
    o = call("org_team", tid)
    as_user(None)
    return o


def secret_free(o, allowed=("Bob",)):
    """The raw answer holds no nickname that was not switched on, no key, no email, no pending list."""
    raw = json.dumps(o)
    return not any(n in raw for n in people if n not in allowed) and "pend" not in raw and "@" not in raw and "key" not in raw


o0 = organiser()
assert o0["people"] == "5 or more people" and secret_free(o0) and o0["shown"] == ["Bob"]
strip = lambda o: {k: v for k, v in o.items() if k != "texts"}  # noqa: E731
for i in range(4):  # four people move: the organiser's answer must not change by a single character
    v = call("team_hit", key(i + 1), 1)
    assert v["added"] == 1 and v["waiting"] is True and v["boss"]["hits"] == 0
    assert organiser() == o0, "an organiser who reloads sees nothing after %d people" % (i + 1)
v = call("team_hit", key(1), 9)
assert v["today"] == 3 and v["added"] == 2, "three hits a day at most"
assert call("team_hit", key(1), 1)["added"] == 0 and call("team_hit", key(1), -5)["added"] == 0 and call("team_hit", key(1), True)["added"] == 0
assert organiser() == o0
call("team_hit", key(5), 2)  # the fifth person: all of it arrives in one go
o1 = organiser()
assert o1["boss"]["hits"] == 3 + 1 + 1 + 1 + 2 and secret_free(o1)
# leaving: what waits is dropped, what was counted stays, and the organiser's numbers do not move
call("team_hit", key(6), 3)
assert organiser() == o1
assert call("team_leave", key(6)) == {"ok": True} and call("my_team", key(6)) == {"ok": True, "member": False}
o2 = organiser()
assert o2["boss"]["hits"] == o1["boss"]["hits"] and len(T.team_members.search()) == 5
assert not T.teams.search()[0]["state"]["pend"], "nothing of the person who left is kept"
call("team_leave", key(5))
assert organiser()["people"] == "fewer than 5 people", "small numbers are not given exactly"
for i in (5, 6):
    call("team_join", code, people[i - 1], False, key(i))
# someone new joins and moves alone: no change that could be theirs
before = organiser()
call("team_hit", key(6), 1)
assert organiser() == before

# the organiser taking part does not count towards the five
as_user(ana)
call("team_join", code, "Ana", False, key(50))
call("team_hit", key(50), 3)
as_user(None)
for i in range(2, 5):
    call("team_hit", key(i), 1)
assert organiser()["boss"]["hits"] == before["boss"]["hits"], "four others and the organiser are not enough"
call("team_hit", key(5), 1)
assert organiser()["boss"]["hits"] == before["boss"]["hits"] + 1 + 3 + 3 + 1

# next day: the boss falls, everyone in the team gets the reward, next week starts fresh
CLOCK[0] += dt.timedelta(days=1)
for i in range(1, 7):
    v = call("team_hit", key(i), 3)
assert v["boss"]["won"] == "2026-11-17" and v["boss"]["left"] == 0 and v["rewards"][0]["id"].endswith(":2026-11-16"), v["boss"]
CLOCK[0] += dt.timedelta(days=7)
v = call("my_team", key(2))
assert v["boss"]["week"] == "2026-11-23" and v["boss"]["hits"] == 0 and v["past"][0]["won"] and v["rewards"]
CLOCK[0] += dt.timedelta(days=7)
v = call("my_team", key(2))
assert v["past"][0]["won"] is None and len(v["rewards"]) == 1, "a week that is not won costs nothing"
late = call("team_join", code, "Late", False, key(9))
assert late["rewards"] == [], "bosses from before you joined are not yours"

# strangers and other organisers
as_user(admin)
for fn, args in (("org_team", (tid,)), ("org_save", (tid, {"name": "Mine"})), ("org_hook", (tid, "")), ("org_post", (tid, "hello")), ("org_close", (tid,)), ("org_new_code", (tid,)), ("org_hide_name", (tid, "Bob")), ("office_checkout", (tid,))):
    assert raises(("PermissionDenied",), fn, *args), fn
as_user(None)
assert raises(("PermissionDenied",), "org_team", tid)

# the plan: Mondays only, texts without pressure, a running challenge can't be moved
as_user(ana)
assert call("org_save", tid, {"start": "2026-12-02"})["ok"] is False
o = call("org_save", tid, {"start": "2026-12-07"})
assert o["phase"] == "before" and [w["name"] for w in o["weeks"]] == [b[1] for b in TM.BOSSES] and len(o["texts"]) == 6
import re  # noqa: E402
alltext = json.dumps(o["texts"]).lower()
assert "up to you" in alltext and not re.search(r"insurance|bonus|mandatory|must take part|expected to|leaderboard|top performer|lose weight", alltext)
CLOCK[0] = dt.datetime(2026, 12, 8, 15, 0, tzinfo=dt.timezone.utc)
o = call("org_team", tid)
assert o["phase"] == "now" and o["week"] == 1 and o["boss"]["name"] == "Meeting Kraken"
assert call("org_save", tid, {"start": "2026-12-14"})["ok"] is False
CLOCK[0] = dt.datetime(2027, 1, 5, 15, 0, tzinfo=dt.timezone.utc)
assert call("org_team", tid)["phase"] == "after"

# ---------------------------------------------------------------------------------- Slack and Teams addresses
good_slack = "https://hooks.slack.com/services/T000/B000/abcDEF123"
good_teams = "https://default0.1a.environment.api.powerplatform.com:443/powerautomate/automations/direct/workflows/abc/triggers/manual/paths/invoke?api-version=1&sig=x"
assert TM._hook_kind(good_slack) == ("slack", None) and TM._hook_kind(good_teams) == ("teams", None)
for bad in ("http://hooks.slack.com/services/T0/B0/x", "https://hooks.slack.com.evil.com/services/T0/B0/x", "https://evil.com/hooks.slack.com/services/T0/B0/x",
            "https://hooks.slack.com@127.0.0.1/services/T0/B0/x", "https://user:pw@hooks.slack.com/services/T0/B0/x", "https://hooks.slack.com:8080/services/T0/B0/x",
            "https://127.0.0.1/services/T0/B0/x", "https://169.254.169.254/latest/meta-data", "https://[::1]/x", "https://localhost/x", "file:///etc/passwd",
            "https://hooks.slack.com/services/T0/B0/x?u=1", "https://hooks.slack.com/api/chat", "https://x.environment.api.powerplatform.com.evil.com/workflows/a/triggers/b",
            "https://environment.api.powerplatform.com/workflows/a/triggers/b", "https://acme.webhook.office.com/webhookb2/x", "https://prod-1.logic.azure.com/workflows/a/triggers/b",
            "https://hooks.slack.com\\@evil.com/services/T0/B0/x", "https://hooks.slack.com/services/T0/B0/x\r\nHost: evil", ""):
    kind, why = TM._hook_kind(bad)
    assert kind is None and why, bad
assert TM._public_ip("localhost") is False, "an inside address is never contacted"

# a local stand-in for the channel: nothing in this test ever goes to Slack or Microsoft
import http.client  # noqa: E402
import http.server  # noqa: E402
import threading  # noqa: E402
GOT, ANSWER = [], [200]


class StandIn(http.server.BaseHTTPRequestHandler):
    def do_POST(self):
        GOT.append((self.path, json.loads(self.rfile.read(int(self.headers["Content-Length"])))))
        self.send_response(ANSWER[0])
        if ANSWER[0] == 302:
            self.send_header("Location", "http://127.0.0.1:%d/inside" % self.server.server_port)
        self.end_headers()
        self.wfile.write(b"ok")

    def log_message(self, *a):
        pass


srv = http.server.HTTPServer(("127.0.0.1", 0), StandIn)
threading.Thread(target=srv.serve_forever, daemon=True).start()
TM._connect = lambda host: http.client.HTTPConnection("127.0.0.1", srv.server_port, timeout=5)
TM._public_ip = lambda host: True
o = call("org_hook", tid, good_slack)
assert o["hook"] == "slack" and "abcDEF123" not in json.dumps(o) and "abcDEF123" not in json.dumps(call("org_team", tid)), "the address never comes back"
assert call("org_hook", tid, "https://evil.com/x")["ok"] is False and call("org_team", tid)["hook"] == "slack"
assert call("org_post", tid, "hello") == {"ok": True}
path, body = GOT[-1]
assert path == "/services/T000/B000/abcDEF123" and "#join/" + code in body["text"] and body["blocks"][0]["text"]["type"] == "mrkdwn"
assert not any(n in json.dumps(body) for n in people)
as_user(None)
v = call("break_start", key(2), False, True)
assert v["ok"] is False and "moment ago" in v["error"], "members can't flood the channel"
CLOCK[0] += dt.timedelta(minutes=20)
v = call("break_start", key(2), False, True)
assert v["posted"] and "Cleo" not in json.dumps(GOT[-1]) and "Someone" in GOT[-1][1]["text"], "no name unless the person said so"
b = v["breaks"][0]
assert b["mine"] and b["names"] == [] and b["others"] is False
v = call("break_join", key(3), b["id"], "name")
assert v["breaks"][0]["names"] == ["Dov"]
assert "Dov" not in json.dumps(call("break_join", key(3), b["id"], "out")["breaks"])
assert call("break_start", key(4), True, False)["ok"] is False, "one break at a time"
as_user(ana)
CLOCK[0] += dt.timedelta(minutes=20)
call("org_hook", tid, good_teams)
assert call("org_post", tid, "week") == {"ok": True}
card = GOT[-1][1]["attachments"][0]
assert card["contentType"] == "application/vnd.microsoft.card.adaptive" and card["content"]["actions"][0]["url"].endswith("#join/" + code) and len(json.dumps(GOT[-1][1])) < 28000
n_got = len(GOT)
ANSWER[0] = 302
assert call("org_post", tid, "week")["ok"] is False and len(GOT) == n_got + 1, "a redirect is never followed"
ANSWER[0] = 404
r = call("org_post", tid, "week")
assert r["ok"] is False and "sig=" not in r["error"]
ANSWER[0] = 200
for _ in range(12):
    r = call("org_post", tid, "week")
assert r["ok"] is False and "one day" in r["error"], "a daily limit"
assert call("org_hook", tid, "")["hook"] == "" and T.teams.search()[0]["hook"] is None
srv.shutdown()

# ---------------------------------------------------------------------------------- one payment, one office challenge
anvil.secrets.SECRETS["stripe_secret_key"] = "sk_test_x"
o = call("org_team", tid)
assert o["paid"] is False and o["places"] == 10 and o["texts"] == [] and o["price"] == 149
assert call("org_hook", tid, good_slack)["ok"] is False and call("org_save", tid, {"start": "2027-02-01"})["ok"] is False
as_user(None)
for i in range(20, 30):
    last = call("team_join", code, "P%d" % i, False, key(i))
assert last["ok"] is False and "full" in last["error"] and len(T.team_members.search()) == 10
assert call("team_hit", key(2), 1)["ok"], "people already in keep playing"
as_user(ana)
SESS = {"id": "cs_test_1", "status": "complete", "payment_status": "unpaid", "amount_total": 14900, "currency": "usd", "client_reference_id": M["Lifetime"].user_ref(ana),
        "metadata": {"lifetime": "1", "office": tid}, "payment_intent": {"id": "pi_1", "status": "requires_capture"}}
sent = []


def stripe(path, fields=None, method="POST"):
    if method == "POST":
        sent.append(dict(fields))
        return {"url": "https://checkout.stripe.com/x"}
    return dict(SESS, id=path.split("/")[-1])


M["Lifetime"]._stripe = stripe
assert call("office_checkout", tid)["ok"] and sent[-1]["line_items[0][price_data][unit_amount]"] == "14900" and sent[-1]["metadata[office]"] == tid
other = call("team_create", "Another", 0)
assert call("office_confirm", "cs_test_1", other["id"])["ok"] is False, "a payment opens only its own team"
SESS["metadata"] = {"lifetime": "1"}
assert call("office_confirm", "cs_test_1", tid)["ok"] is False, "a Fighter Pack payment is not an office challenge"
SESS["metadata"] = {"lifetime": "1", "office": tid}
assert call("office_confirm", "cs_test_1", tid) == {"ok": True, "paid": True}
o = call("org_team", tid)
assert o["paid"] and o["places"] == 100 and o["texts"]
o = call("org_save", tid, {"start": "2027-02-01"})
assert o["ok"] and o["paid"] is False and "own office kit" in o["notice"], "the finished challenge used its payment"
assert call("office_confirm", "cs_test_1", tid)["ok"] is False, "and it can't be used again"
T.lifetime_purchases.search()[0]["status"] = "refunded"
del anvil.secrets.SECRETS["stripe_secret_key"]

# signing in later links the guest membership; closing removes everything
assert call("team_leave", key(50))["ok"]
as_user(admin)
assert call("my_team", key(3))["member"] and call("my_team", None)["nick"] == "Dov", "the account finds the team on another device"
as_user(ana)
assert call("org_close", tid)["ok"] and call("org_close", other["id"])["ok"]
assert not T.team_members.search() and not T.team_breaks.search() and not T.teams.search()

# a call the database has undone is run again; any other database error is passed on at once
TE = M["Teams"].tables.TableError
tries = []
def clash(message, times):
    def fn():
        tries.append(1)
        if len(tries) <= times:
            raise TE(message)
        return "saved"
    return M["Teams"]._transaction(fn)
assert clash("ERROR: current transaction is aborted, commands ignored", 2)() == "saved" and len(tries) == 3
tries.clear()
try:
    clash("no such column", 1)()
    raise SystemExit("another error must not be retried")
except TE:
    assert len(tries) == 1

print("ALL OK")
