// Theme (Settings > theme): "classic" (the original look) or "modern"
// (modern.css). Loaded in <head> so the page is drawn in the right theme from
// the start: the choice is kept in localStorage, which can be read before the
// page draws (chrome.storage can't). Every open extension page follows a change
// made in another (the "storage" event). The choice is also copied to
// chrome.storage.local, for the tab switcher overlay that runs inside web pages
// (switcher-overlay.js), which can't read the extension's localStorage.
const THEMES = ['classic', 'modern'];
const DEFAULT_THEME = 'classic';

function savedTheme() {
    const t = localStorage.getItem('theme');
    return THEMES.includes(t) ? t : DEFAULT_THEME;
}

function applyTheme(theme) {
    document.documentElement.dataset.theme = THEMES.includes(theme) ? theme : DEFAULT_THEME;
}

function shareTheme(theme) {
    if (typeof chrome === 'undefined' || !chrome.storage) return;
    chrome.storage.local.get('theme', (r) => { if (r.theme !== theme) chrome.storage.local.set({ theme }); });
}

function setTheme(theme) {
    localStorage.setItem('theme', theme);
    applyTheme(theme);
    shareTheme(theme);
}

applyTheme(savedTheme());
shareTheme(savedTheme()); // a theme chosen before it was shared
window.addEventListener('storage', (e) => {
    if (e.key === 'theme') {
        applyTheme(savedTheme());
        const select = document.getElementById('theme-select');
        if (select) select.value = savedTheme();
        if (typeof layoutBoard === 'function' && typeof groupData !== 'undefined' && groupData) layoutBoard(); // the board (main.js)
    }
});
