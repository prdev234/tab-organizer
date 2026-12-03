# Greetings

Welcome to a simple tab organizer! This app reflects the state of windows and tabs in your browser session, allowing you to manage your windows and tabs easier. In other words, whatever tabs and windows are opened in your browser will automatically appear in the main app

# Install

To install, here are the instructions:

1) First, download the zip file by clicking on the green code button near the top of the page and click download ZIP. Download it to a nice location.

2) Unpack the .zip file to a folder which will contain the app. (It should unpack to a folder "tab-organizer". You want it all to be contained)

3) Depending on your version of chromium navigate (type/ copy paste the relevant link below to your address bar) to either:

- brave://extensions
- chrome://extensions
- edge://extensions
- whateverChromiumBrowserYouHave://extensions

4) In the top right corner, turn on Developer mode

5) In the top left corner, click load unpacked, then find the folder which contains the app (wherever you unpacked your zip to). MAKE SURE to pick the folder which directly contains manifest.json (i.e. when you enter the folder, manifest.json should be there. Depending on your extraction method, the folder may contain another folder which THEN contains the app)

6) Enjoy!

## Update

1) Download the ZIP and unpack in same way you did above. The ZIP should be in the same location and you should unpack the folder in the exact same way (that way the folder structure is preserved)

2) go to the relevant extension page as in step 3) above, find the Tab Organizer extension from the list and click the refresh button. Your app should be updated now!

# How to use

First, you are going to want to click the extensions button on the toolbar (the puzzle icon) and find Tab Organizer. Click the pin icon to pin it

Then when you click the symbol for Tab Organizer, it will bring you to the main app page.

Each main box is a window. Each sub item is a tab. Windows are laid out in two columns, left to right in board order; each window goes into whichever column is shorter, so a window with a few tabs stays small instead of stretching to match a big one next to it. 

## Navigation

Simply hover over and right click on a tab to instantly be brought to it! The board's own tab always shows in green, and the page is called "Reflection Board".

You can always navigate back to it by clicking the icon on the toolbar at the top, or with `Alt+Shift+Home`. The board scrolls to the window you came from and briefly highlights it.

The board remembers where its tab lives: in which window and at which position, or in a window of its own. If it's closed, the toolbar icon opens it there again. After a browser restart (including after a crash), if the board's tab comes back alone in a new window although it wasn't alone before, it's moved back into its window once that window has been restored. Window titles, minimized boxes and saved marks are given back to the restored windows by matching their tabs, never by the old window ids (after a crash the browser can reuse an old id, which used to give a window another window's title).

### Tab switcher

`Alt+Shift+Q` or `Alt+Shift` + any arrow key opens the tab switcher, a list of your recently used tabs (most recent at the top, the Reflection Board included), like Alt+Tab. It works on any page, whether or not the board is open.

- `Alt+Shift+Q`, `Alt+Shift+Left` or `Alt+Shift+Down` opens it on the previous tab (pressing Q or Left again goes further back); `Alt+Shift+Right` / `Alt+Shift+Up` on the current one.
- It appears on top of the page you're on, with a green banner reading "keyboard input is captured": while it's up, your keys and clicks go to the switcher, not the page.
- Use the arrow keys to move the highlight (Left/Down = older, Right/Up = newer). You can let go of Alt+Shift.
- Press **Enter** to switch to the highlighted tab, or click a row. Esc or clicking outside the list cancels.
- Only the tab you actually switch to moves to the front of the list.
- It remembers your last 1000 tabs and lists all of them that are still open (the list scrolls).
- It follows **Settings > theme** (classic or modern), like the board.
- On pages extensions aren't allowed to draw on (chrome:// pages, the web store, the new tab page, PDFs), or while you're typing in the address bar, the list opens in a small separate window instead and works the same way. (There, only Alt+Shift+Q and Alt+Shift+Left/Right open it.)

"view history in app" checkbox: when checked, switching activates the tab inside its window but keeps you where you were (e.g. on the board, so you can watch the highlight move). When unchecked, the tab's window comes to the front.

Note for Windows: `Alt+Shift` is also Windows' default shortcut for changing keyboard language. If you have more than one input language and it gets in the way, change the extension's shortcuts at `chrome://extensions/shortcuts` (or your browser's equivalent). Alt+Shift+Up/Down are handled inside pages rather than as browser shortcuts (Chrome allows an extension only four suggested shortcuts), so they're changed on the keybinds page instead (see **Keybinds** below).

## Keybinds

**Settings > Keybinds…** opens a page listing every keyboard shortcut. Click **Add key** next to an action and press the combination you want; click × on a key to remove it, **Reset** to go back to an action's default, or **Reset all to defaults**. Changes are saved straight away and apply everywhere, including pages that are already open, and an action can have more than one key.

- **Board**: save (Ctrl+S: over the board's save, or the Save dialog), undo / redo moves (Ctrl+Z, Ctrl+Y / Ctrl+Shift+Z), close selected tabs (Delete), clear selection (Esc), plus Minimize all, Load all tabs, Unload all tabs and Pause all media, which have no key until you give them one. Keys without Ctrl/Alt are ignored while you type in a text box.
- **Any page**: opening the tab switcher (Alt+Shift+Up/Down). These must include Ctrl or Alt, so typing on web pages is never taken over.
- **Tab switcher**: moving (arrows), switching (Enter) and cancelling (Esc) while it's open.
- The page warns when a key is used by two actions that can clash, or by a browser shortcut (the browser shortcut wins).
- The browser shortcuts (Alt+Shift+Q, Alt+Shift+Left/Right, Alt+Shift+Home) are shown too; only the browser can change them, so the page has a button that opens its shortcuts page.

## Tab icons and previews

A 🔊 next to a tab means it's playing sound and 🔇 means it's muted. Click the icon to mute or unmute without leaving the board.

"audio glow" setting (on by default): a tab that's playing sound gets a blue border that pulses every 3 seconds. It stops as soon as you mute the tab (or the sound stops).

"full preview" checkbox: hovering a tab shows a screenshot of it at 1/8 of its real size (so it keeps the tab's shape), labelled with when it was taken. Screenshots are taken shortly after you view a tab, right before you leave it with the switcher or the board button/hotkey, and every 30 seconds for the tab you're looking at, so they show the tab roughly as you left it (e.g. a paused video). A tab is never loaded just to preview it, so a tab you haven't viewed since turning this on (e.g. one restored unloaded) shows no picture until you visit it. Browser-internal pages (chrome://, the web store) can't be previewed. The extension asks for access to all websites for this feature and for drawing the tab switcher over pages; screenshots stay on your computer.

## Creating tabs and windows

You can create a new tab by clicking the "+" tile after a window's last tab, or by hovering the window and clicking the "+" in its button row. Either way the tab opens at the end of that window, in the background. You can close a tab by hovering over the tab until the "x" button appears and then you can click it.

Hovering a window box shows its buttons in a row on the same line as its title, on the right: load its tabs (see **Load all tabs** below), download, save internally, new tab, minimize, and "x" to close the window and all its tabs.

**Minimize** ("–") shrinks a window box on the board to one line showing its tabs' icons and how many there are; the real browser window isn't touched. Double-click that line or the box's empty space, or click the "□" button, to expand it again (clicking the line once selects the window's tabs, like clicking an expanded box's empty space). Double-clicking an expanded box's empty space minimizes it; double-clicking doesn't change which tabs are selected. **Minimize all** at the top minimizes every box, or expands them all when they're all minimized. Minimized boxes stay minimized when the board is reloaded or the browser restarts, and saves (internal, JSON and autosave) remember which windows were minimized. Saves made before this existed open with every window expanded.

You can open a new window by clicking the "+" outside of all the other windows. The board scrolls to the new window and highlights it (the same happens when you drag tabs out of all the boxes to make a new window). Adding a tab with a window's own "+" doesn't scroll.

Drag a window by the empty space in its box (around or between its tabs) onto another box to move it there: the top half of a box drops it before that box, the bottom half after it. The browser has no window order of its own, so the board remembers this order itself; saves and autosaves keep it, and restoring recreates the windows in that order.

Click the title box in a window to name it. Names are kept while the window stays open (including when the board is reloaded) and are included in saves.

## Drag and drop features

You can rearrange tabs within a box and it will also change the order of the tab in the main browser UI. Click, Shift+click and Ctrl+click select several tabs to drag together.

Clicking a window box's empty space (around or between its tabs) selects all of its tabs, and Ctrl+click / Shift+click work the same way as on tabs: Ctrl+click adds the window's tabs (or removes them if they're all selected already), Shift+click selects everything from the last tab you clicked through that window. Dragging the box still moves the window. Clicking empty board space outside every window clears the selection.

Whenever a tab is selected, a toolbar appears as a row of its own in the window box of the topmost selected tab, just above that tab's row (the rows below move down to make room), so it never covers a tab or a window's header. It shows how many tabs are selected, and these buttons:

- **Download** / **Save internally**: saves just the selected tabs, the same way as a window's own buttons. Each tab is saved in the window it's in now, with that window's title. To save them together as one window, move them to a new window first.
- **Move to another window**: opens a list of the windows, one per line, with each window's title (or its first tab's title, in italics, if it has none) and the same tab icons and count as a minimized box. Clicking one moves the selected tabs to the end of that window. Esc or a click elsewhere closes the list; Esc keeps the selection.
- **Move to a new window**.
- **Close** all selected tabs (same as the Delete key). Esc clears the selection.

You can drag a tab between windows by moving them to a different box

If you drag a tab outside of all the boxes, it will open that tab in a new window. It will not focus to that window, but of course you can right click on it to get immediately to the new window and its first tab.

### Undo and redo

The ↶ / ↷ buttons in the top bar (Ctrl+Z, and Ctrl+Y or Ctrl+Shift+Z; changeable on the keybinds page) undo and redo moves made on the board: dragging tabs within or between windows or out to a new window, dragging window boxes into a new order, and the selection toolbar's **Move to another window** / **Move to a new window**. Hovering a button says which move it will undo or redo. While you're typing in a text box, Ctrl+Z undoes your typing instead.

- Undo puts the moved tabs back in their windows in their old order, and the window boxes back in their old order. Tabs closed since are skipped; tabs opened since stay, after the restored ones.
- If a window has closed since (for example, you moved its last tab out), undo opens it again with its board title.
- The history keeps the last 100 moves while the board is open. Closing tabs, and moves made in the browser's own tab strip, aren't recorded.

## Searching tabs

The search box at the right end of the top bar finds tabs as you type, and lists them in a dropdown in board order, under a header with each window's title (or its first tab's title, in italics, if it has none). Each result shows its title, address and state (active, unloaded, playing, muted), and a badge saying which search method found it and where (title, URL or both). **Search in** (Title, URL or Both), at the top right of the dropdown, chooses where to search. Addresses are searched without their `https://` and `www.`, so `github` finds github.com tabs. Put `|` between searches to find either (`youtube | twitch`).

The results select tabs exactly like tabs on the board, and it's the same selection, so the selection toolbar works on them:

- Click selects just that tab, Ctrl+click adds or removes it, Shift+click selects the range of results from the last one you clicked.
- **Select all** (top of the dropdown) selects every result, or deselects them all if they're all selected already. Ctrl+click it to add the results to what's already selected.
- Up/Down move through the results (the tab is outlined on the board), Enter selects (with Ctrl or Shift as above), right-click goes to the tab, Esc closes the dropdown and keeps the selection.

**Settings > search methods** chooses how tabs are found (a tab matches if any ticked method finds it; the badge names the first one in this list that did):

- **Trie**: starts with what you type (with spaces: all its words anywhere).
- **Exact**: contains what you type anywhere.
- **Equivalents**: like Trie, but look-alike characters (0/o, 1/l/i, 5/s…) and Shift slips on the number row count as the same.
- **One mistake**: allows one wrong, missing, extra or swapped character (for searches of 4 or more characters).
- **BM25**: ranks tabs by how well their words match yours.

Trie, Exact and One mistake are on to start with. The methods are the same as the financial dashboard's ticker search (virtual-table-js).

## Themes

**Settings > theme** switches between **modern** (the default: slate cards, the system font, rounder corners and an indigo accent; window titles sit inside their box's header, and the window's buttons fade in beside them) and **classic** (the original look). The keybinds page follows the same theme, and the choice is remembered.

## Saving and loading

There are two kinds of save states: **internal** and **JSON file**. Both save every window, its tabs and its title.

- **Save (Internal)**: saves the whole session in the browser's extension storage, using a dialog that works like a normal "Save As" window:
  - Browse folders (click to open, use the path at the top to go back), search, or click **New folder** to make one where you are.
  - Type a name and press **Save**. If that name already exists in the folder, it's highlighted as you type, and Save asks whether to replace it.
  - Click an existing save to reuse its name; double-click it to save over it straight away (after confirming).
  - It opens on the board's save (see **Unsaved changes** below), or else your last whole-session save, in its folder and pre-selected, so saving over it again is one step. Saving a single window doesn't change which save that is, and autosaves never count. If you haven't saved a session yet, a dated default name is filled in, in the folder you last saved to.
- **`Ctrl+S`**: once the board belongs to an internal save, saves straight over it without the dialog ("Saved to …" shows next to the heading). Otherwise (never saved, saved as a JSON file, or that save was deleted) it opens the Save (Internal) dialog.
  - A window's own save button (and the selection toolbar's) starts at that window's own save if it has one (in its folder, pre-selected, even if its name differs from the window's title), or else with that window's name: its title, or the first tab's title if it has none.
  - Each save lists its windows' titles under its date when they differ from the save's name (e.g. a window "Research" saved as "Thesis"), in both the Save and Load dialogs.
- **Save window internally** (the disk icon in each window box's button row): saves just that window the same way, as a one-window session.
- **autosave** checkbox: saves your session automatically about 10 seconds after tabs or windows change, into its own slot (it never touches your named saves). When the browser starts, the last autosave is kept as "Autosave from previous browser session", so a fresh empty session can't overwrite it.
- **Load (Internal)**: browse your internal saves.
  - Folders: click a folder to open it, use the path at the top to go back. **New folder** creates one inside the folder you're in (folders can be nested). Deleting a folder asks first and also deletes everything inside it.
  - Search: the search bar finds saves by name, or by the title/URL of any tab inside them, across all folders.
  - Each save has **Add** (opens it alongside your open tabs), **Export JSON** (downloads it as a file you can load later with Upload JSON), **Load** (replaces your open tabs) and **Delete** (asks first).
  - Autosaves are in the read-only "Autosaves" folder.
- In both the Save and Load dialogs:
  - **Sort** with the dropdown next to the search bar: newest/oldest first, name A–Z/Z–A, or most/fewest tabs. Folders stay above saves and sort the same way (by their newest save, or by all the tabs inside them). The choice is remembered and shared by both dialogs.
  - **Drag** a save or a folder onto a folder to move it there (drag near the top or bottom of the list, or above/below it, to scroll), or onto a folder in the path at the top (e.g. "Top level") to move it up. Hold it over a folder for a moment (it fills up blue) to open that folder, so you can drop inside it or go further down. After a drop, the dialog opens the folder it went into, briefly highlights the moved item and says what was moved where. Moving a folder takes its subfolders and saves with it. If a save with the same name is already there, you're asked whether to replace it; a folder with the same name already there blocks the move. Autosaves can't be moved.
- **Save JSON**: downloads `tab_layout.json`. I recommend saving it in the app's "saved-tabs" folder. The download icon in each window box's button row downloads just that window.
- **Upload JSON**: replaces your open tabs with the windows in a saved file.
- **Add JSON**: opens the windows from a saved file alongside the tabs you already have.

**Unsaved changes**:

- **The board**: next to the "Reflection Board" heading is the name of the save the board belongs to, or *Not saved*. The board belongs to a save after you save the whole session (Save (Internal), Ctrl+S, Save JSON) or load one in place of your tabs (Load, Upload JSON). Once the board differs from that save, a dot appears (a `*` in the classic theme). It counts as different when a window's title or tabs (added, closed, moved, reordered or navigated) change, a window is opened or closed, or the windows are put in a different order; minimizing doesn't count. Hovering the name says what changed ("1 window changed, 1 new window") and outlines the windows that differ. Undoing the change clears the dot. Overwriting the save from elsewhere (e.g. saving a window over it) compares the board with its new content; deleting it makes the board *Not saved*.
- **Windows**: each window tracks only its own save, independent of the board's. A window has one once it's saved by itself (its own save or download button, or the selection toolbar with all of its tabs selected) or added from a save (Add, Add JSON). Until then, and whenever it differs from that save, a grey dot shows right of its title (a `*` next to its title box in classic). Hovering the dot says which. Saving the whole session doesn't affect window dots, and saving only some of a window's tabs or autosaves don't count.
- Both survive a browser restart (a window's along with its title).

When loading, the saved windows are created first and only then are your old tabs closed, so a bad file won't wipe your session. Restored tabs are created unloaded: they appear immediately but each page only loads when you first open it.

WARNING: some browser-internal pages (e.g. brave://extensions) can't be reopened by extensions. Any tab that can't be restored is skipped and you'll be told how many; the list is in the console (F12).

Doing a save then an upload at least once will cache that folder location (at least unless you download or upload something else).


## Pausing media

**Pause all media** (in the top bar) pauses every video and audio player in all your open tabs, using the same pause as Load all tabs, so it works on any site. The tabs stay open, and the button briefly says how many players it paused. The selection toolbar has the same pause button for just the selected tabs. Tabs that aren't loaded and browser pages are skipped.

## Load all tabs

Restored tabs, tabs the browser unloaded to save memory, and tabs that haven't loaded since the browser restarted only load when you open them. **Load all tabs** (next to Settings) loads them in the background instead. The same button is in each window box's button row (just that window) and in the selection toolbar (just the selected tabs). Tabs that are already loaded are left alone.

- Tabs load 8 at a time (the "parallel loads" setting, 1–32). While a tab is waiting, loading or being screenshotted it keeps its place on the board with a pulsing purple border, and the button counts the progress.
- Each page moves on as soon as it finishes loading, or after the "load timeout seconds" setting (default 6), so slow ads and trackers don't hold things up. Screenshots are taken separately, so the next tabs keep loading meanwhile.
- Tabs are muted while they load, and any video or audio that starts playing is paused, from the moment the page starts loading until a few seconds after it has loaded (this works on any site, including players inside embedded frames). The mute is undone afterwards.
- How long each tab took (load, screenshot) is logged in the extension's service worker console: open chrome://extensions, click "service worker" under Tab Organizer, and look for "[force load]" lines.
- A screenshot is taken of each loaded page for the hover preview. To take screenshots of tabs you aren't looking at, the extension uses Chrome's debugging interface, so Chrome shows a "Tab Organizer started debugging this browser" bar while it runs. It goes away by itself when the loading finishes.
- The loading carries on if you close or reload the board.

## Unload all tabs

**Unload all tabs** (next to Load all tabs) does the opposite: it unloads every loaded tab to free memory. The tabs stay open on the board and in their windows and load again when you open them. The button briefly says how many it unloaded. Each window's active tab (the browser can't unload it), tabs playing audio, browser and extension pages, and tabs a Load all tabs is still working on are skipped.

# To do

- add persistences to chosen tabs. I.e. on load it keeps some of your tabs
- why does the favicon url flicker on upload?
- group tabs by parent host url. It should be a hotkey and button and then on right click it expands so that you can right click again to navigate