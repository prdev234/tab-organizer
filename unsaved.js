// Unsaved marks: is the board (and each window saved on its own) still what
// was last saved for it?
//
// The board: next to the "Reflection Board" heading, the name of the save the
// board belongs to, with a dot (* in classic) once the board differs from it,
// or "Not saved". The board belongs to a save after saving the whole session
// (Save (Internal), Ctrl+S), downloading the whole board as JSON, or loading a
// save / JSON file in place of the open tabs (Load, Upload JSON). Hovering the
// status says what changed and outlines the changed windows. Ctrl+S saves
// straight over the board's save (saves.js, quickSaveSession).
//
// A window: tracks only its own save, independent of the board's. It has one
// once saved on its own (its save / download button, or a selection holding
// all of its tabs) or added from a save (Add, Add JSON). A dot right of its
// title shows until it has one, and again whenever it differs from it.
//
// What's compared: each window's title and its tabs' URLs in order
// (windowSaveSignature in shared.js), and for the board also which windows
// there are and their order. Minimizing doesn't count.
//
// Storage (chrome.storage.local):
//   boardSaveLink = { name, sigs, saveId?, at? }
//   savedWindows  = { windowId: { name, sig, saveId?, at? } }
// `sigs` / `sig` are what the board / window held when linked. For internal
// saves (`saveId`), the save itself is the reference: if it has been
// overwritten since (its `at` changed) the marks compare against its new
// content, and if it has been deleted the link is dropped. (Freshly loaded
// tabs can report slightly different URLs than the save holds, so an
// untouched save is compared by what was live when linking.)
// After a browser restart the background worker carries the window links over
// to the restored windows along with their titles (titleSnapshot); the
// board's link is by content, so it carries over by itself.
//
// Uses from main.js: groupData, titles, windowOrder, pruneWindowMap, isBoardTab.

let savedWindows = {};
let boardLink = null;
let savesIndex = new Map(); // saveId -> { name, at, windows } (internal saves)
let savesIndexReady = false;

const savedWindowSig = w => windowSaveSignature(w.title || '', w.tabs || []);
const realWindow = tabs => tabs && tabs.length && !tabs.every(isBoardTab);
// Saved windows (serializeTabGroups format), as the board compares them.
const savedSigs = windows => (windows || []).filter(w => realWindow(w.tabs)).map(savedWindowSig);

// The signature of a live window box (its tab array in groupData).
function liveSignature(tabs) {
    if (!tabs || !tabs.length) return null;
    return windowSaveSignature(titles[tabs[0].windowId] || '', tabs);
}

const liveWindows = () => (groupData || []).filter(realWindow);

// The board's window signatures from the browser, in board order (used right
// after a restore, before the board has synced).
async function browserBoardSigs() {
    const wins = await chrome.windows.getAll({ populate: true, windowTypes: ['normal'] });
    const rank = id => { const i = windowOrder.indexOf(id); return i === -1 ? Infinity : i; };
    return wins.sort((a, b) => rank(a.id) - rank(b.id))
        .filter(w => realWindow(w.tabs))
        .map(w => windowSaveSignature(titles[w.id] || '', w.tabs));
}

/* ---- what a link compares against ---- */

// { name, sigs } for the board link, or null if its save was deleted.
function boardReference(link) {
    if (!link) return null;
    if (!link.saveId || !savesIndexReady) return { name: link.name, sigs: link.sigs || [] };
    const save = savesIndex.get(link.saveId);
    if (!save) return null;
    return { name: save.name, sigs: save.at === link.at ? link.sigs || [] : savedSigs(save.windows) };
}

// { name, sig } for a window link, or null if its save was deleted.
function windowReference(link) {
    if (!link || typeof link !== 'object') return null;
    if (!link.saveId || !savesIndexReady) return link;
    const save = savesIndex.get(link.saveId);
    if (!save) return null;
    // Overwritten since: a one-window save is that window's new content.
    if (save.at !== link.at && (save.windows || []).length === 1) return { name: save.name, sig: savedWindowSig(save.windows[0]) };
    return { name: save.name, sig: link.sig };
}

// How the board differs from `saved` (lists of window signatures).
function diffBoard(live, saved) {
    const pool = saved.slice();
    const unmatched = []; // indexes into `live`
    live.forEach((sig, i) => {
        const k = pool.indexOf(sig);
        if (k >= 0) pool.splice(k, 1); else unmatched.push(i);
    });
    const changed = Math.min(unmatched.length, pool.length);
    return {
        unmatched,
        changed,
        added: unmatched.length - changed,
        closed: pool.length - changed,
        reordered: !unmatched.length && !pool.length && live.join('\n') !== saved.join('\n'),
    };
}

function describeDiff(d) {
    const n = (k, one, many) => `${k} ${k === 1 ? one : many}`;
    const parts = [];
    if (d.changed) parts.push(n(d.changed, 'window changed', 'windows changed'));
    if (d.added) parts.push(n(d.added, 'new window', 'new windows'));
    if (d.closed) parts.push(n(d.closed, 'window closed', 'windows closed'));
    if (d.reordered) parts.push('windows reordered');
    return parts.join(', ');
}

/* ---- the status next to the heading ---- */

const boardStatus = document.createElement('span');
boardStatus.id = 'board-save-status';
const boardStatusDot = document.createElement('span');
boardStatusDot.className = 'bss-dot';
const boardStatusName = document.createElement('span');
boardStatusName.className = 'bss-name';
boardStatus.append(boardStatusDot, boardStatusName);
document.querySelector('.board-header h2')?.after(boardStatus);
let changedWindowIds = [];
boardStatus.addEventListener('mouseenter', () => {
    for (const id of changedWindowIds) document.querySelector(`.child-grid[data-window-id="${id}"]`)?.classList.add('changed-since-save');
});
boardStatus.addEventListener('mouseleave', () => {
    document.querySelectorAll('.changed-since-save').forEach(el => el.classList.remove('changed-since-save'));
});

function quickSaveKey() {
    return typeof boardKeybinds !== 'undefined' ? Keybinds.describe(boardKeybinds, 'saveSession', '') : '';
}

function updateBoardStatus() {
    const windows = liveWindows();
    boardStatus.hidden = !windows.length;
    const ref = boardReference(boardLink);
    const key = quickSaveKey();
    changedWindowIds = [];
    if (!ref) {
        boardStatus.className = 'none';
        boardStatusName.textContent = 'Not saved';
        boardStatus.dataset.hint = `This board isn't saved${key ? ` (${key} to save it)` : ''}`;
        return;
    }
    const d = diffBoard(windows.map(liveSignature), ref.sigs);
    const clean = !d.unmatched.length && !d.closed && !d.reordered;
    changedWindowIds = d.unmatched.map(i => windows[i][0].windowId);
    boardStatus.className = clean ? 'clean' : 'dirty';
    boardStatusName.textContent = ref.name;
    const what = boardLink.saveId ? `the internal save "${ref.name}"` : `the file ${ref.name}`;
    const save = boardLink.saveId && key ? ` · ${key} saves over it` : '';
    boardStatus.dataset.hint = clean
        ? `Matches ${what}${save}`
        : `Changed since saved as ${what}: ${describeDiff(d)}${save}`;
}

/* ---- marks ---- */

// The board status and each window box's dot. Cheap; called after each board
// render and whenever titles, links or saves change.
function updateUnsavedMarks() {
    if (!groupData) return;
    let dropped = false;
    for (const box of document.querySelectorAll('.child-grid[data-window-id]')) {
        const id = box.dataset.windowId;
        const tabs = groupData.find(g => g[0] && String(g[0].windowId) === id);
        const link = savedWindows[id];
        const ref = windowReference(link);
        if (link && !ref) { delete savedWindows[id]; dropped = true; } // its save was deleted
        let hint = null;
        if (realWindow(tabs)) {
            if (!ref) hint = "This window hasn't been saved on its own (its save button)";
            else if (ref.sig !== liveSignature(tabs)) hint = `Changed since this window was saved as "${ref.name}"`;
        }
        box.classList.toggle('unsaved', !!hint);
        if (ref) box.dataset.savedAs = ref.name; else delete box.dataset.savedAs;
        placeWindowDot(box, hint);
    }
    if (dropped) chrome.storage.local.set({ savedWindows });
    updateBoardStatus();
}

// The dot (classic: *) just right of the window's title: after the title's
// text in modern, after the title box in classic (which fits its text).
// Measured on the page (a hidden copy of the title's text in its font), so it
// matches what's drawn exactly, letter-spacing and system fonts included.
const measureSpan = document.createElement('span');
measureSpan.setAttribute('aria-hidden', 'true');
measureSpan.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;left:-9999px;top:0;';
document.body.appendChild(measureSpan);
function textWidth(text, cs) {
    for (const p of ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'fontStretch', 'letterSpacing', 'fontVariationSettings', 'fontOpticalSizing']) {
        measureSpan.style[p] = cs[p];
    }
    measureSpan.textContent = text;
    return measureSpan.getBoundingClientRect().width;
}
function placeWindowDot(box, hint) {
    let dot = box.querySelector(':scope > .window-unsaved-dot');
    if (!hint) { dot?.remove(); return; }
    const title = box.querySelector(':scope > .editable-title');
    if (!title) return;
    if (!dot) {
        dot = document.createElement('span');
        dot.className = 'window-unsaved-dot';
        title.after(dot);
    }
    dot.dataset.hint = hint;
    let left;
    if (document.documentElement.dataset.theme === 'modern') {
        const cs = getComputedStyle(title);
        const text = title.value || title.placeholder || '';
        const start = title.offsetLeft + title.clientLeft + parseFloat(cs.paddingLeft);
        const end = title.offsetLeft + title.offsetWidth - title.clientLeft - parseFloat(cs.paddingRight);
        left = Math.min(start + textWidth(text, cs), end) + 7;
    } else {
        left = title.offsetLeft + title.offsetWidth + 5;
    }
    dot.style.left = `${Math.round(left)}px`;
}
// Measured with the title's font: measure again once web/system fonts load.
if (document.fonts) {
    document.fonts.ready.then(() => updateUnsavedMarks());
    document.fonts.addEventListener('loadingdone', () => updateUnsavedMarks());
}
// Typing a title moves the dot along (the title is only saved on change).
document.addEventListener('input', (e) => {
    if (!e.target.classList || !e.target.classList.contains('editable-title')) return;
    const box = e.target.closest('.child-grid');
    const dot = box && box.querySelector(':scope > .window-unsaved-dot');
    if (dot) placeWindowDot(box, dot.dataset.hint);
});

/* ---- linking (called by main.js and saves.js) ---- */

function saveSource(save) {
    return save && save.id && !save.readOnly ? { saveId: save.id, name: save.name, at: save.at } : { name: (save && save.name) || '' };
}

// The whole board was just saved as / loaded from `source` ({ saveId?, name, at? }).
async function linkBoard(source) {
    if (source.saveId) savesIndex.set(source.saveId, { ...(savesIndex.get(source.saveId) || {}), name: source.name, at: source.at });
    boardLink = { ...source, sigs: await browserBoardSigs() };
    await chrome.storage.local.set({ boardSaveLink: boardLink });
    updateUnsavedMarks();
}

// Windows (saved format, with windowId) were just saved on their own: link
// each one whose save holds all of it (a selection of only some of a window's
// tabs doesn't save the window).
function linkSavedWindows(windows, source) {
    let changed = false;
    for (const w of windows || []) {
        const tabs = (groupData || []).find(g => g[0] && g[0].windowId === w.windowId);
        if (!tabs || !realWindow(tabs) || liveSignature(tabs) !== savedWindowSig(w)) continue;
        savedWindows[w.windowId] = { ...source, name: source.name || w.title || '', sig: liveSignature(tabs) };
        changed = true;
    }
    if (!changed) return;
    chrome.storage.local.set({ savedWindows });
    updateUnsavedMarks();
}

// Windows just created from a save or file. replace (Load / Upload JSON): the
// board now is that save. Otherwise (Add / Add JSON) each new window is linked.
async function linkRestoredWindows(windowIds, { replace, source }) {
    if (replace) return linkBoard(source);
    for (const id of windowIds) {
        try {
            const tabs = await chrome.tabs.query({ windowId: id });
            if (tabs.length) savedWindows[id] = { ...source, sig: windowSaveSignature(titles[id] || '', tabs) };
        } catch (e) { /* window closed meanwhile */ }
    }
    await chrome.storage.local.set({ savedWindows });
    updateUnsavedMarks();
}

function pruneSavedWindows(live) {
    pruneWindowMap('savedWindows', live, () => savedWindows, v => { savedWindows = v; updateUnsavedMarks(); });
}

/* ---- storage ---- */

function adoptSavedWindows(stored) {
    // Before board links, every save (sessions too) left a plain signature here; those are dropped.
    const out = {};
    for (const [id, link] of Object.entries(stored || {})) if (link && typeof link === 'object' && link.sig) out[id] = link;
    return out;
}

function indexSaves(store) {
    savesIndex = new Map(((store && store.saves) || []).map(s => [s.id, { name: s.name, at: s.at, windows: s.windows }]));
    savesIndexReady = true;
}

chrome.storage.local.get(['savedWindows', 'boardSaveLink', 'internalSaves'], (r) => {
    savedWindows = { ...adoptSavedWindows(r.savedWindows), ...savedWindows };
    if (r.boardSaveLink && !boardLink) boardLink = r.boardSaveLink;
    indexSaves(r.internalSaves);
    if (r.savedWindows && Object.keys(r.savedWindows).length !== Object.keys(adoptSavedWindows(r.savedWindows)).length) {
        chrome.storage.local.set({ savedWindows });
    }
    updateUnsavedMarks();
});

chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    let update = false;
    if (changes.savedWindows) {
        const next = adoptSavedWindows(changes.savedWindows.newValue);
        if (JSON.stringify(next) !== JSON.stringify(savedWindows)) { savedWindows = next; update = true; } // not our own write
    }
    if (changes.boardSaveLink) {
        const next = changes.boardSaveLink.newValue || null;
        if (JSON.stringify(next) !== JSON.stringify(boardLink)) { boardLink = next; update = true; }
    }
    if (changes.internalSaves) { indexSaves(changes.internalSaves.newValue); update = true; }
    if (changes.titles) setTimeout(updateUnsavedMarks, 0); // after main.js adopts them
    if (update) updateUnsavedMarks();
});
Keybinds.watch(() => updateBoardStatus());
