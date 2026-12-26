import json

from anvil import *
from anvil.js import window

from ._anvil_designer import WalkTemplate
from ... import pf


class Walk(WalkTemplate):
    """#walk: a lunch walk by the player's own word. A start time (kept on this device) or a number of minutes; the
    outdoor monsters are caught afterwards, on the results page. No location, no step counter."""

    def __init__(self, args=(), **properties):
        super().__init__(**properties)
        self._timer = 0
        self.dom_nodes["art"].innerHTML = "".join('<span class="%s">%s</span>' % ("" if c["locked"] is False else "sil", pf.art(c["id"])) for c in pf.view("collection", "outdoors")["cards"])
        self.redraw()
        self._timer = window.setInterval(self._tick, 15000)

    def leave(self):
        window.clearInterval(self._timer)

    def redraw(self):
        w, n = pf.view("walk"), self.dom_nodes
        self.ready_box.visible, self.out_box.visible = not w["on"], bool(w["on"])
        n["title"].textContent = "You are out. Put this away." if w["on"] else "Go outside. Something will follow you back."
        n["lead"].textContent = ("Come back whenever you like and press the button then." if w["on"] else
                                 "One outdoor monster for every five minutes, up to three. They never come in by themselves.")
        n["count"].textContent = "Outdoor monsters: %d of %d. %s" % (w["got"], w["all"], "Two walks a day bring monsters. More walks are just nice." if w["left"] else "That was your second walk today. The next monsters come tomorrow, the air is still free.")
        self._tick()

    def _tick(self):
        w = pf.view("walk")
        self.dom_nodes["timer"].textContent = "%d min outside" % w["since"]

    def _done(self, mins, how="walk"):
        pf.act("walkDone", json.dumps({"mins": mins, "how": how}))

    @handle("go_button", "click")
    def go_button_click(self, **event_args):
        pf.act("walkStart", 10)
        self.redraw()

    @handle("back_button", "click")
    def back_button_click(self, **event_args):
        self._done(pf.view("walk")["since"])

    @handle("cancel_button", "click")
    def cancel_button_click(self, **event_args):
        pf.act("walkCancel")
        self.redraw()

    @handle("m5_button", "click")
    def m5_button_click(self, **event_args):
        self._done(5)

    @handle("m10_button", "click")
    def m10_button_click(self, **event_args):
        self._done(10)

    @handle("m15_button", "click")
    def m15_button_click(self, **event_args):
        self._done(15)

    @handle("m20_button", "click")
    def m20_button_click(self, **event_args):
        self._done(20)

    @handle("window_button", "click")
    def window_button_click(self, **event_args):
        self._done(5, "window")
