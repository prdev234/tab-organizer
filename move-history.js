// Undo / redo for moves made on the board: dragging tabs (within a window, to
// another window, or out to a new window), dragging window boxes to reorder
// them, and the selection toolbar's "move to window" / "move to new window".
// Top-bar Undo / Redo buttons; Ctrl+Z and Ctrl+Y / Ctrl+Shift+Z by default
// (keybinds page). The history lasts as long as the board page is open.
//
// Each entry is a snapshot of the layout to go back to: the board's window
// order, plus the tab order of every window the move touched. Going back first
// snapshots the same windows as they are now (for the way forward), so undo and
// redo are the same operation. Restoring:
//   - tabs closed since are skipped; tabs opened since stay, after the restored ones
//   - a window that has closed since (e.g. its last tab was moved out) is
//     opened again, and the history's references to it are updated
// Moves made outside the board (dragging tabs in the browser's tab strip) are
// not recorded, but undo puts their tabs back too if they were part of a move.

const MOVE_HISTORY_LIMIT = 100;
const moveHistory = { undo: [], redo: [], busy: false };

// The board's current layout for these windows: { label, order,
// windows: { windowId: [tabIds] }, boxes: { windowId: { title, minimized } } }.
// (A closed window's title is forgotten, so it's kept here for reopening it.)
function layoutSnapshot(windowIds, label) {
    const want = new Set(windowIds);
    const windows = {}, boxes = {};
    for (const g of groupData || []) {
        const w = g[0] && g[0].windowId;
        if (!want.has(w)) continue;
        windows[w] = g.map(t => t.id);
        boxes[w] = { title: titles[w] || '', minimized: !!minimizedWindows[w] };
    }
    return { label, order: (groupData || []).map(g => g[0] && g[0].windowId).filter(id => id != null), windows, boxes };
}

// Call just BEFORE a move. windowIds: the windows the move takes tabs from or
// puts them in (none for reordering window boxes).
function recordMove(label, windowIds = []) {
    if (moveHistory.busy) return;
    moveHistory.undo.push(layoutSnapshot(windowIds.filter(id => id != null), label));
    if (moveHistory.undo.length > MOVE_HISTORY_LIMIT) moveHistory.undo.shift();
    moveHistory.redo.length = 0;
    updateMoveHistoryButtons();
}

// Snapshot of "now" for the same tabs/windows an entry covers: its windows, and
// the windows its tabs are in at the moment (e.g. a new window they were moved to).
function counterSnapshot(entry) {
    const ids = new Set(Object.keys(entry.windows).map(Number));
    const tabIds = new Set(Object.values(entry.windows).flat());
    for (const g of groupData || []) {
        if (g.some(t => tabIds.has(t.id))) ids.add(g[0].windowId);
    }
    return layoutSnapshot([...ids], entry.label);
}

// Window ids change when a closed window is opened again: update the history
// (and the entry being restored, which is out of it).
function remapHistoryWindow(oldId, newId, extra) {
    for (const entry of [...moveHistory.undo, ...moveHistory.redo, extra]) {
        entry.order = entry.order.map(id => id === oldId ? newId : id);
        for (const map of [entry.windows, entry.boxes]) {
            if (map[oldId]) { map[newId] = map[oldId]; delete map[oldId]; }
        }
    }
}

const windowExists = id => chrome.windows.get(id).then(() => true, () => false);

async function restoreLayout(snap) {
    const alive = new Set((await chrome.tabs.query({})).map(t => t.id));
    const boardWindow = await chrome.windows.getCurrent();
    let reopened = false;
    for (const [key, saved] of Object.entries(snap.windows)) {
        let windowId = Number(key);
        const tabIds = saved.filter(id => alive.has(id));
        if (!tabIds.length) continue;
        try {
            // Checked each time: moving tabs out can close a window.
            if (!(await windowExists(windowId))) {
                const win = await chrome.windows.create({ tabId: tabIds[0], state: 'maximized' });
                // The reopened window gets its board title and minimized state back.
                const box = snap.boxes[windowId];
                if (box && box.title) { titles[win.id] = box.title; chrome.storage.local.set({ titles }); }
                if (box && box.minimized) { minimizedWindows[win.id] = true; chrome.storage.local.set({ minimizedWindows }); }
                remapHistoryWindow(windowId, win.id, snap);
                windowId = win.id;
                reopened = true;
            }
            // In the saved order, ahead of any tabs opened there since.
            await chrome.tabs.move(tabIds, { windowId, index: 0 });
        } catch (e) {
            console.warn('Undo/redo: could not restore window', key, e);
        }
    }
    if (reopened) await chrome.windows.update(boardWindow.id, { focused: true }).catch(() => { });
    // Box order: the saved order, then windows it doesn't know (in their current order).
    const live = new Set((await chrome.windows.getAll({ windowTypes: ['normal'] })).map(w => w.id));
    const order = snap.order.filter(id => live.has(id));
    for (const id of windowOrder) if (live.has(id) && !order.includes(id)) order.push(id);
    for (const id of live) if (!order.includes(id)) order.push(id);
    windowOrder = order;
    await chrome.storage.local.set({ windowOrder });
    syncGroupDataFromBrowser();
}

async function stepMoveHistory(from, to) {
    if (moveHistory.busy || !from.length) return;
    moveHistory.busy = true;
    updateMoveHistoryButtons();
    const entry = from.pop();
    to.push(counterSnapshot(entry));
    try {
        clearSelection();
        await restoreLayout(entry);
    } finally {
        moveHistory.busy = false;
        updateMoveHistoryButtons();
    }
}

const undoMove = () => stepMoveHistory(moveHistory.undo, moveHistory.redo);
const redoMove = () => stepMoveHistory(moveHistory.redo, moveHistory.undo);

const undoBtn = document.getElementById('undo-btn');
const redoBtn = document.getElementById('redo-btn');
undoBtn.addEventListener('click', undoMove);
redoBtn.addEventListener('click', redoMove);

function updateMoveHistoryButtons() {
    const keys = typeof boardKeybinds !== 'undefined' ? boardKeybinds : null;
    const key = id => (keys ? Keybinds.describe(keys, id, '') : '');
    const set = (btn, stack, verb, id) => {
        const next = stack[stack.length - 1];
        btn.disabled = moveHistory.busy || !next;
        const k = key(id);
        btn.dataset.hint = next
            ? `${verb}: ${next.label}${k ? ` (${k})` : ''}`
            : `Nothing to ${verb.toLowerCase()} (tab and window moves made on the board can be undone${k ? `, ${k}` : ''})`;
    };
    set(undoBtn, moveHistory.undo, 'Undo', 'undoMove');
    set(redoBtn, moveHistory.redo, 'Redo', 'redoMove');
}
Keybinds.watch(() => updateMoveHistoryButtons());
updateMoveHistoryButtons();
