import json

from anvil import *

from ._anvil_designer import StickersTemplate
from ... import lifetime, pf, state, teams

KINDS = [("stickers", "Stickers"), ("starter", "Starter sheet"), ("cards", "Trading cards")]
LEAD = {"stickers": "Every monster you have caught, ready to cut out.", "starter": "Twelve common monsters for an office that is just starting.",
        "cards": "Your own monsters as cards, nine to a page, with how often you caught them."}


class Stickers(StickersTemplate):
    """#stickers/<kind>: monster stickers, the starter sheet and trading cards (Fighter Pack) with a preview. Drawn and
    printed by the engine (sheets.js) in this browser, on A4 or US Letter."""

    def __init__(self, args=(), **properties):
        super().__init__(**properties)
        self._kind = args[0] if args and args[0] in dict(KINDS) else "stickers"
        teams.paper(self.paper_box)
        self.kinds_panel.add_event_handler("x-pick", self._pick)
        self.redraw()

    def redraw(self):
        self.kinds_panel.items = [{"id": k, "name": name, "on": k == self._kind} for k, name in KINDS]
        self.dom_nodes["lead"].textContent = LEAD[self._kind]
        r = json.loads(pf.engine().sheet(self._kind, json.dumps({"format": self.paper_box.selected_value})))
        self.dom_nodes["sheets"].innerHTML = r["html"]
        n = r["count"]
        self.print_button.visible = n > 0
        self.dom_nodes["empty"].hidden = n > 0
        self.dom_nodes["empty"].textContent = "" if n else "Catch your first monster and it shows up here. The starter sheet prints right away."
        self.print_button.text = "Print %s" % state.plural(r["pages"], "page")

    def _pick(self, value, **event_args):
        key = state.focus_key()
        self._kind = value
        self.redraw()
        state.refocus(self.kinds_panel, key)

    @handle("paper_box", "change")
    def paper_box_change(self, **event_args):
        pf.device_set(paper=self.paper_box.selected_value)
        self.redraw()

    @handle("print_button", "click")
    def print_button_click(self, **event_args):
        if self._kind == "cards" and not lifetime.gate("Printing trading cards"):
            return
        pf.engine().printSheet(self._kind, json.dumps({"format": self.paper_box.selected_value}))
