from anvil import *

from ._anvil_designer import WeekRowTemplate
from ... import pf, state


class WeekRow(WeekRowTemplate):
    """One week of a four-week challenge. item = the server's week + {"poster": True for the organiser}.
    Raises x-poster(week)."""

    def __init__(self, **properties):
        super().__init__(**properties)
        w, n = self.item, self.dom_nodes
        n["art"].innerHTML = pf.art(w["monster"])
        n["title"].textContent = "Week %d: %s" % (w["number"], w["title"])
        n["about"].textContent = w["about"]
        when = "from %s" % state.short_date(w["week"])
        total = "%s together" % state.plural(int(w["hits"]), "hit") if w["shown"] else ""
        if w["state"] == "done":
            text = "%s went home%s" % (w["name"], ", " + total if total else "") if w["won"] else "%s wandered off%s" % (w["name"], ", " + total if total else "")
        elif w["state"] == "now":
            text = "This week: %s" % w["name"]
        else:
            text = "%s, %s" % (w["name"], when)
        n["state"].textContent = text
        n["row"].classList.toggle("now", w["state"] == "now")
        self.poster_button.visible = bool(w.get("poster"))
        state.set_control_attr(self.poster_button, "aria-label", "Print the poster for week %d" % w["number"])

    @handle("poster_button", "click")
    def poster_button_click(self, **event_args):
        self.parent.raise_event("x-poster", week=self.item)
