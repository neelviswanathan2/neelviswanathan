(function () {
  var tablist = document.querySelector("[role='tablist']");
  var tabs = tablist ? Array.prototype.slice.call(tablist.querySelectorAll("[role='tab']")) : [];
  var panels = Array.prototype.slice.call(document.querySelectorAll("[role='tabpanel']"));
  var aliases = {
    research: "industry",
    "academic-research": "academic",
    "tab-about": "about",
    "tab-industry": "industry",
    "tab-academic": "academic",
    "tab-presentations": "presentations",
    presentations: "presentations",
    "tab-pollhub": "pollhub",
    "tab-experience": "experience",
    "tab-methods": "methods",
    "tab-resume": "resume",
    "tab-contact": "contact",
    resume: "resume"
  };

  function panelIdFromHash() {
    var raw = (location.hash || "#tab-about").replace("#", "");
    return aliases[raw] || raw || "about";
  }

  function activate(id, focusTab) {
    var match = tabs.filter(function (tab) {
      return tab.getAttribute("data-tab") === id;
    })[0];
    if (!match) {
      id = "about";
      match = tabs[0];
    }
    tabs.forEach(function (tab) {
      var selected = tab === match;
      tab.setAttribute("aria-selected", selected ? "true" : "false");
      tab.tabIndex = selected ? 0 : -1;
    });
    panels.forEach(function (panel) {
      var selected = panel.id === id;
      panel.classList.toggle("is-active", selected);
      panel.hidden = !selected;
    });
    if (match && tablist) {
      var left = match.offsetLeft - (tablist.clientWidth - match.offsetWidth) / 2;
      tablist.scrollLeft = Math.max(0, left);
    }
    if (focusTab && match) match.focus();
    if (history.replaceState) {
      history.replaceState(null, "", id === "resume" ? "#resume" : id === "presentations" ? "#presentations" : "#tab-" + id);
    }
    window.scrollTo(0, 0);
    if (id === "resume") loadResumeViewer();
  }

  function loadResumeViewer() {
    if (window.matchMedia("(max-width: 640px)").matches) return;
    if (document.querySelector("script[data-pdf-viewer]")) {
      window.dispatchEvent(new Event("resume-open"));
      return;
    }
    var script = document.createElement("script");
    script.type = "module";
    script.src = "pdf-viewer.js?v=26";
    script.dataset.pdfViewer = "1";
    document.body.appendChild(script);
  }

  if (tabs.length) {
    tabs.forEach(function (tab, index) {
      tab.addEventListener("click", function () {
        activate(tab.getAttribute("data-tab"), false);
      });
      tab.addEventListener("keydown", function (event) {
        var next = index;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % tabs.length;
        else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = tabs.length - 1;
        else return;
        event.preventDefault();
        activate(tabs[next].getAttribute("data-tab"), true);
      });
    });
    activate(panelIdFromHash(), false);
    window.addEventListener("hashchange", function () {
      activate(panelIdFromHash(), false);
    });
    window.addEventListener("load", function () {
      window.scrollTo(0, 0);
    });
  }

  var sidebar = document.querySelector(".sidebar");
  var toggle = document.querySelector(".sidebar-toggle");
  if (sidebar && toggle) {
    toggle.addEventListener("click", function () {
      var open = sidebar.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.textContent = open ? "Hide contacts" : "Show contacts";
    });
  }

  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
