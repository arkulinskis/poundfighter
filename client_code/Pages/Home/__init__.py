import json

import anvil.js
from anvil import *
from anvil.js import window

from ._anvil_designer import HomeTemplate
from ... import pf, reminders, router, state, teams

# The app's video on the Addanapp YouTube channel (APP_MAKER/youtube/manifest.json), shown in the Watch section.
YT_VIDEO = "X7OTOzRsGy8"
# The step-by-step how-to video (APP_MAKER/youtube/watch_both.py), the second frame in the Watch section.
YT_HOWTO = "cg0pv-KyS9g"


class Home(HomeTemplate):
    """#home (the start screen, "Fight" in the tab bar). First the 3D desk (theme/assets/pf-nd.js): five squeezes
    uncover today's monster, by button, space bar, a click on the desk or "HUP!"; afterwards it is the player's own
    office, asleep on a rest day. Below: where you are, session length, version of the moves, voice reps, the other
    ways to play, streak, punch card, quests, sightings, the office part and the videos. Data: the engine's PF.home()."""

    def __init__(self, args=(), **properties):
        super().__init__(**properties)
        self._desk, self._mode, self._voice = None, "", False
        self.lengths_panel.add_event_handler("x-length", self._length)
        self.versions_panel.add_event_handler("x-pick", self._version)
        self.dom_nodes["desk"].addEventListener("pf-desk-hit", self._scene_click)
        self.dom_nodes["bosses"].innerHTML = "".join("<span>%s</span>" % pf.art(m) for m in ("meeting-kraken", "printer-poltergeist", "reply-all-hydra", "the-deadline"))
        window.document.addEventListener("keydown", self._key)
        pf.engine().hooks.warm = self._warmed
        self.dom_nodes["yt_cover"].addEventListener("click", self._play)
        self.dom_nodes["yt_cover_howto"].addEventListener("click", self._play_howto)
        self.redraw()

    @handle("", "show")
    def form_show(self, **event_args):
        if self._desk is None and window.get("PFDesk"):
            self._desk = window.PFDesk.mount(self.dom_nodes["desk"], json.dumps(self._scene()))
        v = teams.load()
        self._draw_team(v)

    def leave(self):
        window.document.removeEventListener("keydown", self._key)
        pf.engine().hooks.warm = None
        if self._desk:
            self._desk.dispose()
            self._desk = None

    # ---------------------------------------------------------------- the desk
    def _scene(self):
        w = self._warm
        return {"mode": self._mode, "id": w["id"], "n": w["n"], "total": w["total"], "monsters": w["office"], "look": w["look"]}

    def _draw_hero(self, d):
        self._warm = w = d["warm"]
        rest, st, n = d["rest"], d["streak"], self.dom_nodes
        mode = "rest" if rest["today"] else "office" if w["done"] else "hide"
        if mode == "hide":
            title = "Something is hiding on your desk" if w["first"] else "Another one got into your office"
            lead = "Squeeze your glutes and let go. Every squeeze knocks something off. Five, and it's out."
            if w["n"]:
                lead = "%s to go." % state.plural(w["total"] - w["n"], "more squeeze")
        elif mode == "rest":
            title, lead = "Rest day. Everyone's asleep.", st["sub"]
        else:
            title = "You got %s!" % w["name"] if d["punchCount"] <= 1 else "Your office is getting crowded"
            lead = ("New in your collection. " if w["isNew"] and d["punchCount"] <= 1 else "") + "%d of %d monsters caught. Who is next?" % (w["caught"], w["total36"])
        n["title"].textContent, n["lead"].textContent = title, lead
        self.warm_box.visible, self.next_box.visible = mode == "hide", mode != "hide"
        n["pips"].innerHTML = "".join('<i class="%s"></i>' % ("on" if i < w["n"] else "") for i in range(w["total"]))
        n["pips"].setAttribute("aria-label", "%d of %d squeezes" % (w["n"], w["total"]))
        self.voice.visible = bool(w["voiceOk"])
        self._last = pf.device().get("lastPos") or "sitting"
        n["next_text"].textContent = "Play anyway" if mode == "rest" else {"bed": "Fight in bed", "standing": "Fight standing up", "calm": "Fight quietly", "meeting": "Fight in this meeting"}.get(self._last, "Fight at my desk")
        self.next_button.classes["primary"] = mode != "rest"
        n["still"].innerHTML = "" if mode == "rest" else pf.art(w["id"]) + "<b></b>" * (0 if mode == "office" else w["total"] - w["n"])
        changed, self._mode = self._mode != mode, mode
        if changed and self._desk:
            self._desk.set(json.dumps(self._scene()))

    def squeeze_click(self, event):
        pf.engine().warmHit("tap")

    def _scene_click(self, event):
        if self._mode == "hide":
            pf.engine().warmHit("tap")

    def _key(self, event):
        """The space bar squeezes too, unless something on the page has the keyboard."""
        el = window.document.activeElement
        tag = str(el.tagName) if el else ""
        if event.code == "Space" and tag == "BODY" and self._mode == "hide" and not event.repeat:
            event.preventDefault()
            pf.engine().warmHit("tap")

    def _warmed(self, n, done):
        """The engine counted a squeeze (button, key, desk or voice). The scene shows it; the words follow."""
        if self._desk:
            self._desk.hit(n, done)
        nodes, left = self.dom_nodes, int(self._warm["total"] - n)
        nodes["said"].textContent = "It's out!" if done else "%d to go" % left
        router.refresh_bar()
        if not done:
            self._draw_hero(pf.view("home"))
            return
        self._voice = False
        self.warm_box.visible = False
        nodes["title"].textContent, nodes["lead"].textContent = "Got it!", "That was a workout. A small one."
        teams.hit(1)
        window.setTimeout(self._after_catch, 2600)

    def _after_catch(self):
        if router.page() is self:
            self.redraw()

    def voice_click(self, event):
        self._voice = not self._voice
        self.dom_nodes["voice_text"].textContent = "Starting the microphone…" if self._voice else "Or say “HUP!”"
        text = anvil.js.await_promise(pf.engine().warmVoice())
        if self._voice:
            ok = str(text).startswith("Listening")
            self.dom_nodes["voice_text"].textContent = str(text) or "Or say “HUP!”"
            self._voice = ok

    def next_click(self, event):
        if self._last != "meeting":
            pf.engine().unlock()
        router.go("fight", self._last)

    def where_click(self, event):
        self.dom_nodes["where"].scrollIntoView({"behavior": "auto" if window.ND.calm() else "smooth", "block": "start"})
        first = self.dom_nodes["where"].querySelector("button")
        getattr(first, "focus")({"preventScroll": True})

    def team_hit(self, v):
        self._draw_team(v)

    def _draw_team(self, v):
        self.team_box.visible = bool(v)
        if v:
            self.boss.data = v["boss"]

    def _version(self, value, **event_args):
        key = state.focus_key()
        pf.act("version", value)
        self.redraw()
        state.refocus(self.versions_panel, key)

    # ---------------------------------------------------------------- the rest of the page
    def redraw(self):
        d = pf.view("home")
        self._draw_hero(d)
        self._draw_team(teams.view())
        self.versions_panel.items = d["versions"]
        self.dom_nodes["gap_text"].textContent = d["gap"]["text"] or "Find the free minutes in your day"
        self.dom_nodes["walk_text"].textContent = "You are out right now" if d["walk"]["on"] else "Monsters that only live outdoors"
        self.dom_nodes["rest_text"].textContent = "Today. Enjoy it." if d["rest"]["today"] else "Counts, pays and keeps your streak"
        self.lengths_panel.items = d["lengths"]
        self.positions_panel.items = d["positions"]
        self.punch_panel.items = d["punches"]
        self.quest_panel.items = d["quests"]
        self.sight_panel.items = d["sightings"]
        self.sightings_box.visible = bool(d["sightings"])
        self._draw_streak(d["streak"])
        self.dom_nodes["punch_count"].textContent = "%d/%d" % (d["punchCount"], d["punchTotal"])
        on = d["micOn"]
        self.mic_switch.classes["on"] = on
        state.set_attr(self.mic_switch, "aria-checked", "true" if on else "false")
        self.mic_icon.classes.update({"ic-mic": on, "ic-micoff": not on})
        self.dom_nodes["mic_title"].textContent = "Voice reps on" if on else "Voice reps off"
        self.dom_nodes["mic_hint"].textContent = ("Grunt, clap or say “HUP!” on each rep. Screen stays awake." if on
                                                  else "Tap the monster to count each rep instead.")
        self.test_button.visible = on
        self.lure_box.visible = bool(d["lure"])
        self.dom_nodes["lure_name"].textContent = d["lure"]
        self.install_card.visible = bool(reminders.can_install()) and not pf.device().get("hideInstall")

    def _draw_streak(self, st):
        """The streak strip: flame + count, what today means for it, shield pips and this week's seven days."""
        self.streak_box.classes.update({"alive": bool(st["alive"]), "done": bool(st["today"])})
        self.dom_nodes["streak_title"].textContent = st["title"]
        self.dom_nodes["streak_sub"].textContent = st["sub"]
        held, top = int(st["shields"]), int(st["maxShields"])
        pips = self.dom_nodes["shield_pips"]
        pips.innerHTML = "".join('<i class="ic ic-shield%s"></i>' % ("" if n < held else " off") for n in range(top))
        pips.setAttribute("aria-label", "%d of %d Streak Shields" % (held, top))
        pips.setAttribute("title", "Streak Shields: %d of %d. Each covers one missed workday." % (held, top))
        self.week_panel.items = st["week"]

    def _length(self, value, **event_args):
        key = state.focus_key()
        pf.act("length", value)
        self.redraw()
        state.refocus(self.lengths_panel, key)

    def mic_click(self, event):
        r = pf.act("mic")
        self.redraw()
        if r.get("tune"):
            self._tune()

    @handle("test_button", "click")
    def test_button_click(self, **event_args):
        self._tune()

    def _tune(self):
        from ...Dialogs.MicTest import MicTest
        alert(MicTest(), buttons=[], role="app-dialog", dismissible=True)

    @handle("install_button", "click")
    def install_button_click(self, **event_args):
        reminders.install()

    @handle("hide_install_button", "click")
    def hide_install_button_click(self, **event_args):
        pf.device_set(hideInstall=True)
        self.install_card.visible = False

    def _play(self, event):
        """Swap the video's cover for YouTube's player (privacy-enhanced); nothing loads from YouTube before this click."""
        self.dom_nodes["yt_frame"].innerHTML = (
            '<iframe src="https://www.youtube-nocookie.com/embed/' + YT_VIDEO + '?autoplay=1&rel=0&playsinline=1" '
            'title="PoundFighter video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen '
            'referrerpolicy="strict-origin-when-cross-origin"></iframe>')


    def _play_howto(self, event):
        """Swap the how-to video's cover for YouTube's player (privacy-enhanced); nothing loads from YouTube before this click."""
        self.dom_nodes["yt_frame_howto"].innerHTML = (
            '<iframe src="https://www.youtube-nocookie.com/embed/' + YT_HOWTO + '?autoplay=1&rel=0&playsinline=1" '
            'title="PoundFighter how-to video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen '
            'referrerpolicy="strict-origin-when-cross-origin"></iframe>')