import json

import anvil.js
import anvil.server
from anvil import *
from anvil.js import window

from ._anvil_designer import OrganiseTemplate
from ... import pf, router, state, teams


class Organise(OrganiseTemplate):
    """#organise/<team>: the organiser's page: link, four-week plan, posters, texts, the chat channel, the total, and
    the office kit's payment. The server sends this page totals only (Teams._org_view)."""

    def __init__(self, args=(), **properties):
        super().__init__(**properties)
        self.weeks_panel.add_event_handler("x-poster", self._poster)
        self.names_panel.add_event_handler("x-hide", self._hide)
        teams.paper(self.paper_box)
        ref = args[0] if args else ""
        if not ref and state.me():
            mine = teams.mine_to_run()
            ref = mine[0]["id"] if mine else ""
        self._v: dict = {}
        if ref and not state.me():
            state.toast("Sign in to organise your team.")
        elif ref:
            try:
                self._v = anvil.server.call("org_team", ref)
            except Exception as e:
                if type(e).__name__ != "PermissionDenied":
                    raise
                state.toast("Only the organiser can open that page.", "error")
        self.redraw()

    def redraw(self):
        v, n = self._v, self.dom_nodes
        self.none_box.visible, self.team_box.visible = not v, bool(v)
        if not v:
            return
        n["name"].textContent = v["name"]
        n["people"].textContent = v["people"][0].upper() + v["people"][1:] + " joined"
        self.boss.data = v["boss"]
        paid, gate = v["paid"], v["gate"]
        self.pay_box.visible = bool(gate) and not paid
        n["pay_title"].textContent = "The office kit: $%d once" % v["price"]
        n["pay_text"].textContent = ("For one four-week challenge with up to %d people: the plan, the texts, posters, the thank-you page and your Slack or Teams channel. "
                                     "Your team of up to %d stays free either way." % (v["max_places"], v["free_places"]))
        if v["test_mode"]:
            n["pay_note"].textContent = "Test mode: pay with card 4242 4242 4242 4242, any future date, any CVC."
        n["link"].textContent = self._link()
        state.set_attr(self.join_link, "href", router.href("join", v["code"]))
        n["places"].textContent = "Room for %d people. A new link switches the old one off; people already in stay in." % v["places"]
        self.kit_box.visible = bool(paid)
        self._mondays(v)
        self.weeks_box.visible = bool(v["weeks"])
        self.weeks_panel.items = [dict(w, poster=True) for w in v["weeks"]]
        self.start_button.text = "Change the date" if v["start"] else "Set the date"
        self.start_box.enabled = self.start_button.enabled = v["phase"] != "now"
        self.result_button.visible = v["phase"] in ("now", "after")
        self.texts_panel.items = v["texts"]
        self.hook_off.visible, self.hook_on.visible = not v["hook"], bool(v["hook"])
        n["hook_name"].textContent = "%s channel connected%s" % ("Slack" if v["hook"] == "slack" else "Microsoft Teams", " on " + state.short_date(v["hook_added"]) if v["hook_added"] else "")
        teams.switch(self.guests_switch, v["guests"])
        self.names_box.visible = bool(v["shown"])
        self.names_panel.items = [{"name": x, "can_hide": True} for x in v["shown"]]
        self.name_box.text = v["name"]

    def _link(self):
        return "%s//%s/#join/%s" % (window.location.protocol, window.location.host, self._v["code"])

    def _mondays(self, v):
        first = v["this_monday"]
        days = [window.Date(window.Date.parse(first + "T12:00:00Z") + i * 7 * 86400000).toISOString()[:10] for i in range(14)]
        if v["start"] and v["start"] not in days:
            days.insert(0, v["start"])
        self.start_box.items = [("Monday, %s%s" % (state.short_date(d), " (this week)" if d == first else ""), d) for d in days]
        self.start_box.selected_value = v["start"] or v["next_monday"]

    def _call(self, fn, *args, ok=None):
        r = anvil.server.call(fn, self._v["id"], *args)
        if not r.get("ok"):
            state.toast(r.get("error") or "That did not work.", "error")
            return None
        if r.get("notice"):
            state.toast(r["notice"])
        elif ok:
            state.toast(ok, "ok")
        if "boss" in r:
            self._v = r
            self.redraw()
        return r

    @handle("copy_button", "click")
    def copy_button_click(self, **event_args):
        ok = anvil.js.await_promise(pf.engine().copy(self._link()))
        state.toast("Link copied." if ok else "This browser would not copy it. Select the link instead.", "ok" if ok else "error")

    @handle("code_button", "click")
    def code_button_click(self, **event_args):
        self._call("org_new_code", ok="New link made. The old one no longer works.")

    @handle("start_button", "click")
    def start_button_click(self, **event_args):
        self._call("org_save", {"start": self.start_box.selected_value}, ok="The plan is set.")

    def _print(self, kind, **opts):
        opts["format"] = self.paper_box.selected_value
        pf.device_set(paper=opts["format"])
        pf.engine().printSheet(kind, json.dumps(opts))

    def _poster(self, week, **event_args):
        self._print("poster", team=self._v["name"], link=self._link(), week=dict(week))

    @handle("stickers_button", "click")
    def stickers_button_click(self, **event_args):
        self._print("starter")

    @handle("result_button", "click")
    def result_button_click(self, **event_args):
        self._print("result", team=self._v["name"], weeks=[dict(w) for w in self._v["weeks"] if w["state"] != "next"])

    @handle("hook_button", "click")
    def hook_button_click(self, **event_args):
        r = self._call("org_hook", self.hook_box.text or "", ok="Connected. Nothing is posted until somebody presses a button.")
        if r:
            self.hook_box.text = ""

    @handle("unhook_button", "click")
    def unhook_button_click(self, **event_args):
        self._call("org_hook", "", ok="Disconnected. The address is deleted.")

    @handle("hello_button", "click")
    def hello_button_click(self, **event_args):
        self._call("org_post", "hello", ok="Posted.")

    @handle("week_button", "click")
    def week_button_click(self, **event_args):
        self._call("org_post", "week", ok="Posted.")

    @handle("total_button", "click")
    def total_button_click(self, **event_args):
        self._call("org_post", "result", ok="Posted.")

    def guests_click(self, event):
        self._call("org_save", {"guests": not self._v["guests"]})

    def _hide(self, nick, **event_args):
        self._call("org_hide_name", nick, ok="Hidden.")

    @handle("name_button", "click")
    def name_button_click(self, **event_args):
        self._call("org_save", {"name": self.name_box.text or ""}, ok="Renamed.")

    @handle("close_button", "click")
    def close_button_click(self, **event_args):
        if confirm("Everybody's place, the totals and the channel address are deleted for good. People keep their own monsters.", title="Close %s?" % self._v["name"],
                   buttons=[("Keep it", False), ("Close the team", True)], role="app-dialog") and self._call("org_close"):
            teams.load(force=True)
            state.toast("The team is closed.", "ok")
            router.go("team")

    @handle("pay_button", "click")
    def pay_button_click(self, **event_args):
        r = anvil.server.call("office_checkout", self._v["id"])
        if r.get("ok"):
            window.location.href = r["url"]
        else:
            state.toast(r["error"], "error")
