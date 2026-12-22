/* projects.js: project cards and their popups. Uses helpers from main.js.
   All the project text comes from data/projects.json. */

(function () {
  "use strict";

  const grid = document.getElementById("project-grid");

  // Only real web addresses become links. This blocks things like
  // "javascript:" addresses, which would run code when clicked.
  function isWebAddress(value) {
    return typeof value === "string" && /^https?:\/\//i.test(value.trim());
  }

  function createTags(tags) {
    const list = Site.createElement("ul", "project-tags");
    list.setAttribute("aria-label", "Skills");
    tags.forEach(function (tag) {
      list.append(Site.createElement("li", "project-tag", tag));
    });
    return list;
  }

  function createGithubLink(url) {
    const link = Site.createSocialLink(
      { name: "View on GitHub", icon: "github", href: url.trim(), external: true },
      true
    );
    link.classList.add("project-github");
    return link;
  }

  // Everything below the title. openPopup adds the image and title itself.
  function buildDetails(project, body) {
    const tags = Site.toTextList(project.tags);
    if (tags.length) body.append(createTags(tags));

    Site.addParagraphs(body, project.description);
    Site.addGallery(body, project.images, project.title);

    if (isWebAddress(project.github)) body.append(createGithubLink(project.github));
  }

  function popupOptions(project, trigger) {
    return {
      id: project.id,
      title: project.title,
      image: project.image,
      trigger: trigger,
      build: function (body) {
        buildDetails(project, body);
      }
    };
  }

  function openProject(project, button) {
    Site.openPopup(popupOptions(project, button));
  }

  async function showProjects() {
    let projects;
    try {
      projects = await Site.loadEntries("data/projects.json");
    } catch (error) {
      // loadEntries has already explained the problem in the console.
      Site.showMessage(grid, "The projects couldn't be loaded. Please try reloading the page.");
      return;
    }

    if (!projects.length) {
      Site.showMessage(grid, "No projects to show yet.");
      return;
    }

    grid.replaceChildren(...projects.map(function (project) {
      return Site.createCard(project, openProject);
    }));

    // After the cards exist, so a shared #<id> link can return focus to its card.
    Site.connectPopupsToHash(function (id) {
      const project = projects.find(function (item) {
        return item.id === id;
      });
      return project ? popupOptions(project) : null;
    });
  }

  showProjects();
})();
