(() => {
  "use strict";
  const cfg = window.BIRTHDAY_CONFIG || {};
  const $ = (selector, root=document) => root.querySelector(selector);
  const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
  let currentPage = 1;
  let galleryTimers = [];
  let galleryIndexes = [0, 0];
  let cursorX = -100, cursorY = -100, cursorFrame = 0, lastSparkle = 0;

  const galleries = [
    { images: cfg.galleryOne || [], img: $("#photo1"), caption: $("#caption1"), counter: $("#counter1") },
    { images: cfg.galleryTwo || [], img: $("#photo2"), caption: $("#caption2"), counter: $("#counter2") }
  ];

  function setPage(number) {
    const page = Math.max(1, Math.min(9, Number(number) || 1));
    currentPage = page;
    $$(".page").forEach(el => el.classList.toggle("active", el.id === `page${page}`));
    const indicator = $("#pageIndicator");
    if (indicator) indicator.innerHTML = `${String(page).padStart(2,"0")} <i></i> 09`;
    const decor = $("#sideDecor");
    if (decor) $$(".side-decor img").forEach(img => img.classList.toggle("visible", page >= 3 && page <= 8));
    stopGallery();
    if (page === 7) startGallery();
    window.scrollTo({top:0, behavior:"smooth"});
  }

  function stopGallery() {
    galleryTimers.forEach(clearInterval);
    galleryTimers = [];
  }

  function showPhoto(galleryNumber, index) {
    const gallery = galleries[galleryNumber - 1];
    if (!gallery || !gallery.images.length || !gallery.img) return;
    const length = gallery.images.length;
    galleryIndexes[galleryNumber - 1] = (index + length) % length;
    const item = gallery.images[galleryIndexes[galleryNumber - 1]];
    gallery.img.style.opacity = "0";
    const nextSrc = typeof item === "string" ? item : item.src;
    const caption = typeof item === "string" ? `Memory ${galleryIndexes[galleryNumber - 1] + 1}` : (item.caption || "");
    const preload = new Image();
    preload.onload = () => {
      gallery.img.src = nextSrc;
      gallery.img.alt = caption || "Birthday memory";
      gallery.caption.textContent = caption;
      gallery.counter.textContent = `${String(galleryIndexes[galleryNumber - 1] + 1).padStart(2,"0")} / ${String(length).padStart(2,"0")}`;
      requestAnimationFrame(() => gallery.img.style.opacity = "1");
    };
    preload.onerror = () => {
      gallery.img.src = nextSrc;
      gallery.caption.textContent = "Please check this photo filename in config.js";
      gallery.counter.textContent = `${String(galleryIndexes[galleryNumber - 1] + 1).padStart(2,"0")} / ${String(length).padStart(2,"0")}`;
      gallery.img.style.opacity = "1";
    };
    preload.src = nextSrc;
  }

  function movePhoto(galleryNumber, direction) {
    const gallery = galleries[galleryNumber - 1];
    if (!gallery || !gallery.images.length) return;
    showPhoto(galleryNumber, galleryIndexes[galleryNumber - 1] + direction);
  }

  function startGallery() {
    galleries.forEach((gallery, i) => {
      if (gallery.images.length) showPhoto(i + 1, galleryIndexes[i]);
    });
    const delay = Math.max(2500, Number(cfg.galleryInterval) || 4200);
    galleries.forEach((gallery, i) => {
      if (gallery.images.length > 1) {
        galleryTimers.push(setInterval(() => {
          if (currentPage === 7 && !document.hidden) movePhoto(i + 1, 1);
        }, delay));
      }
    });
  }

  window.nextPage = () => setPage(currentPage + 1);
  window.showPage = setPage;
  window.nextPhoto = gallery => movePhoto(Number(gallery) || 1, 1);
  window.previousPhoto = gallery => movePhoto(Number(gallery) || 1, -1);
  window.showMemorySlide = gallery => showPhoto(Number(gallery) || 1, 0);

  document.addEventListener("DOMContentLoaded", () => {
    // Envelope and page navigation
    $("#openEnvelope")?.addEventListener("click", () => {
      $("#envelope")?.classList.add("open");
      setTimeout(() => setPage(2), 650);
    });
    $$("[data-next]").forEach(button => button.addEventListener("click", () => setPage(currentPage + 1)));
    $$("[data-gallery]").forEach(button => button.addEventListener("click", () => {
      movePhoto(Number(button.dataset.gallery), Number(button.dataset.dir));
    }));

    // Lights sequence
    $("#lightsButton")?.addEventListener("click", () => {
      $("#page3")?.classList.add("lights-on");
      $("#lightsButton")?.classList.add("hidden");
      $("#lightsNext")?.classList.remove("hidden");
    });
    $("#lightsNext")?.addEventListener("click", () => setPage(4));

    // Candle blow: button works on click/tap; no microphone permission required.
    $("#blowCandles")?.addEventListener("click", () => {
      $("#candles")?.classList.add("blown");
      $("#cakeMessage").textContent = "Your wish is on its way to the stars ✨";
      $("#blowCandles").classList.add("hidden");
      $("#cutCake").classList.remove("hidden");
      burstConfetti(22);
    });
    $("#cutCake")?.addEventListener("click", () => {
      $(".cake-scene")?.classList.add("cut");
      $("#cakeMessage").textContent = "A sweet moment, just for you! ♡";
      $("#cutCake").classList.add("hidden");
      $("#cakeNext").classList.remove("hidden");
      burstConfetti(35);
    });
    $("#cakeNext")?.addEventListener("click", () => setPage(6));

    // Replay resets the interactive elements and galleries.
    $("#replayButton")?.addEventListener("click", () => {
      $("#envelope")?.classList.remove("open");
      $("#page3")?.classList.remove("lights-on");
      $("#lightsButton")?.classList.remove("hidden");
      $("#lightsNext")?.classList.add("hidden");
      $("#candles")?.classList.remove("blown");
      $(".cake-scene")?.classList.remove("cut");
      $("#cakeMessage").textContent = "Tap the button and blow the candles ♡";
      $("#blowCandles")?.classList.remove("hidden");
      $("#cutCake")?.classList.add("hidden");
      $("#cakeNext")?.classList.add("hidden");
      galleryIndexes = [0, 0];
      showPhoto(1, 0); showPhoto(2, 0);
      setPage(1);
    });

    // Side images are optional; missing image files are safely ignored.
    const side = $("#sideDecor");
    (cfg.sideImages || []).slice(0,4).forEach(src => {
      const img = document.createElement("img");
      img.src = src; img.alt = ""; img.loading = "lazy";
      img.onerror = () => img.remove();
      side?.appendChild(img);
    });

    // Smooth lightweight heart cursor: one pointer listener, no permanent animation loop.
    const cursor = $("#cursor");
    if (window.matchMedia("(pointer:fine)").matches && cursor) {
      document.addEventListener("pointermove", event => {
        cursorX = event.clientX; cursorY = event.clientY;
        if (!cursorFrame) cursorFrame = requestAnimationFrame(() => {
          cursor.style.transform = `translate3d(${cursorX - 10}px,${cursorY - 12}px,0)`;
          cursorFrame = 0;
        });
        const now = performance.now();
        if (now - lastSparkle > 180) {
          lastSparkle = now;
          const sparkle = document.createElement("span");
          sparkle.className = "sparkle";
          sparkle.textContent = Math.random() > .5 ? "✦" : "·";
          sparkle.style.left = `${cursorX + 5}px`;
          sparkle.style.top = `${cursorY + 5}px`;
          $("#sparkle-layer")?.appendChild(sparkle);
          setTimeout(() => sparkle.remove(), 700);
        }
      }, {passive:true});
    } else if (cursor) cursor.style.display = "none";

    showPhoto(1, 0); showPhoto(2, 0);
    setPage(1);
  });

  function burstConfetti(amount=25) {
    const layer = $("#confetti-layer");
    if (!layer) return;
    for (let i=0; i<amount; i++) {
      const piece = document.createElement("i");
      piece.className = "confetti";
      piece.style.left = `${Math.random()*100}vw`;
      piece.style.animationDelay = `${Math.random()*.7}s`;
      piece.style.animationDuration = `${2.4 + Math.random()*1.8}s`;
      piece.style.borderRadius = Math.random() > .5 ? "50%" : "2px";
      piece.style.background = ["#e99ab3","#f5c86d","#c7a4df","#f2a58f"][i%4];
      layer.appendChild(piece);
      setTimeout(() => piece.remove(), 5000);
    }
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stopGallery();
    else if (currentPage === 7) startGallery();
  });
})();