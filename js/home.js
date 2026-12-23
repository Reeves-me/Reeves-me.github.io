/* home.js: the project carousel, the fading color box, the links line and the
   class list on the Home page. Uses helpers from main.js. The projects come from
   data/projects.json and the classes from data/classes.json. */

(function () {
  "use strict";

  /* ======================================================================
     SETTINGS: carousel timing, in milliseconds (1000 = 1 second).
     The card sizes are at the top of css/home.css.
     ====================================================================== */
  const HOLD_MS = 4000;  // how long the cards stay still
  const SLIDE_MS = 800;  // how long one slide takes

  // Below this opacity (0 to 1) the color box can no longer be clicked.
  const FADED_OUT_OPACITY = 0.2;

  // One card in the center and one on each side.
  const CARDS_SHOWN = 3;

  const colorBox = document.getElementById("color-box");
  const carousel = document.getElementById("project-carousel");
  const stage = document.getElementById("carousel-stage");

  let projects = [];
  let centerIndex = 0;       // which project is in the center
  let nextCard = null;       // built early, so its picture has time to load
  let timer = null;          // the hold or the slide currently being timed
  let isMoving = false;      // true during a slide
  let canRotate = false;     // false for the plain row, which never moves

  let isHovered = false;     // true while the mouse is over the cards

  /* ----------------------------------------------------------------------
     Cards

     The next project waits on the left and moves to the center, so at rest the
     cards are:  [center + 1]  [center]  [center - 1]
     The same order is used in the page, so the Tab key goes left to right.
     ---------------------------------------------------------------------- */

  function createProjectCard(project) {
    const link = "projects.html#" + encodeURIComponent(project.id);
    const card = Site.createCard(project, link);
    card.classList.add("carousel__card");
    return card;
  }

  // Counts in a circle: after the last project comes the first one again.
  function getProject(index) {
    return projects[(index + projects.length) % projects.length];
  }

  function setPositions(cards, positions) {
    cards.forEach(function (card, index) {
      card.dataset.position = positions[index];
    });
  }

  function prepareNextCard() {
    nextCard = createProjectCard(getProject(centerIndex + 2));
  }

  // Shows the cards from scratch, as a carousel or as a plain row.
  function showCards() {
    // Replacing the cards would lose the visitor's place if one is selected, so
    // remember which project it was and select that one again at the end.
    const focusedCard = document.activeElement.closest("#carousel-stage .card");
    const focusedId = focusedCard ? focusedCard.dataset.cardId : null;
    if (focusedId) {
      // In the center, so it is sure to be one of the three cards shown.
      centerIndex = projects.findIndex(function (project) {
        return project.id === focusedId;
      });
    }

    clearTimeout(timer);
    isMoving = false;
    // With less motion asked for, or with one or two projects (too few to fill
    // both sides), every card is simply shown in a row.
    canRotate = projects.length >= CARDS_SHOWN && !Site.reducedMotion.matches;

    carousel.classList.remove("is-sliding");
    carousel.classList.toggle("carousel--row", !canRotate);

    if (!canRotate) {
      stage.replaceChildren(...projects.map(createProjectCard));
      focusCard(focusedId);
      return;
    }

    const cards = [centerIndex + 1, centerIndex, centerIndex - 1].map(function (index) {
      return createProjectCard(getProject(index));
    });
    setPositions(cards, ["left", "center", "right"]);
    stage.replaceChildren(...cards);
    focusCard(focusedId);
    prepareNextCard();
    startHold();
  }

  // Selects the card of one project. Does nothing without an id.
  function focusCard(id) {
    const card = Array.from(stage.children).find(function (element) {
      return element.dataset.cardId === id;
    });
    if (card) card.querySelector(".card__button").focus({ preventScroll: true });
  }

  // In the plain row, the browser only scrolls far enough to show the title of
  // the card selected with the keyboard. This shows the whole card. "nearest"
  // means: move as little as possible, and not at all if it is already visible.
  function showWholeCard(event) {
    if (canRotate || !event.target.matches(":focus-visible")) return;
    // Some browsers let keyboard users focus the scrolling row itself, which is
    // not a card, so there may be nothing to scroll to.
    const card = event.target.closest(".card");
    if (card) card.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  /* ----------------------------------------------------------------------
     Movement: hold, slide, hold, slide...
     ---------------------------------------------------------------------- */

  // A visitor using the keyboard must never have the selected card slide away.
  // ":focus-visible" means "selected with the keyboard", so clicking a card
  // and coming back with the Back button doesn't leave the carousel stuck.
  function isHeldByKeyboard() {
    const selected = document.activeElement;
    // While the visitor is in another window, nothing matches ":focus-visible",
    // but the browser still remembers what was selected. Keep holding, so the
    // card is still there when they come back. This also covers a card selected
    // with the mouse, until the visitor returns.
    if (document.hasFocus() && !selected.matches(":focus-visible")) return false;
    return stage.contains(selected);
  }

  function shouldStandStill() {
    return isHovered || document.hidden || isHeldByKeyboard();
  }

  // Starts a full hold from now. Called after each slide and whenever a reason
  // to stand still comes or goes.
  function startHold() {
    if (!canRotate || isMoving) return; // a slide always finishes first
    clearTimeout(timer);
    if (!shouldStandStill()) timer = setTimeout(slide, HOLD_MS);
  }

  /* ARROWS COULD GO HERE: a "next" arrow button could call slide() when it is
     clicked (if isMoving is false). A "previous" arrow needs a version of
     slide() that does the same thing in the opposite direction. The place for
     the buttons themselves is marked in index.html. */

  function slide() {
    // Checked once more, in case something changed without us being told.
    if (shouldStandStill()) return;

    isMoving = true;

    // The new card is always a separate element. With exactly three projects,
    // the project leaving on the right is also the one entering on the left, so
    // for a moment it has to be in both places.
    nextCard.dataset.position = "entering";
    stage.prepend(nextCard);
    const cards = Array.from(stage.children);

    // "inert" makes the cards impossible to click, tap or tab to, and hides them
    // from screen readers, from the very start of the slide to the end.
    cards.forEach(function (card) {
      card.inert = true;
    });

    // Reading a size makes the browser draw the new card in its starting place.
    // Without this it would appear at its destination instead of sliding there.
    void nextCard.offsetWidth;

    carousel.classList.add("is-sliding");
    setPositions(cards, ["left", "center", "right", "leaving"]);

    // The small extra makes sure the last frame of the animation is finished.
    timer = setTimeout(finishSlide, SLIDE_MS + 30);
  }

  function finishSlide() {
    carousel.classList.remove("is-sliding");
    stage.lastElementChild.remove(); // the card that left on the right
    Array.from(stage.children).forEach(function (card) {
      card.inert = false;
    });

    centerIndex = (centerIndex + 1) % projects.length;
    isMoving = false;
    prepareNextCard();
    startHold();
  }

  /* ----------------------------------------------------------------------
     Pausing
     ---------------------------------------------------------------------- */

  function setUpPausing() {
    // Only a mouse can hover. After a tap, touch screens would count as
    // hovering until the visitor taps somewhere else.
    stage.addEventListener("pointerenter", function (event) {
      isHovered = event.pointerType === "mouse";
      startHold();
    });
    // Normally "pointerenter" is enough, but it doesn't happen if the mouse is
    // already here when the Back button brings the page back.
    stage.addEventListener("pointermove", function (event) {
      if (isHovered || event.pointerType !== "mouse") return;
      isHovered = true;
      startHold();
    });
    stage.addEventListener("pointerleave", function () {
      isHovered = false;
      startHold();
    });

    stage.addEventListener("focusin", showWholeCard);
    carousel.addEventListener("focusin", startHold);
    carousel.addEventListener("focusout", startHold);
    document.addEventListener("visibilitychange", startHold);

    // The Back button can bring the page back exactly as it was left, with the
    // mouse still "on" the card that was clicked. If it really is still there,
    // "pointermove" above notices as soon as it moves.
    window.addEventListener("pageshow", function (event) {
      if (!event.persisted) return;
      isHovered = false;
      startHold();
    });

    // The visitor can change this setting while the page is open.
    Site.reducedMotion.addEventListener("change", showCards);
  }

  /* ----------------------------------------------------------------------
     Color box and links line
     ---------------------------------------------------------------------- */

  function setUpColorBoxFade() {
    Site.fadeOnScroll(colorBox);

    // Runs after fadeOnScroll's own scroll listener, so the opacity is current.
    // It is empty when the visitor asked for less motion (no fading).
    function update() {
      const opacity = colorBox.style.opacity;
      colorBox.classList.toggle("is-faded-out", opacity !== "" && Number(opacity) < FADED_OUT_OPACITY);
    }
    window.addEventListener("scroll", update, { passive: true });
    update();
  }

  function showLinksLine() {
    const label = Site.createElement("p", "links-line__label", "Links:");
    label.id = "links-label";
    const list = Site.createElement("ul");
    list.setAttribute("aria-labelledby", label.id);
    Site.socialLinks.forEach(function (link) {
      const item = Site.createElement("li");
      item.append(Site.createSocialLink(link, true));
      list.append(item);
    });
    document.getElementById("links-line").replaceChildren(label, list);
  }

  async function showCarousel() {
    try {
      projects = await Site.loadEntries("data/projects.json");
    } catch (error) {
      // loadEntries has already explained the problem in the console.
      Site.showMessage(stage, "The projects couldn't be loaded. Please try reloading the page.");
      return;
    }
    if (!projects.length) {
      Site.showMessage(stage, "No projects to show yet.");
      return;
    }

    // css/home.css does the animation; this keeps its timing in one place.
    carousel.style.setProperty("--slide-time", SLIDE_MS + "ms");
    setUpPausing();
    showCards();
  }

  /* ----------------------------------------------------------------------
     Classes
     ---------------------------------------------------------------------- */

  // Leaves out entries that lack their name, so one mistake in the file doesn't
  // blank the whole list. The console says which one to fix.
  function keepNamed(entries, field, where) {
    return entries.filter(function (entry, index) {
      if (entry && Site.isFilledText(entry[field])) return true;
      console.warn("data/classes.json: skipped " + where + " " + (index + 1) +
        ' because it needs a "' + field + '" in quotes.');
      return false;
    });
  }

  // One class. Only the title is required.
  function createClassItem(course) {
    const item = Site.createElement("li", "class-item");
    const heading = Site.createElement("h4");
    // The code is part of the heading, so screen readers announce them together.
    if (Site.isFilledText(course.code)) {
      heading.append(Site.createElement("span", "class-item__code", course.code), " ");
    }
    heading.append(Site.createElement("span", "class-item__title", course.title));
    // Last here so it is read after the name; css/home.css shows it up beside
    // the code.
    if (Site.isFilledText(course.note)) {
      heading.append(" ", Site.createElement("span", "class-item__note", course.note));
    }
    item.append(heading);
    if (Site.isFilledText(course.description)) {
      item.append(Site.createElement("p", "", course.description));
    }
    return item;
  }

  // One subject: its heading and its classes.
  function createSubject(subject) {
    const group = Site.createElement("div", "classes__subject");
    const heading = Site.createElement("h3", "", subject.subject);
    if (Site.isFilledText(subject.type)) {
      heading.append(" ", Site.createElement("span", "classes__type", subject.type));
    }
    group.append(heading);

    // A missing list is fine, but anything else is a typo worth pointing out.
    if (subject.classes !== undefined && !Array.isArray(subject.classes)) {
      console.warn('data/classes.json: the "classes" of ' + subject.subject +
        " must be a list, inside square brackets [ ].");
    }
    const entries = Array.isArray(subject.classes) ? subject.classes : [];
    const courses = keepNamed(entries, "title", subject.subject + " class");
    if (!courses.length) {
      group.append(Site.createElement("p", "message", "No classes listed yet."));
      return group;
    }
    const list = Site.createElement("ul", "classes__list");
    list.append(...courses.map(createClassItem));
    group.append(list);
    return group;
  }

  async function showClasses() {
    const container = document.getElementById("classes-list");
    let subjects;
    try {
      subjects = await Site.loadJSON("data/classes.json");
    } catch (error) {
      // loadJSON has already explained the problem in the console.
      Site.showMessage(container, "The classes couldn't be loaded. Please try reloading the page.");
      return;
    }
    if (!Array.isArray(subjects)) {
      console.error("data/classes.json must be a list, inside square brackets [ ]");
      Site.showMessage(container, "The classes couldn't be loaded. Please try reloading the page.");
      return;
    }

    subjects = keepNamed(subjects, "subject", "subject");
    if (!subjects.length) {
      Site.showMessage(container, "No classes to show yet.");
      return;
    }
    container.replaceChildren(...subjects.map(createSubject));
  }

  showLinksLine();
  setUpColorBoxFade();
  showCarousel();
  showClasses(); // loads on its own, so a problem in one doesn't stop the other
})();
