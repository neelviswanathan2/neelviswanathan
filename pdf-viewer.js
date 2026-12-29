import * as pdfjsLib from "./assets/pdfjs/pdf.min.js";

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL("./assets/pdfjs/pdf.worker.min.js", import.meta.url).href;

function setStatus(viewer, text) {
  var status = viewer.querySelector(".pdf-status");
  if (status) status.textContent = text;
}

async function renderViewer(viewer) {
  if (viewer.dataset.ready === "1" || viewer.dataset.loading === "1") return;
  viewer.dataset.loading = "1";
  var url = viewer.getAttribute("data-pdf");
  var scroll = viewer.querySelector(".pdf-scroll");
  if (!url || !scroll) return;
  setStatus(viewer, "Opening report");
  try {
    var pdf = await pdfjsLib.getDocument({
      url: url,
      cMapUrl: new URL("./assets/pdfjs/cmaps/", import.meta.url).href,
      cMapPacked: true,
      standardFontDataUrl: new URL("./assets/pdfjs/standard_fonts/", import.meta.url).href
    }).promise;
    scroll.innerHTML = "";
    var width = Math.max(280, scroll.clientWidth - 16);
    for (var pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
      var page = await pdf.getPage(pageNum);
      var unscaled = page.getViewport({ scale: 1 });
      var scale = width / unscaled.width;
      var viewport = page.getViewport({ scale: scale });
      var canvas = document.createElement("canvas");
      var context = canvas.getContext("2d", { alpha: false });
      var outputScale = window.devicePixelRatio || 1;
      canvas.width = Math.floor(viewport.width * outputScale);
      canvas.height = Math.floor(viewport.height * outputScale);
      canvas.style.width = Math.floor(viewport.width) + "px";
      canvas.style.height = Math.floor(viewport.height) + "px";
      canvas.setAttribute("aria-label", "Page " + pageNum + " of " + pdf.numPages);
      scroll.appendChild(canvas);
      await page.render({
        canvasContext: context,
        viewport: viewport,
        transform: outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : null
      }).promise;
    }
    viewer.dataset.ready = "1";
    viewer.dataset.pages = String(pdf.numPages);
  } catch (err) {
    var fallback = viewer.getAttribute("data-fallback");
    if (fallback && scroll) {
      scroll.innerHTML = "";
      var link = document.createElement("a");
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      var image = document.createElement("img");
      image.className = "pdf-placeholder";
      image.src = fallback;
      image.alt = "First page of the resume";
      link.appendChild(image);
      scroll.appendChild(link);
    } else {
      setStatus(viewer, "The report could not be displayed here. Use Download or Open in new tab.");
    }
    viewer.dataset.loading = "0";
    return;
  }
  viewer.dataset.loading = "0";
}

function viewers() {
  return Array.prototype.slice.call(document.querySelectorAll(".pdf-viewer"));
}

function maybeRenderVisible() {
  viewers().forEach(function (viewer) {
    if (viewer.closest("[hidden]")) return;
    if (viewer.dataset.ondemand === "1" && viewer.dataset.open !== "1") return;
    var rect = viewer.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return;
    if (rect.top < window.innerHeight + 480 && rect.bottom > -480) {
      renderViewer(viewer);
    }
  });
}

function observeViewers() {
  if ("IntersectionObserver" in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) renderViewer(entry.target);
      });
    }, { rootMargin: "480px 0px" });
    viewers().forEach(function (viewer) {
      if (viewer.dataset.ondemand === "1") return;
      observer.observe(viewer);
    });
  } else {
    viewers().forEach(function (viewer) {
      if (viewer.dataset.ondemand !== "1") renderViewer(viewer);
    });
  }
}

document.addEventListener("click", function (event) {
  var button = event.target.closest("[data-open-deck]");
  if (!button) return;
  var viewer = document.querySelector(button.getAttribute("data-open-deck"));
  if (!viewer) return;
  viewer.hidden = false;
  viewer.dataset.open = "1";
  viewer.dataset.ready = "0";
  viewer.setAttribute("data-pdf", button.getAttribute("data-pdf"));
  var title = viewer.querySelector(".pdf-scroll");
  if (title) title.setAttribute("aria-label", button.getAttribute("data-title") || "Report");
  renderViewer(viewer);
  viewer.scrollIntoView({ block: "start" });
});

observeViewers();
window.addEventListener("scroll", maybeRenderVisible, { passive: true });
window.addEventListener("load", maybeRenderVisible);
window.addEventListener("resume-open", function () {
  setTimeout(maybeRenderVisible, 60);
});
window.addEventListener("hashchange", function () {
  setTimeout(maybeRenderVisible, 60);
});

var resizeTimer = null;
window.addEventListener("resize", function () {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(function () {
    viewers().forEach(function (viewer) {
      if (viewer.dataset.ready === "1") {
        viewer.dataset.ready = "0";
        renderViewer(viewer);
      }
    });
  }, 200);
});
