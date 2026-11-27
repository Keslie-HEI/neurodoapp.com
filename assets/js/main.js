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
  platforms: "Android first, iPhone planned.",

  // Tester sign-ups (brief B3): NeuroDo's own Supabase project. The page can only ADD a row (email only);
  // the database rules stop it from reading, changing or deleting anything.
  signupTable: "tester_signups",  // or "waitlist", if Keslie chooses that table instead
  supabaseUrl: "https://kpmxmxmwuaxhylnngqyl.supabase.co",
  supabaseKey: "sb_publishable_KooV4x_m4KA7k_LrLHvVJQ_-qpvCZrY", // publishable key: meant to be public
};

/* The sign-up messages. The first two are Keslie's words (brief, part C). */
const WORDS = {
  sent: "You're on the list. We'll email you when your spot is ready.",
  badEmail: "Check your email address and try again.",
  notThrough: "That didn't go through. Your email is still here, so you can try again in a moment.",
  sending: "Sending…",
};

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Fill in the values that change */
function applyConfig() {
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
        body: JSON.stringify({ email }),   // the email only: the table fills in the date itself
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
      say(WORDS.sent);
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
hubLines();
signupForm();
