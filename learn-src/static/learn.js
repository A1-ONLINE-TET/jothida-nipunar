// ஜோதிடம் கற்போம் — சிறு தேர்வு + முன்னேற்றம் (சாதனத்தில் மட்டும்: localStorage "jn_learn_done").
(function () {
  "use strict";
  var KEY = "jn_learn_done";
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || "[]") || []; } catch (e) { return []; } }
  function save(a) { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch (e) {} }
  function markDone(slug) { var a = load(); if (a.indexOf(slug) < 0) { a.push(slug); save(a); } }

  // முதல் பக்கம்: முடிந்த பாடங்கள் + முன்னேற்றப் பட்டை + "தொடர்"
  var lessons = document.querySelectorAll("[data-learn-lesson]");
  if (lessons.length) {
    var done = load(), count = 0, firstOpen = null;
    for (var i = 0; i < lessons.length; i++) {
      var s = lessons[i].getAttribute("data-learn-lesson");
      if (done.indexOf(s) >= 0) { lessons[i].classList.add("done"); count++; }
      else if (!firstOpen) firstOpen = lessons[i];
    }
    var pr = document.querySelector("[data-learn-progress]");
    if (pr && count) {
      pr.querySelector("i").style.width = Math.round((count / lessons.length) * 100) + "%";
      pr.querySelector(".prog-t").textContent = count + " / " + lessons.length + " பாடங்கள் முடிந்தன";
      var st = document.querySelector("[data-learn-start]");
      if (st) {
        if (firstOpen) { st.href = firstOpen.getAttribute("href"); st.textContent = "தொடர்ந்து படி — பாடம் " + firstOpen.querySelector(".ls-n").textContent; }
        else st.textContent = "எல்லாப் பாடங்களும் முடிந்தன — மீண்டும் படி";
      }
    }
  }

  // பாடப் பக்கம்: தேர்வு
  var form = document.querySelector(".qz");
  if (form) {
    var slug = document.body.getAttribute("data-slug");
    var answers = JSON.parse(form.getAttribute("data-answers"));
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var score = 0, missing = 0;
      for (var q = 0; q < answers.length; q++) {
        var fs = form.querySelector('[data-q="' + q + '"]');
        var opts = fs.querySelectorAll(".qz-o");
        var sel = fs.querySelector("input:checked");
        for (var k = 0; k < opts.length; k++) opts[k].classList.remove("ok", "bad");
        if (!sel) { missing++; continue; }
        var v = +sel.value;
        if (v === answers[q]) score++; else opts[v].classList.add("bad");
        opts[answers[q]].classList.add("ok");
        fs.querySelector(".qz-why").hidden = false;
      }
      var res = form.querySelector(".qz-res");
      if (missing) { res.className = "qz-res fail"; res.textContent = "எல்லாக் கேள்விகளுக்கும் விடை தேர்ந்தெடுங்கள் (" + missing + " மீதம்)."; return; }
      var pass = score >= answers.length - 1;
      res.className = "qz-res " + (pass ? "pass" : "fail");
      res.textContent = score + " / " + answers.length + " சரி. " + (pass ? "அருமை! இந்தப் பாடம் முடிந்ததாகக் குறிக்கப்பட்டது." : "விளக்கங்களைப் படித்து மீண்டும் முயலுங்கள்.");
      if (pass && slug) markDone(slug);
    });
  }
})();
