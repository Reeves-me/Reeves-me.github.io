/* projects.js: project cards and their popups. Uses helpers from main.js.
   All the project text comes from data/projects.json. */

(function () {
  "use strict";

  const grid = document.getElementById("project-grid");
  let projects = []; // filled in by showProjects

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

  // Optional short parts with their own small heading, such as "My role".
  function addSections(sections, body) {
    if (!Array.isArray(sections)) return;
    sections.forEach(function (section) {
      if (!section || !Site.isFilledText(section.heading) || !Site.isFilledText(section.text)) return;
      body.append(Site.createElement("h3", "project-section", section.heading));
      Site.addParagraphs(body, section.text);
    });
  }

  // Everything below the title. openPopup adds the image and title itself.
  function buildDetails(project, body) {
    const tags = Site.toTextList(project.tags);
    if (tags.length) body.append(createTags(tags));

    Site.addParagraphs(body, project.description);
    addSections(project.sections, body);
    Site.addGallery(body, project.images, project.title);

    const links = Site.createElement("div", "project-links");
    if (isWebAddress(project.demo)) {
      const demo = Site.createElement("a", "social-link project-github", "Try it live");
      demo.href = project.demo.trim();
      demo.target = "_blank";
      demo.rel = "noopener noreferrer";
      demo.setAttribute("aria-label", "Try it live (opens in a new tab)");
      links.append(demo);
    }
    if (isWebAddress(project.github)) links.append(createGithubLink(project.github));
    if (links.children.length) body.append(links);
  }

  function popupOptions(project, trigger) {
    return {
      id: project.id,
      title: project.title,
      image: project.image,
      imagePosition: project.imagePosition,
      trigger: trigger,
      neighbors: Site.findNeighbors(projects, project),
      build: function (body) {
        buildDetails(project, body);
      }
    };
  }

  function openProject(project, button) {
    Site.openPopup(popupOptions(project, button));
  }

  async function showProjects() {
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
