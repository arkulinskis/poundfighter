from anvil import *

from ._anvil_designer import GapRowTemplate


class GapRow(GapRowTemplate):
    """A free moment between two meetings. item = {at, len, clock, room, until}. Raises x-drop(at)."""

    def __init__(self, **properties):
        super().__init__(**properties)
        g = self.item
        self.dom_nodes["clock"].textContent = g["clock"]
        self.dom_nodes["what"].textContent = "One monster, about a minute" if g["len"] == 1 else "Up to three monsters"
        self.dom_nodes["room"].textContent = "You are free until %s" % g["until"]

    @handle("drop_button", "click")
    def drop_button_click(self, **event_args):
        self.parent.raise_event("x-drop", at=self.item["at"])
