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

  // How far (in pixels) a finger must move sideways to count as a swipe.
  const SWIPE_DISTANCE = 40;

  // How long after a swipe (in milliseconds) a click still belongs to it.
  const SWIPE_CLICK_MS = 400;

  // Subjects with more classes than this start out shortened.
  const CLASSES_SHOWN = 3;

  // Below this opacity (0 to 1) the color box can no longer be clicked.
  const FADED_OUT_OPACITY = 0.2;

  // One card in the center and one on each side.
  const CARDS_SHOWN = 3;

  const colorBox = document.getElementById("color-box");
  const carousel = document.getElementById("project-carousel");
  const stage = document.getElementById("carousel-stage");
  const previousArrow = document.getElementById("carousel-previous");
  const nextArrow = document.getElementById("carousel-next");
  const status = document.getElementById("carousel-status");

  let projects = [];
  let centerIndex = 0;       // which project is in the center
  let waitingCards = {};     // the next card for each side, built early so the
                             // pictures have time to load
  let timer = null;          // the hold or the slide currently being timed
  let isMoving = false;      // true during a slide
  let canRotate = false;     // false for the plain row, which never moves

  let isHovered = false;     // true while the mouse is over the carousel
  let isManual = false;      // true once the visitor used an arrow or a swipe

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
  function wrapIndex(index) {
    return (index + projects.length) % projects.length;
  }

  function getProject(index) {
    return projects[wrapIndex(index)];
  }

  function setPositions(cards, positions) {
    cards.forEach(function (card, index) {
      card.dataset.position = positions[index];
    });
  }

  function prepareWaitingCards() {
    waitingCards = {
      left: createProjectCard(getProject(centerIndex + 2)),
      right: createProjectCard(getProject(centerIndex - 2))
    };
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
    previousArrow.hidden = !canRotate;
    nextArrow.hidden = !canRotate;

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
    prepareWaitingCards();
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

  // A visitor using the keyboard must never have the selected card slide away,
  // or the cards move while they are about to press an arrow.
  // ":focus-visible" means "selected with the keyboard", so clicking a card
  // and coming back with the Back button doesn't leave the carousel stuck.
  function isHeldByKeyboard() {
    const selected = document.activeElement;
    // While the visitor is in another window, nothing matches ":focus-visible",
    // but the browser still remembers what was selected. Keep holding, so the
    // card is still there when they come back. This also covers a card selected
    // with the mouse, until the visitor returns.
    if (document.hasFocus() && !selected.matches(":focus-visible")) return false;
    return carousel.contains(selected);
  }

  function shouldStandStill() {
    return isHovered || document.hidden || isHeldByKeyboard();
  }

  // Starts a full hold from now. Called after each slide and whenever a reason
  // to stand still comes or goes.
  function startHold() {
    if (!canRotate || isMoving) return; // a slide always finishes first
    clearTimeout(timer);
    // Once the visitor moves the cards, they are in control until a reload.
    if (!isManual && !shouldStandStill()) timer = setTimeout(slideByItself, HOLD_MS);
  }

  function slideByItself() {
    // Checked once more, in case something changed without us being told.
    if (!shouldStandStill()) slide("left");
  }

  // Used by the arrows and by swiping. Ignored while the cards are moving.
  function slideByHand(side) {
    if (!canRotate || isMoving) return;
    isManual = true;
    clearTimeout(timer);
    slide(side);
  }

  // Brings the card on one side ("left" or "right") to the center. All cards
  // travel the other way, so "left" makes them move from left to right.
  function slide(side) {
    const fromLeft = side === "left";
    const newCard = waitingCards[side];
    isMoving = true;

    // The new card is always a separate element. With exactly three projects,
    // the project leaving on one side is also the one entering on the other, so
    // for a moment it has to be in both places.
    newCard.dataset.position = fromLeft ? "far-left" : "far-right";
    if (fromLeft) {
      stage.prepend(newCard);
    } else {
      stage.append(newCard);
    }
    const cards = Array.from(stage.children);

    // "inert" makes the cards impossible to click, tap or tab to, and hides them
    // from screen readers, from the very start of the slide to the end.
    cards.forEach(function (card) {
      card.inert = true;
    });

    // Reading a size makes the browser draw the new card in its starting place.
    // Without this it would appear at its destination instead of sliding there.
    void newCard.offsetWidth;

    carousel.classList.add("is-sliding");
    setPositions(cards, fromLeft
      ? ["left", "center", "right", "far-right"]
      : ["far-left", "left", "center", "right"]);

    // The small extra makes sure the last frame of the animation is finished.
    timer = setTimeout(function () {
      finishSlide(fromLeft);
    }, SLIDE_MS + 30);
  }

  function finishSlide(fromLeft) {
    carousel.classList.remove("is-sliding");
    // The card that slid out of view.
    (fromLeft ? stage.lastElementChild : stage.firstElementChild).remove();
    Array.from(stage.children).forEach(function (card) {
      card.inert = false;
    });

    centerIndex = wrapIndex(centerIndex + (fromLeft ? 1 : -1));
    isMoving = false;
    // Only after an arrow or swipe: announcing every automatic slide would keep
    // interrupting screen reader users.
    if (isManual) status.textContent = "Now showing: " + getProject(centerIndex).title;
    prepareWaitingCards();
    startHold();
  }

  /* ----------------------------------------------------------------------
     Arrows and swiping. Both bring in the card from the side the visitor means:
     the left arrow, or a swipe to the right, brings in the left card.
     ---------------------------------------------------------------------- */

  function setUpArrows() {
    previousArrow.addEventListener("click", function () {
      slideByHand("left");
    });
    nextArrow.addEventListener("click", function () {
      slideByHand("right");
    });
  }

  function setUpSwiping() {
    let start = null;            // where the finger went down
    let lastSwipeAt = -Infinity; // when the last swipe ended

    stage.addEventListener("pointerdown", function (event) {
      // A new touch is a real tap, not a leftover click from the last swipe.
      lastSwipeAt = -Infinity;
      // "isPrimary" is false for a second finger, which means zooming.
      const isOneFinger = event.pointerType === "touch" && event.isPrimary;
      start = isOneFinger ? { x: event.clientX, y: event.clientY } : null;
    });
    // The browser took over, for example to scroll the page up or down.
    stage.addEventListener("pointercancel", function () {
      start = null;
    });
    stage.addEventListener("pointerup", function (event) {
      if (!start || !canRotate) return;
      const movedX = event.clientX - start.x;
      const movedY = event.clientY - start.y;
      start = null;
      if (Math.abs(movedX) < SWIPE_DISTANCE || Math.abs(movedX) <= Math.abs(movedY)) return;
      lastSwipeAt = performance.now();
      slideByHand(movedX > 0 ? "left" : "right");
    });

    // Most browsers don't click after a swipe, but make sure: it must never open
    // a project. "true" makes this run before the card gets the click.
    stage.addEventListener("click", function (event) {
      if (performance.now() - lastSwipeAt > SWIPE_CLICK_MS) return;
      event.preventDefault();
      event.stopPropagation();
    }, true);
  }

  /* ----------------------------------------------------------------------
     Pausing
     ---------------------------------------------------------------------- */

  function setUpPausing() {
    // Only a mouse can hover. After a tap, touch screens would count as
    // hovering until the visitor taps somewhere else. The arrows count too, so
    // the cards don't move just before one is clicked.
    carousel.addEventListener("pointerenter", function (event) {
      isHovered = event.pointerType === "mouse";
      startHold();
    });
    // Normally "pointerenter" is enough, but it doesn't happen if the mouse is
    // already here when the Back button brings the page back.
    carousel.addEventListener("pointermove", function (event) {
      if (isHovered || event.pointerType !== "mouse") return;
      isHovered = true;
      startHold();
    });
    carousel.addEventListener("pointerleave", function () {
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

  function setUpContactButton() {
    const email = Site.socialLinks.find(function (link) {
      return link.icon === "email";
    });
    document.getElementById("contact-button").href = email.href;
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
    setUpArrows();
    setUpSwiping();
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

  // One class (or one job, see showExperience). Only the title is required.
  function createClassItem(course, headingTag) {
    const item = Site.createElement("li", "class-item");
    const heading = Site.createElement(headingTag, "class-item__heading");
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
    const items = courses.map(function (course) {
      return createClassItem(course, "h4");
    });
    list.append(...items);
    group.append(list);
    if (courses.length > CLASSES_SHOWN) {
      group.append(createShowAllButton(subject.subject, courses, items));
    }
    return group;
  }

  // Hides all but a few classes and returns the button that shows the rest.
  // Classes marked "featured" in the file stay visible, or else the first few.
  function createShowAllButton(subjectName, courses, items) {
    const hasFeatured = courses.some(function (course) {
      return course.featured === true;
    });
    const extraItems = items.filter(function (item, index) {
      return hasFeatured ? courses[index].featured !== true : index >= CLASSES_SHOWN;
    });

    const button = Site.createElement("button", "classes__toggle");
    button.type = "button";
    function setExpanded(isExpanded) {
      extraItems.forEach(function (item) {
        item.hidden = !isExpanded;
      });
      button.setAttribute("aria-expanded", String(isExpanded));
      button.textContent = isExpanded
        ? "Show fewer " + subjectName + " classes"
        : "Show all " + items.length + " " + subjectName + " classes";
    }
    button.addEventListener("click", function () {
      setExpanded(button.getAttribute("aria-expanded") !== "true");
      // Shortening the list can move the button off the screen.
      button.scrollIntoView({ block: "nearest" });
    });
    setExpanded(false);
    return button;
  }

  // The jobs use the same boxes as the classes.
  async function showExperience() {
    const container = document.getElementById("experience-list");
    try {
      const jobs = await Site.loadJSON("data/experience.json");
      const list = Site.createElement("ul", "classes__list");
      list.append(...jobs.map(function (job) {
        return createClassItem(
          { code: job.organization, title: job.title, note: job.dates, description: job.description },
          "h3"
        );
      }));
      container.replaceChildren(list);
    } catch (error) {
      console.error("Could not show data/experience.json.", error);
      Site.showMessage(container, "The experience list couldn't be loaded. Please try reloading the page.");
    }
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
  setUpContactButton();
  setUpColorBoxFade();
  showCarousel();
  showExperience();
  showClasses(); // loads on its own, so a problem in one doesn't stop the other
})();
