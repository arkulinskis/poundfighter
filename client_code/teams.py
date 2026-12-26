"""The player's team on this device (server: Teams.py).

    teams.view()        the team as the server last sent it, or None
    teams.load(force)   fetch it (once per visit and person, or when forced). No call for a guest who never joined one
    teams.hit(n)        after a finished fight, walk or rest day: add hits to the team's boss (at most 3 a day count)
    teams.key()         this browser's random key: how a guest is recognised. Kept in device storage only
    teams.forget()      on sign-out: the next person on this device starts without the team
"""
import json

import anvil.server
from anvil.js import window

from . import pf, state

_t: dict = {"view": None, "who": None, "loaded": False}


def key():
    return pf.engine().teamKey()


def view():
    return _t["view"]


def take(v):
    """Keep the server's newest view; pick up the reward for a boss that went home meanwhile."""
    _t.update(view=v if v and v.get("member") else None, loaded=True, who=(state.me() or {}).get("email"))
    if not _t["view"]:
        return None
    mine = {r["id"]: r["name"] for r in _t["view"]["rewards"]}
    for ref in json.loads(pf.engine().bossNew(json.dumps(list(mine)))):
        pf.act("bossReward", json.dumps({"id": ref, "name": mine[ref]}))
    return _t["view"]


def load(force=False):
    who = (state.me() or {}).get("email")
    if _t["loaded"] and who == _t["who"] and not force:
        return _t["view"]
    if not who and not pf.engine().hasTeamKey():
        return take(None)
    try:
        return take(anvil.server.call_s("my_team", key()))
    except Exception as e:  # offline or a hiccup: the game goes on without the team
        print("team not loaded: %r" % (e,))
        return _t["view"]


def hit(n):
    """Runs after the page has changed, so the results never wait for the server."""
    if load() is not None:
        window.setTimeout(lambda: _hit(n), 50)


def _hit(n):
    from . import router
    try:
        r = anvil.server.call_s("team_hit", key(), n)
    except Exception as e:
        print("team hit not sent: %r" % (e,))
        return
    take(r)
    page = router.page()
    if page is not None and hasattr(page, "team_hit"):
        page.team_hit(r)


def forget():
    if state.me() and pf.engine().hasTeamKey():
        try:
            anvil.server.call_s("my_team", key())  # ties a team joined as a guest to the account first
        except Exception:
            pass
    pf.device_set(teamKey=None)
    _t.update(view=None, loaded=False, who=None)


def office_return():
    """Back from Stripe: #office-paid/<session>/<team> opens the office kit for that team."""
    h = str(window.location.hash or "")
    if not h.startswith("#office-paid/"):
        return
    parts = h.split("?")[0].split("/")
    ref = parts[2] if len(parts) > 2 else ""
    try:
        r = anvil.server.call("office_confirm", parts[1], ref)
    except Exception as e:
        print("office payment not checked: %r" % (e,))
        r = {"ok": False, "error": "We couldn't check the payment yet. Sign in and open this team again in a minute."}
    if r.get("ok"):
        state.toast("Thank you! The office kit is open." if r.get("paid") else "Thank you! The kit opens as soon as we have checked the payment.", "ok")
    else:
        state.toast(r["error"], "error")
    window.history.replaceState(None, "", "#organise/" + ref)


def mine_to_run():
    return anvil.server.call("org_teams") if state.me() else []


# ---------------------------------------------------------------- small shared helpers of the team pages
def tz():
    return window.Date().getTimezoneOffset()


def today():
    return state.day_key()


def switch(el, on):
    el.classes["on"] = bool(on)
    state.set_attr(el, "aria-checked", "true" if on else "false")


def link(css, href, text):
    a = window.document.createElement("a")
    a.className, a.textContent = css, text
    a.setAttribute("href", href)
    return a


def paper(box):
    """Fill a paper-size DropDown: the last choice, else US Letter in North America and A4 elsewhere."""
    box.items = [("A4", "A4"), ("US Letter", "Letter")]
    lang = str(window.navigator.language or "")
    box.selected_value = pf.device().get("paper") or ("Letter" if lang.endswith(("-US", "-CA")) else "A4")
