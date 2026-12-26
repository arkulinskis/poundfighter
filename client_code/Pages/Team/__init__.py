import anvil.server
from anvil import *

from ._anvil_designer import TeamTemplate
from ... import router, state, teams


class Team(TeamTemplate):
    """#team: the team's boss, my own hits of today, two-minute breaks, my nickname, leaving. Someone without a team
    can type a code or start one. All figures come from Teams.py, which never sends anybody else's."""

    def __init__(self, args=(), **properties):
        super().__init__(**properties)
        self._named = self._post = self._show = False
        self.breaks_panel.add_event_handler("x-break", self._break)
        teams.load(force=True)
        self.redraw()
        runs = teams.mine_to_run()
        self.runs_box.visible = bool(runs)
        for r in runs:
            a = teams.link("btn", router.href("organise", r["id"]), r["name"])
            self.dom_nodes["runs"].appendChild(a)

    def redraw(self):
        v = teams.view()
        self.out_box.visible = not v
        self.in_box.visible = bool(v)
        if not v:
            return
        n = self.dom_nodes
        n["name"].textContent = v["name"]
        n["people"].textContent = v["people"][0].upper() + v["people"][1:] + " in the team"
        self.boss.data = v["boss"]
        n["mine"].textContent = "You: %d of %d hits today." % (v["today"], v["daily"]) if v["today"] < v["daily"] else "You: %d hits today, that is plenty." % v["today"]
        n["waiting"].textContent = ("Yours wait until %d people have some, then they go in together. That way nobody can work out whose they are." % v["min"]
                                    if v["waiting"] else "Only you see this line.")
        self.organise_link.visible = bool(v["owner"])
        state.set_attr(self.organise_link, "href", router.href("organise", v["id"]))
        self.breaks_box.visible = bool(v["breaks"])
        self.breaks_panel.items = v["breaks"]
        self.post_row.visible = bool(v["channel"]) and (v["can_post"] or v["owner"])
        n["post_hint"].textContent = "Posts one message in the team's %s channel." % ("Slack" if v["channel"] == "slack" else "Microsoft Teams")
        self.weeks_box.visible = bool(v["weeks"])
        self.weeks_panel.items = v["weeks"]
        n["weeks_title"].textContent = "Week %d of 4" % v["week"] if v["phase"] == "now" else "The four weeks"
        past = [p for p in v["past"] if p["shown"]]
        self.past_box.visible = bool(past)
        n["past"].textContent = ". ".join("%s: %s, %s" % (p["name"], state.plural(int(p["hits"]), "hit"), "sent home" if p["won"] else "wandered off") for p in past)
        self.names_box.visible = bool(v["shown"])
        self.names_panel.items = [{"name": x} for x in v["shown"]]
        self.nick_box.text = v["nick"]
        self._show = bool(v["show"])
        teams.switch(self.show_switch, self._show)

    def _took(self, r):
        self.message.visible = False
        if not r.get("ok"):
            self.message.text, self.message.visible = r.get("error") or "That did not work.", True
            state.toast(self.message.text, "error")
            return False
        teams.take(r)
        self.redraw()
        return True

    @handle("code_button", "click")
    @handle("code_box", "pressed_enter")
    def code_button_click(self, **event_args):
        code = "".join(c for c in (self.code_box.text or "").upper() if c.isalnum())
        if "JOIN" in code and len(code) > 8:
            code = code[-8:]
        if len(code) != 8:
            state.toast("A team code has 8 letters and digits.", "error")
            return
        router.go("join", code)

    def named_click(self, event):
        self._named = not self._named
        teams.switch(self.named_switch, self._named)

    def post_click(self, event):
        self._post = not self._post
        teams.switch(self.post_switch, self._post)

    def show_click(self, event):
        self._show = not self._show
        teams.switch(self.show_switch, self._show)

    @handle("break_button", "click")
    def break_button_click(self, **event_args):
        r = anvil.server.call("break_start", teams.key(), self._named, self._post and self.post_row.visible)
        if self._took(r):
            state.toast("Break started" + (" and posted." if r.get("posted") else "."), "ok")

    def _break(self, ref, how, **event_args):
        self._took(anvil.server.call("break_join", teams.key(), ref, how))

    @handle("save_button", "click")
    def save_button_click(self, **event_args):
        if self._took(anvil.server.call("team_me", teams.key(), self.nick_box.text or "", self._show)):
            state.toast("Saved.", "ok")

    @handle("leave_button", "click")
    def leave_button_click(self, **event_args):
        """One click, no questions."""
        anvil.server.call("team_leave", teams.key())
        teams.take(None)
        self.redraw()
        state.toast("You have left the team. Your monsters stay yours.", "ok")
