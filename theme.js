// Theme (Settings > theme): "classic" (the original look) or "modern"
// (modern.css). Loaded in <head> so the page is drawn in the right theme from
// the start: the choice is kept in localStorage, which can be read before the
// page draws (chrome.storage can't). Every open extension page follows a change
// made in another (the "storage" event).
const THEMES = ['classic', 'modern'];
const DEFAULT_THEME = 'classic';

function savedTheme() {
    const t = localStorage.getItem('theme');
    return THEMES.includes(t) ? t : DEFAULT_THEME;
}

function applyTheme(theme) {
    document.documentElement.dataset.theme = THEMES.includes(theme) ? theme : DEFAULT_THEME;
}

function setTheme(theme) {
    localStorage.setItem('theme', theme);
    applyTheme(theme);
}

applyTheme(savedTheme());
window.addEventListener('storage', (e) => {
    if (e.key === 'theme') {
        applyTheme(savedTheme());
        const select = document.getElementById('theme-select');
        if (select) select.value = savedTheme();
        if (typeof layoutBoard === 'function' && typeof groupData !== 'undefined' && groupData) layoutBoard(); // the board (main.js)
    }
});
