// Заставка и диалоги делят один фон. Скрываем его после закрытия последнего слоя.
(function () {
  "use strict";
  const SPLASH_MIN_MS = 900;
  const SPLASH_MAX_MS = 5000;
  const SPLASH_FADE_MS = 450;
  const backdrop = document.getElementById("pageBackdrop");
  const splash = document.getElementById("splash");
  if (!backdrop || !splash) return;

  const owners = new Set();
  let splashLeaving = false;
  document.body.style.setProperty("--splash-fade-duration", SPLASH_FADE_MS + "ms");
  const background = [...document.querySelectorAll("body > header, body > main, body > .fab")];
  const wasInert = new Map(background.map((node) => [node, node.inert]));

  function sync() {
    const active = owners.size > 0;
    backdrop.hidden = !active;
    // Диалог может открыться до конца анимации заставки.
    backdrop.classList.toggle(
      "is-leaving",
      splashLeaving && owners.size === 1 && owners.has("splash"),
    );
    document.body.classList.toggle("has-overlay", active);
    background.forEach((node) => {
      node.inert = active || wasInert.get(node);
    });
  }
  window.SoilmatesOverlay = {
    show(owner) {
      owners.add(owner);
      sync();
    },
    hide(owner) {
      owners.delete(owner);
      sync();
    },
  };

  splash.hidden = false;
  const main = document.querySelector("main");
  main?.setAttribute("aria-busy", "true");
  window.SoilmatesOverlay.show("splash");

  let dismissed = false;
  function dismiss() {
    if (dismissed) return;
    dismissed = true;
    clearTimeout(watchdog);
    splashLeaving = true;
    splash.classList.add("is-leaving");
    sync();

    let finished = false;
    let fadeTimeout;
    function finish() {
      if (finished) return;
      finished = true;
      clearTimeout(fadeTimeout);
      splash.removeEventListener("transitionend", onFadeEnd);
      splash.hidden = true;
      splash.classList.remove("is-leaving");
      main?.removeAttribute("aria-busy");
      window.SoilmatesOverlay.hide("splash");
    }
    function onFadeEnd(event) {
      if (event.target === splash && event.propertyName === "opacity") finish();
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish();
      return;
    }
    splash.addEventListener("transitionend", onFadeEnd);
    // Таймер завершит анимацию, если браузер пропустит transitionend.
    fadeTimeout = setTimeout(finish, SPLASH_FADE_MS + 100);
  }
  const watchdog = setTimeout(dismiss, SPLASH_MAX_MS);
  const loaded =
    document.readyState === "complete"
      ? Promise.resolve()
      : new Promise((resolve) => window.addEventListener("load", resolve, { once: true }));
  const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
  Promise.all([loaded, fonts, new Promise((resolve) => setTimeout(resolve, SPLASH_MIN_MS))]).then(
    dismiss,
    dismiss,
  );
})();
