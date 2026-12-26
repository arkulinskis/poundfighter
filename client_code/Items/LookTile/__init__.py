from anvil import *

from ._anvil_designer import LookTileTemplate


class LookTile(LookTileTemplate):
    """Shop: one look for the 3D office on Home. item = {id, name, on, state}. Raises x-look(value)."""

    def __init__(self, **properties):
        super().__init__(**properties)
        i, t = self.item, self.dom_nodes["tile"]
        t.className = "arena-tile nd-pf-look-%s%s" % (i["id"] or "evening", " on" if i["on"] else "")
        t.setAttribute("aria-pressed", "true" if i["on"] else "false")
        t.setAttribute("data-key", "look-" + i["id"])
        self.dom_nodes["name"].textContent = i["name"]
        self.dom_nodes["state"].textContent = i["state"]

    def tile_click(self, event):
        self.parent.raise_event("x-look", value=self.item["id"])
