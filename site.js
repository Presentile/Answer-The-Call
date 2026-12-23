/* ============================================================
   CONNECT YOUR FORM
   Paste the web address your email or webinar tool gives you for
   form posts. Each sign-up is sent there as first_name, email, phone.
   While this is empty the site runs in preview mode and sends nothing.
   ============================================================ */
const FORM_ENDPOINT = "";

/* ============================================================
   WEBINAR SCHEDULE (all times US Central)
   The page lists the next three sessions that haven't started yet.
   A session drops off by itself the moment it starts, and the next
   one moves up. To change the run, edit the lines below.
   ============================================================ */
const FIRST_DAY = "2027-02-09";   /* first live session (a Tuesday) */
const LAST_DAY  = "2027-04-04";   /* last day that can have a session: change when you know the end date */
const WEEKLY = [                  /* day: 0 Sunday ... 6 Saturday; time: 24-hour Central */
  { day: 2, time: "19:00" },      /* Tuesday 7:00 p.m.  (primary)   */
  { day: 3, time: "12:00" },      /* Wednesday noon     (lunch hour) */
  { day: 4, time: "19:00" },      /* Thursday 7:00 p.m. (secondary) */
  { day: 6, time: "10:00" },      /* Saturday 10:00 a.m. (weekend)  */
  { day: 0, time: "18:00" }       /* Sunday 6:00 p.m.  (family)    */
];
const SKIP_DAYS = [];             /* dates with no session, for example "2027-03-28" */
const LENGTH_MIN = 75;
const SHOW = 3;

{
const $ = id => document.getElementById(id);
const still = matchMedia("(prefers-reduced-motion: reduce)");

/* ---------- pages: the site and the thank-you page ---------- */
const showPage = () => {
  const ty = location.hash === "#thank-you";
  if (ty === !$("thanks").hidden) return;
  $("site").hidden = ty; $("thanks").hidden = !ty;
  document.title = ty ? "Your seat is saved" : "Answer the Call webinar";
  if (ty) { scrollTo({ top: 0, behavior: "instant" }); $("tyh").focus({ preventScroll: true }); }
  else { const t = location.hash && document.querySelector(location.hash); t ? t.scrollIntoView() : scrollTo(0, 0); }
  onScroll();
};

/* ---------- header, active link and mobile bar ---------- */
const onScroll = () => {
  const ty = !$("thanks").hidden;
  $("top").classList.toggle("solid", scrollY > 40);
  const past = $("seat1").getBoundingClientRect().bottom < 0, end = $("seat2").getBoundingClientRect().top < innerHeight - 60;
  $("sticky").classList.toggle("show", !ty && past && !end);
};
addEventListener("scroll", onScroll, { passive: true });
addEventListener("resize", onScroll);
addEventListener("hashchange", showPage);

/* Links to the form also put the cursor in the first box */
document.querySelectorAll('a[href="#seat1"]').forEach(a => a.addEventListener("click", e => {
  e.preventDefault();
  if (!$("thanks").hidden) { location.hash = "#home"; showPage(); }
  $("seat1").scrollIntoView({ behavior: still.matches ? "auto" : "smooth", block: "center" });
  $("seat1").querySelector("input[name=session]:checked, input[name=first_name]")?.focus({ preventScroll: true });
}));

/* ---------- schedule engine ---------- */
const CT = "America/Chicago";
const nowMs = () => window.__NOW ?? Date.now();
const offset = (ms, tz) => { /* minutes the zone is ahead of UTC at that moment */
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(ms).map(x => [x.type, x.value]));
  return (Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute) - Math.floor(ms / 60000) * 60000) / 60000;
};
const central = (y, m, d, h, mi) => { let t = Date.UTC(y, m - 1, d, h, mi) + 6 * 36e5; for (let i = 0; i < 2; i++) t = Date.UTC(y, m - 1, d, h, mi) - offset(t, CT) * 6e4; return t; };
const ALL = (() => {
  const out = [], [y0, m0, d0] = FIRST_DAY.split("-").map(Number), end = Date.UTC(...LAST_DAY.split("-").map((v, i) => i === 1 ? v - 1 : +v));
  for (let day = Date.UTC(y0, m0 - 1, d0); day <= end; day += 864e5) {
    const dt = new Date(day), iso = dt.toISOString().slice(0, 10);
    if (SKIP_DAYS.includes(iso)) continue;
    for (const w of WEEKLY) if (w.day === dt.getUTCDay()) {
      const [h, mi] = w.time.split(":").map(Number);
      out.push(central(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate(), h, mi));
    }
  }
  return out.sort((a, b) => a - b);
})();
const here = Intl.DateTimeFormat().resolvedOptions().timeZone || CT;
const fmt = (ms, tz, o) => new Intl.DateTimeFormat("en-US", { timeZone: tz, ...o }).format(ms);
const clock = (ms, tz) => {
  const t = fmt(ms, tz, { hour: "numeric", minute: "2-digit" });
  return t === "12:00 PM" ? "noon" : t.replace(" AM", " a.m.").replace(" PM", " p.m.");
};
const dayLong = (ms, tz = CT) => fmt(ms, tz, { weekday: "long", month: "long", day: "numeric" });
const dayShort = (ms, tz = CT) => fmt(ms, tz, { weekday: "short", month: "short", day: "numeric" });
const localDiffers = ms => offset(ms, here) !== offset(ms, CT);
const localText = ms => {
  const z = fmt(ms, here, { timeZoneName: "short" }).split(" ").pop();
  const sameDay = dayLong(ms, here) === dayLong(ms);
  return `${clock(ms, here)}${sameDay ? "" : " " + fmt(ms, here, { weekday: "long" })} your time (${z})`;
};
const label = ms => `${dayLong(ms)} at ${clock(ms, CT)} Central`;
const upcoming = () => ALL.filter(t => t > nowMs()).slice(0, SHOW);
let shown = null, chosen = null;
const iso = ms => new Date(ms).toISOString();
const renderSessions = () => {
  const list = upcoming(), key = list.join();
  if (key === shown) return;
  shown = key;
  const next = list[0], done = !next;
  document.querySelectorAll("[data-next-day]").forEach(e => e.textContent = done ? "NEW DATES COMING SOON" : dayLong(next).toUpperCase());
  document.querySelectorAll("[data-next-time]").forEach(e => e.textContent = done ? "JOIN THE LIST" : `${clock(next, CT).toUpperCase()} CENTRAL`);
  document.querySelectorAll("[data-next-local]").forEach(e => e.textContent = done ? "We'll email you the next dates" : localDiffers(next) ? localText(next) : "Central time");
  document.querySelectorAll("[data-next-long]").forEach(e => e.textContent = done ? "NEW DATES COMING SOON" : label(next).toUpperCase());
  document.querySelectorAll("[data-next-short]").forEach(e => e.textContent = done ? "New dates soon" : `${dayShort(next)}, ${clock(next, CT)} CT`);
  document.querySelectorAll(".reg").forEach(f => {
    const box = f.querySelector("[data-opts]"), was = f.querySelector("input[name=session]:checked")?.value;
    box.replaceChildren();
    f.querySelector(".sessions").hidden = done;
    list.forEach((t, i) => {
      const id = `${f.id}-s${i}`, l = document.createElement("label");
      l.className = "opt"; l.htmlFor = id;
      l.innerHTML = `<input type="radio" name="session" id="${id}" value="${iso(t)}"><span class="dot" aria-hidden="true"></span><span class="ot"><b></b><span></span>${i ? "" : '<em>Next session</em>'}</span>`;
      l.querySelector("b").textContent = dayLong(t);
      l.querySelector(".ot>span").textContent = `${clock(t, CT)} Central${localDiffers(t) ? ", " + localText(t) : ""}`;
      box.append(l);
    });
    const pick = box.querySelector(`input[value="${was}"]`) || box.querySelector("input");
    if (pick) pick.checked = true;
    f.querySelector("[data-tz]").textContent = list.length > 1 ? "Can't make the first one? Pick a later session. Each one is the same live webinar." : "";
    f.querySelector("button[type=submit]").dataset.done = done;
  });
  syncFlow();
};
const pickedIn = f => { const v = f.querySelector("input[name=session]:checked")?.value; return v ? Date.parse(v) : null; };
const syncFlow = () => {
  const t = pickedIn($("seat1")) ?? upcoming()[0];
  document.querySelectorAll("[data-flow-for]").forEach(e => e.textContent = t ? label(t) : "your session");
  document.querySelectorAll(".flow time").forEach(e => {
    if (!t) return;
    e.firstChild.data = clock(t + e.dataset.min * 6e4, CT).replace(/ (a|p)\.m\.$/, "").replace("noon", "12:00") + " ";
    e.querySelector("span").textContent = clock(t + e.dataset.min * 6e4, CT).includes("a.m.") ? "a.m." : "p.m.";
  });
};
document.querySelectorAll(".reg").forEach(f => f.addEventListener("change", e => { if (e.target.name === "session" && f.id === "seat1") syncFlow(); }));
renderSessions();
setInterval(renderSessions, 20000);
addEventListener("visibilitychange", () => { if (!document.hidden) renderSessions(); });

/* ---------- optional text reminder ---------- */
document.querySelectorAll(".addtext").forEach(b => b.addEventListener("click", () => {
  const p = $(b.getAttribute("aria-controls")); p.hidden = false; b.hidden = true; b.setAttribute("aria-expanded", "true"); p.querySelector("input").focus();
}));

/* ---------- videos: one plays at a time, then points to the form ---------- */
const vids = [...document.querySelectorAll(".player")];
vids.forEach(p => {
  const v = p.querySelector("video"), play = p.querySelector(".play"), after = p.querySelector(".after");
  const go = () => { vids.forEach(o => o !== p && o.querySelector("video").pause()); play.hidden = true; after.hidden = true; v.controls = true; v.play().catch(() => {}); v.focus({ preventScroll: true }); };
  play.addEventListener("click", go);
  p.querySelector(".again").addEventListener("click", () => { v.currentTime = 0; go(); });
  v.addEventListener("ended", () => { v.controls = false; after.hidden = false; after.querySelector("a").focus({ preventScroll: true }); });
  v.addEventListener("play", () => vids.forEach(o => o !== p && o.querySelector("video").pause()));
});

/* ---------- registration ---------- */
document.querySelectorAll(".form").forEach(f => f.addEventListener("submit", async e => {
  e.preventDefault();
  const first = f.elements.first_name, email = f.elements.email, err = f.querySelector(".err"), b = f.querySelector("button");
  const bad = !first.value.trim() ? [first, "Add your first name so we know who's coming."]
    : !/^\S+@\S+\.\S{2,}$/.test(email.value.trim()) ? [email, "Check your email address. Your private link goes there."] : null;
  for (const i of [first, email]) i.removeAttribute("aria-invalid");
  err.hidden = !bad;
  if (bad) { err.textContent = bad[1]; bad[0].setAttribute("aria-invalid", "true"); bad[0].focus(); return; }
  const s = pickedIn(f);
  f.elements.session_label.value = s ? label(s) : "Waitlist: next dates";
  const text = b.textContent;
  if (FORM_ENDPOINT) {
    b.disabled = true; b.textContent = "Saving your seat";
    try {
      const r = await fetch(FORM_ENDPOINT, { method: "POST", body: new FormData(f), headers: { Accept: "application/json" } });
      if (!r.ok) throw new Error(r.status);
    } catch {
      err.textContent = "Your seat wasn't saved. Check your connection and press the button again."; err.hidden = false; return;
    } finally { b.disabled = false; b.textContent = text; }
  }
  $("demo").hidden = !!FORM_ENDPOINT;
  chosen = s; setCalendar();
  f.reset(); shown = ""; renderSessions();
  location.hash = "#thank-you"; showPage();
}));

/* ---------- draw a card: real questions from the Family Edition ---------- */
const TOPICS = [
  { k: "stories", n: "Our Stories", c: "#90110f", d: "#90110f", t: "#fff", q: [
    ["What family story deserves to still be told fifty years from now, and why?", "Stories survive when families intentionally retell and preserve them."],
    ["What family story gets told so often that everyone knows what is coming next?", "Repeated stories become part of a family's shared history and identity."],
    ["Whose story in our family deserves to be remembered more than it currently is?", "Some family stories disappear simply because no one thinks to ask."]] },
  { k: "who", n: "Who We Are", c: "#ff6148", d: "#b8301b", t: "#2a0306", q: [
    ["What do you hope our family name represents to the people who come after us?", "A family name can carry values, reputation, and responsibility across generations."],
    ["What is something you wish you knew about an older generation of our family?", "Questions about older generations reveal gaps in family knowledge while there is still time to learn."],
    ["What is something younger members of the family have taught you?", "Legacy moves both directions; younger generations also shape how families grow."]] },
  { k: "money", n: "Money Matters", c: "#04794f", d: "#04794f", t: "#fff", q: [
    ["What money lesson did you learn the hard way that you would want the next generation to learn sooner?", "Hard-earned money lessons can protect the next generation from repeating avoidable mistakes."],
    ["What has our family worked hardest to build financially, and why does it matter to us?", "Knowing what was built and why helps future generations protect it with intention."],
    ["If our family owns property, how would we want decisions about keeping, selling, or transferring it to be made?", "Property decisions can become emotional, especially when expectations were never discussed."]] },
  { k: "care", n: "Care", c: "#0a57d6", d: "#0a57d6", t: "#fff", q: [
    ["What does good medical care look like to you beyond simply receiving treatment?", "Good care includes dignity, communication, comfort, respect, and personal priorities."],
    ["What qualities would make someone the right person to speak up for you in a medical setting?", "A healthcare advocate may need to ask questions and speak for you when you cannot."],
    ["What health topic do you think our family could be more comfortable talking about openly?", "Open health conversations reduce shame, surprises, and missing information when care is needed."]] },
  { k: "wishes", n: "Wishes", c: "#7a48dc", d: "#6a38cc", t: "#fff", q: [
    ["What food, drink, or family recipe would you want included because it tells part of your story?", "Food can turn remembrance into something personal, cultural, and familiar."],
    ["What kind of music would make a celebration feel unmistakably like you, and why?", "Music can preserve emotion, identity, faith, humor, and important memories."],
    ["What accomplishment are you proud of that you would want remembered, and what made it meaningful to you?", "Achievements matter most when the story behind them is preserved too."]] },
  { k: "legacy", n: "Love and Legacy", c: "#f3bd45", d: "#8a5a00", t: "#2a0306", q: [
    ["What family pattern are you proud that we have changed?", "Recognizing changed patterns shows that legacy can include healing and progress."],
    ["What piece of advice from someone in our family has stayed with you, and why?", "Advice carries more meaning when future generations know who said it and why it mattered."],
    ["What new tradition could we start now that might still exist years from today?", "Today's small rituals can become tomorrow's family history."]] }
];
let topic = 0, turn = 0, open = false, busy = false;
const wait = ms => new Promise(r => setTimeout(r, still.matches ? 0 : ms));
const paint = () => {
  const T = TOPICS[topic], [q, w] = T.q[turn % T.q.length];
  $("back").src = `img/deck-${T.k}.jpg`;
  $("front").style.setProperty("--c", T.c); $("front").style.setProperty("--d", T.d);
  $("qtopic").textContent = T.n; $("qtext").textContent = q; $("qtext").className = q.length > 84 ? "long" : ""; $("qwhy").textContent = w;
  [...$("chips").children].forEach((b, i) => b.setAttribute("aria-pressed", i === topic));
};
const setOpen = o => {
  open = o; $("flip").classList.toggle("open", o);
  $("next").textContent = o ? "Draw another card" : "Turn over the card";
  $("flip").setAttribute("aria-label", o ? "Draw another card" : "Turn over the card");
  $("live").textContent = o ? $("qtext").textContent : "";
};
const deal = async change => {
  if (busy) return; busy = true;
  if (open) { setOpen(false); await wait(420); }
  change(); paint(); await wait(260); setOpen(true); busy = false;
};
const draw = () => { if (busy) return; open ? deal(() => turn++) : setOpen(true); };
TOPICS.forEach((T, i) => {
  const b = document.createElement("button");
  b.type = "button"; b.textContent = T.n; b.style.setProperty("--c", T.c); b.style.setProperty("--t", T.t);
  b.addEventListener("click", () => deal(() => { turn = i === topic ? turn + 1 : 0; topic = i; }));
  $("chips").append(b);
  new Image().src = `img/deck-${T.k}.jpg`;
});
$("flip").addEventListener("click", draw); $("next").addEventListener("click", draw);
paint();

/* ---------- icons that act out each idea: hover, tap or press Enter ---------- */
const ideas = [...document.querySelectorAll(".idea")], canHover = matchMedia("(hover: hover)");
ideas.forEach(t => {
  const b = t.querySelector(".art");
  let timer;
  t.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") t.classList.add("on"); });
  t.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") { clearTimeout(timer); t.classList.remove("on"); } });
  b.addEventListener("click", () => {
    clearTimeout(timer);
    if (!t.classList.contains("on")) { t.classList.add("on"); return; }
    t.classList.remove("on"); timer = setTimeout(() => t.classList.add("on"), still.matches ? 0 : 550);
  });
  b.addEventListener("blur", () => { if (canHover.matches && !t.matches(":hover")) t.classList.remove("on"); });
});
/* phones have no hover, so each icon plays once as it reaches the middle of the screen */
if (!canHover.matches && !still.matches) {
  const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("on"); seen.unobserve(e.target); } }), { rootMargin: "-30% 0px -30% 0px" });
  ideas.forEach(t => seen.observe(t));
}

/* ---------- questions: one open at a time ---------- */
const qs = [...document.querySelectorAll(".faq details")];
qs.forEach(d => d.addEventListener("toggle", () => { if (d.open) qs.forEach(o => { if (o !== d) o.open = false; }); }));

/* ---------- calendar and sharing ---------- */
const title = "Answer the Call: free live webinar with Jason Brown", info = "Your private link to join is in your confirmation email.", enc = encodeURIComponent;
const stamp = ms => iso(ms).replace(/[-:]/g, "").replace(/\.\d+/, "");
let ics = "";
const setCalendar = () => {
  const s = chosen ?? upcoming()[0] ?? ALL[ALL.length - 1], e = s + LENGTH_MIN * 6e4;
  $("tywhen").textContent = chosen ? label(chosen) : "at the next session";
  $("gcal").href = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${enc(title)}&details=${enc(info)}&dates=${stamp(s)}/${stamp(e)}`;
  $("ocal").href = `https://outlook.live.com/calendar/0/deeplink/compose?path=/calendar/action/compose&rru=addevent&subject=${enc(title)}&body=${enc(info)}&startdt=${iso(s).slice(0, 19)}Z&enddt=${iso(e).slice(0, 19)}Z`;
  ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Legacy Card Deck//Answer the Call//EN", "BEGIN:VEVENT", `UID:answer-the-call-${stamp(s)}@thelegacycarddeck.com`, `DTSTAMP:${stamp(Date.now())}`, `DTSTART:${stamp(s)}`, `DTEND:${stamp(e)}`, "SUMMARY:" + title, "DESCRIPTION:" + info, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
};
setCalendar();
let saver = null;
window.claude?.use?.("downloads").then(d => { saver = d; }, () => {});
$("acal").addEventListener("click", async () => {
  const say = t => { $("calmsg").textContent = t; $("calmsg").hidden = false; };
  try {
    if (saver) await saver.save({ filename: "answer-the-call.ics", data: ics });
    else {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" })); a.download = "answer-the-call.ics";
      document.body.append(a); a.click(); a.remove();
    }
    say("Open the downloaded file to add the event.");
  } catch { say("The file wasn't saved. Try Google or Outlook, or press Apple again."); }
});
$("share").addEventListener("click", async e => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText(location.href.split("#")[0]); b.textContent = "LINK COPIED"; }
  catch { b.textContent = "COPY THE LINK FROM YOUR ADDRESS BAR"; }
  setTimeout(() => { b.textContent = "SHARE THE INVITE"; }, 2600);
});

showPage(); onScroll();
}

// light the five steps one after another when they scroll into view
(() => {
  const st = document.querySelector(".steps");
  if (!st) return;
  if (!("IntersectionObserver" in window)) { st.classList.add("go"); return; }
  const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { st.classList.add("go"); o.disconnect(); } }), { rootMargin: "0px 0px -25% 0px" });
  o.observe(st);
})();
// reveal the "what gets lost" pieces as they scroll in
(() => {
  const els = document.querySelectorAll(".rv");
  if (!("IntersectionObserver" in window)) { els.forEach(e => e.classList.add("on")); return; }
  const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("on"); o.unobserve(e.target); } }), { rootMargin: "0px 0px -12% 0px" });
  els.forEach(e => o.observe(e));
})();
