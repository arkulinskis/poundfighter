import json

import anvil.js
from anvil import *
from anvil.js import window

from ._anvil_designer import GapsTemplate
from ... import pf, state


class Gaps(GapsTemplate):
    """#gaps: free moments between today's meetings, from typed times or an .ics file. The engine (gaps.js) reads both
    in the browser; no server call on this page. Only the chosen times stay, in this device's storage."""

    def __init__(self, args=(), **properties):
        super().__init__(**properties)
        self.from_box.items = [("%d:00" % h, h * 60) for h in range(5, 14)]
        self.to_box.items = [("%d:00" % h, h * 60) for h in range(12, 24)]
        d = pf.device()
        self.from_box.selected_value, self.to_box.selected_value = d.get("dayFrom") or 540, d.get("dayTo") or 1020
        self.dom_nodes["file"].addEventListener("change", self._file)
        self.slots_panel.add_event_handler("x-drop", self._drop)
        self._slots, self._busy = [], ""
        saved = json.loads(pf.engine().gapsSaved() or "null")
        if saved and saved["day"] == state.day_key():
            self._slots = [dict(s, clock="%02d:%02d" % divmod(s["at"], 60), until=s.get("until") or "%02d:%02d" % divmod(s["at"] + 4, 60)) for s in saved["slots"]]
        self.redraw()

    def redraw(self):
        self.list_box.visible = bool(self._slots)
        self.slots_panel.items = self._slots
        self.dom_nodes["list_title"].textContent = "%s today" % state.plural(len(self._slots), "free moment")
        self.dom_nodes["busy"].textContent = self._busy

    def _found(self, kind, text):
        lo, hi = self.from_box.selected_value, self.to_box.selected_value
        self.message.visible = False
        if hi <= lo:
            return self._say("The day has to end after it starts.")
        pf.device_set(dayFrom=lo, dayTo=hi)
        r = json.loads(pf.engine().gapsFrom(kind, text, lo, hi))
        if not r["ok"]:
            return self._say(r["error"])
        if r["bad"]:
            return self._say("I could not read \u201c%s\u201d. Write times like 9-10 or 14:30-15:00." % r["bad"][0])
        self._slots = r["slots"]
        n = r["meetings"]
        self._busy = ("No meetings today, so here is one moment every hour and a half." if not n else
                      "Busy: " + ", ".join(b["text"] for b in r["busy"]) + "." + (" Some meetings had an unknown time zone, so check these." if r["zoneGuess"] else ""))
        if not self._slots:
            self._say("Your free moments for today are over. Tomorrow is another day." if r["over"] else "No gap of five minutes today. That is a full day; a move in a meeting still works, quietly.")
        self._keep()

    def _say(self, text):
        self.message.text, self.message.visible = text, True

    def _keep(self):
        pf.act("gapSave", json.dumps([{"at": s["at"], "len": s["len"]} for s in self._slots]))
        self.redraw()

    @handle("find_button", "click")
    @handle("times_box", "pressed_enter")
    def find_button_click(self, **event_args):
        self._found("times", self.times_box.text or "")

    def _file(self, event):
        picker = self.dom_nodes["file"]
        text = anvil.js.await_promise(pf.engine().fileText(picker))
        if text:
            self._found("file", text)

    def _drop(self, at, **event_args):
        self._slots = [s for s in self._slots if s["at"] != at]
        self._keep()

    @handle("ics_button", "click")
    def ics_button_click(self, **event_args):
        pf.engine().gapsFile(json.dumps(self._slots))
        state.toast("Open the downloaded file to add the moments to your calendar.", "ok")

    @handle("clear_button", "click")
    def clear_button_click(self, **event_args):
        self._slots, self._busy = [], ""
        self.times_box.text = ""
        self._keep()
        state.focus(self.times_box)
