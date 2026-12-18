// Sumanpa Academy: counts page visits (no names, no IP addresses).
(function () {
  try {
    if (location.pathname.indexOf("/admin") === 0 || navigator.webdriver) return;
    if (!/sumanpaacademy\.com$/.test(location.hostname)) return; // only count the real site
    try { if (localStorage.getItem("sa_notrack") === "1") return; } catch (e) {} // the owner's own devices
    var vid = null;
    try {
      vid = localStorage.getItem("sa_vid");
      if (!vid) {
        vid = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : (Date.now() + "-" + Math.random().toString(36).slice(2));
        localStorage.setItem("sa_vid", vid);
      }
    } catch (e) {}
    var ref = null;
    try {
      if (document.referrer) {
        var r = new URL(document.referrer);
        if (r.hostname.replace(/^www\./, "") !== location.hostname.replace(/^www\./, "")) ref = r.hostname.replace(/^www\./, "");
      }
      var src = new URLSearchParams(location.search).get("utm_source");
      if (!ref && src) ref = src;
    } catch (e) {}
    var path = location.pathname.replace(/\.html$/, "").replace(/\/index$/, "/") || "/";
    var device = /iPad|Tablet/i.test(navigator.userAgent) ? "tablet" : (/Mobi|Android|iPhone/i.test(navigator.userAgent) ? "phone" : "computer");
    fetch("https://sdkdkefxhvotegfyeosp.supabase.co/rest/v1/page_views", {
      method: "POST",
      keepalive: true,
      headers: { "apikey": "sb_publishable_JhJg5PsKhjwkhNQoaYhxhQ_VdXyM92X", "Content-Type": "application/json", "Prefer": "return=minimal" },
      body: JSON.stringify({ path: path, referrer: ref, visitor: vid, device: device })
    }).catch(function () {});
  } catch (e) {}
})();
