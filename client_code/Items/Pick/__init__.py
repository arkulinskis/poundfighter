from anvil import *

from ._anvil_designer import PickTemplate


class Pick(PickTemplate):
    """One choice in a row of buttons. item = {id, name, on}. Raises x-pick(value)."""

    def __init__(self, **properties):
        super().__init__(**properties)
        b = self.dom_nodes["btn"]
        self.dom_nodes["name"].textContent = self.item["name"]
        b.classList.toggle("on", bool(self.item["on"]))
        b.setAttribute("aria-pressed", "true" if self.item["on"] else "false")
        b.setAttribute("data-key", "pick-%s" % self.item["id"])

    def btn_click(self, event):
        self.parent.raise_event("x-pick", value=self.item["id"])
