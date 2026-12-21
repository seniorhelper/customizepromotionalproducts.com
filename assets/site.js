/* customizepromotionalproducts.com - quote form with art upload.
   Posts to our own lead server (Lead Net). No third-party form service. */
(function () {
  "use strict";
  var LEAD = "https://clients.eyetoad.com/lead/send.php";
  var OK_EXT = ["jpg", "jpeg", "png", "webp", "gif", "pdf"];
  var MAX_FILES = 5, MAX_BYTES = 12 * 1024 * 1024;
  var shown = Date.now();

  function ext(n) { var m = /\.([a-z0-9]+)$/i.exec(n || ""); return m ? m[1].toLowerCase() : ""; }
  function kb(b) { return b > 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB"; }
  function track(name, p) { try { if (window.gtag) { window.gtag("event", name, p || {}); } } catch (e) { /* ignore */ } }

  function checkFiles(list) {
    var good = [], notes = [];
    for (var i = 0; i < list.length; i++) {
      var f = list[i], e = ext(f.name);
      if (OK_EXT.indexOf(e) === -1) { notes.push({ t: f.name + ": this file type cannot be sent here. Save it as a PDF or PNG.", bad: true }); continue; }
      if (f.size > MAX_BYTES) { notes.push({ t: f.name + ": over 12 MB. Send a smaller copy.", bad: true }); continue; }
      if (good.length >= MAX_FILES) { notes.push({ t: f.name + ": only 5 files per request.", bad: true }); continue; }
      good.push(f); notes.push({ t: f.name + " (" + kb(f.size) + ")", bad: false });
    }
    return { good: good, notes: notes };
  }

  function setup(form) {
    var input = form.querySelector('input[type=file]');
    var drop = form.querySelector(".drop");
    var listEl = form.querySelector(".files");
    var msg = form.querySelector(".msg");
    var btn = form.querySelector("button[type=submit]");
    var picked = [];

    function show(res) {
      picked = res.good;
      listEl.textContent = "";
      res.notes.forEach(function (n) {
        var li = document.createElement("li"); li.textContent = n.t; if (n.bad) { li.className = "bad"; } listEl.appendChild(li);
      });
    }
    if (input) {
      input.addEventListener("change", function () { show(checkFiles(input.files)); });
    }
    if (drop && input) {
      ["dragenter", "dragover"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add("over"); }); });
      ["dragleave", "drop"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove("over"); }); });
      drop.addEventListener("drop", function (e) {
        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) { show(checkFiles(e.dataTransfer.files)); try { input.value = ""; } catch (x) { /* ignore */ } }
      });
    }
    function say(kind, text) { msg.className = "msg " + kind; msg.textContent = text; msg.setAttribute("tabindex", "-1"); msg.focus(); }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.reportValidity()) { return; }
      var hp = form.querySelector('[name="_honey"]');
      if (hp && hp.value.trim()) { say("ok", "Thank you. Your request was sent."); form.reset(); return; }
      var fd = new FormData();
      Array.prototype.forEach.call(form.elements, function (el) {
        if (!el.name || el.type === "file" || el.name === "_honey") { return; }
        if (el.type === "checkbox") { if (el.checked) { fd.append(el.name, "yes"); } return; }
        if (el.value) { fd.append(el.name, el.value); }
      });
      picked.forEach(function (f) { fd.append("art[]", f, f.name); });
      var site = location.hostname.replace(/^www\./, "");
      fd.append("site", site);
      fd.append("page", location.pathname.slice(0, 300));
      fd.append("_t", String(shown));
      fd.append("_subject", "Quote request - " + (fd.get("product") || "promotional products") + " - " + site);
      fd.append("lead_device", window.innerWidth < 760 ? "phone" : "desktop");
      fd.append("art_files", picked.length ? picked.length + " file(s) attached" : "none yet");
      try {
        var q = new URLSearchParams(location.search);
        ["utm_source", "utm_medium", "utm_campaign", "gclid"].forEach(function (k) { var v = q.get(k); if (v) { fd.append("lead_" + k, v.slice(0, 120)); } });
      } catch (x) { /* ignore */ }

      btn.disabled = true; var label = btn.textContent; btn.textContent = picked.length ? "Sending your art..." : "Sending...";
      var wait = Math.max(0, 3200 - (Date.now() - shown));
      function post() {
        return fetch(LEAD, { method: "POST", body: fd, headers: { "Accept": "application/json" }, credentials: "omit" })
          .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (r.ok && j && j.ok) { return j; } throw new Error("lead " + r.status); }); });
      }
      new Promise(function (res) { setTimeout(res, wait); })
        .then(post)
        .catch(function () { return new Promise(function (res) { setTimeout(res, 1500); }).then(post); })
        .then(function () {
          track("generate_lead", { form: form.id || "quote", product: String(fd.get("product") || "").slice(0, 80), files: picked.length });
          form.reset(); picked = []; listEl.textContent = "";
          say("ok", "Got it. Your request and art were sent. Watch your email for your price and proof.");
        })
        .catch(function () {
          track("lead_error", { form: form.id || "quote" });
          say("err", "Sorry, that did not send. Please try again in a minute. If it keeps failing, email info@eyetoad.com and attach your art.");
        })
        .then(function () { btn.disabled = false; btn.textContent = label; });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    Array.prototype.forEach.call(document.querySelectorAll("form.qf-form"), setup);
    // Prefill product from ?product= on the order page.
    try {
      var p = new URLSearchParams(location.search).get("product");
      var el = document.querySelector('form.qf-form [name="product"]');
      if (p && el && !el.value) { el.value = p.slice(0, 80); }
    } catch (e) { /* ignore */ }
  });
})();
