// ==UserScript==
// @name           Another Zen Card
// @description    Shows only the domain in the centered address bar and keeps it over the
//                 middle of the page, cross-fades the Library, glides the sidebar open and closed, moves the
//                 window buttons into the sidebar when there is no top toolbar, shows Customize
//                 Toolbar in the current layout, opens extension popups from the
//                 Extensions button, themes the settings dialogs, can open settings
//                 in a tab, sets where menus grow from, and leaves the address bar unfocused at startup.
// @include        main
// ==/UserScript==

(() => {
  "use strict";

  if (window.__zenCardTint || PrivateBrowsingUtils.isWindowPrivate(window)) {
    return;
  }
  window.__zenCardTint = true;

  const root = document.documentElement;

  // Each feature's work shows up by name in the Firefox Profiler's Marker
  // Chart (about:profiling), as "Another Zen Card: <feature>". A marker
  // costs nothing while the profiler isn't recording. Without the
  // profiler API (it has changed before: Cu.now() is gone), the feature
  // still runs, just without its marker.
  function timed(feature, fn) {
    if (typeof ChromeUtils.now !== "function" || typeof ChromeUtils.addProfilerMarker !== "function") {
      return fn;
    }
    const name = `Another Zen Card: ${feature}`;
    return function (...args) {
      const start = ChromeUtils.now();
      try {
        return fn.apply(this, args);
      } finally {
        ChromeUtils.addProfilerMarker(name, start);
      }
    };
  }

  // ---- Domain-only address bar ----
  // Zen shows only the domain in the sidebar layout by trimming through
  // gURLBar._zenTrimURL. Wrap it to do the same for the centered address
  // bar in the top toolbar. Like Zen, only https addresses are shortened,
  // and the full address comes back while you edit it.
  const PREF_URLBAR = "mod.zencard.urlbar";
  let originalTrim = null;

  const domainOnly = () =>
    Services.prefs.getStringPref(PREF_URLBAR, "centered") !== "full" &&
    root.getAttribute("zen-single-toolbar") !== "true";

  function trimToDomain(url) {
    if (!domainOnly() || gURLBar.hasAttribute("breakout-extend")) {
      return originalTrim(url);
    }
    try {
      const uri = Services.io.newURI(url);
      if (uri.scheme !== "https" || !uri.host) {
        return originalTrim(url);
      }
      return uri.host.replace(/^www\./, "");
    } catch {
      return originalTrim(url);
    }
  }

  function refreshUrlbar() {
    try {
      gURLBar.setURI();
    } catch {}
  }

  const urlbarPrefObserver = { observe: refreshUrlbar };

  // ---- Address field over the middle of the page ----
  // Firefox centers the field in the space between the toolbar's
  // buttons, which is off-center when one side has more of them (back,
  // forward and reload against two). Measure how far the field's middle
  // is from the page's and hand chrome.css that offset as
  // --zc-urlbar-shift, only as far as the free space on that side
  // allows. chrome.css applies it as a relative offset, which leaves the
  // layout alone, so the field's own spot is its box minus the offset.
  // Measured again whenever the toolbar, the page or a toolbar item
  // changes size, and when items are added or removed.
  const urlbarContainer = document.getElementById("urlbar-container");
  const navBar = document.getElementById("nav-bar");
  const URLBAR_SHIFT = "--zc-urlbar-shift";
  // Kept free between the field and the nearest button
  const URLBAR_SHIFT_CLEARANCE = 4;
  // The sidebar is opening or closing (see below), which moves the field
  let gliding = false;

  // The offset now applied and the one it should have
  function measureUrlbarShift() {
    const tabbox = document.getElementById("tabbrowser-tabbox");
    if (!urlbarContainer?.isConnected || !tabbox) {
      return null;
    }
    const applied = parseFloat(getComputedStyle(urlbarContainer).left) || 0;
    const box = urlbarContainer.getBoundingClientRect();
    let shift = 0;
    if (box.width && !root.hasAttribute("customizing")) {
      const left = box.left - applied;
      const right = box.right - applied;
      const page = tabbox.getBoundingClientRect();
      shift = (page.left + page.right) / 2 - (left + right) / 2;

      let roomLeft = Infinity;
      let roomRight = Infinity;
      for (const item of navBar.querySelectorAll("toolbarbutton, toolbaritem, toolbarspring")) {
        if (item === urlbarContainer || urlbarContainer.contains(item)) {
          continue;
        }
        const r = item.getBoundingClientRect();
        if (!r.width) {
          continue;
        }
        if (r.right <= left + 1) {
          roomLeft = Math.min(roomLeft, left - r.right);
        } else if (r.left >= right - 1) {
          roomRight = Math.min(roomRight, r.left - right);
        }
      }
      const lowest = Math.min(0, -(roomLeft - URLBAR_SHIFT_CLEARANCE));
      const highest = Math.max(0, roomRight - URLBAR_SHIFT_CLEARANCE);
      shift = Math.round(Math.min(highest, Math.max(lowest, shift)));
    }
    return { applied, shift };
  }

  function centerUrlbar() {
    const measured = gliding ? null : measureUrlbarShift();
    if (measured && Math.round(measured.applied) !== measured.shift) {
      urlbarContainer.style.setProperty(URLBAR_SHIFT, `${measured.shift}px`);
    }
  }

  const urlbarResizeObserver = new ResizeObserver(timed("address field", centerUrlbar));

  // A new item may be anything, so watch every one of them again
  function watchToolbarItems() {
    urlbarResizeObserver.disconnect();
    const tabbox = document.getElementById("tabbrowser-tabbox");
    if (tabbox) {
      urlbarResizeObserver.observe(tabbox);
    }
    urlbarResizeObserver.observe(navBar);
    for (const item of navBar.querySelectorAll("toolbarbutton, toolbaritem, toolbarspring")) {
      if (!urlbarContainer.contains(item) || item === urlbarContainer) {
        urlbarResizeObserver.observe(item);
      }
    }
  }

  const toolbarItemsObserver = new MutationObserver(timed("address field", watchToolbarItems));
  const onAfterCustomization = timed("address field", watchToolbarItems);

  // ---- Open address bar without its field ----
  // chrome.css opens the address bar in place, over the small field. In a
  // hidden sidebar or in fullscreen the field is off screen, so
  // [zc-field-hidden] puts the bar in the middle instead. Decided once,
  // as the bar opens (before it's drawn): a sidebar that slides away
  // later shouldn't move the bar while you type.
  const FIELD_HIDDEN = "zc-field-hidden";

  function markHiddenField() {
    let hidden = false;
    if (document.getElementById("urlbar").hasAttribute("breakout-extend")) {
      const box = urlbarContainer.getBoundingClientRect();
      const middle = box.left + box.width / 2;
      hidden = !box.width || middle < 0 || middle > window.innerWidth;
    }
    document.getElementById("urlbar").toggleAttribute(FIELD_HIDDEN, hidden);

    // Closed without edits: Firefox leaves the full address in the field,
    // so bring back the domain
    if (
      !gURLBar.hasAttribute("breakout-extend") &&
      !gURLBar.focused &&
      gURLBar.getAttribute("pageproxystate") === "valid" &&
      domainOnly()
    ) {
      refreshUrlbar();
    }
  }

  const openUrlbarObserver = new MutationObserver(timed("open address bar", markHiddenField));

  // ---- Library cross-fade ----
  // As the Library opens, Zen fades the sidebar out with an inline opacity
  // (1 to 0 during its spring) and back in as it closes, then clears it.
  // Mirror that onto the Library as --zc-library-fade so chrome.css can
  // fade the Library in over the page instead of sliding it. In compact
  // mode Zen slides the floating sidebar out instead, with an inline
  // translateX(calc(-100% * progress)), which the style may read back
  // simplified (translateX(-40%)); read the progress from it. The sidebar
  // is marked [zc-library-fading] ("slide" in compact mode, else "fade")
  // and takes its opacity from --zc-toolbox-fade, so both stay in step.
  //
  // Zen's spring follows the clock, and Zen builds the Library's contents
  // as the spring starts: on the first opening, and again once it has
  // unloaded them (30s after closing). That one slow frame outlasted the
  // whole fade, so the Library appeared at once. While opening, the fade
  // therefore moves by one frame's worth at most per frame drawn, and
  // catches up with Zen afterwards.
  const LIBRARY_FADE_MS = 90;
  const LIBRARY_FADE_MAX_STEP_MS = 17;
  let libraryElement = null;
  let libraryFadeShown = 0;
  let libraryFadeTime = 0;
  let libraryFadeFrame = 0;

  function libraryProgress() {
    const { opacity, transform } = gNavToolbox.style;
    let progress = null;
    if (opacity !== "") {
      progress = 1 - parseFloat(opacity);
    } else if (transform.startsWith("translateX(")) {
      const factor = /\*\s*([\d.e-]+)/.exec(transform);
      const percent = /([-\d.e]+)%/.exec(transform);
      if (factor) {
        progress = parseFloat(factor[1]);
      } else if (percent) {
        const side = root.getAttribute("zen-right-side") === "true" ? 1 : -1;
        progress = (side * parseFloat(percent[1])) / 100;
      }
    }
    // The spring swings a little past both ends
    return progress === null ? null : Math.min(1, Math.max(0, progress));
  }

  function syncLibraryFade() {
    if (!libraryElement?.isConnected) {
      libraryElement = document.querySelector("zen-library");
    }
    const library = libraryElement;
    if (!library) {
      return;
    }
    const target = libraryProgress();
    if (target === null) {
      cancelAnimationFrame(libraryFadeFrame);
      libraryFadeFrame = 0;
      libraryFadeShown = 0;
      library.style.removeProperty("--zc-library-fade");
      gNavToolbox.style.removeProperty("--zc-toolbox-fade");
      gNavToolbox.removeAttribute("zc-library-fading");
      return;
    }

    // Closing follows Zen directly; opening moves in stepLibraryFade only,
    // as writing the sidebar's style below calls this function again.
    libraryFadeShown = Math.min(target, libraryFadeShown);
    if (libraryFadeShown < target && !libraryFadeFrame) {
      libraryFadeTime = performance.now();
      libraryFadeFrame = requestAnimationFrame(stepLibraryFade);
    }

    library.style.setProperty("--zc-library-fade", String(libraryFadeShown));
    gNavToolbox.setAttribute("zc-library-fading", gNavToolbox.style.opacity === "" ? "slide" : "fade");
    const sidebarFade = String(1 - libraryFadeShown);
    if (gNavToolbox.style.getPropertyValue("--zc-toolbox-fade") !== sidebarFade) {
      gNavToolbox.style.setProperty("--zc-toolbox-fade", sidebarFade);
    }
  }

  const stepLibraryFade = timed("Library fade", () => {
    libraryFadeFrame = 0;
    // Real time, not the frame's: after a slow frame Firefox runs the
    // missed ones back to back, without drawing in between
    const elapsed = Math.min(performance.now() - libraryFadeTime, LIBRARY_FADE_MAX_STEP_MS);
    libraryFadeShown = Math.min(1, libraryFadeShown + elapsed / LIBRARY_FADE_MS);
    syncLibraryFade();
  });

  // ---- Library names and sites ----
  // The Library's section rail and filter button show only icons, so
  // their names (still there, hidden) appear as tooltips. A row's
  // tooltip has what its one line leaves out: the full title, the
  // address, the date. The script opens the tooltip itself: these are
  // HTML elements, which the window's own tooltips don't reliably cover.
  const LIBRARY_TOOLTIP_DELAY = 500;
  let libraryTooltip = null;
  let libraryTooltipItem = null;
  let libraryTooltipTimer = 0;

  function libraryTooltipText(item) {
    if (item.classList.contains("zen-library-row")) {
      const parts = item.querySelectorAll(
        ".zen-library-row-title, .zen-library-visit-url, .zen-library-visit-date, .zen-library-download-status, .zen-library-download-url, .zen-library-routing-line"
      );
      return Array.from(parts, part => part.textContent.trim().replace(/\s+/g, " "))
        .filter(Boolean)
        .join("\n");
    }
    return item.querySelector("label, span")?.textContent.trim();
  }

  function hideLibraryTooltip() {
    clearTimeout(libraryTooltipTimer);
    libraryTooltipItem = null;
    libraryTooltip?.hidePopup();
  }

  function onLibraryMouseOver(event) {
    // A row's buttons have tooltips of their own
    const onButton = event.target.closest?.(".zen-library-row-actions, .zen-library-tab-toggle");
    const item = !onButton && event.target.closest?.(
      ".zen-library-tab, .zen-library-section:not([data-section='space-routing']) .zen-library-filter-button, :is(zen-library-history-section, zen-library-downloads-section, zen-library-space-routing-section) .zen-library-row"
    );
    if (item && item === libraryTooltipItem) {
      return;
    }
    hideLibraryTooltip();
    if (!item) {
      return;
    }
    libraryTooltipItem = item;
    libraryTooltipTimer = setTimeout(timed("Library tooltip", () => {
      const label = item.isConnected && item.matches(":hover") && libraryTooltipText(item);
      if (!label) {
        return;
      }
      if (!libraryTooltip) {
        libraryTooltip = document.createXULElement("tooltip");
        libraryTooltip.id = "zc-library-tooltip";
        document.getElementById("mainPopupSet").append(libraryTooltip);
      }
      libraryTooltip.setAttribute("label", label);
      const inRail = item.classList.contains("zen-library-tab");
      libraryTooltip.openPopup(item, {
        position: inRail ? "end_before" : "after_start",
        x: inRail ? 6 : 0,
        y: 4,
      });
    }), LIBRARY_TOOLTIP_DELAY);
  }

  // A history row is one line, with room for the site but not the whole
  // address. chrome.css draws [zc-site] in the address's place, as Zen's
  // own text belongs to its template and would break if it was changed.
  function showLibrarySites() {
    for (const url of document.querySelectorAll("zen-library .zen-library-visit-url")) {
      const site = url.textContent.trim().split("/")[0];
      if (site && url.getAttribute("zc-site") !== site) {
        url.setAttribute("zc-site", site);
      }
    }
  }

  const librarySitesObserver = new MutationObserver(timed("Library sites", showLibrarySites));

  const libraryFadeObserver = new MutationObserver(timed("Library fade", syncLibraryFade));

  // ---- No address bar focus at startup ----
  // The startup page is treated like a new tab, so Firefox puts the
  // cursor in the address bar, and in compact mode a hidden toolbar
  // stays shown while it has focus. In the first window, give the focus
  // back to the page during the first moments, unless you have already
  // clicked or typed (Ctrl+L or a click on the bar still work).
  const STARTUP_FOCUS_WINDOW_MS = 3000;

  function releaseStartupFocus() {
    const windows = Services.wm.getEnumerator("navigator:browser");
    windows.getNext();
    if (windows.hasMoreElements()) {
      return; // not the first window
    }

    let userActed = false;
    const onUserInput = () => {
      userActed = true;
    };
    const release = () =>
      setTimeout(() => {
        if (!userActed && gURLBar.focused) {
          gBrowser.selectedBrowser.focus();
        }
      }, 0);

    window.addEventListener("mousedown", onUserInput, { capture: true });
    window.addEventListener("keydown", onUserInput, { capture: true });
    gURLBar.inputField.addEventListener("focus", release);
    release();

    setTimeout(() => {
      window.removeEventListener("mousedown", onUserInput, { capture: true });
      window.removeEventListener("keydown", onUserInput, { capture: true });
      gURLBar.inputField.removeEventListener("focus", release);
    }, STARTUP_FOCUS_WINDOW_MS);
  }

  // ---- Customize Toolbar: items Zen hides with CSS ----
  // While an item is dragged, Firefox shifts the palette items with
  // transforms measured from each one's box, skipping only [hidden] ones.
  // Zen hides some (Firefox View) with display: none instead, which
  // measures as the window's corner, so the item before it was shifted
  // there for the whole drag. Mark those wrappers hidden before each drag.
  function hideUndisplayedPaletteItems() {
    const palette = document.getElementById("customization-palette");
    if (!palette) {
      return;
    }
    for (const item of palette.children) {
      if (!item.hidden && getComputedStyle(item).display == "none") {
        item.hidden = true;
      }
    }
  }

  const onCustomizeDragStart = timed("Customize Toolbar", () => {
    if (root.hasAttribute("customizing")) {
      hideUndisplayedPaletteItems();
    }
  });

  // Items from Zen's hidden tab strip show up wrapped twice in the
  // palette (chrome.css now hides them). Dragging one into a toolbar
  // saved its inner wrapper ("wrapper-...") as a toolbar item: an
  // invisible node that makes Firefox refuse every later drop there.
  // No real item id starts with "wrapper-", so drop those from the
  // saved layout. Firefox only removes items marked removable.
  function removeStrayWrappers() {
    for (const area of CustomizableUI.areas) {
      for (const id of CustomizableUI.getWidgetIdsInArea(area)) {
        if (!id.startsWith("wrapper-")) {
          continue;
        }
        const node = document.getElementById(id);
        node?.setAttribute("removable", "true");
        CustomizableUI.removeWidgetFromArea(id);
        node?.remove();
      }
    }
  }

  // ---- Closing tabs in the collapsed sidebar ----
  // chrome.css shows a tab's close mark over its icon while hovered, in
  // the middle of the tab, but Firefox won't start a drag on the close
  // button. With [zc-collapsed-tab-close] the mark lets the mouse through,
  // so the whole tab drags, and a plain click on it closes the tab here.
  // A click doesn't follow a drag. The press on the mark is kept from the
  // tab so it doesn't select the tab first, as Firefox's own close button
  // does.
  const COLLAPSED_TAB =
    ':root:not([zen-private-window="true"]) #navigator-toolbox:not([zen-sidebar-expanded="true"]) .tabbrowser-tab:not([pinned], [zen-essential])';

  function closeMarkTab(event) {
    if (event.button != 0 || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) {
      return null;
    }
    const tab = event.target.closest?.(".tabbrowser-tab");
    if (!tab?.matches(COLLAPSED_TAB)) {
      return null;
    }
    const mark = tab.querySelector(".tab-close-button")?.getBoundingClientRect();
    if (
      !mark ||
      event.clientX < mark.left ||
      event.clientX > mark.right ||
      event.clientY < mark.top ||
      event.clientY > mark.bottom
    ) {
      return null;
    }
    return tab;
  }

  const onCloseMarkMouseDown = timed("collapsed tabs", event => {
    if (closeMarkTab(event)) {
      event.stopPropagation();
    }
  });

  const onCloseMarkClick = timed("collapsed tabs", event => {
    const tab = closeMarkTab(event);
    if (tab) {
      event.stopPropagation();
      event.preventDefault();
      gBrowser.removeTab(tab, { animate: true, triggeringEvent: event });
    }
  });

  // ---- Menu separators ----
  // Firefox and Zen hide menu items that don't fit the click (the tab
  // items when a toolbar is right-clicked), which can leave two
  // separators in a row, or one at either end. Their handlers run on the
  // popup itself, before this one; mark the leftovers for chrome.css.
  // Reading an item's style is slow before the menu shows (the page's
  // menu has some 90 items), so this reads only what decides: one shown
  // item is enough for a group.
  function tidySeparators(popup) {
    const shown = item => getComputedStyle(item).display != "none";
    let separator = null;
    let groupShown = false;
    for (const item of popup.children) {
      if (item.localName != "menuseparator") {
        groupShown ||= !item.hidden && shown(item);
        continue;
      }
      item.removeAttribute("zc-redundant");
      if (item.hidden) {
        continue;
      }
      if (!groupShown) {
        item.setAttribute("zc-redundant", "true");
      } else if (shown(item)) {
        separator = item;
        groupShown = false;
      }
    }
    if (!groupShown) {
      separator?.setAttribute("zc-redundant", "true");
    }
  }

  const onPopupShowing = timed("menu separators", event => {
    if (event.target.localName == "menupopup") {
      tidySeparators(event.target);
    }
  });

  // ---- Where menus and panels grow from ----
  // chrome.css grows them from --zc-grow-x/y, a point in the popup: the
  // button or item they belong to, or the pointer for a right-click. The
  // nearest point of the popup, so one that opened upwards or to the left
  // grows that way too. Its place is only known once it's on screen,
  // when the animation has just begun and is still nearly invisible.
  let pointer = null;

  const onPointerDown = event => {
    pointer = { x: event.screenX, y: event.screenY };
  };

  const isPopup = element => element.localName == "menupopup" || element.localName == "panel";

  // The frame inside the popup, which is what moves. Everything is set on
  // it: on the popup, every item in it inherited the change and was
  // styled again on each opening.
  const growFrame = popup =>
    popup.shadowRoot?.querySelector('.menupopup-arrowscrollbox, slot[part="content"]');

  // A closed popup keeps its finished animation; another name restarts it
  const onPopupOpening = timed("menu animation", event => {
    if (isPopup(event.target)) {
      growFrame(event.target)?.toggleAttribute("zc-grow-again");
    }
  });

  function placeGrowth(popup) {
    const frame = growFrame(popup);
    if (!frame) {
      return;
    }
    const box = popup.getOuterScreenRect();
    const anchor = popup.parentNode?.localName == "menu" ? popup.parentNode : popup.anchorNode;
    let from = pointer;
    if (anchor?.isConnected) {
      const rect = anchor.getBoundingClientRect();
      from = { x: anchor.screenX + rect.width / 2, y: anchor.screenY + rect.height / 2 };
    }
    if (!from || !box.width || !box.height) {
      frame.style.removeProperty("--zc-grow-x");
      frame.style.removeProperty("--zc-grow-y");
      return;
    }
    const percent = (at, start, size) => `${Math.round(Math.min(Math.max((at - start) / size, 0), 1) * 100)}%`;
    frame.style.setProperty("--zc-grow-x", percent(from.x, box.left, box.width));
    frame.style.setProperty("--zc-grow-y", percent(from.y, box.top, box.height));
  }

  // On Wayland the desktop places the popup, and its answer can come a
  // frame later, so look twice.
  const onPopupShown = timed("menu animation", event => {
    const popup = event.target;
    if (isPopup(popup)) {
      placeGrowth(popup);
      requestAnimationFrame(timed("menu animation", () => placeGrowth(popup)));
    }
  });

  // ---- Icon row above the tabs ----
  // A toolbar of its own, so Customize Toolbar can change it: New Tab,
  // Reopen Closed Tab and Compact Mode to start with. A toolbar button
  // exists once per window, so all spaces share one row. It floats over an
  // empty box that each space keeps for it (.zc-space-actions), placed by
  // chrome.css, and this script gives those boxes the row's height.
  // If Firefox or Zen ever refuses the toolbar, each space gets its own
  // three fixed buttons in that box instead (Search in place of Reopen in
  // the sidebar-only layout, where the address bar isn't always in view).
  // The buttons only name Zen's commands, so Zen decides what they do.
  // Their ids are saved in people's toolbar layouts: don't rename them.
  const ACTIONS_AREA = "zc-actions";
  const SPACE_ACTIONS = [
    ["new-tab", "cmd_newNavigatorTab", "tabs-toolbar-new-tab", "New Tab"],
    ["search", "Browser:OpenLocation", null, "Search"],
    ["reopen", "History:UndoCloseTab", "toolbar-context-menu-reopen-closed-tabs", "Reopen Closed Tab"],
    ["compact", "cmd_zenCompactModeToggle", "zen-toggle-compact-mode-button", "Compact Mode"],
  ];
  let spaceActionLabels = SPACE_ACTIONS.map(action => action[3]);
  let actionsBar = null;

  function setUpAction(button, i) {
    button.setAttribute("zc-action", SPACE_ACTIONS[i][0]);
    button.setAttribute("command", SPACE_ACTIONS[i][1]);
    labelAction(button, i);
  }

  function labelAction(button, i) {
    for (const name of ["label", "tooltiptext", "aria-label"]) {
      button.setAttribute(name, spaceActionLabels[i]);
    }
  }

  function labelSpaceActions() {
    SPACE_ACTIONS.forEach(([name], i) => {
      const button = actionsBar && CustomizableUI.getWidget(`zc-${name}`)?.forWindow(window)?.node;
      if (button) {
        labelAction(button, i);
      }
      document
        .querySelectorAll(`.zc-space-actions > [zc-action="${name}"]`)
        .forEach(fixed => labelAction(fixed, i));
    });
  }

  // The buttons and the area are shared by all windows: the first one adds
  // them, and they stay when it closes
  function addActionsBar() {
    const titlebar = document.getElementById("titlebar");
    if (!titlebar || document.getElementById(ACTIONS_AREA)) {
      return;
    }
    let bar = null;
    try {
      SPACE_ACTIONS.forEach(([name], i) => {
        const id = `zc-${name}`;
        if (CustomizableUI.getWidget(id)?.provider !== CustomizableUI.PROVIDER_API) {
          CustomizableUI.createWidget({
            id,
            label: spaceActionLabels[i],
            localized: false,
            onCreated: button => setUpAction(button, i),
          });
        }
      });
      if (!CustomizableUI.areas.includes(ACTIONS_AREA)) {
        CustomizableUI.registerArea(ACTIONS_AREA, {
          type: CustomizableUI.TYPE_TOOLBAR,
          defaultPlacements: ["zc-new-tab", "zc-reopen", "zc-compact"],
          defaultCollapsed: null,
        });
      }
      titlebar.append(
        window.MozXULElement.parseXULToFragment(`
          <toolbar id="${ACTIONS_AREA}" class="browser-toolbar customization-target" mode="icons"
            customizable="true" skipintoolbarset="true" context="toolbar-context-menu"
            customizationtarget="${ACTIONS_AREA}-target">
            <hbox id="${ACTIONS_AREA}-target" class="customization-target" flex="1"/>
          </toolbar>
        `)
      );
      bar = document.getElementById(ACTIONS_AREA);
      CustomizableUI.registerToolbarNode(bar);
    } catch (e) {
      console.error("Another Zen Card: couldn't add the customizable buttons, using fixed ones", e);
      bar?.remove();
      return;
    }
    actionsBar = bar;
    gNavToolbox.setAttribute("zc-actions-bar", "true");
    // Collapsed, the space's name isn't there to open the space's menu, so
    // a right-click here does. Capturing, so it's set before the menu opens.
    bar.addEventListener(
      "contextmenu",
      () => {
        const collapsed = gNavToolbox.getAttribute("zen-sidebar-expanded") !== "true";
        bar.setAttribute(
          "context",
          collapsed && !root.hasAttribute("customizing") ? "zenWorkspaceMoreActions" : "toolbar-context-menu"
        );
      },
      true
    );
    actionsBarObserver.observe(bar, { box: "border-box" });
  }

  const actionsBarObserver = new ResizeObserver(
    timed("icon row", () => {
      // In Customize Toolbar the row is a drop area with a size of its own
      if (!root.hasAttribute("customizing")) {
        gNavToolbox.style.setProperty("--zc-actions-height", `${actionsBar.getBoundingClientRect().height}px`);
      }
    })
  );

  function addSpaceActions() {
    for (const space of document.querySelectorAll("#tabbrowser-arrowscrollbox > zen-workspace")) {
      // Zen fills a new space in when it connects it
      if (space.hasAttribute("zc-actions") || !space.indicator) {
        continue;
      }
      const row = document.createXULElement("hbox");
      row.className = "zc-space-actions";
      if (!actionsBar) {
        // The space's own menu: collapsed, its name isn't there to open it
        row.setAttribute("context", "zenWorkspaceMoreActions");
        SPACE_ACTIONS.forEach((action, i) => {
          const button = document.createXULElement("toolbarbutton");
          setUpAction(button, i);
          row.append(button);
        });
      }
      space.indicator.before(row);
      space.setAttribute("zc-actions", "true");
    }
  }

  // The names in the browser's language, from Firefox's and Zen's own menus
  async function translateSpaceActions() {
    try {
      // Firefox only loads this file when the menu first opens
      MozXULElement.insertFTLIfNeeded("browser/toolbarContextMenu.ftl");
      const messages = await document.l10n.formatMessages(
        SPACE_ACTIONS.map(action => ({ id: action[2] ?? "appmenuitem-history", args: { tabCount: 1 } }))
      );
      spaceActionLabels = SPACE_ACTIONS.map(
        ([, , id, fallback], i) => (id && messages[i]?.attributes?.find(a => a.name === "label")?.value) || fallback
      );
      labelSpaceActions();
    } catch {}
  }

  const spacesObserver = new MutationObserver(timed("icon row", addSpaceActions));

  // ---- Window buttons in the sidebar ----
  // With a top toolbar Zen keeps the window buttons at its right end,
  // whether the sidebar is open or closed, and they stay there. The
  // sidebar-only layout has no toolbar: Zen puts them in a strip above
  // the page. Move them to the start of the sidebar's top row instead,
  // and mark :root so chrome.css can close the emptied strip. Zen puts
  // them back whenever it rebuilds the layout, so watch for that. Only
  // for a left sidebar with the buttons on the right (Windows), outside
  // compact mode; private windows keep Zen's layout, and so does the
  // little window, whose sidebar is hidden.
  let windowButtonsHome = null;

  const controlsInSidebar = () =>
    (root.getAttribute("zen-single-toolbar") === "true" || root.getAttribute("zc-customize-layout") === "single") &&
    root.getAttribute("zen-compact-mode") !== "true" &&
    root.getAttribute("zen-right-side") !== "true" &&
    root.getAttribute("zen-window-buttons-reversed") !== "true" &&
    root.getAttribute("zen-private-window") !== "true" &&
    !root.hasAttribute("zen-little-window");

  function placeWindowButtons() {
    const buttons = window.gZenVerticalTabsManager?.actualWindowButtons;
    const topButtons = document.getElementById("zen-sidebar-top-buttons");
    const navBar = document.getElementById("nav-bar");
    if (!buttons || !topButtons || !navBar) {
      return;
    }
    // In Customize Toolbar, the sidebar-only layout's toolbar is in the
    // sidebar (see below) and the dots lead it
    const customizeSingle = root.getAttribute("zc-customize-layout") === "single";
    const placed =
      buttons.parentElement === topButtons ||
      (customizeSingle && buttons.parentElement === navBar);
    if (controlsInSidebar()) {
      const home = customizeSingle ? navBar : topButtons;
      if (buttons.parentElement !== home || home.firstElementChild !== buttons) {
        if (!placed) {
          windowButtonsHome = buttons.parentElement;
        }
        home.prepend(buttons);
      }
      root.setAttribute("zc-window-controls", "row");
      root.toggleAttribute("zc-window-dots-in-sidebar", root.getAttribute("zen-single-toolbar") === "true");
    } else {
      if (placed && windowButtonsHome) {
        windowButtonsHome.append(buttons);
      }
      root.removeAttribute("zc-window-controls");
      root.removeAttribute("zc-window-dots-in-sidebar");
    }
  }

  // The sidebar's top row holds only the window buttons: refuse drops
  // there in Customize Toolbar. This runs before Customize mode's own
  // handlers, which then never accept the drop.
  const onCustomizeDragOver = timed("Customize Toolbar", event => {
    if (root.hasAttribute("customizing") && event.target.closest?.("#zen-sidebar-top-buttons")) {
      event.stopPropagation();
    }
  });

  const windowButtonsObserver = new MutationObserver(timed("window buttons", placeWindowButtons));

  // ---- Opening and closing the sidebar ----
  // Turning compact mode on or off, Zen pushes the sidebar and the page
  // sideways through their margins, which resizes the page every frame,
  // and the last pixels jump. Instead the sidebar fades almost in place
  // while the page and the toolbar's items glide to their new spots.
  // During the glide the page already (or still) has its full width: a
  // transform keeps its middle in line and a clip draws its edges, so it
  // resizes once. The sidebar keeps its docked look and place throughout;
  // [zc-gliding] in chrome.css lets the page run under it. When both the sidebar and
  // the toolbar hide, or when Zen itself wouldn't animate, its own code
  // runs.
  const GLIDE = { duration: 220, easing: "cubic-bezier(0.2, 0, 0, 1)" };
  const SIDEBAR_FADE_OUT = { duration: 150, easing: "ease-out" };
  const SIDEBAR_FADE_IN = { duration: 150, delay: 70, easing: "ease-out" };
  const SIDEBAR_FADE_SHIFT = 8;
  let originalAnimateCompactMode = null;

  function canGlide(manager) {
    return (
      Services.prefs.getBoolPref("zen.view.compact.animate-sidebar", true) &&
      !Services.prefs.getBoolPref("mod.zencard.noanimations", false) &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
      manager.canHideSidebar &&
      !manager.canHideToolbar &&
      !manager._preventAnimateCollapse &&
      typeof manager._wasInCompactMode === "undefined" &&
      root.getAttribute("zen-private-window") !== "true" &&
      !root.hasAttribute("zen-little-window") &&
      !root.hasAttribute("customizing") &&
      !root.hasAttribute("inDOMFullscreen") &&
      !manager.isSidebarPotentiallyOpen()
    );
  }

  function glideItems(buttonsInToolbar) {
    // In the sidebar-only layout the toolbar fades with the sidebar
    if (!navBar || gNavToolbox.contains(navBar)) {
      return [];
    }
    const target = document.getElementById("nav-bar-customization-target");
    return [...navBar.children, ...(target?.children ?? [])].filter(
      item =>
        item !== target &&
        item.id !== "zen-sidebar-top-buttons" &&
        (buttonsInToolbar || item !== window.gZenVerticalTabsManager?.actualWindowButtons)
    );
  }

  function setCompact(compact) {
    document.getElementById("zen-main-app-wrapper").setAttribute("zen-compact-mode", compact);
    root.setAttribute("zen-compact-mode", compact);
    placeWindowButtons();
  }

  // Where everything is in the current layout. Each layout measured is a
  // full one for the window (some 10 ms with many tabs), so the field's
  // centering is worked out here instead of applied and measured again.
  function measureGlide(items) {
    const rect = element => {
      const { left, width } = element.getBoundingClientRect();
      return { left, width, middle: left + width / 2 };
    };
    const measured = {
      page: rect(document.getElementById("tabbrowser-tabpanels")),
      sidebar: rect(gNavToolbox),
      items: new Map(items.map(item => [item, rect(item)])),
    };
    const field = measured.items.get(urlbarContainer);
    const offset = field?.width ? measureUrlbarShift() : null;
    if (offset) {
      field.left += offset.shift - offset.applied;
      field.middle += offset.shift - offset.applied;
      measured.shift = offset.shift;
    }
    return measured;
  }

  const buttonsStayInToolbar = manager =>
    // Only macOS-style buttons, on the left, are in a docked sidebar
    manager.sidebarIsOnRight || root.getAttribute("zen-window-buttons-reversed") !== "true";

  // The layout the glide leaves, taken before Zen changes anything: it's
  // on screen, so measuring it costs nothing.
  let glideStart = null;

  // Switching the window between docked and compact restyles all of it
  // (some 20 ms), and measuring both ends took two switches before
  // anything moved. The two layouts are the same as last time unless the
  // window, the sidebar or the toolbar's items changed size, so the last
  // pair is kept: { docked, away, gap }, with what each looked like.
  let glideLayouts = null;

  const glideKey = layout =>
    JSON.stringify([
      window.innerWidth,
      gNavToolbox.style.width,
      root.getAttribute("zen-sidebar-expanded"),
      root.getAttribute("zen-right-side"),
      layout.page,
      layout.shift,
      ...[...layout.items].flatMap(([item, { left, width }]) => [item.id, Math.round(left), Math.round(width)]),
    ]);

  // Closing gives the page its full width first, and Firefox shows no new
  // frame until the page has drawn itself at that size: on a real page
  // that swallowed half of the glide. A snapshot of one pixel comes back
  // once the page has its new layout; a page that is still loading
  // mustn't be asked for one (it would show unstyled), and a very slow
  // one isn't waited for.
  const PAGE_DRAWN_LIMIT = 300;

  async function pageDrawn() {
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
    const browser = gBrowser.selectedBrowser;
    await frame();
    await frame();
    if (!browser.webProgress?.isLoadingDocument) {
      const snapshot = browser.browsingContext?.currentWindowGlobal?.drawSnapshot(new DOMRect(0, 0, 1, 1), 1, "transparent");
      await Promise.race([
        Promise.resolve(snapshot).then(image => image?.close(), () => {}),
        new Promise(resolve => setTimeout(resolve, PAGE_DRAWN_LIMIT)),
      ]);
    }
    await frame();
  }

  async function glideSidebar(manager, closing) {
    const page = document.getElementById("tabbrowser-tabpanels");
    const sidebar = gNavToolbox;
    const buttonsInToolbar = buttonsStayInToolbar(manager);
    const items = glideItems(buttonsInToolbar);
    const onRight = manager.sidebarIsOnRight;
    const animations = [];
    const titlebar = document.getElementById("titlebar");
    const topButtons = document.getElementById("zen-sidebar-top-buttons");
    const topButtonsNext =
      topButtons.parentElement === navBar && sidebar.getAttribute("zen-sidebar-expanded") === "true"
        ? topButtons.nextSibling
        : undefined;

    for (const property of ["margin-left", "margin-right", "transform"]) {
      sidebar.style.removeProperty(property);
    }
    sidebar.style.transition = "none";
    if (closing) {
      manager._setElementExpandAttribute(sidebar, false);
    }

    try {
      // Both ends, then the layout to glide in: docked, with the sidebar
      // taking no room. Zen's button group is in the toolbar in compact
      // mode and in the expanded sidebar otherwise, and Zen has only
      // arranged one of the two yet.
      const dockLayout = () => {
        if (topButtonsNext !== undefined) {
          titlebar.parentNode.moveBefore(topButtons, titlebar);
        }
        setCompact(false);
      };
      const start = glideStart;
      glideStart = null;
      const known =
        start && glideKey(start) === (closing ? glideLayouts?.dockedKey : glideLayouts?.awayKey) ? glideLayouts : null;
      let { docked, away, gap } = known ?? {};
      if (known) {
        dockLayout();
      } else {
        if (!closing && start) {
          away = start;
        } else {
          away = measureGlide(items);
        }
        dockLayout();
        docked = closing && start ? start : measureGlide(items);
        gap = parseFloat(getComputedStyle(sidebar)[onRight ? "marginLeft" : "marginRight"]) || 0;
        glideLayouts = { docked, away, gap, dockedKey: glideKey(docked), awayKey: glideKey(away) };
      }
      const room = away.page.width - docked.page.width;
      // Zen's styles hold back the compact layout while this is set, so
      // only after measuring it
      root.setAttribute("zen-compact-animating", "true");
      sidebar.style.setProperty("--zc-glide-margin", `${gap - room}px`);
      sidebar.setAttribute("zc-gliding", onRight ? "right" : "left");
      gliding = true;
      const now = measureGlide(items);
      // What's not in one of the layouts stays where it is
      const missing = { left: 0, width: 0, middle: 0 };
      const at = (layout, item) => layout.items.get(item) ?? missing;
      if (now.shift !== undefined) {
        urlbarContainer.style.setProperty(URLBAR_SHIFT, `${now.shift}px`);
      }

      const play = (element, dockedFrame, awayFrame, timing) => {
        const frames = closing ? [dockedFrame, awayFrame] : [awayFrame, dockedFrame];
        animations.push(element.animate(frames, { ...timing, fill: "both" }));
      };
      const shift = x => `translateX(${x}px)`;

      const edge = Math.max(0, room / 2);
      play(
        page,
        { transform: shift(docked.page.middle - now.page.middle), clipPath: `inset(0 ${edge}px round var(--zc-card-radius))` },
        { transform: shift(away.page.middle - now.page.middle), clipPath: "inset(0 0px round var(--zc-card-radius))" },
        GLIDE
      );
      for (const item of items) {
        if (at(now, item).width) {
          const from = layout => ({
            transform: shift(at(layout, item).width ? at(layout, item).middle - at(now, item).middle : 0),
          });
          play(item, from(docked), from(away), GLIDE);
        }
      }
      // The field's width follows the page's; chrome.css reads the variable
      const dockedField = at(docked, urlbarContainer).width;
      const awayField = at(away, urlbarContainer).width;
      if (dockedField && awayField) {
        play(
          urlbarContainer,
          { "--zc-glide-field": `${dockedField}px` },
          { "--zc-glide-field": `${awayField}px` },
          GLIDE
        );
        navBar.setAttribute("zc-gliding", "true");
      }
      const inPlace = docked.sidebar.left - now.sidebar.left;
      play(
        sidebar,
        { transform: shift(inPlace), opacity: 1 },
        { transform: shift(inPlace + (onRight ? SIDEBAR_FADE_SHIFT : -SIDEBAR_FADE_SHIFT)), opacity: 0 },
        closing ? SIDEBAR_FADE_OUT : SIDEBAR_FADE_IN
      );
      if (closing) {
        animations.forEach(animation => animation.pause());
        await pageDrawn();
        animations.forEach(animation => animation.play());
      }
      await Promise.all(animations.map(animation => animation.finished));
    } catch (e) {
      console.error("Another Zen Card: the sidebar's animation stopped", e);
    }

    // The end state in one go: Zen's code sets the same attributes again
    gliding = false;
    navBar?.removeAttribute("zc-gliding");
    sidebar.removeAttribute("zc-gliding");
    sidebar.style.removeProperty("--zc-glide-margin");
    if (closing && topButtonsNext !== undefined) {
      navBar.moveBefore(topButtons, topButtonsNext);
    }
    setCompact(closing);
    if (urlbarContainer && navBar) {
      centerUrlbar();
    }
    animations.forEach(animation => animation.cancel());
    root.removeAttribute("zen-compact-animating");
    // Let the sidebar land hidden before its transitions come back
    getComputedStyle(sidebar).translate;
    getComputedStyle(titlebar).opacity;
    requestAnimationFrame(() => requestAnimationFrame(() => sidebar.style.removeProperty("transition")));
    // What moved from the sidebar to the toolbar fades in there
    if (closing) {
      const moved = [topButtonsNext !== undefined && topButtons, !buttonsInToolbar && window.gZenVerticalTabsManager?.actualWindowButtons];
      for (const element of moved) {
        if (element && element.parentElement === navBar) {
          element.animate({ opacity: [0, 1] }, SIDEBAR_FADE_OUT);
        }
      }
    }
    setTimeout(() => {
      delete manager._ignoreNextHover;
    });
  }

  function replaceSidebarAnimation() {
    const manager = window.gZenCompactModeManager;
    if (typeof manager?.animateCompactMode !== "function") {
      return;
    }
    if (typeof manager._updateEvent === "function") {
      const originalUpdate = manager._updateEvent;
      manager._updateEvent = function (...args) {
        glideStart = canGlide(this) ? measureGlide(glideItems(buttonsStayInToolbar(this))) : null;
        return originalUpdate.apply(this, args);
      };
    }
    originalAnimateCompactMode = manager.animateCompactMode;
    manager.animateCompactMode = timed("sidebar", function (closing) {
      if (canGlide(this)) {
        return glideSidebar(this, closing);
      }
      glideStart = null;
      return originalAnimateCompactMode.call(this, closing);
    });
  }

  // ---- Customize Toolbar in the current layout ----
  // Zen shows Customize Toolbar with the expanded sidebar and a top
  // toolbar whatever the layout. In the sidebar-only layout, move the top
  // toolbar into the sidebar under its top row, where Zen shows its
  // buttons ([zc-customize-layout="single"]; chrome.css wraps the address
  // bar onto its own line). It's still the same toolbar, so drops there
  // land where they'll show. With the sidebar collapsed, undo Zen's
  // forced expansion. Both are put back before Zen rebuilds the layout.
  let navBarHome = null;

  const onCustomizationReady = timed("Customize Toolbar", () => {
    const navBar = document.getElementById("nav-bar");
    const topButtons = document.getElementById("zen-sidebar-top-buttons");
    if (!navBar || !topButtons || root.getAttribute("zen-private-window") === "true") {
      return;
    }
    const vertical = Services.prefs.getBoolPref("zen.tabs.vertical", true);
    const expanded = Services.prefs.getBoolPref("zen.view.sidebar-expanded", true);
    if (!vertical) {
      return;
    }
    if (!expanded) {
      gNavToolbox.removeAttribute("zen-sidebar-expanded");
      root.removeAttribute("zen-sidebar-expanded");
      return;
    }
    if (!Services.prefs.getBoolPref("zen.view.use-single-toolbar", true) || root.hasAttribute("popup-window")) {
      return;
    }
    navBarHome = { parent: navBar.parentNode, next: navBar.nextSibling };
    topButtons.parentNode.moveBefore(navBar, topButtons.nextSibling);
    root.setAttribute("zc-customize-layout", "single");
    placeWindowButtons();
    // The address bar's line starts under the dots, not under the first button
    window.requestAnimationFrame(() => {
      const target = CustomizableUI.getCustomizationTarget(navBar);
      if (!target) {
        return;
      }
      const contentLeft = element => {
        const style = window.getComputedStyle(element);
        return (
          element.getBoundingClientRect().left +
          parseFloat(style.borderInlineStartWidth) +
          parseFloat(style.paddingInlineStart)
        );
      };
      navBar.style.setProperty("--zc-customize-indent", `${contentLeft(target) - contentLeft(navBar)}px`);
    });
  });

  const onCustomizationEnding = timed("Customize Toolbar", () => {
    if (!navBarHome) {
      return;
    }
    const navBar = document.getElementById("nav-bar");
    const { parent, next } = navBarHome;
    navBarHome = null;
    parent.moveBefore(navBar, next?.parentNode === parent ? next : null);
    navBar.style.removeProperty("--zc-customize-indent");
    root.removeAttribute("zc-customize-layout");
    placeWindowButtons();
  });

  // ---- Extension popups ----
  // With Zen's zen.theme.hide-unified-extensions-button off, extensions
  // get their own toolbar button, but Zen still anchors extension popups
  // to its site button in the address bar, so they open in the middle of
  // the toolbar. Zen sets that anchor on CustomizableUI's extensions area
  // (and on the nav bar, for extensions that overflow the toolbar);
  // registering the area again with the Extensions button updates it.
  function anchorExtensionPopups() {
    if (
      Services.prefs.getBoolPref("zen.theme.hide-unified-extensions-button", true) ||
      !document.getElementById("unified-extensions-button")
    ) {
      return;
    }
    try {
      CustomizableUI.registerArea(CustomizableUI.AREA_ADDONS, {
        type: CustomizableUI.TYPE_PANEL,
        anchor: "unified-extensions-button",
      });
    } catch (e) {
      console.error("Another Zen Card: couldn't re-anchor extension popups", e);
    }
    document
      .getElementById("nav-bar")
      ?.setAttribute("addon-webext-overflowbutton", "unified-extensions-button");
  }

  // ---- Settings dialogs and prompts ----
  // Sine only loads content.css into content pages. The dialogs opened
  // from settings and the browser's prompts are chrome:// pages in
  // their own frames, so register the installed content.css for every
  // document once; its @-moz-document rule limits it to the settings
  // pages and these dialogs. It stays registered until Zen restarts.
  const MOD_ID = "2bf83ae5-3622-4522-9174-fe2d6825a333";

  function registerDialogStyles() {
    try {
      const file = Services.dirsvc.get("UChrm", Ci.nsIFile);
      file.append("sine-mods");
      file.append(MOD_ID);
      file.append("content.css");
      if (!file.exists()) {
        return;
      }
      const sss = Cc["@mozilla.org/content/style-sheet-service;1"].getService(
        Ci.nsIStyleSheetService
      );
      const uri = Services.io.newFileURI(file);
      if (!sss.sheetRegistered(uri, sss.USER_SHEET)) {
        sss.loadAndRegisterSheet(uri, sss.USER_SHEET);
      }
    } catch (e) {
      console.error("Another Zen Card: couldn't style the settings dialogs", e);
    }
  }

  // ---- Settings in a tab ----
  // Since Zen 1.25 the Settings button, menu item and shortcut open Zen's
  // own settings window, with no setting to turn that off. They all call
  // openPreferences() without naming a section; with the checkbox on, open
  // Firefox's settings page for those calls instead, or go to its tab as
  // it is when there is one. Links to a section already use that page, and
  // its "Zen Settings" button still opens the window.
  const PREF_SETTINGS_TAB = "mod.zencard.settingstab";
  let originalOpenPreferences = null;

  function openSettings(paneID, extraArgs) {
    if (paneID || extraArgs?.urlParams || !Services.prefs.getBoolPref(PREF_SETTINGS_TAB, false)) {
      return originalOpenPreferences.call(window, paneID, extraArgs);
    }
    // A new object each time: switchToTabHavingURI removes options from it
    const open = (url, openNew) =>
      switchToTabHavingURI(url, openNew, {
        ignoreFragment: "whenComparing",
        ignoreQueryString: true,
        triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal(),
      });
    if (!open("about:settings", false)) {
      open("about:preferences#general", true);
    }
    return Promise.resolve();
  }

  function init() {
    releaseStartupFocus();
    anchorExtensionPopups();
    registerDialogStyles();

    windowButtonsObserver.observe(root, {
      attributes: true,
      attributeFilter: [
        "zen-single-toolbar",
        "zen-compact-mode",
        "zen-right-side",
        "zen-sidebar-expanded",
        "zen-window-buttons-reversed",
      ],
    });
    // Where Zen puts the buttons back, and where they go
    for (const id of ["zen-appcontent-navbar-container", "nav-bar", "zen-sidebar-top-buttons"]) {
      const element = document.getElementById(id);
      if (element) {
        windowButtonsObserver.observe(element, { childList: true });
      }
    }
    placeWindowButtons();

    if (root.getAttribute("zen-private-window") !== "true") {
      const spaces = document.getElementById("tabbrowser-arrowscrollbox");
      if (spaces) {
        spacesObserver.observe(spaces, { childList: true });
        addActionsBar();
        addSpaceActions();
        translateSpaceActions();
      }
    }

    libraryFadeObserver.observe(gNavToolbox, { attributes: true, attributeFilter: ["style"] });
    root.setAttribute("zc-library-fade", "true");
    const library = document.querySelector("zen-library");
    if (library) {
      library.addEventListener("mouseover", onLibraryMouseOver);
      for (const type of ["mouseleave", "mousedown", "wheel"]) {
        library.addEventListener(type, hideLibraryTooltip, { passive: true });
      }
      librarySitesObserver.observe(library, { childList: true, characterData: true, subtree: true });
    }

    // Capturing, so it runs before Customize mode's own dragstart handler
    window.addEventListener("dragstart", onCustomizeDragStart, true);
    for (const type of ["dragenter", "dragover", "drop"]) {
      window.addEventListener(type, onCustomizeDragOver, true);
    }
    window.addEventListener("popupshowing", onPopupShowing);
    window.addEventListener("popupshowing", onPopupOpening);
    window.addEventListener("popupshown", onPopupShown);
    window.addEventListener("mousedown", onPointerDown, true);
    window.addEventListener("customizationready", onCustomizationReady);
    window.addEventListener("customizationending", onCustomizationEnding);
    gBrowser.tabContainer.addEventListener("mousedown", onCloseMarkMouseDown, true);
    gBrowser.tabContainer.addEventListener("click", onCloseMarkClick, true);
    root.setAttribute("zc-collapsed-tab-close", "true");
    try {
      removeStrayWrappers();
    } catch (e) {
      console.error("Another Zen Card: couldn't clean up the toolbar layout", e);
    }

    if (typeof gURLBar._zenTrimURL === "function") {
      originalTrim = gURLBar._zenTrimURL;
      gURLBar._zenTrimURL = timed("address bar", trimToDomain);
      Services.prefs.addObserver(PREF_URLBAR, urlbarPrefObserver);
      refreshUrlbar();
    }

    if (urlbarContainer && navBar) {
      watchToolbarItems();
      // Items added or removed, and the window buttons leaving the toolbar
      for (const id of ["nav-bar", "nav-bar-customization-target"]) {
        const element = document.getElementById(id);
        if (element) {
          toolbarItemsObserver.observe(element, { childList: true });
        }
      }
      window.addEventListener("aftercustomization", onAfterCustomization);
      openUrlbarObserver.observe(document.getElementById("urlbar"), {
        attributes: true,
        attributeFilter: ["breakout-extend"],
      });
    }

    replaceSidebarAnimation();

    if (typeof window.openPreferences === "function") {
      originalOpenPreferences = window.openPreferences;
      window.openPreferences = timed("settings", openSettings);
    }

    window.addEventListener(
      "unload",
      () => {
        libraryFadeObserver.disconnect();
        librarySitesObserver.disconnect();
        hideLibraryTooltip();
        window.removeEventListener("dragstart", onCustomizeDragStart, true);
        for (const type of ["dragenter", "dragover", "drop"]) {
          window.removeEventListener(type, onCustomizeDragOver, true);
        }
        window.removeEventListener("popupshowing", onPopupShowing);
        window.removeEventListener("popupshowing", onPopupOpening);
        window.removeEventListener("popupshown", onPopupShown);
        window.removeEventListener("mousedown", onPointerDown, true);
        window.removeEventListener("customizationready", onCustomizationReady);
        window.removeEventListener("customizationending", onCustomizationEnding);
        gBrowser.tabContainer.removeEventListener("mousedown", onCloseMarkMouseDown, true);
        gBrowser.tabContainer.removeEventListener("click", onCloseMarkClick, true);
        windowButtonsObserver.disconnect();
        spacesObserver.disconnect();
        actionsBarObserver.disconnect();
        urlbarResizeObserver.disconnect();
        toolbarItemsObserver.disconnect();
        openUrlbarObserver.disconnect();
        window.removeEventListener("aftercustomization", onAfterCustomization);
        if (originalTrim) {
          gURLBar._zenTrimURL = originalTrim;
          Services.prefs.removeObserver(PREF_URLBAR, urlbarPrefObserver);
        }
      },
      { once: true }
    );
  }

  if (window.gBrowserInit?.delayedStartupFinished) {
    timed("startup", init)();
  } else {
    const onStartup = subject => {
      if (subject === window) {
        Services.obs.removeObserver(onStartup, "browser-delayed-startup-finished");
        timed("startup", init)();
      }
    };
    Services.obs.addObserver(onStartup, "browser-delayed-startup-finished");
  }
})();
