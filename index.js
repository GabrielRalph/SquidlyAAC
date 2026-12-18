import { ExplorePage } from "./src/Explore/explore.js";
import { AACFinder } from "./files.js";
import { addAuthChangeListener, getUser, initialise, signOut, logEvent } from "./src/Firebase/firebase.js";
import { LoginPage } from "./src/loginPage/login-page.js";
import { openEditor, openProfile } from "./src/shared.js";
import { SvgPlus } from "./src/Utils/SvgPlus/4.js";
import { ShadowElement } from "./src/Utils/SvgPlus/shadow-element.js";
import { Icon } from "./src/Utils/Icons/icons.js";
import { setActiveKeyBindingSet } from "./src/Utils/keybindings.js";
import { Radio } from "./src/CustomElements/radio.js";
import "./src/Utils/BGImage/bg-img.js";
import { getUserInfo } from "./src/Firebase/boards.js";
import { AttributionPage } from "./Attribution/index.js";
import { NotificationsList } from "./src/Utils/Notifications/notifications.js";

initialise();

class SideBarIcon extends SvgPlus {
    constructor({icon, title, selected}) {
        super("div");
        this.createChild("button").createChild(Icon, {}, icon);
        this.createChild("span").innerText = title;
        this.toggleAttribute("selected", selected??false);
    }
}

const SIDE_BAR_RADIO = [
    {
        title: "Explore",
        icon: "search",
        onClick: (page) => {
            logEvent("view_tab", {name: "explore"});
            page.viewMode = "explore";
        }
    },
    {
        title: "My Files",
        icon: "new-folder",
        onClick: (page) => {
            logEvent("view_tab", {name: "finder"});
            page.openFileSystem();
        }
    },
    {
        title: "Create",
        icon: "new-grid",
        onClick: (page) => {
            setTimeout(() => {
                logEvent("view_tab", {name: "create"});
                page.viewMode = page.viewMode;
            }, 10)
            openEditor()
        }
    },
    {
        title: "Terms",
        icon: "cc-heart",
        onClick: (page) => {
            logEvent("view_tab", {name: "terms"});
            page.viewMode = "attribution";
        }
    }
]

const PAGE_TO_IDX = {
    "explore": 0,
    "finder": 1,
    "attribution": 3
}

const HIDE_STYLE = {
    opacity: 0,
    "pointer-events": "none",
}
const SHOW_STYLE = {
    opacity: 1,
    "pointer-events": "all",
}


class AACHomePage extends ShadowElement {
    constructor(el) {
        super(el, "page-root");
        const h = this.createChild("header");
        h.createChild("img", { 
            src: import.meta.resolve("./Assets/Icons/logo-banner.svg"), class: "logo",
            events: {
                click: () => {
                    window.location.href = "https://squidly.com.au";
                }
            }
        });

        const userTool = h.createChild("div")
        this.displayPicture = userTool.createChild("button", {
            events: {
                click: () => {
                    this.dropDown.toggleAttribute("open");
                }
            }
        })
        this.root.addEventListener("click", (e) => {
            if (!userTool.contains(e.target)) {
                this.dropDown.removeAttribute("open");
            }
        });

        const dropDown = userTool.createChild("div", {class: "user-drop-down"});
        const userInfo = dropDown.createChild("div", {class: "user-info", user: true})

        this.userImage = userInfo.createChild("bg-img", {class: "user-icon"})
        const c = userInfo.createChild("div");
        this.userName = c.createChild("div", {class: "name"})
        this.userEamil = c.createChild("div", {class: "email"})

        dropDown.createChild("div", {content: "Sign Out", user: true, events: {click: () => signOut()}})
        dropDown.createChild("div", {content: "Sign In", events: {click: () => this.loginPageContainer.styles = SHOW_STYLE}})
        dropDown.createChild("div", {content: "Profile", user: true, events: {click: () => openProfile()}})
        this.dropDown = dropDown;


        const mode = window.location.hash.slice(1) || null;
        this.radio = this.createChild(
            Radio, 
            { class: "side-bar" }, 
            SIDE_BAR_RADIO.map((icon, i) => 
                [i, SideBarIcon, icon.onClick ? {events: {click: () => icon.onClick(this)}} : {}, icon]
            )
        );
        this.radio.select(PAGE_TO_IDX[mode] ?? 0, false);

        const main = this.createChild("main");
        this.explore = main.createChild(ExplorePage, {events: {
            "open-file-system": (e) => {
                this.openFileSystem(e.detail.boardID);
            }
        }});

        // let finderContainer = main.createChild("div", {class: "finder-container"})
        this.finder = main.createChild(AACFinder, {}, "file-system");

        this.attributionPage = main.createChild(AttributionPage, {
            styles: HIDE_STYLE

        }, "attribution-page");

        this.loginPageContainer = this.createChild("div", {
            class: "login-page-container",
            styles: HIDE_STYLE
        });

        const loginPage = this.loginPageContainer.createChild(LoginPage, {}, "login-page");
        loginPage.onClose = () => {
            this.loginPageContainer.styles = HIDE_STYLE
        }
      
        this._waitingForAuth = new Promise(resolve => {
            addAuthChangeListener(user => {
                this.finder.removeUser();
                this.updateUserInfo(user);
                if (user) {
                    const urlParams = new URLSearchParams(window.location.search);
                    const desiredUser = urlParams.get("user");      
                    this.finder.assignUser(desiredUser || user?.uid);

                    this.loginPageContainer.styles = HIDE_STYLE
                    this.finder.toggleAttribute("loaded", true);
                } else {
                    this.finder.toggleAttribute("loaded", false);
                }
                resolve();
            })
        })
        

        logEvent("view_tab", {name: mode});
        if (mode === "finder") {
            this.openFileSystem();
        } else {
            this.viewMode = mode || "explore";
        }

        this.createChild(NotificationsList).onconnected();
    }


    async updateUserInfo(user) {
        this.displayPicture.innerHTML = "";
        this.dropDown.toggleAttribute("user", !!user);
        if (user) { 
            const info = await getUserInfo(user.uid);
            const dp = info.displayPhoto || import.meta.resolve("./Assets/LoginIcons/user-white.svg");
            this.userName.textContent = info.name;
            this.userEamil.textContent = user.email;
            this.userImage.src = dp;
            this.displayPicture.createChild("bg-img", {class: "user-icon",src: dp});
        } else {
            this.userName.textContent = "-";
            this.userEamil.textContent = "-";
            this.userImage.src = "";

            this.userName.textContent = "NO USER";
            this.displayPicture.createChild(Icon, {}, "more")
        }
    }

    set viewMode(mode) {
        if (!(mode in PAGE_TO_IDX)) {
            mode = "explore";
        }
        this.radio.select(PAGE_TO_IDX[mode] ?? 0, false);
        window.history.replaceState({}, "", `${window.location.pathname}${window.location.search}#${mode}`);
        this.explore.styles = mode === "explore" ? SHOW_STYLE : HIDE_STYLE;
        this.finder.styles = mode === "finder" ? SHOW_STYLE : HIDE_STYLE;
        this.attributionPage.styles = mode === "attribution" ? SHOW_STYLE : HIDE_STYLE;
        setActiveKeyBindingSet(mode === "explore" ? "ob-explore" : "ob-finder");
        this._mode = mode;
    }
    get viewMode() {
        return this._mode;
    }

    async openFileSystem(boardID) {
        this.finder.toggleAttribute("loaded", false);
        await this._waitingForAuth
        if (!getUser()) {
            this.loginPageContainer.styles = SHOW_STYLE
            this.viewMode = "finder";
        } else {
            this.viewMode = "finder";
            this.finder.toggleAttribute("loaded", true);
            if (boardID) {
                this.finder.selectByBoardID(boardID);
            }
        }
    }


    static get usedStyleSheets() {
        return [
            import.meta.resolve("./style.css"),
            import.meta.resolve("./Assets/Icons/icons.css"),
            ...ExplorePage.usedStyleSheets,
            ...NotificationsList.usedStyleSheets
        ]
    }
}

SvgPlus.defineHTMLElement(AACHomePage, "aac-home-page");