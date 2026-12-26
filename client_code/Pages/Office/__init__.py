import anvil.server
from anvil import *

from ._anvil_designer import OfficeTemplate
from ... import pf, router, state, teams


class Office(OfficeTemplate):
    """#office: what the four-week office challenge is, what an organiser can and can't see, and starting a team."""

    def __init__(self, args=(), **properties):
        super().__init__(**properties)
        self.dom_nodes["art"].innerHTML = "".join("<span>%s</span>" % pf.art(m) for m in ("meeting-kraken", "printer-poltergeist", "reply-all-hydra", "the-deadline"))
        self.dom_nodes["account_note"].hidden = bool(state.me())
        p = anvil.server.call("office_price")
        if p["gate"]:
            text = ("Up to %d people play for free, with a boss every week. The office kit is one payment of $%d for one four-week challenge with up to %d people: the plan, "
                    "the texts, the posters, the thank-you page and your Slack or Teams channel." % (p["free"], p["price"], p["max"]))
        else:
            text = "Free right now, with everything on this page, for up to %d people." % p["max"]
        self.dom_nodes["price"].textContent = text

    @handle("create_button", "click")
    @handle("name_box", "pressed_enter")
    def create_button_click(self, **event_args):
        self.message.visible = False
        if len((self.name_box.text or "").strip()) < 2:
            self.message.text, self.message.visible = "Give the team a name first.", True
            state.focus(self.name_box)
            return
        if not state.me():
            from ...Dialogs.Auth import Auth
            alert(Auth(mode="signup"), buttons=[], role="app-dialog", dismissible=True)
            if not state.me():
                return
        r = anvil.server.call("team_create", self.name_box.text, teams.tz())
        if not r.get("ok"):
            self.message.text, self.message.visible = r["error"], True
            return
        router.go("organise", r["id"])
