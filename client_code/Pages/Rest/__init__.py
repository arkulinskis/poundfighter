from anvil import *
from anvil.js import window

from ._anvil_designer import RestTemplate
from ... import pf, reminders, router, teams


class Rest(RestTemplate):
    """#rest: a rest day. It keeps the streak, pays out and brings a sleepy monster; reminders stay quiet until
    tomorrow. Choosing it never costs anything."""

    def __init__(self, args=(), **properties):
        super().__init__(**properties)
        self._r, self._timer, self._beat = None, 0, 0
        self.breath_box.visible = False
        self.redraw()

    def leave(self):
        window.clearInterval(self._timer)

    def redraw(self):
        r, n = pf.view("rest"), self.dom_nodes
        self.ask_box.visible = not r["today"] and not self.breath_box.visible
        self.done_box.visible = bool(r["today"])
        n["note"].textContent = r["note"] + " No reminders until tomorrow."
        if not r["today"]:
            n["title"].textContent = "Take the day off"
            n["lead"].textContent = "Muscles grow while you do nothing, and nobody keeps a list. Resting is part of the game."
            return
        n["title"].textContent = "Resting. Well done."
        n["lead"].textContent = "Your streak is safe and the reminders are asleep until tomorrow. You can still play if you change your mind."
        g = (self._r or {}).get("guest")
        n["guest"].innerHTML = pf.engine().art(g["id"] if g else "desk-slug", "asleep")
        if g:
            n["guest_name"].textContent = "%s came to nap with you" % g["name"]
            n["reward"].textContent = ("New in your collection. " if g["isNew"] else "") + "You also got %s and a day on your streak." % pf.money(r["pounds"])
        else:
            n["guest_name"].textContent, n["reward"].textContent = "Nothing left to do", "Everything else can wait."

    def _take(self, kind):
        window.clearInterval(self._timer)
        self.breath_box.visible = False
        self._r = pf.act("rest", kind)
        self.redraw()
        router.refresh_bar()
        if self._r.get("ok"):
            reminders.note_rest()
            teams.hit(1)

    @handle("rest_button", "click")
    def rest_button_click(self, **event_args):
        self._take("rest")

    @handle("stretch_button", "click")
    def stretch_button_click(self, **event_args):
        self._take("stretch")

    @handle("breath_button", "click")
    def breath_button_click(self, **event_args):
        self._beat = 0
        self.breath_box.visible = True
        self.redraw()
        self._timer = window.setInterval(self._breathe, 5000)

    def _breathe(self):
        self._beat += 1
        if self._beat >= 12:
            self._take("breath")
        else:
            self.dom_nodes["breath"].textContent = "Breathe out" if self._beat % 2 else "Breathe in"

    @handle("stop_button", "click")
    def stop_button_click(self, **event_args):
        self._take("breath")
