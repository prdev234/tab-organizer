// Tab search box (top bar). The same box as the financial dashboard's ticker
// search (Portfolio view): type to get a dropdown of matching tabs, found by the
// search methods ticked in Settings > search methods, in the tabs' titles,
// links or both (the "Search in" choice in the dropdown's header). The methods are virtual-table-js's
// (search_methods.js), ported to plain arrays: a board has hundreds of tabs, not
// millions of rows, so they run right here and the index is rebuilt on every
// search (tabs change all the time).
// Results are listed in board order, under a header per window (its title).
//
// The results select tabs like tiles on the board, and share the board's
// selection (selectedTabIds), so the selection toolbar acts on them:
//   click        - select only this tab
//   Ctrl+click   - add / remove it
//   Shift+click  - select the range of results from the last clicked one
//   right-click  - go to the tab
// The Select all toggle selects every result (Ctrl+click it to add them to the
// selection instead), or deselects them all if they're all selected. Up/Down
// move through the results; Enter selects (with Ctrl or Shift as above).

const TabSearchMethods = (() => {
    const MIN_TYPO_LENGTH = 4; // one mistake in a 1-3 character query matches almost everything

    // compared the way the dashboard's columns store values: lower case, spaces and hyphens removed
    const normalize = str => String(str).toLowerCase().replace(/[-\s]/g, '');

    // equivalents: Shift-key slips on the number row and look-alike characters (after lowercasing)
    const FOLD = {
        '!': '1', '@': '2', '#': '3', '$': '4', '%': '5', '^': '6', '&': '7', '*': '8', '(': '9', ')': '0',
        'o': '0', 'i': '1', 'l': '1', 's': '5', 'b': '8', 'z': '2',
    };
    const FOLD_CHARS = new RegExp(`[${Object.keys(FOLD).join('').replace(/[\\\]^-]/g, '\\$&')}]`, 'g');
    const fold = str => str.replace(FOLD_CHARS, ch => FOLD[ch]);

    // Whether `pattern` occurs in `text` with at most one edit (wrong, missing,
    // extra, or two neighbours swapped): bitap with k = 1 plus a swap term.
    const bitap1 = (text, pattern) => {
        const m = pattern.length;
        if (m <= 1) return true;
        if (m > 31) return text.includes(pattern);
        const masks = new Map();
        for (let i = 0; i < m; i++) masks.set(pattern[i], (masks.get(pattern[i]) ?? 0) | (1 << i));
        const hit = 1 << (m - 1);
        let r0 = 0, r1 = 1, r0Prev = 0, bPrev = 0;
        for (let k = 0; k < text.length; k++) {
            const b = masks.get(text[k]) ?? 0;
            const old0 = r0;
            r0 = ((r0 << 1) | 1) & b;
            r1 = (((r1 << 1) | 1) & b) | old0 | ((old0 << 1) | 1) | (r0 << 1)
                | ((((r0Prev << 1) | 1) << 1) & bPrev & (b << 1));
            if (r1 & hit) return true;
            r0Prev = old0;
            bPrev = b;
        }
        return false;
    };

    // Whether `text` starts with `q` allowing one mistake (spent at the first difference).
    const prefixOneEdit = (text, q) => {
        const len = text.length;
        let i = 0;
        while (i < q.length && i < len && text.charCodeAt(i) === q.charCodeAt(i)) i++;
        if (i === q.length) return true;
        const restFits = (qi, vi) => {
            if (q.length - qi > len - vi) return false;
            for (let a = qi, b = vi; a < q.length; a++, b++) if (text.charCodeAt(b) !== q.charCodeAt(a)) return false;
            return true;
        };
        if (i < len && restFits(i + 1, i + 1)) return true; // wrong character
        if (i + 1 < q.length || i > 0) { if (restFits(i + 1, i)) return true; } // extra character in q
        if (i < len && restFits(i, i + 1)) return true; // character missing from q
        if (i + 1 < q.length && i + 1 < len && text.charCodeAt(i) === q.charCodeAt(i + 1)
            && text.charCodeAt(i + 1) === q.charCodeAt(i) && restFits(i + 2, i + 2)) return true; // swapped
        return false;
    };

    // Values starting with the search; with spaces, all its words anywhere in the value.
    const prefixOrWords = (values, q) => {
        const out = new Set();
        if (!q.includes(' ')) {
            const n = normalize(q);
            values.forEach((v, id) => { if (v.startsWith(n)) out.add(id); });
            return out;
        }
        const terms = q.trim().split(/\s+/).map(normalize).filter(Boolean);
        if (terms.length) values.forEach((v, id) => { if (terms.every(t => v.includes(t))) out.add(id); });
        return out;
    };

    // BM25 (Okapi, textbook constants), with coordination: rows matching more of
    // the query's words rank first; the last word also matches longer words.
    const BM25_K1 = 1.2, BM25_B = 0.75, PREFIX_EXPANSIONS = 50, COORDINATION = 1000;
    const tokenize = text => String(text ?? '').toLowerCase().match(/[\p{L}\p{N}]+(?:[./][\p{L}\p{N}]+)*/gu) ?? [];
    const bm25Build = texts => {
        const lists = new Map(), docLen = new Map();
        let total = 0;
        texts.forEach((text, rowId) => {
            const tokens = tokenize(text);
            if (!tokens.length) return;
            docLen.set(rowId, tokens.length);
            total += tokens.length;
            const tf = new Map();
            for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
            for (const [t, f] of tf) (lists.get(t) ?? lists.set(t, []).get(t)).push(rowId, f);
        });
        return { postings: lists, docLen, avgdl: docLen.size ? total / docLen.size : 0, n: docLen.size, terms: [...lists.keys()].sort() };
    };
    const bm25Search = (index, query) => {
        const words = [...new Set(tokenize(query))], scores = new Map();
        if (!words.length || !index.n) return scores;
        const termScores = term => {
            const list = index.postings.get(term), out = new Map();
            if (!list) return out;
            const df = list.length / 2, idf = Math.log(1 + (index.n - df + 0.5) / (df + 0.5));
            for (let k = 0; k < list.length; k += 2) {
                const rowId = list[k], tf = list[k + 1];
                out.set(rowId, idf * tf * (BM25_K1 + 1) / (tf + BM25_K1 * (1 - BM25_B + BM25_B * index.docLen.get(rowId) / index.avgdl)));
            }
            return out;
        };
        words.forEach((word, k) => {
            const wordScores = termScores(word);
            if (k === words.length - 1) {
                let lo = 0, hi = index.terms.length;
                while (lo < hi) { const mid = (lo + hi) >> 1; if (index.terms[mid] < word) lo = mid + 1; else hi = mid; }
                for (let i = lo, n = 0; i < index.terms.length && index.terms[i].startsWith(word) && n < PREFIX_EXPANSIONS; i++, n++) {
                    if (index.terms[i] === word) continue;
                    for (const [rowId, sc] of termScores(index.terms[i])) if (sc > (wordScores.get(rowId) ?? 0)) wordScores.set(rowId, sc);
                }
            }
            for (const [rowId, sc] of wordScores) scores.set(rowId, (scores.get(rowId) ?? 0) + sc + COORDINATION);
        });
        return scores;
    };

    // col = { raw: [text], norm: [normalized text], cache: {} }
    const METHODS = [
        { id: 'trie', label: 'Trie', hint: 'Starts with what you type (with spaces: all its words anywhere)',
            search: (col, q) => prefixOrWords(col.norm, q) },
        { id: 'exact', label: 'Exact', hint: 'Contains what you type anywhere, as one piece',
            search: (col, q) => { const n = normalize(q), out = new Set(); col.norm.forEach((v, id) => { if (v.includes(n)) out.add(id); }); return out; } },
        { id: 'equivalents', label: 'Equivalents', hint: 'Like Trie, but look-alike characters (0/o, 1/l/i, 5/s…) and Shift slips on the number row count as the same',
            search: (col, q) => prefixOrWords(col.cache.folded ??= col.norm.map(fold), fold(q.toLowerCase())) },
        { id: 'oneMistake', label: 'One mistake', hint: 'Allows one wrong, missing, extra or swapped character (searches of 4+ characters)',
            search: (col, q) => {
                const out = new Set();
                if (!q.includes(' ')) {
                    const n = normalize(q);
                    if (n.length >= MIN_TYPO_LENGTH) col.norm.forEach((v, id) => { if (prefixOneEdit(v, n)) out.add(id); });
                    return out;
                }
                const terms = q.trim().split(/\s+/).map(normalize).filter(Boolean);
                if (terms.length) col.norm.forEach((v, id) => {
                    if (terms.every(t => t.length < MIN_TYPO_LENGTH ? v.includes(t) : bitap1(v, t))) out.add(id);
                });
                return out;
            } },
        { id: 'bm25', label: 'BM25', hint: 'Ranks tabs by how well their words match your words (more words matched first)',
            search: (col, q) => bm25Search(col.cache.bm25 ??= bm25Build(col.raw), q) },
    ];
    const DEFAULT_ACTIVE = ['trie', 'exact', 'oneMistake'];

    // `|` splits the box into OR'ed searches (as in the dashboard)
    const splitQueries = str => str.split(/\s*\|\s*/).filter(q => q.trim() !== '');

    return { METHODS, DEFAULT_ACTIVE, normalize, splitQueries };
})();

const TAB_SEARCH_COLUMNS = ['title', 'url'];
const tabSearchPrefs = {
    methods: TabSearchMethods.DEFAULT_ACTIVE.slice(), // ids of the active methods (order: METHODS)
    columns: TAB_SEARCH_COLUMNS.slice(),
};

// What a column searches. URLs lose their scheme and "www." so "github"
// starts "https://www.github.com/…".
const tabSearchText = {
    title: tab => tab.title || tab.url || '',
    url: tab => String(tab.url || '').replace(/^[a-z][a-z0-9+.-]*:\/\/(www\.)?/i, ''),
};

function runTabSearch(query, tabs) {
    const startedAt = performance.now();
    const { METHODS, normalize, splitQueries } = TabSearchMethods;
    const active = METHODS.filter(m => tabSearchPrefs.methods.includes(m.id));
    const methods = active.length ? active : [METHODS[0]];
    const cols = TAB_SEARCH_COLUMNS.map(name => {
        const raw = tabs.map(tabSearchText[name]);
        return { name, raw, norm: raw.map(normalize), cache: {} };
    });
    const queries = splitQueries(query.toLowerCase());
    // row -> { title?: { rank, score }, url?: ... }: per column, the first method (in order) that finds it
    const found = new Map();
    methods.forEach((m, rank) => {
        for (const col of cols) {
            if (!tabSearchPrefs.columns.includes(col.name)) continue;
            for (const q of queries) {
                const res = m.search(col, q);
                for (const item of res) {
                    const [id, score] = res instanceof Map ? item : [item, 0];
                    const f = found.get(id) ?? found.set(id, {}).get(id), hit = f[col.name];
                    if (!hit) f[col.name] = { rank, score };
                    else if (hit.rank === rank && score > hit.score) hit.score = score;
                }
            }
        }
    });
    // Board order (window by window, tab by tab: `tabs` is in that order). The
    // badge names the best method that found each tab, in either column.
    const best = f => !f.url || (f.title && f.title.rank <= f.url.rank) ? f.title : f.url;
    const ids = [...found.keys()].sort((a, b) => a - b);
    return {
        ms: performance.now() - startedAt,
        count: tabs.length,
        methods: methods.map(m => m.label),
        results: ids.map(id => {
            const f = found.get(id), b = best(f);
            const columns = f.title && f.url && f.title.rank === f.url.rank ? ['title', 'URL'] : [b === f.title ? 'title' : 'URL'];
            return { tab: tabs[id], method: methods[b.rank].label, columns };
        }),
    };
}

const tabSearch = (() => {
    const el = (tag, props = {}, ...children) => {
        const node = Object.assign(document.createElement(tag), props);
        node.append(...children.filter(c => c != null));
        return node;
    };

    const list = el('div', { className: 'tslist', id: 'tslist', role: 'listbox' });
    list.setAttribute('aria-label', 'Matching tabs');
    list.setAttribute('aria-multiselectable', 'true');
    const foot = el('div', { className: 'tsfoot', role: 'status' });
    const allBox = el('input', { type: 'checkbox' });
    const allLabel = el('label', { className: 'tsall' }, allBox, el('span', {}, 'Select all'));
    allLabel.dataset.hint = 'Select every matching tab (Ctrl+click to add them to the selection), or deselect them all';
    const head = el('div', { className: 'tshead' }, allLabel);
    const box = el('div', { className: 'tsbox', hidden: true }, head, list, foot);
    // type text, not search: Escape in a search box would also wipe what was typed
    const input = el('input', { type: 'text', placeholder: 'Search tabs (titles and links)', autocomplete: 'off', spellcheck: false });
    input.id = 'tab-search-input';
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-label', 'Search tabs');
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-controls', 'tslist');
    input.setAttribute('aria-autocomplete', 'list');
    input.dataset.hint = 'Search the tabs by title and link (| between searches finds either) · click results to select them, like tabs on the board';

    let shown = [], rows = [], active = -1, anchor = null, leave = null, typing = null, lastQuery = '';
    let peeked = null; // the board tile outlined for the active result

    const isOpen = () => !box.hidden;
    function open(on) {
        box.hidden = !on;
        input.setAttribute('aria-expanded', String(on));
        if (!on) mark(-1);
    }

    function peek(tabId) {
        if (peeked) peeked.classList.remove('search-peek');
        peeked = tabId == null ? null : document.querySelector(`.grid-item[data-id="${tabId}"]`);
        if (peeked) peeked.classList.add('search-peek');
    }

    function mark(i) {
        active = i;
        rows.forEach((x, k) => x.classList.toggle('on', k === i));
        if (i >= 0 && rows[i]) {
            input.setAttribute('aria-activedescendant', rows[i].id);
            rows[i].scrollIntoView({ block: 'nearest' });
            peek(shown[i].tab.id);
        } else {
            input.removeAttribute('aria-activedescendant');
            peek(null);
        }
    }

    // Selection: the same rules as tiles on the board (handleSelectClick).
    function select(i, { ctrl = false, shift = false } = {}) {
        const id = shown[i].tab.id;
        if (shift && anchor !== null) {
            const from = Math.min(anchor, shown.length - 1);
            selectedTabIds.clear();
            for (let k = Math.min(from, i); k <= Math.max(from, i); k++) selectedTabIds.add(shown[k].tab.id);
        } else if (ctrl) {
            if (selectedTabIds.has(id)) selectedTabIds.delete(id); else selectedTabIds.add(id);
            anchor = i;
        } else {
            selectedTabIds.clear();
            selectedTabIds.add(id);
            anchor = i;
        }
        syncSelectedClasses(); // main.js: board tiles + toolbar, then syncSelection below
    }

    allBox.addEventListener('click', e => {
        const ids = shown.map(r => r.tab.id);
        if (!ids.length) { e.preventDefault(); return; }
        if (ids.every(id => selectedTabIds.has(id))) ids.forEach(id => selectedTabIds.delete(id));
        else {
            if (!(e.ctrlKey || e.metaKey)) selectedTabIds.clear();
            ids.forEach(id => selectedTabIds.add(id));
        }
        anchor = null;
        syncSelectedClasses();
    });

    // Row highlights, the Select all toggle and the footer follow the selection.
    function syncSelection() {
        let n = 0;
        rows.forEach((row, k) => {
            const on = !!shown[k] && selectedTabIds.has(shown[k].tab.id);
            if (on) n++;
            row.classList.toggle('selected', on);
            row.setAttribute('aria-selected', String(on));
        });
        allBox.checked = shown.length > 0 && n === shown.length;
        allBox.indeterminate = n > 0 && n < shown.length;
        allBox.disabled = !shown.length;
        const extra = selectedTabIds.size - n;
        foot.querySelector('.tsfoot-selected')?.replaceChildren(
            selectedTabIds.size ? `${n} selected here${extra > 0 ? `, ${extra} more on the board` : ''}` : '');
    }

    function tabState(tab) {
        const bits = [];
        if (tab.id === currentActiveTabId) bits.push('active');
        if (tab.discarded || tab.status === 'unloaded') bits.push('unloaded');
        if (tab.mutedInfo && tab.mutedInfo.muted) bits.push('muted');
        else if (tab.audible) bits.push('playing');
        return bits;
    }

    // Header above each window's results: its board title, or (in italics, as
    // in the "move to window" menu) its first tab's title if it has none.
    function windowHeader(windowId, count) {
        const group = (groupData || []).find(g => g[0] && g[0].windowId === windowId);
        const name = el('span', { className: 'tswinname', textContent: group ? saveNameFor([group]) : 'Window' });
        name.classList.toggle('untitled', !titles[windowId]);
        const head = el('div', { className: 'tswinhead' }, name,
            el('span', { className: 'tswincount', textContent: `${count} match${count === 1 ? '' : 'es'}` }));
        head.setAttribute('role', 'presentation');
        head.addEventListener('mousemove', () => mark(-1));
        return head;
    }

    function draw(r) {
        shown = r.results;
        rows = shown.map((x, i) => {
            const tab = x.tab;
            const icon = el('img', { src: getFaviconUrl(tab.url, 16), alt: '' });
            const badge = el('span', { className: 'tsbadge', textContent: `${x.method} · ${x.columns.join(' + ')}` });
            badge.title = `Found by ${x.method} in the ${x.columns.join(' and ')}`;
            const state = tabState(tab);
            const row = el('div', { className: 'tsitem', id: 'ts' + i },
                el('div', { className: 'tsline' }, icon, el('b', { className: 'tstitle', textContent: tab.title || tab.url || 'No title' }), badge),
                el('div', { className: 'tsurl', textContent: tab.url || '' }),
                state.length ? el('div', { className: 'tsline tsmeta' }, el('span', { className: 'tsstate', textContent: state.join(' · ') })) : null);
            row.setAttribute('role', 'option');
            row.addEventListener('mousedown', e => e.preventDefault()); // keep the cursor in the box
            row.addEventListener('click', e => select(i, { ctrl: e.ctrlKey || e.metaKey, shift: e.shiftKey }));
            row.addEventListener('contextmenu', e => {
                e.preventDefault();
                chrome.tabs.update(tab.id, { active: true }, () => chrome.windows.update(tab.windowId, { focused: true }));
            });
            row.addEventListener('mousemove', () => { if (active !== i) mark(i); });
            return row;
        });
        // Results are in board order, so each window's results are together.
        const counts = new Map();
        for (const x of shown) counts.set(x.tab.windowId, (counts.get(x.tab.windowId) ?? 0) + 1);
        const children = [];
        rows.forEach((row, i) => {
            const windowId = shown[i].tab.windowId;
            if (i === 0 || shown[i - 1].tab.windowId !== windowId) children.push(windowHeader(windowId, counts.get(windowId)));
            children.push(row);
        });
        list.replaceChildren(...children);
        const total = shown.length;
        foot.replaceChildren(
            el('span', { textContent: (total ? `${total.toLocaleString()} found` : r.count ? 'Nothing found' : 'No tabs')
                + ` by ${r.methods.join(', ')} in ${Math.max(1, Math.round(r.ms))} ms` }),
            el('span', { className: 'tsfoot-selected' }));
        mark(-1);
        list.scrollTop = 0;
        syncSelection();
    }

    function run() {
        const query = input.value.trim();
        if (!query) { shown = []; open(false); return; }
        if (query !== lastQuery) anchor = null;
        lastQuery = query;
        // Every tab on the board, in board order (what Shift+click ranges follow there too).
        draw(runTabSearch(query, (groupData || []).flat()));
        open(true);
    }

    // The board re-rendered (tabs opened, closed, moved, renamed): search again.
    function refresh() {
        if (isOpen() && document.activeElement === input) {
            const keep = list.scrollTop, activeId = shown[active]?.tab.id;
            run();
            list.scrollTop = keep;
            const i = shown.findIndex(r => r.tab.id === activeId);
            if (i >= 0) mark(i);
        } else if (peeked && !peeked.isConnected) peek(null);
    }

    input.addEventListener('input', () => { clearTimeout(typing); typing = setTimeout(run, 60); });
    input.addEventListener('focus', () => { if (input.value.trim() && box.hidden) run(); });
    // Clicking a label (Select all, Title / URL / Both) focuses its checkbox even though
    // its mousedown is cancelled: give the focus straight back and stay open.
    input.addEventListener('blur', (e) => {
        if (e.relatedTarget && form.contains(e.relatedTarget)) { setTimeout(() => input.focus()); return; }
        open(false);
    });
    input.addEventListener('click', () => { if (box.hidden && input.value.trim()) run(); });
    input.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
            if (isOpen()) { e.preventDefault(); e.stopPropagation(); open(false); }
        } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            if (box.hidden && input.value.trim()) run();
            if (!shown.length) return;
            const step = e.key === 'ArrowDown' ? 1 : -1;
            mark(active < 0 ? (step > 0 ? 0 : shown.length - 1) : (active + step + shown.length) % shown.length);
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (isOpen() && active >= 0) select(active, { ctrl: e.ctrlKey || e.metaKey, shift: e.shiftKey });
            else run();
        }
    });

    // Where to search: Title, URL or Both (radio buttons in the dropdown's header).
    const SCOPES = [
        { id: 'title', label: 'Title', columns: ['title'], hint: "Search only the tabs' titles", placeholder: 'Search tab titles' },
        { id: 'url', label: 'URL', columns: ['url'], hint: "Search only the tabs' links", placeholder: 'Search tab links' },
        { id: 'both', label: 'Both', columns: ['title', 'url'], hint: "Search the tabs' titles and links", placeholder: 'Search tabs (titles and links)' },
    ];
    const scopeOf = cols => SCOPES.find(sc => sc.columns.length === cols.length && sc.columns.every(c => cols.includes(c))) ?? SCOPES[2];
    const scopeRadios = SCOPES.map(sc => {
        const r = el('input', { type: 'radio', name: 'tab-search-scope', value: sc.id });
        r.addEventListener('change', () => {
            if (!r.checked) return;
            tabSearchPrefs.columns = sc.columns.slice();
            chrome.storage.local.set({ tabSearchColumns: tabSearchPrefs.columns });
            input.placeholder = sc.placeholder;
            if (isOpen() || document.activeElement === input) run();
        });
        const label = el('label', { className: 'tsscope-opt' }, r, el('span', { textContent: sc.label }));
        label.dataset.hint = sc.hint;
        return label;
    });
    const scopeGroup = el('div', { className: 'tsscope', role: 'radiogroup' },
        el('span', { className: 'tsscope-label', textContent: 'Search in' }), ...scopeRadios);
    scopeGroup.setAttribute('aria-label', 'Search in');
    head.append(scopeGroup);

    const form = el('form', { className: 'tab-search' }, input, box);
    form.addEventListener('submit', e => e.preventDefault());
    form.addEventListener('mouseleave', () => { leave = setTimeout(() => open(false), 1000); });
    form.addEventListener('mouseenter', () => clearTimeout(leave));
    // Clicks in the dropdown (rows, Select all) keep the cursor in the box, so it stays open.
    box.addEventListener('mousedown', e => e.preventDefault());
    document.querySelector('.button-container').appendChild(form);

    // Settings > search methods
    const methodsBox = document.getElementById('search-methods');
    const methodChecks = TabSearchMethods.METHODS.map(m => {
        const c = el('input', { type: 'checkbox' });
        c.addEventListener('change', () => {
            const next = TabSearchMethods.METHODS.filter(x => x === m ? c.checked : tabSearchPrefs.methods.includes(x.id)).map(x => x.id);
            if (!next.length) { c.checked = true; return; }
            tabSearchPrefs.methods = next;
            chrome.storage.local.set({ tabSearchMethods: next });
        });
        const label = el('label', { className: 'settings-option search-method' }, c, ' ' + m.label);
        label.dataset.hint = m.hint;
        methodsBox?.appendChild(label);
        return [m.id, c];
    });

    function applyPrefs() {
        for (const [id, c] of methodChecks) c.checked = tabSearchPrefs.methods.includes(id);
        const scope = scopeOf(tabSearchPrefs.columns);
        for (const l of scopeRadios) { const r = l.querySelector('input'); r.checked = r.value === scope.id; }
        input.placeholder = scope.placeholder;
    }
    chrome.storage.local.get(['tabSearchMethods', 'tabSearchColumns'], r => {
        const ids = TabSearchMethods.METHODS.map(m => m.id);
        if (Array.isArray(r.tabSearchMethods) && r.tabSearchMethods.some(id => ids.includes(id))) {
            tabSearchPrefs.methods = r.tabSearchMethods.filter(id => ids.includes(id));
        }
        if (Array.isArray(r.tabSearchColumns) && r.tabSearchColumns.some(c => TAB_SEARCH_COLUMNS.includes(c))) {
            tabSearchPrefs.columns = r.tabSearchColumns.filter(c => TAB_SEARCH_COLUMNS.includes(c));
        }
        applyPrefs();
    });
    applyPrefs();

    return { refresh, syncSelection, focus: () => input.focus() };
})();
