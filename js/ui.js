// Page UI: HUD menu, reveal-on-scroll, counters, sprite canvases, achievement card.
import { drawSprite, TROPHY } from "./pixel/sprites.js";

const COUNT_DURATION_MS = 1200;
const SPRITES = { TROPHY };

function setupMenu() {
  const burger = document.getElementById("burger");
  const nav = document.querySelector(".hud nav");
  const setOpen = (open) => {
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    nav.classList.toggle("is-open", open);
  };
  burger.addEventListener("click", () => setOpen(burger.getAttribute("aria-expanded") !== "true"));
  nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setOpen(false)));
  window.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
}

function setupReveal() {
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-in");
      io.unobserve(entry.target);
    }
  }, { threshold: 0, rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
}

function setupCounters() {
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target;
      const end = Number(el.dataset.count);
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min((now - start) / COUNT_DURATION_MS, 1);
        el.textContent = Math.round(end * p) + (el.dataset.suffix ?? "");
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      io.unobserve(el);
    }
  }, { threshold: 0.6 });
  document.querySelectorAll("[data-count]").forEach((el) => io.observe(el));
}

function paintSpriteCanvases() {
  document.querySelectorAll("canvas[data-sprite]").forEach((c) => {
    const rows = SPRITES[c.dataset.sprite];
    if (rows) drawSprite(c.getContext("2d"), rows);
  });
}

function setupAchievement() {
  const dialog = document.getElementById("achievement");
  const reopen = document.getElementById("show-achievement");
  const open = (detail = {}) => {
    const pad = (n) => String(n ?? 0).padStart(2, "0");
    document.getElementById("ach-coins").textContent = pad(detail.coins ?? document.getElementById("hud-coins").textContent);
    document.getElementById("ach-total").textContent = pad(detail.total ?? document.querySelectorAll("[data-level]").length);
    reopen.hidden = false;
    if (!dialog.open) dialog.showModal();
  };
  // CV buttons only start their VFX once the level is finished on this visit.
  const unlockCv = () => document.body.classList.add("cv-unlocked");
  window.addEventListener("level-complete", (e) => {
    unlockCv();
    if (sessionStorage.getItem("achievementSeen") === "1") { reopen.hidden = false; return; }
    sessionStorage.setItem("achievementSeen", "1");
    open(e.detail);
  });
  reopen.addEventListener("click", () => open());
  document.getElementById("ach-close").addEventListener("click", () => dialog.close());
  document.getElementById("ach-replay").addEventListener("click", () => {
    dialog.close();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
}

const COPY_FEEDBACK_MS = 2000;

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for browsers/contexts without the async clipboard API.
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

function setupCopyButtons() {
  document.querySelectorAll("[data-copy]").forEach((btn) => {
    const label = btn.textContent;
    btn.addEventListener("click", async () => {
      const ok = await copyText(btn.dataset.copy);
      btn.textContent = ok ? "✓ Email copied!" : btn.dataset.copy;
      setTimeout(() => { btn.textContent = label; }, COPY_FEEDBACK_MS);
    });
  });
}

setupMenu();
setupCopyButtons();
setupReveal();
setupCounters();
paintSpriteCanvases();
setupAchievement();
