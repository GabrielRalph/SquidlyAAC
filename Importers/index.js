import * as FB from "../src/Firebase/firebase.js";
import { AACBoard } from "../src/AACWebComponent/aac.js";
import { parseOBZ } from "../src/Utils/OpenBoard/obz-export.js";
import { parseGridset } from "../src/Utils/OpenBoard/gridset-import.js";

// Text to speech goes through Firebase, as in the board viewer.
FB.initialise().catch(e => console.warn("Firebase failed to initialise, speech may not work.", e));

/**
 * The minimal board manager AACBoard needs (rootBoardID, rootBoard, getBoard),
 * backed by boards already in memory.
 */
class LocalBoardSet {
    /**
     * @param {Object.<string, import("../src/Utils/OpenBoard/openboard.js").OBBoard>} boards keyed by ID
     * @param {string} rootID
     */
    constructor(boards, rootID) {
        this.boards = boards;
        this.rootID = rootID;
    }
    get rootBoardID() { return this.rootID; }
    get rootBoard() { return this.boards[this.rootID]; }
    async getBoard(id) {
        const board = this.boards[id];
        if (!board) console.warn(`Board "${id}" is not in this set.`);
        return board;
    }
    destroy() {}
}

/**
 * Loads a file into {boards, rootID}, boards keyed by ID.
 * @param {File} file
 */
async function loadFile(file) {
    const data = new Uint8Array(await file.arrayBuffer());
    const ext = file.name.split(".").pop().toLowerCase();

    if (ext === "gridset") {
        const list = parseGridset(data);
        return {
            boards: Object.fromEntries(list.map(b => [b.id, b])),
            rootID: list[0].id,
        };
    }

    const { manifest, boards } = parseOBZ(data);

    // Boards are keyed by their manifest ID, which can differ from board.id or
    // from load_board.id. Index them by board.id too, and resolve links that only
    // give a path through the manifest.
    for (const board of Object.values(boards)) {
        if (!(board.id in boards)) boards[board.id] = board;
    }
    for (const board of new Set(Object.values(boards))) {
        for (const button of board.buttons) {
            const lb = button.load_board;
            if (lb && !(lb.id in boards) && lb.path && manifest.path2boardID[lb.path]) {
                lb.id = manifest.path2boardID[lb.path];
            }
        }
    }
    return { boards, rootID: manifest.rootID };
}

/** IDs of boards reachable from the root by load_board links. */
function reachableFrom(boards, rootID) {
    const seen = new Set();
    const stack = [rootID];
    while (stack.length) {
        const id = stack.pop();
        if (seen.has(id) || !boards[id]) continue;
        seen.add(id);
        for (const lb of boards[id].linkedBoards) stack.push(lb.getDataURL());
    }
    return seen;
}

/* ------------------------------------------------------------------ */

const statusEl = document.getElementById("status");
const listEl = document.getElementById("board-list");
const main = document.querySelector("main");

const aacBoard = new AACBoard("aac-board");
aacBoard.showSearchButton = false;
main.appendChild(aacBoard);

let currentSet = null;

function setStatus(text, isError = false) {
    statusEl.textContent = text;
    statusEl.classList.toggle("error", isError);
}

function renderList({ boards, rootID }) {
    listEl.innerHTML = "";
    const unique = [...new Map(Object.entries(boards).map(([k, b]) => [b, k])).entries()];
    const reachable = reachableFrom(boards, rootID);

    // Root first, then by name.
    unique.sort(([a, ka], [b, kb]) =>
        (kb === rootID) - (ka === rootID) || String(a.name).localeCompare(String(b.name)));

    for (const [board, key] of unique) {
        const li = document.createElement("li");
        li.dataset.id = key;

        const name = document.createElement("div");
        name.className = "name";
        name.textContent = board.name || "(unnamed)";
        if (key === rootID) name.insertAdjacentHTML("beforeend", `<span class="tag">root</span>`);
        else if (!reachable.has(key)) name.insertAdjacentHTML("beforeend", `<span class="tag orphan">unlinked</span>`);

        const links = board.linkedBoards.map(lb => lb.getDataURL());
        const broken = links.filter(id => !(id in boards)).length;
        const meta = document.createElement("div");
        meta.className = "meta";
        meta.textContent =
            `${board.grid.rows} × ${board.grid.columns} · ${board.buttons.length} buttons · ` +
            `${board.images.length} images · ${links.length} links` +
            (broken ? ` (${broken} broken)` : "") +
            ` · ${key}`;

        li.append(name, meta);
        li.addEventListener("click", () => aacBoard.gotoBoard(key));
        listEl.appendChild(li);
    }
    highlightCurrent();
}

function highlightCurrent() {
    const current = aacBoard.manager ? aacBoard.currentBoardID : null;
    for (const li of listEl.children) {
        li.classList.toggle("current", li.dataset.id === current);
    }
}

// AACBoard fires "change" after navigating; gotoBoard updates history synchronously.
aacBoard.addEventListener("change", highlightCurrent);

document.getElementById("file").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setStatus(`Loading ${file.name}…`);
    try {
        currentSet = await loadFile(file);
        const count = new Set(Object.values(currentSet.boards)).size;
        aacBoard.manager = new LocalBoardSet(currentSet.boards, currentSet.rootID);
        renderList(currentSet);
        document.body.toggleAttribute("loaded", true);
        setStatus(`${file.name}: ${count} boards`);
        document.title = `${file.name} | Import Tester | Squidly`;
    } catch (err) {
        console.error(err);
        setStatus(`Could not load ${file.name}: ${err.message}`, true);
    }
});
