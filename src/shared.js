
import { Debugger } from "./Utils/debugger.js";

const POPUP_CACHE = {};

const KNOWN_PAGES = new Set(['Editor', 'View', 'Files']);

// Returns the app root URL regardless of which page is calling
function getRootURL() {
    const url = new URL(window.location.href);
    const segments = url.pathname.replace(/\/$/, '').split('/').filter(Boolean);
    if (segments.length > 0 && KNOWN_PAGES.has(segments[segments.length - 1])) {
        segments.pop();
    }
    url.pathname = (segments.length > 0 ? '/' + segments.join('/') : '') + '/';
    return url.origin + url.pathname;
}

function openCachedPopup(id, url) {
    let openedCached = false;
    if (id in POPUP_CACHE) {
        const popup = POPUP_CACHE[id];
        if (!popup.closed) {
            popup.focus();
            openedCached = true;
        }
    }

    if (!openedCached) {
        const popup = window.open(url, id);
        POPUP_CACHE[id] = popup;
    }
}

function openWindow(name, board, other, extraKey = "") {
    const root = getRootURL();
    const urlParams = new URLSearchParams(window.location.search);
    if (board) {
        urlParams.set("board", board);
    }
    if (other && typeof other === "object") {
        for (let key in other) {
            urlParams.set(key, other[key]);
        }
    }
    const popupID = `${name}-${board}${extraKey}`;
    const url = `${root}${name}/?${urlParams.toString()}`;
    openCachedPopup(popupID, url);
}

function openEditor(board) {
    openWindow("Editor", board);
}

function openNewEditor() {
    const root = getRootURL();
    let randomID = Math.random().toString(36).substring(2, 10);
    let urlParams = new URLSearchParams(window.location.search);
    urlParams.delete("board");
    let paramsString = urlParams.toString();
    if (paramsString) {
        paramsString = `?${paramsString}`;
    }
    openCachedPopup(`Editor-${randomID}`, `${root}Editor/${paramsString}`);
}

function openViewer(board) {
    openWindow("View", board);
} 

function getViewerURL(board) {
    const root = getRootURL();
    const urlParams = new URLSearchParams();
    urlParams.set("board", board);
    return `${root}View/?${urlParams.toString()}`;
}

function openDraftPreview(board) {
    openWindow("View", board, {mode: "preview-draft"}, "-draft");
}

function openFiles() {
    const root = getRootURL();
    const urlParams = new URLSearchParams(window.location.search);
    urlParams.delete("board");
    const params = urlParams.toString();
    openCachedPopup("files", `${root}${params ? `?${params}` : ""}#finder`);
}

function openProfile() {
    openCachedPopup("user-profile", "https://squidly.com.au/Console/#profile-panel");
}

function notification(msg, type) {
    console.log(msg, type);
}

const timerLogger = new Debugger("T", "background: #1a73e8; color: white; padding: 5px; border-radius: 5px;");
export { 
    getViewerURL, 
    openWindow, openEditor, openViewer, openDraftPreview, openFiles, openNewEditor,
    openProfile,
    timerLogger,
    notification,
};