from anvil import *
import anvil.js

from ._anvil_designer import CopyRowTemplate
from ... import pf, state


class CopyRow(CopyRowTemplate):
    """A ready-made message for the organiser. item = {title, when, text}."""

    def __init__(self, **properties):
        super().__init__(**properties)
        self.dom_nodes["title"].textContent = self.item["title"]
        self.dom_nodes["when"].textContent = self.item["when"]
        self.dom_nodes["text"].textContent = self.item["text"]
        state.set_control_attr(self.copy_button, "aria-label", "Copy: " + self.item["title"])

    @handle("copy_button", "click")
    def copy_button_click(self, **event_args):
        ok = anvil.js.await_promise(pf.engine().copy(self.item["text"]))
        state.toast("Copied." if ok else "This browser would not copy it. Select the text instead.", "ok" if ok else "error")
