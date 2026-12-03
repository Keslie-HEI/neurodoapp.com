/* NeuroDo landing page. Plain JavaScript, no libraries. */

/* ============================================================
   THINGS THAT CHANGE (brief B6). Change them here, in one place.
   The page's HTML holds the same values only as a fallback for
   when this script can't run.
   ============================================================ */
const CONFIG = {
  // Price range (section 16): $5 to $30 a month since Keslie's decision of Nov 26 (NeuroDo-FULL-BLUEPRINT.md, "Price and billing").
  priceLow: "$5",
  priceHigh: "$30",
  priceStandard: "$10",
  priceCoversOther: "$20",       // "$20 covers one other person,"
  priceCoversTwo: "$30",         // "and $30 covers two."
  // Under the top button (section 1).
  platforms: "Android and iPhone are both on the way. We'll email you when we're ready for you.",

  // Tester sign-ups (brief B3): NeuroDo's own Supabase project. The page can only ADD a row (email, phone, and whether they want to test);
  // the database rules stop it from reading, changing or deleting anything.
  // TESTER SPOTS: true while the first 25 Android + 25 iPhone tester spots are open. Set to false when they are full:
  // the tester choice and the "first 25 testers" lines disappear, and the phone choice stays.
  testersOpen: true,
  signupTable: "tester_signups",  // or "waitlist", if Keslie chooses that table instead
  supabaseUrl: "https://kpmxmxmwuaxhylnngqyl.supabase.co",
  supabaseKey: "sb_publishable_KooV4x_m4KA7k_LrLHvVJQ_-qpvCZrY", // publishable key: meant to be public
};

/* The sign-up messages. The first two are Keslie's words (brief, part C). */
const WORDS = {
  sent: "You're on the waitlist, and you asked to be a tester. We'll email you when we're ready for you.",
  sentWaitlist: "You're on the waitlist. We'll email you when we're ready for you.",
  pickPhone: "Pick your phone, Android or iPhone.",
  androidEmail: "On Android, please use the email for your Google account, the one signed in on your phone. That is how we send you early access.",
  iphoneEmail: "On iPhone, any email works.",
  badEmail: "Check your email address and try again.",
  notThrough: "That didn't go through. Your email is still here, so you can try again in a moment.",
  sending: "Sending…",
};

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Fill in the values that change */
function applyConfig() {
  if (!CONFIG.testersOpen) document.querySelectorAll("[data-tester-only]").forEach((el) => { el.hidden = true; el.querySelectorAll("input").forEach((i) => { i.required = false; }); });
  document.querySelectorAll("[data-config]").forEach((el) => {
    const v = CONFIG[el.dataset.config];
    if (typeof v === "string") el.textContent = v;
  });
}

/* ---------- The sticky top bar's real height, so headings never hide under it */
function watchTopBar() {
  const bar = document.querySelector("[data-topbar]");
  if (!bar) return;
  const set = () => document.documentElement.style.setProperty("--bar-h", bar.offsetHeight + "px");
  set();
  if ("ResizeObserver" in window) new ResizeObserver(set).observe(bar);
  else window.addEventListener("resize", set);
}

/* ---------- Every [Become a tester] goes to the sign-up and puts the cursor in the email box */
function signupLinks() {
  const section = document.getElementById("become-a-tester");
  const input = document.getElementById("email");
  if (!section || !input) return;
  document.querySelectorAll("[data-signup]").forEach((a) => {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      section.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
      if (location.hash !== "#become-a-tester") history.pushState(null, "", "#become-a-tester");
      input.focus({ preventScroll: true });
    });
  });
}

/* ---------- Section 6: tabs (arrow keys move between them, as screen-reader users expect) */
function tabs() {
  document.querySelectorAll("[data-tabs]").forEach((list) => {
    const tabsEls = Array.from(list.querySelectorAll('[role="tab"]'));
    const show = (tab, focus) => {
      tabsEls.forEach((t) => {
        const on = t === tab;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(t.getAttribute("aria-controls"));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
    };
    tabsEls.forEach((t, i) => {
      t.addEventListener("click", () => show(t, false));
      t.addEventListener("keydown", (e) => {
        let n = null;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") n = (i + 1) % tabsEls.length;
        else if (e.key === "ArrowLeft" || e.key === "ArrowUp") n = (i - 1 + tabsEls.length) % tabsEls.length;
        else if (e.key === "Home") n = 0;
        else if (e.key === "End") n = tabsEls.length - 1;
        if (n === null) return;
        e.preventDefault();
        show(tabsEls[n], true);
      });
    });
  });
}

/* ---------- Section 6: each tab plays its steps one at a time, like a short video (Keslie, Nov 27).
   A finger taps the button marked [data-tap] on that screen, then the next step slides in. The last step taps,
   holds, and starts again. It plays only while it's on screen, and not at all for people who asked for less motion.
   Any arrow, dot, swipe or arrow key stops it; Play starts it again. Without this script every step shows at once. */
function stepPlayers() {
  const lists = Array.from(document.querySelectorAll(".action .panel > .steps"));
  if (!lists.length) return;
  const WAIT = 2500;      // on each step before the tap
  const PER_WORD = 200;   // a little longer for long captions (each word over 10)
  const TAP = 600;        // from the tap to the next step
  const HOLD = 3000;      // on the last step after its tap, before starting again
  const NS = "http://www.w3.org/2000/svg";
  const players = [];
  let paused = false;     // shared by the three tabs

  const svgIcon = (d) => {
    const s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("aria-hidden", "true");
    s.setAttribute("focusable", "false");
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", d);
    s.appendChild(p);
    return s;
  };
  const button = (cls, label) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = cls;
    if (label) b.setAttribute("aria-label", label);
    return b;
  };
  const PAUSE_ICON = "M6 4h4v16H6zM14 4h4v16h-4z";
  const PLAY_ICON = "M7 4l13 8-13 8z";

  const setPauseButtons = () => players.forEach((p) => p.updatePause());

  lists.forEach((ol) => {
    const panel = ol.closest(".panel");
    const steps = Array.from(ol.children);
    const n = steps.length;
    if (!panel || n < 2) return;
    const words = steps.map((s) => {
      const c = s.querySelector(".step-words");
      const num = c ? c.querySelector(".step-n") : null;
      const text = c ? c.textContent.replace(num ? num.textContent : "", "").trim() : "";
      return { text, count: text.split(/\s+/).filter(Boolean).length };
    });

    // Build: [prev] [the steps] [next], then the dots and Pause under the phone, then a polite live line.
    const box = document.createElement("div");
    box.className = "cx";
    ol.before(box);
    const prev = button("cx-arrow cx-prev", "Previous step");
    prev.appendChild(svgIcon("M15 5l-7 7 7 7"));
    const next = button("cx-arrow cx-next", "Next step");
    next.appendChild(svgIcon("M9 5l7 7-7 7"));
    const controls = document.createElement("div");
    controls.className = "cx-controls";
    const dotsBox = document.createElement("div");
    dotsBox.className = "cx-dots";
    const dots = steps.map((_, i) => {
      const d = button("cx-dot", `Step ${i + 1} of ${n}`);
      dotsBox.appendChild(d);
      return d;
    });
    const pauseBtn = button("cx-pause");
    const pauseLabel = document.createElement("span");
    controls.append(dotsBox, pauseBtn);
    const live = document.createElement("div");
    live.className = "cx-live";
    live.setAttribute("aria-live", "polite");
    box.append(prev, ol, next, controls, live);
    ol.classList.add("is-carousel");

    let idx = 0;
    let timers = [];
    let onScreen = false;
    const later = (ms, fn) => timers.push(setTimeout(fn, ms));
    const stop = () => { timers.forEach(clearTimeout); timers = []; };

    const clearTaps = (step) => {
      step.querySelectorAll(".tap-ring").forEach((r) => r.remove());
      step.querySelectorAll("[data-tap]").forEach((t) => {
        t.classList.remove("is-tapped");
        if (t.hasAttribute("data-tap-check")) t.classList.remove("on");
      });
    };
    const tap = (step) => {
      const t = step.querySelector("[data-tap]");
      if (!t) return;
      const ring = document.createElement("span");
      ring.className = "tap-ring";
      ring.setAttribute("aria-hidden", "true");
      t.appendChild(ring);
      t.classList.add("is-tapped");
      if (t.hasAttribute("data-tap-check")) t.classList.add("on");   // the box gets its tick
      setTimeout(() => t.classList.remove("is-tapped"), 220);
    };

    const show = (i) => {
      const old = steps[idx];
      idx = (i + n) % n;
      clearTaps(steps[idx]);
      steps.forEach((s, k) => {
        s.classList.toggle("is-current", k === idx);
        s.classList.toggle("is-before", k < idx);
      });
      dots.forEach((d, k) => {
        if (k === idx) d.setAttribute("aria-current", "step");
        else d.removeAttribute("aria-current");
      });
      if (old !== steps[idx]) setTimeout(() => { if (old !== steps[idx]) clearTaps(old); }, 450);
    };

    const canPlay = () => !paused && onScreen && !panel.hidden && !reducedMotion() && document.visibilityState === "visible";
    const play = () => {
      stop();
      if (!canPlay()) return;
      const step = steps[idx];
      const wait = WAIT + Math.max(0, words[idx].count - 10) * PER_WORD;
      const hasTap = !!step.querySelector("[data-tap]");
      const last = idx === n - 1;
      if (hasTap) later(wait, () => tap(step));
      later(wait + TAP + (last && hasTap ? HOLD : 0), () => { show(idx + 1); play(); });
    };

    // A person moved it: stop playing, and say where they are.
    const goByHand = (i) => {
      stop();
      if (!paused) { paused = true; setPauseButtons(); }
      show(i);
      live.textContent = "";
      setTimeout(() => { live.textContent = `Step ${idx + 1} of ${n}. ${words[idx].text}`; }, 60);
    };

    prev.addEventListener("click", () => goByHand(idx - 1));
    next.addEventListener("click", () => goByHand(idx + 1));
    dots.forEach((d, i) => d.addEventListener("click", () => goByHand(i)));
    box.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") goByHand(idx + 1);
      else if (e.key === "ArrowLeft") goByHand(idx - 1);
      else return;
      e.preventDefault();
    });
    pauseBtn.addEventListener("click", () => {
      paused = !paused;
      setPauseButtons();
      players.forEach((p) => p.play());
    });

    // Swipe left or right.
    let sx = null, sy = 0;
    ol.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      sx = e.clientX; sy = e.clientY;
    });
    ol.addEventListener("pointerup", (e) => {
      if (sx === null) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      sx = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) goByHand(idx + (dx < 0 ? 1 : -1));
    });
    ol.addEventListener("pointercancel", () => { sx = null; });

    // The phone as big as the room allows: on phones at least about 0.7 of the app's size, so its words can be read.
    const fit = () => {
      if (panel.hidden) return;
      const cs = getComputedStyle(box);
      const px = (name) => parseFloat(cs.getPropertyValue(name)) || 0;
      const ar = px("--ar"), ag = px("--ag"), bz = px("--bz"), cg = px("--cg");
      const wide = window.matchMedia("(min-width: 768px)").matches;
      const avail = panel.clientWidth - (parseFloat(cs.marginLeft) || 0) - (parseFloat(cs.marginRight) || 0);
      let room = avail - 2 * ar - 2 * ag - 2 * bz;
      if (wide) room -= cg + Math.min(300, avail * 0.3);   // leave the words a fair column
      const bar = document.querySelector("[data-topbar]");
      const tall = (window.innerHeight - (bar ? bar.offsetHeight : 64) - 80 - 2 * bz) / 800;
      const s = Math.max(0.3, Math.min(0.8, room / 360, Math.max(wide ? 0.55 : 0.66, tall)));
      box.style.setProperty("--s", s.toFixed(3));
    };

    const player = {
      play,
      fit,
      updatePause() {
        pauseLabel.textContent = paused ? "Play" : "Pause";
        pauseBtn.replaceChildren(svgIcon(paused ? PLAY_ICON : PAUSE_ICON), pauseLabel);
      },
      setOnScreen(v) { onScreen = v; if (v) play(); else stop(); },
    };
    players.push(player);
    player.updatePause();
    show(0);
    fit();

    // A tab opened: start this tab again from step 1. A tab closed: stop it.
    new MutationObserver(() => {
      stop();
      if (!panel.hidden) { show(0); fit(); play(); }
    }).observe(panel, { attributes: true, attributeFilter: ["hidden"] });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        entries.forEach((en) => player.setOnScreen(en.isIntersecting && en.intersectionRatio >= 0.3));
      }, { threshold: [0, 0.3, 0.6] }).observe(box);
    }
    if ("ResizeObserver" in window) new ResizeObserver(() => fit()).observe(panel);
  });

  let queued = false;
  window.addEventListener("resize", () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; players.forEach((p) => p.fit()); });
  });
  document.addEventListener("visibilitychange", () => players.forEach((p) => p.play()));
  const rm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const onRm = () => players.forEach((p) => p.play());
  if (rm.addEventListener) rm.addEventListener("change", onRm);
  else if (rm.addListener) rm.addListener(onRm);
}

/* ---------- Section 3: a rainbow line from every item to the bow, drawn from where each one really sits */
function hubLines() {
  const hub = document.querySelector("[data-hub]");
  if (!hub) return;
  const svg = hub.querySelector("[data-hub-lines]");
  const bow = hub.querySelector(".hub-bow");
  const items = Array.from(hub.querySelectorAll(".hub-item"));
  const NS = "http://www.w3.org/2000/svg";
  const stops = ["#FF6B6B", "#FFAE5C", "#FFE066", "#8EE37A", "#7FDDF0", "#7FA3FF", "#BB8CFF", "#FF8AD8"];

  const draw = () => {
    const box = hub.getBoundingClientRect();
    const w = box.width, h = box.height;
    if (!w || !h) return;
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.replaceChildren();
    const defs = document.createElementNS(NS, "defs");
    const grad = document.createElementNS(NS, "linearGradient");
    grad.id = "hub-rainbow";
    grad.setAttribute("gradientUnits", "userSpaceOnUse");
    grad.setAttribute("x1", "0"); grad.setAttribute("y1", "0");
    grad.setAttribute("x2", String(w)); grad.setAttribute("y2", "0");
    let minX = Infinity, maxX = -Infinity;
    stops.forEach((c, i) => {
      const s = document.createElementNS(NS, "stop");
      s.setAttribute("offset", String(i / (stops.length - 1)));
      s.setAttribute("stop-color", c);
      grad.appendChild(s);
    });
    defs.appendChild(grad);
    svg.appendChild(defs);

    const b = bow.getBoundingClientRect();
    const cx = b.left + b.width / 2 - box.left;
    const cy = b.top + b.height / 2 - box.top;
    const r = b.width / 2;
    items.forEach((it) => {
      const ir = it.getBoundingClientRect();
      const left = ir.left - box.left, right = ir.right - box.left;
      const midY = ir.top + ir.height / 2 - box.top;
      const onLeft = (left + right) / 2 < cx;
      const x0 = onLeft ? right : left;           // the item's edge that faces the bow
      const y0 = midY;
      let ux = x0 - cx, uy = y0 - cy;
      const len = Math.hypot(ux, uy) || 1;
      ux /= len; uy /= len;
      const x3 = cx + ux * r, y3 = cy + uy * r;   // where the line meets the bow's circle
      const dx = Math.abs(x0 - x3);
      const k = Math.max(dx * 0.5, 18);
      const c1x = x0 + (onLeft ? k : -k), c1y = y0;
      const c2x = x3 + ux * k * 0.8, c2y = y3 + uy * k * 0.8;
      const p = document.createElementNS(NS, "path");
      p.setAttribute("d", `M${x0.toFixed(1)} ${y0.toFixed(1)} C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${x3.toFixed(1)} ${y3.toFixed(1)}`);
      p.setAttribute("fill", "none");
      p.setAttribute("stroke", "url(#hub-rainbow)");
      p.setAttribute("stroke-width", "4");
      p.setAttribute("stroke-linecap", "round");
      p.dataset.line = "";
      svg.appendChild(p);
      minX = Math.min(minX, x0, x3); maxX = Math.max(maxX, x0, x3);
    });
    if (isFinite(minX) && maxX > minX) { grad.setAttribute("x1", minX.toFixed(1)); grad.setAttribute("x2", maxX.toFixed(1)); }
  };

  let queued = false;
  const later = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; draw(); });
  };
  draw();
  if ("ResizeObserver" in window) {
    // Drawn inside the observer, which runs after layout and before paint, so the lines never show out of place.
    const ro = new ResizeObserver(() => draw());
    ro.observe(hub);
    items.forEach((it) => ro.observe(it));
    ro.observe(bow);
  }
  window.addEventListener("resize", later);
  window.addEventListener("load", later);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(later);
}

/* ---------- Section 18: the sign-up */
const EMAIL_RE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/;

function signupForm() {
  const form = document.querySelector("[data-signup-form]");
  if (!form) return;
  const input = form.querySelector("input[type=email]");
  const button = form.querySelector("button[type=submit]");
  const msg = form.querySelector(".msg");
  let sending = false;

  const say = (text) => { msg.textContent = text; };
  const phoneHint = form.querySelector("#phone-hint");
  form.querySelectorAll("input[name=phone]").forEach((r) => r.addEventListener("change", () => {
    if (phoneHint) phoneHint.textContent = r.value === "android" ? WORDS.androidEmail : WORDS.iphoneEmail;
  }));

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (sending) return;
    const email = input.value.trim().toLowerCase();
    if (email.length > 254 || !EMAIL_RE.test(email)) {
      input.setAttribute("aria-invalid", "true");
      say(WORDS.badEmail);
      input.focus();
      return;
    }
    input.removeAttribute("aria-invalid");
    const phoneEl = form.querySelector('input[name=phone]:checked');
    if (!phoneEl) { say(WORDS.pickPhone); form.querySelector('input[name=phone]').focus(); return; }
    const testerEl = form.querySelector("input[name=tester]");
    const wantsToTest = CONFIG.testersOpen && !!testerEl && testerEl.checked;
    sending = true;
    button.disabled = true;
    form.setAttribute("aria-busy", "true");
    say(WORDS.sending);
    let result;
    try {
      const ctrl = "AbortController" in window ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), 15000) : null;
      const res = await fetch(`${CONFIG.supabaseUrl}/rest/v1/${encodeURIComponent(CONFIG.signupTable)}`, {
        method: "POST",
        headers: {
          apikey: CONFIG.supabaseKey,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({ email, wants_to_test: wantsToTest, phone: phoneEl.value }),   // the table fills in the date itself
        signal: ctrl ? ctrl.signal : undefined,
      });
      if (timer) clearTimeout(timer);
      // 201 = added. 409 = already on the list: also success, so the page never tells anyone whether an address is there.
      if (res.ok || res.status === 409) result = "sent";
      else if (res.status === 400) result = "bad";   // the table's own email check said no
      else result = "error";
    } catch (err) {
      result = "error";
    }
    sending = false;
    button.disabled = false;
    form.removeAttribute("aria-busy");
    if (result === "sent") {
      form.classList.add("sent");
      input.value = "";
      form.querySelectorAll("input[type=radio], input[type=checkbox]").forEach((r) => { r.checked = false; });
      if (phoneHint) phoneHint.textContent = "";
      // A big, clear box with a check mark, so nobody wonders whether it worked.
      msg.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-check-circle"/></svg><span></span>';
      msg.querySelector("span").textContent = wantsToTest ? WORDS.sent : WORDS.sentWaitlist;
      msg.focus();
    } else if (result === "bad") {
      input.setAttribute("aria-invalid", "true");
      say(WORDS.badEmail);
      input.focus();
    } else {
      say(WORDS.notThrough);   // the typed email stays in the box
    }
  });

  input.addEventListener("input", () => {
    if (input.getAttribute("aria-invalid") === "true") input.removeAttribute("aria-invalid");
  });
}

applyConfig();
watchTopBar();
signupLinks();
tabs();
stepPlayers();
hubLines();
signupForm();

// The glitter on "sparkle" is an animated SVG filter. Hold it still for people who ask for less motion.
if (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const sprite = document.querySelector("svg.sprite");
  if (sprite && sprite.pauseAnimations) sprite.pauseAnimations();
}
