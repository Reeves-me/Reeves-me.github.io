/* hobbies.js: hobby cards and their popups. Uses helpers from main.js.
   All the hobby text comes from data/hobbies.json. */

(function () {
  "use strict";

  const grid = document.getElementById("hobby-grid");
  let hobbies = []; // filled in by showHobbies

  function popupOptions(hobby, trigger) {
    return {
      id: hobby.id,
      title: hobby.title,
      image: hobby.image,
      imagePosition: hobby.imagePosition,
      trigger: trigger,
      neighbors: Site.findNeighbors(hobbies, hobby),
      // openPopup adds the image and title itself; this adds what goes below.
      build: function (body) {
        Site.addParagraphs(body, hobby.current);
        Site.addGallery(body, hobby.images, hobby.title);
      }
    };
  }

  function openHobby(hobby, button) {
    Site.openPopup(popupOptions(hobby, button));
  }

  async function showHobbies() {
    try {
      hobbies = await Site.loadEntries("data/hobbies.json");
    } catch (error) {
      // loadEntries has already explained the problem in the console.
      Site.showMessage(grid, "The hobbies couldn't be loaded. Please try reloading the page.");
      return;
    }

    if (!hobbies.length) {
      Site.showMessage(grid, "No hobbies to show yet.");
      return;
    }

    // Hobby cards have no summary line, so createCard shows photo and title only.
    grid.replaceChildren(...hobbies.map(function (hobby) {
      return Site.createCard(hobby, openHobby);
    }));

    // After the cards exist, so a shared #<id> link can return focus to its card.
    Site.connectPopupsToHash(function (id) {
      const hobby = hobbies.find(function (item) {
        return item.id === id;
      });
      return hobby ? popupOptions(hobby) : null;
    });
  }

  showHobbies();
})();
