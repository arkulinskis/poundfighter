import anvil.server
from anvil import *

from ._anvil_designer import JoinTemplate
from ... import router, state, teams


class Join(JoinTemplate):
    """#join/<code>: what others will and will not see, said before joining; then a nickname and one button."""

    def __init__(self, args=(), **properties):
        super().__init__(**properties)
        self._code = args[0] if args else ""
        self._show = False
        n = self.dom_nodes
        r = anvil.server.call("team_peek", self._code)
        ok = bool(r.get("ok")) and not r.get("full")
        self.join_box.visible, self.else_box.visible = ok, not ok
        if not r.get("ok"):
            n["title"].textContent, n["lead"].textContent = "No team here", r["error"]
        elif r.get("full"):
            n["title"].textContent, n["lead"].textContent = "%s is full" % r["name"], "The organiser can open more places. Until then you can play on your own."
        else:
            n["title"].textContent = "Join %s?" % r["name"]
            start = r.get("start")
            n["lead"].textContent = ("Short moves at your desk, standing or lying down. Each one lands a hit on the team's monster of the week."
                                     + (" The four weeks start on %s." % state.short_date(start) if start and start > teams.today() else ""))
            v = teams.load()
            if v and v["code"] == self._code.upper():
                self.join_box.visible, self.else_box.visible = False, True
                n["title"].textContent, n["lead"].textContent = "You are in %s" % v["name"], "Nothing more to do."

    def show_click(self, event):
        self._show = not self._show
        teams.switch(self.show_switch, self._show)

    @handle("join_button", "click")
    @handle("nick_box", "pressed_enter")
    def join_button_click(self, **event_args):
        r = anvil.server.call("team_join", self._code, self.nick_box.text or "", self._show, teams.key())
        if not r.get("ok"):
            self.message.text, self.message.visible = r["error"], True
            return
        teams.take(r)
        state.toast("You are in. Every fight, walk and rest day now lands a hit.", "ok")
        router.go("team")
