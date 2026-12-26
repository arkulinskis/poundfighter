from anvil import *

from ._anvil_designer import NameTagTemplate
from ... import state


class NameTag(NameTagTemplate):
    """A nickname somebody chose to show. item = {name, can_hide}. Raises x-hide(nick) for the organiser."""

    def __init__(self, **properties):
        super().__init__(**properties)
        self.dom_nodes["name"].textContent = self.item["name"]
        self.hide_button.visible = bool(self.item.get("can_hide"))
        state.set_control_attr(self.hide_button, "aria-label", "Hide the nickname " + self.item["name"])

    @handle("hide_button", "click")
    def hide_button_click(self, **event_args):
        self.parent.raise_event("x-hide", nick=self.item["name"])
