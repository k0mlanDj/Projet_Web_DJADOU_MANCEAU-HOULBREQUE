/* ========= Helpers ========= */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function safeText(s) {
  return String(s ?? "").replace(/[<>&"]/g, (c) => ({
    "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;"
  }[c]));
}

function show(el) { if (el) el.hidden = false; }
function hide(el) { if (el) el.hidden = true; }

/* ========= Header / Mobile nav ========= */
(function initNav() {
  const navToggle = $("#navToggle");
  const nav = $("#mainNav");
  if (!navToggle || !nav) return;

  navToggle.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
  });

  // Close on link click (mobile)
  $$(".nav__link", nav).forEach(a => {
    a.addEventListener("click", () => {
      nav.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
    });
  });
})();

/* ========= Footer year ========= */
(function initYear() {
  const y = $("#year");
  if (y) y.textContent = new Date().getFullYear();
})();

/* ========= Carousel ========= */
(function initCarousel() {
  const imgs = $$(".carousel__img");
  const dotsWrap = $("#carouselDots");
  const prev = $("#prevSlide");
  const next = $("#nextSlide");

  if (!imgs.length || !dotsWrap || !prev || !next) return;

  let idx = imgs.findIndex(i => i.classList.contains("is-active"));
  if (idx < 0) idx = 0;

  // Build dots
  dotsWrap.innerHTML = "";
  const dots = imgs.map((_, i) => {
    const b = document.createElement("button");
    b.className = "dot" + (i === idx ? " is-active" : "");
    b.type = "button";
    b.setAttribute("aria-label", `Aller à l'image ${i + 1}`);
    b.addEventListener("click", () => go(i));
    dotsWrap.appendChild(b);
    return b;
  });

  function go(n) {
    imgs[idx].classList.remove("is-active");
    dots[idx].classList.remove("is-active");

    idx = (n + imgs.length) % imgs.length;

    imgs[idx].classList.add("is-active");
    dots[idx].classList.add("is-active");
  }

  prev.addEventListener("click", () => go(idx - 1));
  next.addEventListener("click", () => go(idx + 1));

  // Auto-play (soft)
  let timer = setInterval(() => go(idx + 1), 6000);
  $("#carouselViewport")?.addEventListener("mouseenter", () => clearInterval(timer));
  $("#carouselViewport")?.addEventListener("mouseleave", () => (timer = setInterval(() => go(idx + 1), 6000)));
})();

/* ========= Tabs (Espace étudiant/enseignant) ========= */
(function initTabs() {
  const btnEtu = $("#btnEtudiant");
  const btnEns = $("#btnEnseignant");
  const tabEtu = $("#tabEtudiant");
  const tabEns = $("#tabEnseignant");

  if (!btnEtu || !btnEns || !tabEtu || !tabEns) return;

  function activate(which) {
    const isEtu = which === "etu";
    btnEtu.classList.toggle("is-active", isEtu);
    btnEns.classList.toggle("is-active", !isEtu);

    btnEtu.setAttribute("aria-selected", String(isEtu));
    btnEns.setAttribute("aria-selected", String(!isEtu));

    tabEtu.classList.toggle("is-active", isEtu);
    tabEns.classList.toggle("is-active", !isEtu);
  }

  btnEtu.addEventListener("click", () => activate("etu"));
  btnEns.addEventListener("click", () => activate("ens"));
})();

/* ========= Agenda (CRUD localStorage) ========= */
(function initAgenda() {
  const form = $("#agendaForm");
  const list = $("#agendaList");
  const empty = $("#agendaEmpty");
  const search = $("#agendaSearch");
  const sort = $("#agendaSort");
  const clearBtn = $("#clearAgenda");

  const statSlots = $("#statSlots");

  if (!form || !list || !empty) return;

  const KEY = "efrei_agenda_slots_v1";

  const load = () => {
    try { return JSON.parse(localStorage.getItem(KEY)) ?? []; }
    catch { return []; }
  };

  const save = (items) => localStorage.setItem(KEY, JSON.stringify(items));

  const toTs = (item) => new Date(`${item.date}T${item.time || "00:00"}`).getTime();

  function render() {
    const q = (search?.value || "").trim().toLowerCase();
    const mode = sort?.value || "asc";

    let items = load();

    // filter
    if (q) {
      items = items.filter(i => {
        const hay = `${i.date} ${i.time} ${i.teacher} ${i.room} ${i.type}`.toLowerCase();
        return hay.includes(q);
      });
    }

    // sort
    items.sort((a,b) => mode === "asc" ? toTs(a) - toTs(b) : toTs(b) - toTs(a));

    list.innerHTML = "";

    if (!items.length) {
      show(empty);
    } else {
      hide(empty);
      items.forEach((item) => {
        const el = document.createElement("div");
        el.className = "list-item";
        el.innerHTML = `
          <div>
            <div class="list-item__title">${safeText(item.type)} • ${safeText(item.teacher)}</div>
            <div class="list-item__meta">${safeText(item.date)} à ${safeText(item.time)} • ${safeText(item.room || "Salle à définir")}</div>
          </div>
          <div class="row-between">
            <button class="btn btn--danger btn--small" data-del="${safeText(item.id)}" type="button">Supprimer</button>
          </div>
        `;
        list.appendChild(el);
      });
    }

    // stats on homepage
    if (statSlots) statSlots.textContent = String(load().length);
  }

  // Seed demo if empty (optional)
  const initial = load();
  if (!initial.length) {
    const demo = [
      { id: crypto.randomUUID(), date: nextDate(1), time: "12:30", teacher: "M. Hamidi", room: "B203", type: "Permanence" },
      { id: crypto.randomUUID(), date: nextDate(3), time: "16:00", teacher: "N. Amani", room: "Visio", type: "Projet" }
    ];
    save(demo);
  }

  function nextDate(addDays) {
    const d = new Date();
    d.setDate(d.getDate() + addDays);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const date = $("#slotDate")?.value;
    const time = $("#slotTime")?.value;
    const teacher = $("#slotTeacher")?.value?.trim();
    const room = $("#slotRoom")?.value?.trim();
    const type = $("#slotType")?.value || "Permanence";

    if (!date || !time || !teacher) return;

    const items = load();
    items.push({ id: crypto.randomUUID(), date, time, teacher, room, type });
    save(items);

    form.reset();
    render();
  });

  list.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-del]");
    if (!btn) return;
    const id = btn.getAttribute("data-del");

    const items = load().filter(i => i.id !== id);
    save(items);
    render();
  });

  search?.addEventListener("input", render);
  sort?.addEventListener("change", render);

  clearBtn?.addEventListener("click", () => {
    localStorage.removeItem(KEY);
    render();
  });

  render();
})();

/* ========= Filters: courses ========= */
(function initCoursesFilter() {
  const search = $("#courseSearch");
  const level = $("#courseLevel");
  const grid = $("#courseGrid");
  const empty = $("#courseEmpty");

  if (!grid || (!search && !level)) return;

  function apply() {
    const q = (search?.value || "").trim().toLowerCase();
    const lv = (level?.value || "all");

    const cards = $$(".course", grid);
    let visible = 0;

    cards.forEach(c => {
      const text = c.textContent.toLowerCase();
      const okQ = !q || text.includes(q);
      const okL = lv === "all" || c.getAttribute("data-level") === lv;
      const ok = okQ && okL;
      c.style.display = ok ? "" : "none";
      if (ok) visible++;
    });

    if (empty) empty.hidden = visible !== 0;
  }

  search?.addEventListener("input", apply);
  level?.addEventListener("change", apply);
  apply();
})();

/* ========= Filters: teachers ========= */
(function initTeachersFilter() {
  const search = $("#teacherSearch");
  const spec = $("#teacherSpec");
  const grid = $("#teacherGrid");
  const empty = $("#teacherEmpty");

  if (!grid || (!search && !spec)) return;

  function apply() {
    const q = (search?.value || "").trim().toLowerCase();
    const sp = (spec?.value || "all");

    const cards = $$(".person", grid);
    let visible = 0;

    cards.forEach(c => {
      const text = c.textContent.toLowerCase();
      const okQ = !q || text.includes(q);
      const okS = sp === "all" || c.getAttribute("data-spec") === sp;
      const ok = okQ && okS;
      c.style.display = ok ? "" : "none";
      if (ok) visible++;
    });

    if (empty) empty.hidden = visible !== 0;
  }

  search?.addEventListener("input", apply);
  spec?.addEventListener("change", apply);
  apply();
})();

/* ========= Contact form validation ========= */
(function initContactForm() {
  const form = $("#contactForm");
  const toast = $("#contactToast");
  if (!form || !toast) return;

  const name = $("#name");
  const email = $("#email");
  const topic = $("#topic");
  const message = $("#message");
  const consent = $("#consent");

  const errName = $("#errName");
  const errEmail = $("#errEmail");
  const errTopic = $("#errTopic");
  const errMessage = $("#errMessage");
  const errConsent = $("#errConsent");

  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function setErr(el, msg) {
    if (!el) return;
    el.textContent = msg || "";
  }

  function validate() {
    let ok = true;

    const vName = name?.value?.trim() || "";
    const vEmail = email?.value?.trim() || "";
    const vTopic = topic?.value || "";
    const vMsg = message?.value?.trim() || "";
    const vConsent = !!consent?.checked;

    if (vName.length < 2) { setErr(errName, "Nom trop court (min 2 caractères)."); ok = false; } else setErr(errName, "");
    if (!emailRe.test(vEmail)) { setErr(errEmail, "Email invalide."); ok = false; } else setErr(errEmail, "");
    if (!vTopic) { setErr(errTopic, "Choisis un sujet."); ok = false; } else setErr(errTopic, "");
    if (vMsg.length < 10) { setErr(errMessage, "Message trop court (min 10 caractères)."); ok = false; } else setErr(errMessage, "");
    if (!vConsent) { setErr(errConsent, "Tu dois accepter avant d’envoyer."); ok = false; } else setErr(errConsent, "");

    return ok;
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    toast.style.display = "none";
    toast.textContent = "";

    if (!validate()) return;

    // Demo: no backend. Just show toast.
    toast.textContent = "✅ Message envoyé (démo). Merci !";
    toast.style.display = "block";
    form.reset();
  });
})();
