/* main.js: code shared by every page.
   It draws the nav and footer, and offers helpers on one global object, `Site`,
   that the page scripts (home.js, projects.js, hobbies.js) use. */

window.Site = (function () {
  "use strict";

  /* ======================================================================
     SETTINGS: edit names and links here. They update on every page.
     ====================================================================== */
  const SETTINGS = {
    siteTitle: "Reeves Cook",

    pages: [
      { label: "Home", href: "index.html" },
      { label: "Projects", href: "projects.html" },
      { label: "Hobbies", href: "hobbies.html" },
      { label: "Resume", href: "resume.html" }
    ],

    linkedinUrl: "https://www.linkedin.com/in/reevescook",
    githubUrl: "https://github.com/Reeves-me",

    // Email address as name, domain, ending. Kept in pieces so spam bots that
    // scan the source code for addresses don't find one.
    emailParts: ["reevescook13", "gmail", "com"]
  };

  const socialLinks = [
    { name: "LinkedIn", icon: "linkedin", href: SETTINGS.linkedinUrl, external: true },
    { name: "Email", icon: "email", href: buildEmailLink(SETTINGS.emailParts), external: false },
    { name: "GitHub", icon: "github", href: SETTINGS.githubUrl, external: true }
  ];

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)");

  /* ----------------------------------------------------------------------
     Small helpers
     ---------------------------------------------------------------------- */

  // Text is always set with textContent, never innerHTML, so text from the
  // JSON files can't accidentally be treated as HTML.
  function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  function createIcon(name) {
    const icon = createElement("span", "icon icon--" + name);
    icon.setAttribute("aria-hidden", "true"); // the link or button has the name
    return icon;
  }

  function buildEmailLink(parts) {
    return "mailto:" + parts[0] + "@" + parts[1] + "." + parts[2];
  }

  // Loads a JSON file. If it fails, the returned promise rejects, so the
  // page can catch that and call Site.showMessage().
  async function loadJSON(path) {
    try {
      // "no-cache" re-checks the file each visit, so edits show up right away.
      const response = await fetch(path, { cache: "no-cache" });
      if (!response.ok) throw new Error("server answered " + response.status);
      return await response.json();
    } catch (error) {
      console.error(
        "Could not load " + path + ". Check the file for typos, and make sure " +
        "the site is running on a local server (python -m http.server 8000).", error
      );
      throw error;
    }
  }

  // Like loadJSON, for a file that holds a list of projects or hobbies. Entries
  // that can't be shown are left out, so one mistake doesn't blank the page.
  async function loadEntries(path) {
    const entries = await loadJSON(path);
    if (!Array.isArray(entries)) {
      const error = new Error(path + " must be a list, inside square brackets [ ]");
      console.error(error);
      throw error;
    }

    const usedIds = new Set();
    return entries.filter(function (entry, index) {
      const label = path + ": skipped entry " + (index + 1);
      if (!entry || !isFilledText(entry.id) || !isFilledText(entry.title)) {
        console.warn(label + ' because it needs an "id" and a "title", both in quotes.');
        return false;
      }
      if (usedIds.has(entry.id)) {
        console.warn(label + ' because the id "' + entry.id + '" is already used above it.');
        return false;
      }
      usedIds.add(entry.id);
      return true;
    });
  }

  function isFilledText(value) {
    return typeof value === "string" && value.trim() !== "";
  }

  // Optional lists (tags, images) may be missing or contain blanks. This always
  // gives back a clean list of texts, possibly empty.
  function toTextList(value) {
    return Array.isArray(value) ? value.filter(isFilledText) : [];
  }

  // Replaces a container's content with a short note, e.g. after a failed load.
  function showMessage(container, text) {
    const message = createElement("p", "message", text);
    message.setAttribute("role", "status");
    container.replaceChildren(message);
  }

  /* ----------------------------------------------------------------------
     Nav bar
     ---------------------------------------------------------------------- */

  // "/", "/index.html" and "/index" all count as the Home page.
  function getPageName(path) {
    return path.split("/").pop().replace(/\.html$/, "") || "index";
  }

  function renderNav() {
    const header = document.getElementById("site-header");
    if (!header) return;

    const bar = createElement("div", "nav-bar container");

    const title = createElement("a", "site-title", SETTINGS.siteTitle);
    title.href = "index.html";

    const toggle = createElement("button", "nav-toggle");
    toggle.type = "button";
    toggle.setAttribute("aria-label", "Menu");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-controls", "site-nav");
    for (let i = 0; i < 3; i++) toggle.append(createElement("span", "nav-toggle__bar"));

    const nav = createElement("nav", "site-nav");
    nav.id = "site-nav";
    nav.setAttribute("aria-label", "Main");

    const list = createElement("ul");
    const currentPage = getPageName(window.location.pathname);
    SETTINGS.pages.forEach(function (page) {
      const link = createElement("a", "", page.label);
      link.href = page.href;
      if (getPageName(page.href) === currentPage) link.setAttribute("aria-current", "page");
      const item = createElement("li");
      item.append(link);
      list.append(item);
    });
    nav.append(list);

    // The CSS shows or hides the phone menu based on aria-expanded.
    function setMenuOpen(isOpen) {
      toggle.setAttribute("aria-expanded", String(isOpen));
    }
    function isMenuOpen() {
      return toggle.getAttribute("aria-expanded") === "true";
    }

    toggle.addEventListener("click", function () {
      setMenuOpen(!isMenuOpen());
    });
    document.addEventListener("keydown", function (event) {
      if (event.key !== "Escape" || !isMenuOpen()) return;
      // Hiding the menu would lose the keyboard position if it was inside.
      const focusWasInMenu = nav.contains(document.activeElement);
      setMenuOpen(false);
      if (focusWasInMenu) toggle.focus();
    });
    document.addEventListener("click", function (event) {
      if (!header.contains(event.target)) setMenuOpen(false);
    });
    // Tabbing past the last link closes the menu so it doesn't cover the page.
    header.addEventListener("focusout", function (event) {
      if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenuOpen(false);
    });

    bar.append(title, toggle, nav);
    header.replaceChildren(bar);
  }

  /* ----------------------------------------------------------------------
     Footer
     ---------------------------------------------------------------------- */

  // Makes a link with an icon, with or without its name showing. `link` is one
  // of Site.socialLinks, or any object with the same fields.
  function createSocialLink(link, showLabel) {
    const anchor = createElement("a", showLabel ? "social-link" : "icon-button");
    anchor.href = link.href;
    anchor.append(createIcon(link.icon));
    if (showLabel) anchor.append(createElement("span", "", link.name));

    let accessibleName = link.name;
    if (link.external) {
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
      accessibleName += " (opens in a new tab)";
    }
    anchor.setAttribute("aria-label", accessibleName);
    return anchor;
  }

  function renderFooter() {
    const footer = document.getElementById("site-footer");
    if (!footer) return;

    const bar = createElement("div", "footer-bar container");

    const list = createElement("ul", "footer-links");
    socialLinks.forEach(function (link) {
      const item = createElement("li");
      item.append(createSocialLink(link, false));
      list.append(item);
    });

    bar.append(list);
    footer.replaceChildren(bar);
  }

  // Without this, the skip link would put "#main" in the address bar, where
  // the popups keep their own links.
  function setUpSkipLink() {
    const skipLink = document.querySelector(".skip-link");
    const main = document.getElementById("main");
    if (!skipLink || !main) return;
    skipLink.addEventListener("click", function (event) {
      event.preventDefault();
      main.focus();
    });
  }

  /* ----------------------------------------------------------------------
     Fade on scroll
     ---------------------------------------------------------------------- */

  /* Fades an element out as the visitor scrolls down.
       scroller: the element that scrolls (default: the whole page)
       distance: pixels of scrolling until it is invisible (default: far enough
                 that it finishes fading just as it leaves the screen)
     With nothing to scroll, the scroll position stays 0 and it stays visible. */
  function fadeOnScroll(element, options) {
    const settings = options || {};
    const scroller = settings.scroller || window;

    function update() {
      if (reducedMotion.matches) {
        element.style.opacity = "";
        return;
      }
      const isPage = scroller === window;
      const scrolled = isPage ? window.scrollY : scroller.scrollTop;
      const scrollerTop = isPage ? 0 : scroller.getBoundingClientRect().top;
      const distance = settings.distance ||
        element.getBoundingClientRect().bottom - scrollerTop + scrolled;
      if (distance <= 0) return; // not laid out yet

      const opacity = 1 - scrolled / distance;
      element.style.opacity = Math.min(1, Math.max(0, opacity));
    }

    scroller.addEventListener("scroll", update, { passive: true });
    update();
  }

  /* ----------------------------------------------------------------------
     Cards
     ---------------------------------------------------------------------- */

  const MAX_TILT_DEGREES = 7;

  // Tilts a card toward the cursor. base.css turns the angles into movement.
  function addTilt(card) {
    card.addEventListener("pointermove", function (event) {
      // Checked on every move because these can change while the page is open
      // (e.g. a mouse is plugged into a tablet).
      if (event.pointerType !== "mouse" || !canHover.matches || reducedMotion.matches) {
        card.classList.remove("is-tilting");
        return;
      }
      const box = card.getBoundingClientRect();
      // -0.5 at the left/top edge, 0 in the middle, 0.5 at the right/bottom.
      const x = (event.clientX - box.left) / box.width - 0.5;
      const y = (event.clientY - box.top) / box.height - 0.5;
      card.style.setProperty("--tilt-x", (-y * 2 * MAX_TILT_DEGREES).toFixed(2) + "deg");
      card.style.setProperty("--tilt-y", (x * 2 * MAX_TILT_DEGREES).toFixed(2) + "deg");
      card.classList.add("is-tilting");
    });

    card.addEventListener("pointerleave", function () {
      card.classList.remove("is-tilting");
    });
  }

  // Cards crop photos to a wide shape. "0%" keeps the top of a tall photo,
  // "50%" (the default) the middle and "100%" the bottom.
  function setImagePosition(image, position) {
    if (isFilledText(position)) image.style.objectPosition = "50% " + position;
  }

  /* Builds one card (tilt included). `item` needs id and title;
     image and summary are optional. `action` says what the card does, and is either
       a function: action(item, button) runs when the card is clicked or opened
                   with Enter/Space; pass `button` to openPopup as its `trigger`
       an address: the card is an ordinary link to that page */
  function createCard(item, action) {
    const isLink = typeof action === "string";
    const card = createElement("article", "card");
    // A data attribute, not an id: with a real id the browser would jump to
    // the card whenever the address ends in #<id>.
    card.dataset.cardId = item.id;

    const inner = createElement("div", "card__inner");

    const text = createElement("div", "card__text");
    const title = createElement("h2", "card__title");
    // A real button or link gives us keyboard and screen reader support for free.
    const button = createElement(isLink ? "a" : "button", "card__button", item.title);
    if (isLink) {
      button.href = action;
    } else {
      button.type = "button";
      button.setAttribute("aria-haspopup", "dialog");
    }
    title.append(button);
    text.append(title);
    if (item.summary) text.append(createElement("p", "card__summary", item.summary));
    // Shows that the card opens, mostly for touch screens, where nothing tilts.
    // Only a visual hint: screen readers already hear that the title is a button
    // or link, so it is hidden from them.
    const cue = createElement("p", "card__cue", "View details \u2192");
    cue.setAttribute("aria-hidden", "true");
    text.append(cue);

    // Without a picture the card is just its text. An <img> with no real address
    // would request a file called "undefined" and show as broken.
    if (isFilledText(item.image)) {
      const image = createElement("img", "card__image");
      image.src = item.image;
      image.alt = ""; // decorative: the title right below says the same thing
      setImagePosition(image, item.imagePosition);
      inner.append(image);
    }
    inner.append(text);
    card.append(inner);

    // Listening on the card also catches the button's clicks, which bubble up.
    card.addEventListener("click", function (event) {
      if (!isLink) {
        action(item, button);
      } else if (!button.contains(event.target)) {
        // A tilted card can leave a thin edge the link doesn't cover.
        button.click();
      }
    });
    addTilt(card);
    return card;
  }

  /* ----------------------------------------------------------------------
     Popup

     History: opening from a card adds ONE history entry (#<id>), so the Back
     button closes the popup. Closing it any other way steps back over that
     same entry, so repeated opening and closing doesn't pile up entries.
     Previous/Next only rename that entry, so one Back press is still enough.
     ---------------------------------------------------------------------- */

  // How soon after opening (or Previous/Next) a second tap still counts as part of a double tap.
  const DOUBLE_TAP_MS = 500;

  let currentPopup = null;     // details of the popup while one is open
  let findPopupById = null;    // set by connectPopupsToHash
  let waitingForBack = false;  // history.back() takes a moment to finish
  let popupToOpenNext = null;  // a popup requested during that moment

  /* Opens the popup. Options:
       id        used for the #<id> link
       title     heading, also read out as the popup's name
       image     picture at the top (optional), imageAlt describes it and
                 imagePosition says which part shows (see setImagePosition)
       build     function(body) that adds content below the title, or
       bodyNodes a list of elements to add instead
       neighbors { previous, next } for the buttons at the bottom (optional, see
                 findNeighbors); needs connectPopupsToHash to have been called
       trigger   element to give focus back to (default: the matching card) */
  function openPopup(options) {
    if (waitingForBack) {
      popupToOpenNext = options;
      return;
    }

    const wasOpen = Boolean(currentPopup);
    if (wasOpen) removePopup();
    showPopup(options);

    if (options.id && getHashId() !== options.id) {
      const url = "#" + encodeURIComponent(options.id);
      if (wasOpen) {
        history.replaceState(history.state, "", url);
      } else {
        history.pushState({ openedPopup: true }, "", url);
      }
    }
  }

  function closePopup() {
    if (!currentPopup) return;
    const hadHash = getHashId() === currentPopup.id;
    hidePopup();
    if (!hadHash) return;

    if (history.state && history.state.openedPopup && history.length > 1) {
      waitingForBack = true;
      history.back();
    } else {
      // Opened from a shared link: there is no earlier entry of ours to go
      // back to, so just remove the hash from the address.
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }

  function showPopup(options) {
    const backdrop = createElement("div", "popup-backdrop");

    const dialog = createElement("div", "popup");
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-labelledby", "popup-title");

    const closeButton = createElement("button", "popup__close", "\u00D7");
    closeButton.type = "button";
    closeButton.setAttribute("aria-label", "Close");
    closeButton.addEventListener("click", closePopup);

    const scrollArea = createPopupContent(options);
    dialog.append(closeButton, scrollArea);
    backdrop.append(dialog);

    closeOnOutsideClick(backdrop);

    lockPage();
    document.body.append(backdrop);
    document.addEventListener("keydown", handlePopupKeys);
    currentPopup = {
      id: options.id,
      trigger: options.trigger,
      backdrop: backdrop,
      dialog: dialog,
      awaitingFirstTab: true,
      changedAt: performance.now(), // when the visible entry last changed
      hasMoved: false               // true once Previous or Next was used
    };

    scrollArea.focus({ preventScroll: true });
  }

  // Everything that belongs to one entry: the scrolling area with the picture,
  // title, text and Previous/Next buttons.
  function createPopupContent(options) {
    // Focusable so the arrow keys and Page Down scroll the content. The class
    // hides the focus ring until the visitor uses Tab or a scrolling key.
    const scrollArea = createElement("div", "popup__scroll is-auto-focused");
    scrollArea.tabIndex = 0;
    scrollArea.setAttribute("role", "region");
    scrollArea.setAttribute("aria-label", "Details");

    if (isFilledText(options.image)) {
      const image = createElement("img", "popup__image");
      image.src = options.image;
      image.alt = options.imageAlt || options.title;
      setImagePosition(image, options.imagePosition);
      scrollArea.append(image);
      fadeOnScroll(image, { scroller: scrollArea });
    }

    const body = createElement("div", "popup__body");
    const title = createElement("h2", "popup__title", options.title);
    title.id = "popup-title";
    body.append(title);
    if (options.build) options.build(body);
    if (options.bodyNodes) body.append(...options.bodyNodes);
    if (options.neighbors) body.append(createPopupNav(options.neighbors));
    scrollArea.append(body);
    return scrollArea;
  }

  // The entries before and after `item`, going around at the ends. Gives null if
  // there is nothing else to go to.
  function findNeighbors(entries, item) {
    if (entries.length < 2) return null;
    const index = entries.indexOf(item);
    return {
      previous: entries[(index - 1 + entries.length) % entries.length],
      next: entries[(index + 1) % entries.length]
    };
  }

  // The Previous and Next buttons at the bottom of the popup.
  function createPopupNav(neighbors) {
    function createButton(entry, isNext) {
      const button = createElement("button", "popup__nav-button");
      button.type = "button";
      button.setAttribute("aria-label", (isNext ? "Next: " : "Previous: ") + entry.title);
      const arrow = createElement("span", "", isNext ? "\u203A" : "\u2039"); // › or ‹
      const title = createElement("span", "popup__nav-title", entry.title);
      button.append(...(isNext ? [title, arrow] : [arrow, title]));
      button.addEventListener("click", function () {
        movePopupTo(entry.id);
      });
      return button;
    }

    const nav = createElement("div", "popup__nav");
    nav.append(createButton(neighbors.previous, false), createButton(neighbors.next, true));
    return nav;
  }

  // Shows another entry in the popup that is already open. Only the content is
  // replaced: the dimmed background stays, so nothing flashes or animates again.
  function movePopupTo(id) {
    const options = currentPopup && findPopupById ? findPopupById(id) : null;
    if (!options) return;

    // A new scrolling area also starts at the top by itself.
    const scrollArea = createPopupContent(options);
    currentPopup.dialog.querySelector(".popup__scroll").replaceWith(scrollArea);

    currentPopup.id = id;
    currentPopup.trigger = null; // closing now returns to this entry's own card
    currentPopup.awaitingFirstTab = false;
    currentPopup.changedAt = performance.now();
    currentPopup.hasMoved = true;
    history.replaceState(history.state, "", "#" + encodeURIComponent(id));

    // The pressed button is gone. Focusing the new title makes screen readers
    // say what is shown now, and Tab continues from there.
    const title = scrollArea.querySelector(".popup__title");
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  }

  function closeOnOutsideClick(backdrop) {
    let isDoubleTap = false;
    let pressedOutside = false;
    let releasedOutside = false;

    backdrop.addEventListener("pointerdown", function (event) {
      isDoubleTap = event.pointerType !== "mouse" &&
        performance.now() - currentPopup.changedAt < DOUBLE_TAP_MS;
      pressedOutside = event.target === backdrop;
      releasedOutside = false;
    });
    backdrop.addEventListener("pointerup", function (event) {
      releasedOutside = event.target === backdrop;
    });
    // Keeps keyboard focus in the popup when the backdrop is pressed.
    backdrop.addEventListener("mousedown", function (event) {
      if (event.target === backdrop) event.preventDefault();
    });

    // Double-clicking a card: the first click opens the popup and the second
    // lands on whatever is now under the cursor. Ignore that second click, or it
    // could close the popup or follow a link. "true" makes this run before the
    // buttons inside get the click. Mice report the click count in event.detail;
    // not every touch screen does, so taps are timed instead.
    // Pressing Previous/Next several times quickly is fine once one has been used.
    backdrop.addEventListener("click", function (event) {
      if (currentPopup.hasMoved && event.target.closest(".popup__nav")) return;
      if (event.detail > 1 || (event.detail === 1 && isDoubleTap)) {
        event.preventDefault();
        event.stopPropagation();
      }
    }, true);

    // Both the press and the release must be outside. Otherwise dragging across
    // the popup's edge, e.g. while selecting text, would close it.
    backdrop.addEventListener("click", function (event) {
      if (event.target === backdrop && pressedOutside && releasedOutside) closePopup();
    });
  }

  // Takes the popup off the page without touching focus or history.
  function removePopup() {
    currentPopup.backdrop.remove();
    document.removeEventListener("keydown", handlePopupKeys);
    currentPopup = null;
    unlockPage();
  }

  function hidePopup() {
    const popup = currentPopup;
    removePopup();

    if (popup.trigger && popup.trigger.isConnected) {
      popup.trigger.focus({ preventScroll: true });
      return;
    }
    // Opened from a link: focus the matching card, scrolling to it if needed
    // so the visitor can see where they are.
    const cardButton = findCardButton(popup.id);
    if (cardButton) cardButton.focus();
  }

  function findCardButton(id) {
    const cards = Array.from(document.querySelectorAll("[data-card-id]"));
    const card = cards.find(function (element) {
      return element.dataset.cardId === id;
    });
    return card ? card.querySelector(".card__button") : null;
  }

  const SCROLL_KEYS = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"];

  function handlePopupKeys(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      closePopup();
      return;
    }
    if (event.key !== "Tab" && !SCROLL_KEYS.includes(event.key)) return;

    // The visitor is using the keyboard, so from here on show the focus ring.
    const scrollArea = currentPopup.dialog.querySelector(".popup__scroll");
    scrollArea.classList.remove("is-auto-focused");
    if (event.key !== "Tab") return;

    const isFirstTab = currentPopup.awaitingFirstTab;
    currentPopup.awaitingFirstTab = false;

    // The popup opens with focus on the scroll area, so a plain Tab would jump
    // to a link at the very bottom. Start at the Close button instead.
    if (isFirstTab && !event.shiftKey && document.activeElement === scrollArea) {
      event.preventDefault();
      currentPopup.dialog.querySelector(".popup__close").focus();
    } else {
      keepFocusInside(event, currentPopup.dialog);
    }
  }

  // Tab on the last control goes to the first one, and Shift+Tab the reverse.
  function keepFocusInside(event, dialog) {
    const controls = dialog.querySelectorAll(
      "a[href], button:not([disabled]), input, select, textarea, [tabindex='0']"
    );
    const first = controls[0];
    const last = controls[controls.length - 1];
    const active = document.activeElement;

    if (!dialog.contains(active) || (!event.shiftKey && active === last)) {
      event.preventDefault();
      first.focus();
    } else if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    }
  }

  // Adds a text from a JSON file to the popup. A blank line (\n\n) in the text
  // starts a new paragraph.
  function addParagraphs(body, text) {
    String(text || "").split(/\n\s*\n/).forEach(function (paragraph) {
      if (paragraph.trim()) body.append(createElement("p", "", paragraph.trim()));
    });
  }

  // Adds the optional extra pictures. Adds nothing if there are none.
  function addGallery(body, images, title) {
    const paths = toTextList(images);
    if (!paths.length) return;

    const gallery = createElement("div", "popup__gallery");
    paths.forEach(function (path, index) {
      const image = createElement("img", "popup__gallery-image");
      image.loading = "lazy"; // must be set before src to take effect
      image.alt = title + ", extra image " + (index + 1) + " of " + paths.length;
      image.src = path;
      gallery.append(image);
    });
    body.append(gallery);
  }

  // Freezes the page behind the popup.
  function lockPage() {
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.paddingRight = scrollbarWidth + "px";
    document.documentElement.classList.add("popup-open");
    // "inert" also hides the page behind from screen readers and the Tab key.
    Array.from(document.body.children).forEach(function (element) {
      element.inert = true;
    });
  }

  function unlockPage() {
    document.body.style.paddingRight = "";
    document.documentElement.classList.remove("popup-open");
    Array.from(document.body.children).forEach(function (element) {
      element.inert = false;
    });
  }

  function getHashId() {
    const hash = window.location.hash.slice(1);
    try {
      return decodeURIComponent(hash);
    } catch (error) {
      return hash; // a hand-typed address can contain a stray "%"
    }
  }

  /* Makes #<id> links work. Call once, after the cards are on the page.
     getPopup(id) returns the openPopup options for that id, or null. */
  function connectPopupsToHash(getPopup) {
    findPopupById = getPopup;
    syncPopupWithHash();
  }

  // Makes the popup match the address: on load, after Back/Forward, and when
  // someone edits the hash by hand.
  function syncPopupWithHash() {
    const id = getHashId();
    if (currentPopup && currentPopup.id === id) return;

    const options = id && findPopupById ? findPopupById(id) : null;
    if (options) {
      openPopup(Object.assign({}, options, { id: id }));
    } else if (currentPopup) {
      hidePopup();
    }
  }

  window.addEventListener("popstate", function () {
    waitingForBack = false;
    if (popupToOpenNext) {
      const next = popupToOpenNext;
      popupToOpenNext = null;
      openPopup(next);
    } else {
      syncPopupWithHash();
    }
  });
  window.addEventListener("hashchange", syncPopupWithHash);

  /* ----------------------------------------------------------------------
     Start-up. This script is loaded with "defer", so the page is ready.
     ---------------------------------------------------------------------- */
  renderNav();
  renderFooter();
  setUpSkipLink();
  document.querySelectorAll(".page-banner").forEach(function (banner) {
    fadeOnScroll(banner);
  });

  return {
    reducedMotion: reducedMotion,
    socialLinks: socialLinks,
    createSocialLink: createSocialLink,
    createElement: createElement,
    loadJSON: loadJSON,
    loadEntries: loadEntries,
    isFilledText: isFilledText,
    toTextList: toTextList,
    showMessage: showMessage,
    fadeOnScroll: fadeOnScroll,
    addTilt: addTilt,
    createCard: createCard,
    openPopup: openPopup,
    closePopup: closePopup,
    addParagraphs: addParagraphs,
    addGallery: addGallery,
    findNeighbors: findNeighbors,
    connectPopupsToHash: connectPopupsToHash
  };
})();
