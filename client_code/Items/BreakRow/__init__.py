from anvil import *

from ._anvil_designer import BreakRowTemplate
from ... import state


class BreakRow(BreakRowTemplate):
    """A two-minute break of the last hour. Only names of people who chose to appear. Raises x-break(ref, how)."""

    def __init__(self, **properties):
        super().__init__(**properties)
        b = self.item
        m = int(b["minutes"])
        self.dom_nodes["when"].textContent = "Started just now" if m < 1 else "Started %d min ago" % m
        names = list(b["names"])
        if names and b["others"]:
            who = ", ".join(names) + " and others"
        elif names:
            who = ", ".join(names)
        else:
            who = "Some people are in" if b["others"] else "Nobody has put a name to it, which is fine"
        self.dom_nodes["who"].textContent = who
        self.name_button.visible = self.quiet_button.visible = not b["mine"]
        self.out_button.visible = bool(b["mine"])

    def _go(self, how):
        self.parent.raise_event("x-break", ref=self.item["id"], how=how)

    @handle("name_button", "click")
    def name_button_click(self, **event_args):
        self._go("name")

    @handle("quiet_button", "click")
    def quiet_button_click(self, **event_args):
        self._go("quiet")

    @handle("out_button", "click")
    def out_button_click(self, **event_args):
        self._go("out")
