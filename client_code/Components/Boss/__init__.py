from anvil import *

from ._anvil_designer import BossTemplate
from ... import pf, state


class Boss(BossTemplate):
    """The team's weekly boss. data = the server's boss dict; until enough people have hits, there is no total."""

    def __init__(self, **properties):
        self._data = None
        super().__init__(**properties)

    @property
    def data(self):
        return self._data

    @data.setter
    def data(self, value):
        self._data = value
        if value:
            self._draw(value)

    def _draw(self, b):
        n = self.dom_nodes
        hp, hits = max(1, int(b["hp"] or 1)), int(b["hits"] or 0)
        n["art"].innerHTML = pf.art(b["monster"])
        n["name"].textContent = b["name"]
        n["root"].className = "nd-pf-boss" + (" won" if b["won"] else "")
        n["fill"].style.transform = "scaleX(%.3f)" % (0 if b["won"] else max(0.0, 1 - hits / hp))
        n["bar"].setAttribute("aria-valuemax", str(hp))
        n["bar"].setAttribute("aria-valuenow", str(min(hp, hits)))
        if b["won"]:
            n["line"].textContent = "Gone home! The team landed %s together." % state.plural(hits, "hit")
        elif b["shown"]:
            n["line"].textContent = "%s landed, %d to go." % (state.plural(hits, "hit"), max(0, hp - hits))
        else:
            n["line"].textContent = "%d hits to wear it down. The first team total shows once 5 people have joined in." % hp
        days = int(b.get("days") or 0)
        n["note"].textContent = ("" if not days else "A new one moves in on Monday." if b["won"] else
                                 "%s left. If it wanders off by itself, nothing is lost." % state.plural(days, "day"))
