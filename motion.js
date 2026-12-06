// Sumanpa Academy: image motion, photo gallery, reading progress and "Keep reading".
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var isArticle = !!document.querySelector("article");

  // ---------- Reveal photos and cards as they scroll into view ----------
  var io = ("IntersectionObserver" in window) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target;
      var go = function () { el.classList.add("mx-in"); };
      if (el.tagName === "IMG" && !el.complete) { el.addEventListener("load", go, { once: true }); setTimeout(go, 1200); }
      else go();
      io.unobserve(el);
    });
  }, { threshold: 0.15, rootMargin: "0px 0px -6% 0px" }) : null;

  function watch(el, cls, delay) {
    if (!el || el.dataset.mx) return;
    el.dataset.mx = "1";
    if (reduce || !io) return;
    el.classList.add(cls);
    if (delay) el.style.transitionDelay = delay + "ms";
    io.observe(el);
  }

  var PHOTO_SEL = "article img, .slide img, .photos img";
  function scan(root) {
    (root || document).querySelectorAll(PHOTO_SEL).forEach(function (img) { watch(img, "mx-img"); });
    (root || document).querySelectorAll("article figcaption").forEach(function (c) { watch(c, "mx-up", 250); });
    (root || document).querySelectorAll(".grid .card").forEach(function (card, i) { watch(card, "mx-up", (i % 3) * 120); });
  }
  scan();

  // List pages draw their cards after loading, so watch for them
  var grid = document.getElementById("articles");
  if (grid && "MutationObserver" in window) new MutationObserver(function () { scan(grid); }).observe(grid, { childList: true });

  // ---------- Full-screen photo gallery on articles ----------
  var photos = [].slice.call(document.querySelectorAll(PHOTO_SEL));
  if (photos.length) {
    var lb = document.createElement("div");
    lb.className = "mx-lb";
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.setAttribute("aria-label", "Photo gallery");
    lb.innerHTML = '<figure><img alt="" /><span class="mx-count"></span><figcaption></figcaption></figure>' +
      '<button class="mx-close" aria-label="Close gallery">&times;</button>' +
      '<button class="mx-prev" aria-label="Previous photo">&#8249;</button>' +
      '<button class="mx-next" aria-label="Next photo">&#8250;</button>';
    document.body.appendChild(lb);
    var big = lb.querySelector("img"), cap = lb.querySelector("figcaption"), count = lb.querySelector(".mx-count");
    var prevBtn = lb.querySelector(".mx-prev"), nextBtn = lb.querySelector(".mx-next");
    var at = 0, lastFocus = null;
    if (photos.length < 2) { prevBtn.hidden = true; nextBtn.hidden = true; }

    function captionFor(img) {
      var f = img.closest("figure");
      var c = f && f.querySelector("figcaption");
      return (c && c.textContent.trim()) || img.alt || "";
    }
    function show(i) {
      at = (i + photos.length) % photos.length;
      var img = photos[at];
      big.classList.remove("ready");
      big.onload = function () { big.classList.add("ready"); };
      big.src = img.currentSrc || img.src;
      big.alt = img.alt || "";
      if (big.complete) big.classList.add("ready");
      cap.textContent = captionFor(img);
      count.textContent = photos.length > 1 ? (at + 1) + " / " + photos.length : "";
    }
    function open(i) {
      lastFocus = document.activeElement;
      show(i);
      lb.classList.add("open");
      document.documentElement.style.overflow = "hidden";
      setTimeout(function () { lb.querySelector(".mx-close").focus(); }, 60);
    }
    function close() {
      lb.classList.remove("open");
      document.documentElement.style.overflow = "";
      if (lastFocus) lastFocus.focus();
    }

    photos.forEach(function (img, i) {
      img.classList.add("mx-zoomable");
      img.setAttribute("tabindex", "0");
      img.setAttribute("role", "button");
      img.setAttribute("aria-label", "Open photo: " + (captionFor(img) || "photo " + (i + 1)));
      img.addEventListener("click", function () { open(i); });
      img.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(i); } });
    });
    lb.querySelector(".mx-close").addEventListener("click", close);
    prevBtn.addEventListener("click", function (e) { e.stopPropagation(); show(at - 1); });
    nextBtn.addEventListener("click", function (e) { e.stopPropagation(); show(at + 1); });
    lb.addEventListener("click", function (e) { if (e.target === lb || e.target.tagName === "FIGURE") close(); });
    document.addEventListener("keydown", function (e) {
      if (!lb.classList.contains("open")) return;
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft") show(at - 1);
      else if (e.key === "ArrowRight") show(at + 1);
      else if (e.key === "Tab") { // keep focus inside the gallery
        var f = [].slice.call(lb.querySelectorAll("button:not([hidden])"));
        var i = f.indexOf(document.activeElement);
        e.preventDefault();
        f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    });
    // Swipe on phones
    var sx = null;
    lb.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 50) show(at + (dx < 0 ? 1 : -1));
      sx = null;
    });
  }

  // ---------- Reading progress bar on articles ----------
  if (isArticle && !reduce) {
    var bar = document.createElement("div");
    bar.className = "mx-progress";
    bar.setAttribute("aria-hidden", "true");
    document.body.appendChild(bar);
    var art = document.querySelectorAll("article");
    var lastArt = art[art.length - 1];
    var ticking = false;
    function update() {
      var top = document.querySelector("article").getBoundingClientRect().top + window.scrollY;
      var end = lastArt.getBoundingClientRect().bottom + window.scrollY - window.innerHeight;
      var p = Math.min(1, Math.max(0, (window.scrollY - top + window.innerHeight * 0.3) / Math.max(1, end - top)));
      bar.style.transform = "scaleX(" + p + ")";
      ticking = false;
    }
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  // ---------- Keep reading: three more articles at the end ----------
  var list = window.SUMANPA_ARTICLES || [];
  var here = location.pathname.replace(/\.html$/, "").replace(/\/$/, "");
  var more = document.querySelector("nav.more");
  if (isArticle && more && list.length > 1) {
    var mine = list.filter(function (a) { return a.url === here; })[0];
    var others = list.filter(function (a) { return a.url !== here; });
    if (mine) {
      // Same section first, then the newest from other sections
      others.sort(function (a, b) { return (b.section === mine.section) - (a.section === mine.section); });
    }
    var pick = others.slice(0, 3);
    var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
    var sec = document.createElement("section");
    sec.className = "mx-keep";
    sec.setAttribute("aria-label", "Keep reading");
    sec.innerHTML = "<h2>Keep reading</h2><p>More from Sumanpa Academy.</p><div class=\"mx-keep-grid\">" +
      pick.map(function (a) {
        return '<a href="' + esc(a.url) + '"><div class="mx-cover"><img src="' + esc(a.cover) + '" alt="" loading="lazy" /></div>' +
          '<div class="mx-body"><span class="mx-sec">' + esc(a.section) + '</span><h3>' + esc(a.title) + '</h3><span class="mx-date">' + esc(a.date) + "</span></div></a>";
      }).join("") + "</div>";
    more.parentNode.insertBefore(sec, more);
    sec.querySelectorAll(".mx-keep-grid a").forEach(function (a, i) { watch(a, "mx-up", i * 120); });
  }
})();
