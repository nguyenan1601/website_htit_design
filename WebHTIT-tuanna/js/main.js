/* ==========================================================================
   HTIT PORT — Interactive Logic Connected to Real htit.com.vn & eport.htit.com.vn
   Smart Port / Digital Twin HUD Theme with Build-In Animations & Telemetry
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  initBrandConvergenceStage();
  initFullpageScreenController();
  initHeroSearchWidget();
  initLiveTelemetryTicker();
  initHeroBackgroundSwitch();
  initTabs();
  initBrightnessController();
  initLangSwitch();
  initMobileNav();
  initScrollEffects();
  initScrollReveal();
  initNumberCounters();
  initScrollSpy();
  initCardLiveFx();
  initServiceSpotlight();

  // Hero Scroll Cue Click Handler (Cuộn mượt mà xuống khối thông số đầu tiên)
  const scrollCue = document.getElementById("heroScrollCue");
  if (scrollCue) {
    scrollCue.addEventListener("click", (e) => {
      e.preventDefault();
      const target = document.getElementById("thong-so-ky-thuat");
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  }
});

/* ==========================================================================
   1. HERO TABBED SEARCH HUB (Connected to eport.htit.com.vn & tra-cuu-bieu-cuoc)
   ========================================================================== */
function initHeroSearchWidget() {
  const tabBtns = document.querySelectorAll(".search-tab-btn[data-tab]");
  const searchInput = document.getElementById("heroSearchInput");
  const searchBtn = document.getElementById("heroSearchBtn");
  const sampleChipsContainer = document.getElementById("heroSampleChips");
  const resultDrawer = document.getElementById("heroResultDrawer");

  if (!tabBtns.length || !searchInput) return;

  let currentMode = "container";

  const tabConfigs = {
    container: {
      placeholder: "Nhập số Container / Vận đơn (VD: MSCU8492015)...",
      eportUrl: "https://eport.htit.com.vn/search?item=container",
      samples: ["MSCU8492015", "MEDU7731902"]
    },
    vessel: {
      placeholder: "Nhập tên tàu / Chuyến tàu (VD: MSC KATRINA)...",
      eportUrl: "https://eport.htit.com.vn/search?item=vessel",
      samples: ["MSC KATRINA", "COSCO SHIPPING ROSE"]
    },
    invoice: {
      placeholder: "Nhập mã số thuế / Số hóa đơn điện tử...",
      eportUrl: "https://eport.htit.com.vn/search?item=invoice",
      samples: ["0202168888", "HD2026-00892"]
    }
  };

  function renderSampleChips(mode) {
    if (!sampleChipsContainer) return;
    const cfg = tabConfigs[mode];
    sampleChipsContainer.innerHTML = `
      <span class="sample-label">Thử nhanh:</span>
      ${cfg.samples.map(s => `<button type="button" class="sample-chip">${s}</button>`).join("")}
      <a href="${cfg.eportUrl}" target="_blank" rel="noopener noreferrer" class="link-eport-external">
        Mở ePort.htit.com.vn &nearr;
      </a>
    `;

    sampleChipsContainer.querySelectorAll(".sample-chip").forEach(chip => {
      chip.addEventListener("click", () => {
        searchInput.value = chip.textContent.trim();
        executeHeroSearch();
      });
    });
  }

  tabBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      tabBtns.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      currentMode = btn.dataset.tab;
      searchInput.placeholder = tabConfigs[currentMode].placeholder;
      if (resultDrawer) resultDrawer.innerHTML = "";
      renderSampleChips(currentMode);
      searchInput.focus();
    });
  });

  renderSampleChips("container");

  function executeHeroSearch() {
    const val = searchInput.value.trim();
    if (!val) {
      searchInput.focus();
      return;
    }
    const cfg = tabConfigs[currentMode];
    const targetUrl = `${cfg.eportUrl}&query=${encodeURIComponent(val)}`;
    window.open(targetUrl, "_blank", "noopener,noreferrer");
  }

  if (searchBtn) {
    searchBtn.addEventListener("click", executeHeroSearch);
  }

  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      executeHeroSearch();
    }
  });
}

/* ==========================================================================
   2. TWO-LAYER CINEMATIC BACKGROUND ENGINE (Smooth Crossfade & Ken Burns)
   ========================================================================== */
function initHeroBackgroundSwitch() {
  const layerA = document.getElementById("heroBgLayerA");
  const layerB = document.getElementById("heroBgLayerB");
  if (!layerA || !layerB) return;

  const images = [
    "assets/hero-port.jpg",
    "assets/msc-kalina-aerial.jpg",
    "assets/msc-cotonou-sts01.jpg",
    "assets/port-ceremony-ship.jpg",
    "assets/port-sts-quay-news.jpg",
    "assets/hero-port-day.jpg"
  ];

  const kbClasses = ["kb-zoom-in", "kb-zoom-out", "kb-pan-right", "kb-pan-left"];

  let currentIndex = 0;
  let activeLayer = layerA;
  let inactiveLayer = layerB;

  activeLayer.style.backgroundImage = `url('${images[0]}')`;
  activeLayer.className = `hero-bg-layer is-active kb-zoom-in`;

  function switchBg() {
    currentIndex = (currentIndex + 1) % images.length;
    const nextImg = images[currentIndex];
    const nextKb = kbClasses[Math.floor(Math.random() * kbClasses.length)];

    inactiveLayer.className = "hero-bg-layer";
    inactiveLayer.style.backgroundImage = `url('${nextImg}')`;
    void inactiveLayer.offsetWidth; // Reflow
    inactiveLayer.className = `hero-bg-layer is-active ${nextKb}`;

    activeLayer.classList.remove("is-active");

    const temp = activeLayer;
    activeLayer = inactiveLayer;
    inactiveLayer = temp;
  }

  setInterval(switchBg, 9000);
}

/* ==========================================================================
   3. LIVE TELEMETRY TICKER & METRICS SIMULATOR (CATOS Data Stream)
   ========================================================================== */
function initLiveTelemetryTicker() {
  const currentRateEl = document.getElementById("liveCurrentRate");
  const movesEl = document.getElementById("liveTerminalMoves");

  if (currentRateEl && movesEl) {
    setInterval(() => {
      const rate = (31.5 + Math.random() * 4.2).toFixed(1);
      currentRateEl.textContent = `${rate} MPH`;
      const curMoves = parseInt(movesEl.textContent, 10) || 506;
      movesEl.textContent = curMoves + Math.floor(Math.random() * 2);
    }, 4500);
  }
}

/* ==========================================================================
   4. GENERAL TABS HELPER
   ========================================================================== */
function initTabs() {
  document.querySelectorAll("[data-tabs-group]").forEach(group => {
    const tabs = group.querySelectorAll("[data-tab-target]");
    tabs.forEach(tab => {
      tab.addEventListener("click", () => {
        tabs.forEach(t => t.classList.remove("active"));
        tab.classList.add("active");
        const targetSelector = tab.dataset.tabTarget;
        const targetPanel = document.querySelector(targetSelector);
        if (targetPanel && targetPanel.parentElement) {
          targetPanel.parentElement.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
          targetPanel.classList.add("active");
        }
      });
    });
  });
}

/* ==========================================================================
   5. BRIGHTNESS CONTROLLER WITH FLOATING POPOVER (Right Docked)
   ========================================================================== */
function initBrightnessController() {
  const floatingSlider = document.getElementById("floatingBrightnessSlider");
  const floatingVal = document.getElementById("floatingBrightnessVal");
  const toggleBtn = document.getElementById("brightnessToggleBtn");
  const popover = document.getElementById("brightnessPopover");

  const savedBrightness = localStorage.getItem("htit_brightness") || "85";

  function applyBrightness(val) {
    const b = parseInt(val, 10);
    const normalized = b / 100;
    document.documentElement.style.setProperty("--site-brightness", normalized.toString());

    if (floatingSlider) floatingSlider.value = b;
    if (floatingVal) floatingVal.textContent = `${b}%`;

    localStorage.setItem("htit_brightness", b.toString());
  }

  applyBrightness(savedBrightness);

  if (floatingSlider) {
    floatingSlider.addEventListener("input", (e) => applyBrightness(e.target.value));
  }

  // Click icon to toggle popover
  if (toggleBtn && popover) {
    toggleBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = popover.classList.contains("is-open");
      popover.classList.toggle("is-open", !isOpen);
      toggleBtn.classList.toggle("is-active", !isOpen);
    });

    popover.addEventListener("click", (e) => {
      e.stopPropagation();
    });

    document.addEventListener("click", (e) => {
      if (!popover.contains(e.target) && !toggleBtn.contains(e.target)) {
        popover.classList.remove("is-open");
        toggleBtn.classList.remove("is-active");
      }
    });
  }
}

/* ==========================================================================
   6. LANGUAGE SWITCHER WITH FLAGS (VI / EN)
   ========================================================================== */
function initLangSwitch() {
  const langBtn = document.getElementById("langSwitchBtn");
  if (!langBtn) return;
  const flagVi = document.getElementById("flagVi");
  const flagEn = document.getElementById("flagEn");
  let currentLang = localStorage.getItem("htit_lang") || "vi";

  function updateFlags(lang) {
    if (flagVi) flagVi.classList.toggle("active", lang === "vi");
    if (flagEn) flagEn.classList.toggle("active", lang === "en");
    localStorage.setItem("htit_lang", lang);
  }

  updateFlags(currentLang);

  langBtn.addEventListener("click", () => {
    currentLang = currentLang === "vi" ? "en" : "vi";
    updateFlags(currentLang);
  });
}

/* ==========================================================================
   7. MOBILE NAVIGATION (Slide Drawer & Accordion)
   ========================================================================== */
function initMobileNav() {
  const menuBtn = document.getElementById("mobileMenuBtn");
  const drawer = document.getElementById("mobileNavDrawer");
  const backdrop = document.getElementById("mobileNavBackdrop");
  const closeBtn = document.getElementById("mobileDrawerCloseBtn");

  if (!menuBtn || !drawer) return;

  function openDrawer() {
    menuBtn.classList.add("is-active");
    menuBtn.setAttribute("aria-expanded", "true");
    drawer.classList.add("is-open");
    if (backdrop) backdrop.classList.add("is-open");
    document.body.classList.add("mobile-menu-open");
  }

  function closeDrawer() {
    menuBtn.classList.remove("is-active");
    menuBtn.setAttribute("aria-expanded", "false");
    drawer.classList.remove("is-open");
    if (backdrop) backdrop.classList.remove("is-open");
    document.body.classList.remove("mobile-menu-open");
  }

  menuBtn.addEventListener("click", () => {
    if (drawer.classList.contains("is-open")) {
      closeDrawer();
    } else {
      openDrawer();
    }
  });

  if (closeBtn) closeBtn.addEventListener("click", closeDrawer);
  if (backdrop) backdrop.addEventListener("click", closeDrawer);

  drawer.querySelectorAll(".mobile-nav-list a").forEach(link => {
    link.addEventListener("click", () => {
      closeDrawer();
    });
  });

  drawer.querySelectorAll(".mobile-accordion-toggle").forEach(toggle => {
    toggle.addEventListener("click", (e) => {
      e.preventDefault();
      const parent = toggle.closest(".mobile-accordion-item");
      if (parent) {
        parent.classList.toggle("is-open");
      }
    });
  });
}

/* ==========================================================================
   8. SCROLL EFFECTS: PROGRESS BAR & BACK TO TOP CIRCLE
   ========================================================================== */
function initScrollEffects() {
  const progressBar = document.getElementById("scrollProgressBar");
  const backToTopBtn = document.getElementById("backToTopBtn");
  const progressCircle = document.getElementById("backToTopProgress");

  const circumference = 2 * Math.PI * 20; // r = 20
  if (progressCircle) {
    progressCircle.style.strokeDasharray = `${circumference} ${circumference}`;
    progressCircle.style.strokeDashoffset = circumference;
  }

  function onScroll() {
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const scrollPercent = docHeight > 0 ? (scrollTop / docHeight) : 0;

    if (progressBar) {
      progressBar.style.width = `${scrollPercent * 100}%`;
    }

    if (backToTopBtn) {
      if (scrollTop > 380) {
        backToTopBtn.classList.add("is-visible");
      } else {
        backToTopBtn.classList.remove("is-visible");
      }
    }

    if (progressCircle) {
      const offset = circumference - (scrollPercent * circumference);
      progressCircle.style.strokeDashoffset = offset;
    }
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (backToTopBtn) {
    backToTopBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }
}

/* ==========================================================================
   9. SCROLL REVEAL & BUILD-IN SYSTEM (Cuộn đến đâu dựng hình khối đến đó)
   ========================================================================== */
function initScrollReveal() {
  document.documentElement.classList.add("js-reveal-ready");
  const elements = document.querySelectorAll(".reveal-init, .reveal-stagger, .specs-dark-grid, .customer-service-grid, .location-composite-wrap, .grid-3, .grid-2");
  if (!elements.length) return;

  if (!("IntersectionObserver" in window)) {
    elements.forEach(el => el.classList.add("is-revealed"));
    return;
  }

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-revealed");
        entry.target.querySelectorAll(".spec-dark-card, .service-tile, .news-card, .tech-card").forEach(child => {
          child.classList.add("is-built");
        });
        obs.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.12,
    rootMargin: "0px 0px -40px 0px"
  });

  elements.forEach(el => {
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) {
      el.classList.add("is-revealed");
      el.querySelectorAll(".spec-dark-card, .service-tile, .news-card, .tech-card").forEach(child => {
        child.classList.add("is-built");
      });
    } else {
      observer.observe(el);
    }
  });
}

/* ==========================================================================
   10. NUMBER COUNT-UP ANIMATION ON SCROLL (SPEC STATS)
   ========================================================================== */
function initNumberCounters() {
  const specCards = document.querySelectorAll(".spec-dark-card [data-target]");
  const specsSection = document.querySelector(".specs-dark-grid");
  if (!specCards.length || !specsSection) return;

  function resetCounters() {
    specCards.forEach(el => {
      const unit = el.getAttribute("data-unit") || "";
      const sub = el.getAttribute("data-sub") || "";
      el.innerHTML = sub ? `0${unit} <span class="spec-unit-sub">${sub}</span>` : `0${unit}`;
    });
  }

  resetCounters();

  let hasAnimated = false;

  function easeOutExpo(x) {
    return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
  }

  function startCountUp() {
    if (hasAnimated) return;
    hasAnimated = true;

    specCards.forEach(el => {
      const target = parseFloat(el.getAttribute("data-target")) || 0;
      const unit = el.getAttribute("data-unit") || "";
      const sub = el.getAttribute("data-sub") || "";
      const duration = 1400; // ms
      const startTime = performance.now();

      function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const currentVal = Math.round(target * easeOutExpo(progress));

        if (sub) {
          el.innerHTML = `${currentVal}${unit} <span class="spec-unit-sub">${sub}</span>`;
        } else {
          el.innerHTML = `${currentVal}${unit}`;
        }

        if (progress < 1) {
          requestAnimationFrame(update);
        } else {
          if (sub) {
            el.innerHTML = `${target}${unit} <span class="spec-unit-sub">${sub}</span>`;
          } else {
            el.innerHTML = `${target}${unit}`;
          }
        }
      }

      requestAnimationFrame(update);
    });
  }

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          startCountUp();
          obs.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.25,
      rootMargin: "0px 0px -40px 0px"
    });

    observer.observe(specsSection);
  } else {
    startCountUp();
  }
}

/* ==========================================================================
   10b. HCORE LIVE CARD FX — SPOTLIGHT THEO CON TRỎ (delegated, 1 listener)
   ========================================================================== */
function initCardLiveFx() {
  const SELECTOR = "#screenSpecs .spec-dark-card, #screenServices .service-tile, #screenNews .news-card";
  const zones = document.querySelectorAll(SELECTOR);
  if (!zones.length) return;

  let hovered = null;   // card dưới con trỏ
  let coords = null;    // toạ độ chờ vẽ
  let rafId = 0;

  document.addEventListener("pointermove", (e) => {
    const card = e.target.closest(SELECTOR);
    if (!card) return;
    hovered = card;
    coords = { x: e.clientX, y: e.clientY };
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      const rect = hovered.getBoundingClientRect();
      hovered.style.setProperty("--mx", `${coords.x - rect.left}px`);
      hovered.style.setProperty("--my", `${coords.y - rect.top}px`);
    });
  }, { passive: true });
}

/* ==========================================================================
   11. SCROLL SPY FOR ACTIVE NAVIGATION
   ========================================================================== */
function initScrollSpy() {
  const sections = document.querySelectorAll("section[id]");
  const navLinks = document.querySelectorAll(".nav-links a[href^='#']");
  if (!sections.length || !navLinks.length) return;

  function updateActiveLink() {
    const scrollY = window.pageYOffset || document.documentElement.scrollTop;
    let currentId = "";

    sections.forEach(sec => {
      const top = sec.offsetTop - 120;
      const height = sec.offsetHeight;
      if (scrollY >= top && scrollY < top + height) {
        currentId = sec.getAttribute("id");
      }
    });

    navLinks.forEach(link => {
      const href = link.getAttribute("href");
      if (currentId && href === `#${currentId}`) {
        link.classList.add("active");
      } else if (href.startsWith("#")) {
        link.classList.remove("active");
      }
    });
  }

  window.addEventListener("scroll", updateActiveLink, { passive: true });
}


/* ==========================================================================
   12. BRAND CONVERGENCE STAGE (CẢNG HẢI PHÒNG + TIL/MSC => HTIT) & NÚT BẮT ĐẦU
   ========================================================================== */
function initFullpageScreenController() {
  const container = document.getElementById("fullpageContainer");
  const deck = document.getElementById("fullpageDeck");
  const screens = Array.from(document.querySelectorAll(".snap-screen"));
  const railItems = Array.from(document.querySelectorAll(".rail-item"));
  const railAutoBtn = document.getElementById("railAutoBtn");
  const backToTopBtn = document.getElementById("backToTopBtn");

  if (!container || screens.length === 0) return;

  let currentScreenIdx = 0;
  let isTransitioning = false;
  let autoTimer = null;
  let isAutoOn = true; // Bật chế độ Tự chạy mặc định như 1 thước phim video
  const AUTO_INTERVAL = 6500; // 6.5 giây chuyển màn hình 1 lần

  // Tấm che chuyển màn kiểu HCore (quét sáng từ tâm rồi mở ra ở màn mới)
  const veil = document.getElementById("screenVeil");
  let veilTimer = 0;

  function playScreenWipe(prevIdx, nextIdx) {
    if (!veil) return 0;
    // Chỉ quét khi thực sự đổi màn
    if (prevIdx === nextIdx) return 0;

    clearTimeout(veilTimer);

    // Tâm toả sáng: lấy theo hướng đi (xuống thì từ dưới, lên thì từ trên)
    const goingDown = nextIdx > prevIdx;
    veil.style.setProperty("--cx", "50%");
    veil.style.setProperty("--cy", goingDown ? "88%" : "12%");

    veil.classList.remove("is-opening");
    veil.classList.add("is-closing");
    return 460; // khớp thời lượng clip-path trong CSS
  }

  function endScreenWipe() {
    if (!veil) return;
    veil.classList.remove("is-closing");
    veil.classList.add("is-opening");
    veilTimer = setTimeout(() => {
      veil.classList.remove("is-opening");
    }, 470);
  }

  function goToScreen(idx, isAutoCall = false) {
    if (idx < 0 || idx >= screens.length) return;
    const prevIdx = currentScreenIdx;
    currentScreenIdx = idx;

    const isDesktop = window.innerWidth > 992 && deck;
    const wipeDelay = playScreenWipe(prevIdx, idx);

    // 1. Chuyển màn: khi có tấm che thì cắt cứng lúc đã phủ kín (người xem không thấy),
    //    không có tấm che (mobile / reduced-motion) thì trượt mượt như cũ.
    function applyScreenMove() {
      if (isDesktop) {
        deck.style.transform = `translate3d(0, -${idx * 100}vh, 0)`;
      } else {
        screens[idx].scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }

    if (wipeDelay && isDesktop) {
      deck.style.transition = "none";
      setTimeout(() => {
        applyScreenMove();
        void deck.offsetWidth;      // reflow để transition bật lại sạch
        deck.style.transition = "";
        endScreenWipe();
      }, wipeDelay);
    } else {
      applyScreenMove();
    }

    // 2. Đồng bộ thanh Rail chuẩn HCore
    railItems.forEach((r, i) => {
      r.classList.toggle("on", i === idx);
    });

    // 3. Hiển thị nút Cuộn lên đầu
    if (backToTopBtn) {
      backToTopBtn.classList.toggle("show", idx > 0);
    }

    // 4. Kích hoạt hiệu ứng xuất hiện các khối
    screens.forEach((s, i) => {
      s.classList.toggle("is-active-screen", i === idx);
      if (i === idx) {
        s.classList.add("is-revealed");
        s.querySelectorAll(".spec-dark-card, .service-tile, .news-card, .tech-card, .location-composite-wrap, .footer-col").forEach(child => {
          child.classList.add("is-built");
        });
      }
    });

    // 5. Nếu tới màn Quy mô, kích hoạt đếm số tăng dần
    if (screens[idx].id === "screenSpecs") {
      triggerSpecsCountUp(screens[idx]);
    }

    // 6. Reset bộ đếm tự chạy khi người dùng chủ động click
    if (!isAutoCall) {
      resetAutoTimer();
    }
  }

  // Expose globally so Stage 0 or buttons can navigate cleanly
  window.htitGoToScreen = goToScreen;

  // AUTOPLAY ENGINE ("TỰ CHẠY NHƯ 1 VIDEO")
  function startAutoPlay() {
    stopAutoPlay();
    isAutoOn = true;
    if (railAutoBtn) {
      railAutoBtn.classList.add("on");
      railAutoBtn.setAttribute("aria-pressed", "true");
      const textSpan = railAutoBtn.querySelector(".auto-text");
      if (textSpan) textSpan.textContent = "TỰ CHẠY";
    }
    autoTimer = setInterval(() => {
      if (document.hidden) return;
      const stage = document.getElementById("brandConvergenceStage");
      if (stage && !stage.classList.contains("stage-dismissed")) return;

      const nextIdx = (currentScreenIdx + 1) % screens.length;
      goToScreen(nextIdx, true);
    }, AUTO_INTERVAL);
  }

  function stopAutoPlay() {
    isAutoOn = false;
    if (autoTimer) {
      clearInterval(autoTimer);
      autoTimer = null;
    }
    if (railAutoBtn) {
      railAutoBtn.classList.remove("on");
      railAutoBtn.setAttribute("aria-pressed", "false");
      const textSpan = railAutoBtn.querySelector(".auto-text");
      if (textSpan) textSpan.textContent = "TẠM DỪNG";
    }
  }

  function resetAutoTimer() {
    if (!isAutoOn) return;
    if (autoTimer) clearInterval(autoTimer);
    autoTimer = setInterval(() => {
      if (document.hidden) return;
      const stage = document.getElementById("brandConvergenceStage");
      if (stage && !stage.classList.contains("stage-dismissed")) return;

      const nextIdx = (currentScreenIdx + 1) % screens.length;
      goToScreen(nextIdx, true);
    }, AUTO_INTERVAL);
  }

  // Click nút Tự chạy
  if (railAutoBtn) {
    railAutoBtn.addEventListener("click", () => {
      if (isAutoOn) {
        stopAutoPlay();
      } else {
        startAutoPlay();
      }
    });
  }

  // Click vào các mục trên Rail
  railItems.forEach(item => {
    item.addEventListener("click", () => {
      const idx = parseInt(item.dataset.screen, 10);
      goToScreen(idx);
    });
  });

  // Click nút Cuộn lên đầu
  if (backToTopBtn) {
    backToTopBtn.addEventListener("click", () => {
      goToScreen(0);
    });
  }

  // KINETIC WHEEL INTERCEPTION (Khóa giật, chuyển động mượt như video)
  window.addEventListener("wheel", (e) => {
    if (window.innerWidth <= 992) return;

    const stage = document.getElementById("brandConvergenceStage");
    if (stage && !stage.classList.contains("stage-dismissed")) return;

    // Ngăn chặn cuộn mặc định gây giật màn hình
    e.preventDefault();

    if (isTransitioning) return;
    if (Math.abs(e.deltaY) < 16) return;

    isTransitioning = true;
    if (e.deltaY > 16) {
      if (currentScreenIdx < screens.length - 1) {
        goToScreen(currentScreenIdx + 1);
      }
    } else if (e.deltaY < -16) {
      if (currentScreenIdx > 0) {
        goToScreen(currentScreenIdx - 1);
      }
    }

    setTimeout(() => {
      isTransitioning = false;
    }, 950);
  }, { passive: false });

  // Điều hướng bằng phím mũi tên
  window.addEventListener("keydown", (e) => {
    if (window.innerWidth <= 992) return;
    const stage = document.getElementById("brandConvergenceStage");
    if (stage && !stage.classList.contains("stage-dismissed")) return;

    if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === " ") {
      e.preventDefault();
      if (currentScreenIdx < screens.length - 1) {
        goToScreen(currentScreenIdx + 1);
      }
    } else if (e.key === "ArrowUp" || e.key === "PageUp") {
      e.preventDefault();
      if (currentScreenIdx > 0) {
        goToScreen(currentScreenIdx - 1);
      }
    }
  });

  // Liên kết Menu Header
  document.querySelectorAll(".nav-links a").forEach(link => {
    link.addEventListener("click", (e) => {
      const href = link.getAttribute("href") || "";
      if (href === "index.html" || href === "#" || href === "#screenHero") {
        e.preventDefault();
        goToScreen(0);
      } else if (href.includes("thong-so") || href.includes("screenSpecs")) {
        e.preventDefault();
        goToScreen(1);
      } else if (href.includes("dich-vu") || href.includes("screenServices")) {
        e.preventDefault();
        goToScreen(2);
      } else if (href.includes("vi-tri") || href.includes("screenLocation")) {
        e.preventDefault();
        goToScreen(3);
      } else if (href.includes("tin-tuc") || href.includes("screenNews")) {
        e.preventDefault();
        goToScreen(4);
      } else if (href.includes("lien-he") || href.includes("screenFooter")) {
        e.preventDefault();
        goToScreen(5);
      }
    });
  });

  function triggerSpecsCountUp(screenEl) {
    const cards = screenEl.querySelectorAll(".spec-dark-card [data-target]");
    cards.forEach(el => {
      const target = parseFloat(el.getAttribute("data-target")) || 0;
      const unit = el.getAttribute("data-unit") || "";
      const sub = el.getAttribute("data-sub") || "";
      const duration = 1200;
      const startTime = performance.now();

      function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const easeVal = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
        const currentVal = Math.round(target * easeVal);

        if (sub) {
          el.innerHTML = `${currentVal}${unit}<span class="gold-unit">${sub}</span>`;
        } else {
          el.innerHTML = `${currentVal}${unit}`;
        }

        if (progress < 1) {
          requestAnimationFrame(update);
        }
      }
      requestAnimationFrame(update);
    });
  }

  // Khởi động màn 0 và kích hoạt Tự chạy
  goToScreen(0);
  startAutoPlay();
}

/* ==========================================================================
   12. HIGH-PERFORMANCE 60FPS CANVAS FUSION FX & DOUBLE-SPIRAL ENGINE
   ========================================================================== */
/* ==========================================================================
   12. HIGH-PERFORMANCE 60FPS CANVAS FUSION FX & MARVEL COSMIC LIGHTNING ENGINE
   ========================================================================== */
function initFusionCanvasEngine() {
  const canvas = document.getElementById("fusionCanvas");
  if (!canvas) return null;
  const ctx = canvas.getContext("2d");
  let width = canvas.width = window.innerWidth;
  let height = canvas.height = window.innerHeight;

  window.addEventListener("resize", () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  });

  const ambientParticles = [];
  const spiralRibbonParticles = [];
  const sparks = [];
  let currentPhase = "1";
  let orbHPPos = null;
  let orbTILPos = null;

  function initAmbient() {
    ambientParticles.length = 0;
    spiralRibbonParticles.length = 0;
    sparks.length = 0;
    orbHPPos = null;
    orbTILPos = null;
    for (let i = 0; i < 90; i++) {
      ambientParticles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.8,
        vy: (Math.random() - 0.5) * 0.8,
        radius: Math.random() * 2 + 0.8,
        alpha: Math.random() * 0.6 + 0.2,
        color: i % 2 === 0 ? "rgba(91, 141, 239," : "rgba(244, 197, 92,"
      });
    }
  }

  initAmbient();

  function triggerSupernovaSparks() {
    sparks.length = 0;
    const centerX = width * 0.5;
    const centerY = height * 0.5;
    const sparkColors = ["#ffffff", "#f4c55c", "#5b8def", "#ffd875", "#60a5fa", "#fff7cc", "#e0f2fe"];
    for (let i = 0; i < 300; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 20 + 4;
      sparks.push({
        x: centerX,
        y: centerY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        radius: Math.random() * 3.5 + 1.2,
        life: 1.0,
        decay: Math.random() * 0.012 + 0.008,
        color: sparkColors[Math.floor(Math.random() * sparkColors.length)]
      });
    }
  }

  // Vẽ tia sét năng lượng Marvel (Cosmic Lightning Arcs)
  function drawLightning(x1, y1, x2, y2, color) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    const steps = 7;
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const tx = x1 + (x2 - x1) * t;
      const ty = y1 + (y2 - y1) * t;
      const jitter = (Math.random() - 0.5) * 22 * Math.sin(t * Math.PI);
      ctx.lineTo(tx + jitter, ty + jitter);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.random() * 2.2 + 1.0;
    ctx.shadowBlur = 14;
    ctx.shadowColor = color;
    ctx.stroke();
  }

  let animFrameId = null;

  function render() {
    ctx.clearRect(0, 0, width, height);
    const centerX = width * 0.5;
    const centerY = height * 0.5;

    // 1. Vẽ các tia sét năng lượng vũ trụ Marvel kết nối quả cầu trung tâm (trong Phase 2)
    if (currentPhase === "2" && orbHPPos && orbTILPos) {
      if (Math.random() < 0.85) {
        drawLightning(orbHPPos.x, orbHPPos.y, centerX, centerY, "#93c5fd");
      }
      if (Math.random() < 0.85) {
        drawLightning(orbTILPos.x, orbTILPos.y, centerX, centerY, "#fde047");
      }
      if (Math.random() < 0.45) {
        drawLightning(orbHPPos.x, orbHPPos.y, orbTILPos.x, orbTILPos.y, "#ffffff");
      }
    }

    // 2. Dải hạt ánh sáng xoắn ốc (Spiral Ribbons)
    for (let i = spiralRibbonParticles.length - 1; i >= 0; i--) {
      const p = spiralRibbonParticles[i];
      p.alpha -= 0.012;
      p.radius *= 0.985;
      if (p.alpha <= 0) {
        spiralRibbonParticles.splice(i, 1);
        continue;
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(0.5, p.radius), 0, Math.PI * 2);
      ctx.fillStyle = `${p.color} ${p.alpha})`;
      ctx.shadowBlur = 12;
      ctx.shadowColor = p.glow;
      ctx.fill();
    }

    // 3. Hạt vũ trụ lơ lửng (Ambient)
    if (currentPhase === "1") {
      ambientParticles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `${p.color} ${p.alpha})`;
        ctx.shadowBlur = 6;
        ctx.shadowColor = "#5b8def";
        ctx.fill();
      });
    } else if (currentPhase === "3") {
      if (Math.random() < 0.35 && ambientParticles.length < 80) {
        ambientParticles.push({
          x: centerX + (Math.random() - 0.5) * 880,
          y: height + 10,
          vx: (Math.random() - 0.5) * 0.5,
          vy: -(Math.random() * 1.1 + 0.4),
          radius: Math.random() * 2 + 0.8,
          alpha: Math.random() * 0.6 + 0.2,
          color: "rgba(244, 197, 92,"
        });
      }
      for (let i = ambientParticles.length - 1; i >= 0; i--) {
        const p = ambientParticles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= 0.002;
        if (p.alpha <= 0 || p.y < -20) {
          ambientParticles.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `${p.color} ${p.alpha})`;
        ctx.shadowBlur = 8;
        ctx.shadowColor = "#f4c55c";
        ctx.fill();
      }
    }

    // 4. Tia lửa Supernova bùng nổ
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.vx *= 0.95;
      s.vy *= 0.95;
      s.vy += 0.10;
      s.x += s.vx;
      s.y += s.vy;
      s.life -= s.decay;

      if (s.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }

      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius * s.life, 0, Math.PI * 2);
      ctx.fillStyle = s.color;
      ctx.shadowBlur = 12;
      ctx.shadowColor = s.color;
      ctx.fill();
    }

    ctx.shadowBlur = 0;
    animFrameId = requestAnimationFrame(render);
  }

  animFrameId = requestAnimationFrame(render);

  return {
    setPhase: (phase) => {
      currentPhase = phase;
      if (phase === "1") {
        initAmbient();
      } else if (phase === "3") {
        triggerSupernovaSparks();
      }
    },
    updateOrbCoords: (hp, til) => {
      orbHPPos = hp;
      orbTILPos = til;
    },
    emitTrail: (x, y, isHP) => {
      if (spiralRibbonParticles.length > 220) return;
      spiralRibbonParticles.push({
        x: x + (Math.random() - 0.5) * 6,
        y: y + (Math.random() - 0.5) * 6,
        radius: Math.random() * 3 + 1.5,
        alpha: 0.85,
        color: isHP ? "rgba(91, 141, 239," : "rgba(244, 197, 92,",
        glow: isHP ? "#5b8def" : "#f4c55c"
      });
    }
  };
}

/* ==========================================================================
   13. BRAND CONVERGENCE STAGE CONTROLLER (XOÁY VÀO TÂM QUẢ CẦU & MARVEL REVEAL)
   ========================================================================== */
function initBrandConvergenceStage() {
  const stage = document.getElementById("brandConvergenceStage");
  const arena = document.getElementById("fusionArena");
  const entityHP = document.getElementById("entityHP");
  const entityTIL = document.getElementById("entityTIL");
  const starburst = document.getElementById("marvelStarburst");
  const flare = document.getElementById("anamorphicFlare");
  const flash = document.getElementById("convShockFlash");
  const startBtn = document.getElementById("btnStartPortal");
  const replayBtn = document.getElementById("btnReplayAnim");
  const replayNavBtn = document.getElementById("btnReplayConvergence");
  const skipBtn = document.getElementById("btnSkipAnim");

  if (!stage || !entityHP || !entityTIL) return;

  const canvasFx = initFusionCanvasEngine();

  let phaseTimer1 = null;
  let phaseTimer2 = null;
  let spiralRafId = null;
  let timerPhase3 = null;
  let countdownTimer = null;
  let isSequenceCancelled = false;

  function resetElements() {
    isSequenceCancelled = false;
    if (spiralRafId) cancelAnimationFrame(spiralRafId);
    if (phaseTimer1) clearTimeout(phaseTimer1);
    if (phaseTimer2) clearTimeout(phaseTimer2);
    if (timerPhase3) clearTimeout(timerPhase3);
    if (countdownTimer) clearInterval(countdownTimer);
    countdownTimer = null;
    const countdownBox = document.getElementById("convCountdown");
    if (countdownBox) countdownBox.classList.remove("is-active");

    entityHP.style.transform = "";
    entityHP.style.opacity = "";
    entityTIL.style.transform = "";
    entityTIL.style.opacity = "";

    const sphere = document.getElementById("singularitySphere");
    if (sphere) sphere.style.transform = "";

    stage.classList.remove("stage-dismissed", "is-shrinking", "is-counting");
    stage.setAttribute("data-phase", "1");
    stage.style.removeProperty("--fusion-charge");
    if (arena) arena.classList.remove("screen-shake");
    if (starburst) starburst.classList.remove("active");
    if (flare) flare.classList.remove("active");
    if (flash) flash.classList.remove("active");

    if (canvasFx) canvasFx.setPhase("1");
  }

  function startSpiralAnimation() {
    const sphere = document.getElementById("singularitySphere");
    const arenaRect = arena.getBoundingClientRect();
    const centerX = arenaRect.width * 0.5;
    const centerY = arenaRect.height * 0.5;
    const cx = arenaRect.left + centerX;
    const cy = arenaRect.top + centerY;

    // Đo vị trí THẬT của 2 logo lúc này để xoáy vào tâm liền mạch, không giật
    function polarOf(el) {
      const r = el.getBoundingClientRect();
      const dx = r.left + r.width * 0.5 - cx;
      const dy = r.top + r.height * 0.5 - cy;
      return { radius: Math.hypot(dx, dy), angle: Math.atan2(dy, dx) };
    }
    const startHP = polarOf(entityHP);
    const startTIL = polarOf(entityTIL);

    // Gỡ pha thu-nhỏ để quy tắc phase-2 ghim 2 logo về đúng tâm vòng tròn,
    // rồi JS dùng translate3d đưa chúng xoáy vào tâm
    stage.classList.remove("is-shrinking");
    stage.setAttribute("data-phase", "2");
    if (canvasFx) canvasFx.setPhase("2");

    // Ghim frame đầu đúng bằng vị trí vừa đo (chống nhảy 1 khung)
    entityHP.style.transform =
      "translate3d(" + (startHP.radius * Math.cos(startHP.angle)) + "px," +
      (startHP.radius * Math.sin(startHP.angle)) + "px,0) scale(1)";
    entityTIL.style.transform =
      "translate3d(" + (startTIL.radius * Math.cos(startTIL.angle)) + "px," +
      (startTIL.radius * Math.sin(startTIL.angle)) + "px,0) scale(1)";

    const spiralDuration = 5200; // xoáy chậm rãi ~5s
    const startTime = performance.now();
    const turnsHP = 1.6;
    const turnsTIL = 1.6;
    let lastTrailTick = 0;

    // easeInOutCubic: khởi động & dừng đều rất nhẹ, không gắt
    const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

    function spiralStep(now) {
      if (isSequenceCancelled) return;

      const t = Math.min((now - startTime) / spiralDuration, 1.0);
      const u = easeInOut(t);

      // Bán kính co dần về tâm
      const rHP = startHP.radius * (1 - u);
      const rTIL = startTIL.radius * (1 - u);

      // Độ dẹt quỹ đạo tạo cảm giác mặt phẳng 3D nghiêng
      const squash = 1 - 0.35 * u;

      // Hai thực thể xoáy ngược chiều, cùng đổ về tâm
      const angleHP = startHP.angle - turnsHP * 2 * Math.PI * u;
      const angleTIL = startTIL.angle + turnsTIL * 2 * Math.PI * u;

      const xHP = rHP * Math.cos(angleHP);
      const yHP = rHP * Math.sin(angleHP) * squash;
      const xTIL = rTIL * Math.cos(angleTIL);
      const yTIL = rTIL * Math.sin(angleTIL) * squash;

      // Thu nhỏ dần khi lọt vào tâm
      const scale = 1 - 0.75 * u;

      // Chỉ mờ nhẹ ở 20% cuối để biến mất mượt
      const fadeStart = 0.8;
      const opacity = t < fadeStart ? 1 : Math.max(0, (1 - t) / (1 - fadeStart));

      entityHP.style.transform = `translate3d(${xHP}px, ${yHP}px, 0) scale(${scale})`;
      entityHP.style.opacity = opacity;
      entityTIL.style.transform = `translate3d(${xTIL}px, ${yTIL}px, 0) scale(${scale})`;
      entityTIL.style.opacity = opacity;

      // Quả cầu trung tâm "nạp" nhẹ nhàng: phình to dần
      if (sphere) sphere.style.transform = `scale(${1 + 0.4 * u})`;
      stage.style.setProperty("--fusion-charge", u.toFixed(3));

      // Đồng bộ tọa độ cho canvas (tia sét + vệt sáng)
      if (canvasFx) {
        const absHP = { x: cx + xHP, y: cy + yHP };
        const absTIL = { x: cx + xTIL, y: cy + yTIL };
        canvasFx.updateOrbCoords(absHP, absTIL);

        if (opacity > 0.05 && now - lastTrailTick > 40) {
          lastTrailTick = now;
          canvasFx.emitTrail(absHP.x, absHP.y, true);
          canvasFx.emitTrail(absTIL.x, absTIL.y, false);
        }
      }

      if (t < 1.0) {
        spiralRafId = requestAnimationFrame(spiralStep);
      } else {
        entityHP.style.opacity = "0";
        entityTIL.style.opacity = "0";
        revealHTITGently();
      }
    }

    spiralRafId = requestAnimationFrame(spiralStep);
  }

  // HTIT hiện ra chậm và nhẹ nhàng (không nổ, không giật)
  function revealHTITGently() {
    stage.setAttribute("data-phase", "3");
    if (canvasFx) canvasFx.setPhase("3");
  }

  function stopCountdown() {
    if (countdownTimer) clearInterval(countdownTimer);
    countdownTimer = null;
    const box = document.getElementById("convCountdown");
    if (box) box.classList.remove("is-active", "is-finale");
    stage.classList.remove("is-counting");
  }

  function runConvergenceSequence() {
    resetElements();

    // Pha 1: CẢ HAI xuất hiện CÙNG LÚC, trôi vào chậm rãi từ hai phía
    stage.setAttribute("data-phase", "1");
    if (canvasFx) canvasFx.setPhase("1");

    // Giữ nguyên tư thế đứng cạnh nhau 3.2s để người xem kịp nhìn rõ hai thương hiệu
    phaseTimer1 = setTimeout(() => {
      if (isSequenceCancelled) return;
      // Thu nhỏ 2 box thành 2 logo tròn trước khi xoáy vào tâm
      stage.classList.add("is-shrinking");
      phaseTimer2 = setTimeout(() => {
        if (isSequenceCancelled) return;
        // Đo vị trí ngay tại frame cuối của pha thu-nhỏ rồi xoáy 2 logo vào tâm
        void entityHP.offsetWidth;
        startSpiralAnimation();
      }, 1450);
    }, 3200);
  }

  function fastForwardToPhase3() {
    isSequenceCancelled = true;
    if (spiralRafId) cancelAnimationFrame(spiralRafId);
    if (phaseTimer1) clearTimeout(phaseTimer1);
    if (phaseTimer2) clearTimeout(phaseTimer2);
    if (timerPhase3) clearTimeout(timerPhase3);
    stopCountdown();
    stage.classList.remove("is-shrinking");

    entityHP.style.opacity = "0";
    entityTIL.style.opacity = "0";
    const sphere = document.getElementById("singularitySphere");
    if (sphere) sphere.style.transform = "";
    stage.setAttribute("data-phase", "3");
    if (canvasFx) canvasFx.setPhase("3");
    if (arena) arena.classList.remove("screen-shake");
    if (starburst) starburst.classList.add("active");
    if (flare) flare.classList.add("active");
  }

  function dismissStage() {
    stage.classList.add("stage-dismissed");
    const heroScreen = document.getElementById("screenHero");
    if (heroScreen) {
      heroScreen.classList.add("is-active-screen");
      heroScreen.classList.add("is-revealed");
    }
    if (typeof window.htitGoToScreen === "function") {
      window.htitGoToScreen(0);
    }
  }

  runConvergenceSequence();

  if (startBtn) {
    startBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      dismissStage();
    });
  }

  if (skipBtn) {
    skipBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      dismissStage();
    });
  }

  if (replayBtn) {
    replayBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      runConvergenceSequence();
    });
  }

  if (replayNavBtn) {
    replayNavBtn.addEventListener("click", (e) => {
      e.preventDefault();
      runConvergenceSequence();
    });
  }

  const replayMobileBtn = document.getElementById("btnReplayMobile");
  if (replayMobileBtn) {
    replayMobileBtn.addEventListener("click", (e) => {
      e.preventDefault();
      const drawer = document.getElementById("mobileNavDrawer");
      const backdrop = document.getElementById("mobileNavBackdrop");
      if (drawer) drawer.classList.remove("is-open");
      if (backdrop) backdrop.classList.remove("is-open");
      runConvergenceSequence();
    });
  }

  stage.addEventListener("wheel", (e) => {
    const currentPhase = stage.getAttribute("data-phase");
    if (currentPhase === "1" || currentPhase === "2") {
      fastForwardToPhase3();
    } else if (currentPhase === "3" && e.deltaY > 25) {
      dismissStage();
    }
  }, { passive: true });

  stage.addEventListener("click", (e) => {
    const currentPhase = stage.getAttribute("data-phase");
    if ((currentPhase === "1" || currentPhase === "2") && !e.target.closest("#btnReplayAnim")) {
      fastForwardToPhase3();
    }
  });
}

/* ==========================================================================
   14. SERVICE SPOTLIGHT CAROUSEL — mỗi 5s "mở ra" 1 dịch vụ (icon + tên hiện dần)
   Bấm thẻ vẫn sang trang dịch vụ bình thường (không tự nhảy trang).
   ========================================================================== */
function initServiceSpotlight() {
  const grid = document.querySelector("#screenServices .customer-service-grid");
  if (!grid) return;

  const tiles = Array.from(grid.querySelectorAll(".service-tile"));
  if (tiles.length < 2) return;

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  grid.classList.add("is-carousel");

  const panel = document.getElementById("serviceDescPanel");
  const pTitle = panel && panel.querySelector(".sdp-title");
  const pDesc = panel && panel.querySelector(".sdp-desc");
  const pCta = panel && panel.querySelector(".sdp-cta");
  const pBar = panel && panel.querySelector(".sdp-progress");
  const ghost = document.getElementById("serviceGhostIcon");
  const ghostIdx = document.getElementById("serviceGhostIndex");
  const flash = document.getElementById("serviceFlash");

  let idx = -1;
  let timer = null;

  function replay(el, cls) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  function spot(i) {
    const tile = tiles[i];
    tiles.forEach((t, n) => t.classList.toggle("is-spotlight", n === i));

    const changed = i !== idx;
    idx = i;

    if (panel && tile) {
      if (pTitle) pTitle.textContent = tile.querySelector("h4").textContent;
      if (pDesc) pDesc.textContent = tile.dataset.desc || "";
      if (pCta) {
        pCta.href = tile.href;
        if (tile.target) pCta.target = tile.target;
        pCta.rel = tile.rel || "noopener noreferrer";
      }
      if (pBar) replay(pBar, "is-running"); // thanh đếm 5s chạy lại
    }

    // Điện ảnh: ghost icon khổng lồ + số thứ tự + flash burst mỗi lần đổi dịch vụ
    if (changed && tile) {
      const img = tile.querySelector(".service-tile-icon-img");
      if (ghost && img) {
        ghost.src = img.getAttribute("src");
        replay(ghost, "is-pop");
      }
      if (ghostIdx) ghostIdx.textContent = String(i + 1).padStart(2, "0");
      replay(flash, "is-burst");
      replay(panel, "is-flip");
    }
  }

  function tick() {
    spot((idx + 1) % tiles.length);
  }

  function start(fromCurrent) {
    stop();
    spot(fromCurrent && idx >= 0 ? idx : 0);
    timer = setInterval(() => {
      if (document.hidden || !grid.classList.contains("is-revealed")) return;
      tick();
    }, 5000);
  }

  function stop() {
    if (timer) clearInterval(timer);
    timer = null;
    if (pBar) pBar.classList.remove("is-running"); // dừng thanh đếm khi pause
  }

  // Tạm dừng khi rê chuột để người dùng kịp đọc / bấm
  tiles.forEach(t => {
    t.addEventListener("mouseenter", () => { stop(); spot(tiles.indexOf(t)); });
    t.addEventListener("mouseleave", () => start(true));
    t.addEventListener("focus", () => { stop(); spot(tiles.indexOf(t)); });
    t.addEventListener("blur", () => start(true));
  });

  // Chỉ chạy băng chuyền khi màn Dịch vụ thực sự hiển thị
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      entries.forEach(e => (e.isIntersecting ? start(true) : stop()));
    }, { threshold: 0.35 }).observe(grid);
  } else {
    start(true);
  }
}

