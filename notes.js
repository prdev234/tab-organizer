// Notes on a window or a tab: plain text, edited in a pop-out panel.
//
// Storage: chrome.storage.local "windowNotes" (window id -> text) and
// "tabNotes" (tab id -> text), kept like `titles` (main.js): pruned when the
// window or tab is gone, and carried across a browser restart by the
// background worker (titleSnapshot, background.js).
//
// Saves and JSON files carry them as an optional `notes` string on a window
// and on a tab (serializeTabGroups, shared.js), written only when not empty.
// Files without the key load as before (prepareSavedLayout, main.js).

let windowNotes = {};
let tabNotes = {};

const ICON_NOTES = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm8 1.5V8h4.5L14 3.5zM7 12h10v1.8H7V12zm0 4h10v1.8H7V16zm0-8h5v1.8H7V8z"/></svg>';

// The notes maps in the shape serializeTabGroups takes.
function notesForSave() {
    return { windows: windowNotes, tabs: tabNotes };
}

function hasNote(text) {
    return typeof text === 'string' && text.trim() !== '';
}

// Set a note in memory and storage; empty text removes it. Written at once
// (not debounced): pruneNotes adopts the stored copy, so a later write would
// let a board refresh put back the older text.
function setNote(kind, id, text) {
    const map = kind === 'window' ? windowNotes : tabNotes;
    if (hasNote(text)) map[id] = text;
    else delete map[id];
    flushNotes();
}

function flushNotes() {
    chrome.storage.local.set({ windowNotes, tabNotes });
}

// Notes from a restore (main.js restoreState): store them right away, so the
// board refreshes that prune by live ids find them in storage.
function addRestoredNotes(windowId, winNote, tabIdNotes) {
    if (hasNote(winNote)) windowNotes[windowId] = winNote;
    for (const [tabId, note] of tabIdNotes) if (hasNote(note)) tabNotes[tabId] = note;
    flushNotes();
}

// Drop notes for windows and tabs that are gone (main.js pruneTitles).
function pruneNotes(windows) {
    const liveWindows = new Set(windows.map(w => String(w.id)));
    const liveTabs = new Set(windows.flatMap(w => (w.tabs || []).map(t => String(t.id))));
    pruneWindowMap('windowNotes', liveWindows, () => windowNotes, v => { windowNotes = v; });
    pruneWindowMap('tabNotes', liveTabs, () => tabNotes, v => { tabNotes = v; });
}

/* ---------------- buttons ---------------- */

// For the window bar (main.js createGroup).
function createWindowNotesButton(windowId) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'group-save-btn group-notes-btn';
    btn.innerHTML = ICON_NOTES;
    btn.classList.toggle('has-notes', hasNote(windowNotes[windowId]));
    btn.title = hasNote(windowNotes[windowId]) ? 'Window notes (has notes)' : 'Window notes';
    btn.addEventListener('mousedown', e => e.stopPropagation());
    btn.addEventListener('click', e => {
        e.stopPropagation();
        openNotes('window', windowId, btn);
    });
    return btn;
}

// For a tab tile (main.js createGridItem).
function createTabNotesButton(tab) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tab-notes-btn';
    btn.innerHTML = ICON_NOTES;
    btn.draggable = false;
    btn.classList.toggle('has-notes', hasNote(tabNotes[tab.id]));
    btn.title = hasNote(tabNotes[tab.id]) ? 'Tab notes (has notes)' : 'Tab notes';
    btn.addEventListener('mousedown', e => e.stopPropagation());
    btn.addEventListener('click', e => {
        e.stopPropagation();
        openNotes('tab', tab.id, btn);
    });
    return btn;
}

/* ---------------- the pop-out panel ---------------- */

const notesPanel = document.createElement('div');
notesPanel.id = 'notes-popout';
notesPanel.hidden = true;
const notesHeader = document.createElement('div');
notesHeader.className = 'notes-popout-header';
const notesLabel = document.createElement('span');
notesLabel.className = 'notes-popout-label';
const notesClose = document.createElement('button');
notesClose.type = 'button';
notesClose.className = 'notes-popout-close';
notesClose.textContent = '×';
notesClose.title = 'Close (Esc)';
notesHeader.append(notesLabel, notesClose);
const notesText = document.createElement('textarea');
notesText.className = 'notes-popout-text';
notesText.placeholder = 'Notes (saved with the session)';
notesText.spellcheck = true;
notesPanel.append(notesHeader, notesText);
document.body.appendChild(notesPanel);

let notesTarget = null; // { kind, id } while open

function notesTargetLabel(kind, id) {
    if (kind === 'window') {
        const tabs = (groupData || []).find(g => g[0] && g[0].windowId === id);
        return 'Window: ' + (tabs ? saveNameFor([tabs]) : (titles[id] || 'Window'));
    }
    const tab = (groupData || []).flat().find(t => t.id === id);
    return 'Tab: ' + (tab ? (tab.title || tab.url || 'Untitled') : 'Tab');
}

function openNotes(kind, id, anchorEl) {
    if (notesTarget && notesTarget.kind === kind && notesTarget.id === id) return closeNotes();
    closeNotes();
    hideTabPreview(); // main.js
    notesTarget = { kind, id };
    notesLabel.textContent = notesTargetLabel(kind, id);
    notesLabel.title = notesLabel.textContent;
    notesText.value = (kind === 'window' ? windowNotes[id] : tabNotes[id]) || '';
    notesPanel.hidden = false;
    positionNotesPanel(anchorEl);
    notesText.focus();
    notesText.setSelectionRange(notesText.value.length, notesText.value.length);
}

// Below the button, or above it if there isn't room; always on screen.
function positionNotesPanel(anchorEl) {
    const r = anchorEl.getBoundingClientRect();
    const p = notesPanel.getBoundingClientRect();
    const margin = 8;
    let left = Math.min(r.left, window.innerWidth - p.width - margin);
    let top = r.bottom + 6;
    if (top + p.height > window.innerHeight - margin) top = Math.max(margin, r.top - p.height - 6);
    notesPanel.style.left = Math.max(margin, left) + 'px';
    notesPanel.style.top = top + 'px';
}

function closeNotes() {
    if (!notesTarget) return;
    const { kind, id } = notesTarget;
    setNote(kind, id, notesText.value);
    notesTarget = null;
    notesPanel.hidden = true;
    if (groupData) renderBoard(); // the buttons' has-notes marks
}

notesText.addEventListener('input', () => {
    if (notesTarget) setNote(notesTarget.kind, notesTarget.id, notesText.value);
});
notesClose.addEventListener('click', closeNotes);
notesPanel.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation(); // not the board's "clear selection"
        closeNotes();
    }
});
// A click anywhere else closes it (a notes button toggles it itself).
document.addEventListener('mousedown', e => {
    if (!notesTarget || notesPanel.contains(e.target)) return;
    if (e.target.closest && e.target.closest('.tab-notes-btn, .group-notes-btn')) return;
    closeNotes();
});
window.addEventListener('beforeunload', () => { if (notesTarget) closeNotes(); });

/* ---------------- storage ---------------- */

chrome.storage.local.get(['windowNotes', 'tabNotes'], (r) => {
    windowNotes = (r && r.windowNotes) || {};
    tabNotes = (r && r.tabNotes) || {};
    if (groupData) renderBoard();
});

// Notes can change outside this page (the background worker after a restart).
chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || (!changes.windowNotes && !changes.tabNotes)) return;
    // While editing, our own writes arrive here a keystroke behind: keep ours.
    if (notesTarget) return;
    let changed = false;
    if (changes.windowNotes) {
        const next = changes.windowNotes.newValue || {};
        if (JSON.stringify(next) !== JSON.stringify(windowNotes)) { windowNotes = next; changed = true; }
    }
    if (changes.tabNotes) {
        const next = changes.tabNotes.newValue || {};
        if (JSON.stringify(next) !== JSON.stringify(tabNotes)) { tabNotes = next; changed = true; }
    }
    if (changed && groupData) renderBoard();
});
