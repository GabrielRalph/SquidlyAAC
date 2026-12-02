import { AACBoard, AACGrid } from "../../AACWebComponent/aac.js";
import { OBBoard } from "../../OpenBoard/openboard.js";
import { ShadowElement } from "../../SvgPlus/shadow-element.js";
import { GridLayout } from "../GridLayout/grid-icons.js";
import { YouTubePlayer } from "./youtube.js";

class AACYouTubePlayer extends GridLayout {
    #lastState = 0;

    constructor(r, c) {
        super(4,5);
        this.player = this.add(new YouTubePlayer("ZfkpiIZd9to"), [0,2], [0,4]);
        this.player.events = {
            state: this.onStateChanged.bind(this)
        }
        const b = {};
        [
            b.close,
            b.rewind,
            b.toggle,
            b.skip,
            b.speaker
        ] = this.addGridIcons([
            {label: "close", symbol: "close", colorTheme: "action"},
            {symbol: "rewind", colorTheme: "action", events: {
                "access-click": (e) => this.shift(-10)
            }},
            {symbol: "play", colorTheme: "action", events: {
                "access-click": (e) => this.togglePlayState()
            }},
            {symbol: "skip", colorTheme: "action", events: {
                "access-click": (e) => this.shift(10)
            }},
            {symbol: "speaker", colorTheme: "action", events: {
                "access-click": (e) => this.toggleMuteState()
            }},
        ], 3, 0)
        this.buttons = b;
    }

    async shift(delta) {
        const [duration, current] = await Promise.all([
            this.player.getDuration(),
            this.player.getCurrentTime()
        ])

        const next = current + delta;
        this.player.seekTo(next);
    }

    togglePlayState() {
        if (this.#lastState == 1) {
            this.player.pauseVideo();
        } else {
            this.player.playVideo();
        }
    }

   async toggleMuteState(bool) {
        if (typeof bool !== "boolean") {
            bool = await this.player.isMuted();
            bool = !bool;
        }
        
        this.buttons.speaker.symbol = bool ? "speaker-off" : "speaker";
        
        await (bool ? this.player.mute() : this.player.unMute())

    }

    onStateChanged(e) {
        const state = e.data;
        this.buttons.toggle.symbol = state == 1 ? "pause" : "play";
        this.#lastState = state;
    }
}

class Wrap extends ShadowElement {
    constructor(el) {
        super(el, "div")
        this.root.createChild(AACYouTubePlayer);
    }

    static get usedStyleSheets() {
        return [...AACBoard.usedStyleSheets, import.meta.resolve("./style.css")]
    }
}

document.body.appendChild(new Wrap("aac-youtube-player"))