/*
  Site behaviour (no dependencies):
  - Compact mobile menu (below 1024px)
  - Research page tabs with URL hash navigation (#interests, #publications,
    #funding, #invitations, #editorial) and browser back/forward support
*/

/* ---------- Research tabs ---------- */
(function () {
  "use strict";

  var tablist = document.querySelector('[role="tablist"]');
  if (!tablist) return;

  var tabs = Array.prototype.slice.call(tablist.querySelectorAll('[role="tab"]'));
  var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute("aria-controls")); });
  var ids = panels.map(function (p) { return p.id; });
  var defaultId = ids[0];

  function idFromHash() {
    var id = decodeURIComponent(location.hash.replace(/^#/, ""));
    return ids.indexOf(id) !== -1 ? id : null;
  }

  // Browsers focus a #hash target on load/hashchange; that is not a keyboard
  // action, so drop it to avoid a stray focus outline around the panel.
  function dropAutoFocus() {
    if (panels.indexOf(document.activeElement) !== -1) document.activeElement.blur();
  }

  function activate(id, focusTab) {
    if (!focusTab) dropAutoFocus();
    tabs.forEach(function (tab, i) {
      var selected = ids[i] === id;
      tab.setAttribute("aria-selected", selected ? "true" : "false");
      tab.setAttribute("tabindex", selected ? "0" : "-1");
      panels[i].hidden = !selected;
      if (selected && focusTab) tab.focus();
    });
  }

  // Initial state from the URL (deep links such as research.html#publications)
  var initial = idFromHash();
  activate(initial || defaultId, false);
  document.documentElement.classList.add("tabs-ready");
  if (initial) {
    // Show the tab bar at the top instead of jumping past it to the panel
    requestAnimationFrame(function () {
      dropAutoFocus();
      tablist.closest(".tabs-bar").scrollIntoView({ block: "start" });
    });
    window.addEventListener("load", dropAutoFocus);
  }

  // Click: switch tab, add a history entry, do not jump-scroll
  tabs.forEach(function (tab, i) {
    tab.addEventListener("click", function (e) {
      e.preventDefault();
      if (tab.getAttribute("aria-selected") === "true") return;
      history.pushState({ tab: ids[i] }, "", "#" + ids[i]);
      activate(ids[i], false);
    });
  });

  // Keyboard: arrows / Home / End move between tabs (WAI-ARIA tabs pattern)
  tablist.addEventListener("keydown", function (e) {
    var current = tabs.indexOf(document.activeElement);
    if (current === -1) return;
    var next = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (current + 1) % tabs.length;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (current - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    if (next === null) return;
    e.preventDefault();
    history.replaceState({ tab: ids[next] }, "", "#" + ids[next]);
    activate(ids[next], true);
  });

  // Back / forward. Only the five tab hashes (or no hash at all) change the
  // tab; other in-page anchors such as "#main" (Skip to content) are ignored.
  window.addEventListener("popstate", function () {
    var id = idFromHash();
    if (id) activate(id, false);
    else if (!location.hash) activate(defaultId, false);
  });
  window.addEventListener("hashchange", function () {
    var id = idFromHash();
    if (id) activate(id, false);
  });
})();

/* ---------- Mobile menu ---------- */
(function () {
  "use strict";

  var toggle = document.querySelector(".menu-toggle");
  var nav = document.getElementById("site-nav");
  if (!toggle || !nav) return;

  var desktop = window.matchMedia("(min-width: 1024px)");

  function setOpen(open, returnFocus) {
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    nav.classList.toggle("is-open", open);
    if (!open && returnFocus) toggle.focus();
  }

  toggle.addEventListener("click", function () {
    var open = toggle.getAttribute("aria-expanded") !== "true";
    setOpen(open, false);
    if (open) {
      var first = nav.querySelector("a");
      if (first) first.focus();
    }
  });

  // Close with Escape and return focus to the button
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && nav.classList.contains("is-open")) {
      setOpen(false, true);
    }
  });

  // Close when clicking outside the header
  document.addEventListener("click", function (e) {
    if (!nav.classList.contains("is-open")) return;
    if (!e.target.closest(".site-header")) setOpen(false, false);
  });

  // Close when focus leaves the menu (e.g. tabbing past the last link)
  nav.addEventListener("focusout", function (e) {
    if (!nav.classList.contains("is-open")) return;
    var next = e.relatedTarget;
    if (next && !nav.contains(next) && next !== toggle) setOpen(false, false);
  });

  // Reset when switching to the desktop layout
  function onBreakpoint() {
    if (desktop.matches) setOpen(false, false);
  }
  if (desktop.addEventListener) desktop.addEventListener("change", onBreakpoint);
  else if (desktop.addListener) desktop.addListener(onBreakpoint);
})();
