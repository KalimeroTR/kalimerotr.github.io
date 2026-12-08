/* =========================================================
   KalimeroTR - Sekme, Tema ve Seçenek Kontrol Scripti
   ========================================================= */

document.addEventListener("DOMContentLoaded", function () {
  var root = document.documentElement;
  var toastEl = document.getElementById("status-toast");
  var toastTimer = null;

  var THEME_NAMES = {
    "cyber-neon": "Cyber Neon",
    "aydinlik": "Aydınlık",
    "arena-gold": "Arena Gold",
    "matrix-pro": "Matrix Pro",
    "synthwave": "Synthwave"
  };

  var THEME_META_COLORS = {
    "cyber-neon": "#090d16",
    "aydinlik": "#f1f5f9",
    "arena-gold": "#110d07",
    "matrix-pro": "#030905",
    "synthwave": "#140824"
  };

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove("show");
    }, 2200);
  }

  function getSettings() {
    return {
      theme: localStorage.getItem("kalimero_theme") || "cyber-neon",
      animations: localStorage.getItem("kalimero_animations") || "on",
      glow: localStorage.getItem("kalimero_glow") || "on",
      compact: localStorage.getItem("kalimero_compact") || "off"
    };
  }

  function applyAllSettings() {
    var settings = getSettings();

    // Kök HTML etiketine tüm ayarları işle
    root.setAttribute("data-theme", settings.theme);
    root.setAttribute("data-animations", settings.animations);
    root.setAttribute("data-glow", settings.glow);
    root.setAttribute("data-compact", settings.compact);

    // Mobil tarayıcı üst çubuk rengini güncelle
    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme && THEME_META_COLORS[settings.theme]) {
      metaTheme.setAttribute("content", THEME_META_COLORS[settings.theme]);
    }

    // Aktif tema etiketini ve butonlarını güncelle
    var labelEl = document.getElementById("active-theme-label");
    if (labelEl) {
      labelEl.textContent = "Aktif: " + (THEME_NAMES[settings.theme] || settings.theme);
    }

    document.querySelectorAll("[data-theme-btn]").forEach(function (btn) {
      var isMatch = btn.getAttribute("data-theme-btn") === settings.theme;
      btn.classList.toggle("active", isMatch);
      btn.setAttribute("aria-pressed", isMatch ? "true" : "false");
    });

    // Seçenek butonlarının görünümünü ve metnini güncelle
    document.querySelectorAll("[data-option-btn]").forEach(function (btn) {
      var key = btn.getAttribute("data-option-btn");
      var isOn = settings[key] === "on";
      btn.classList.toggle("active", isOn);
      btn.setAttribute("aria-pressed", isOn ? "true" : "false");
      btn.textContent = isOn ? "Açık" : "Kapalı";
    });
  }

  function switchTab(tabId) {
    var targetPanel = document.getElementById("tab-" + tabId);
    if (!targetPanel) return;

    document.querySelectorAll(".tab-panel").forEach(function (panel) {
      panel.classList.remove("active");
    });
    targetPanel.classList.add("active");

    document.querySelectorAll("[data-tab]").forEach(function (btn) {
      btn.classList.toggle("active", btn.getAttribute("data-tab") === tabId);
    });

    if (history.replaceState) {
      history.replaceState(null, "", "#" + tabId);
    }
  }

  // Tüm tıklamaları tek merkezden yakala
  document.addEventListener("click", function (e) {
    // 1. Sekme geçişleri
    var tabTrigger = e.target.closest("[data-tab], [data-tab-link]");
    if (tabTrigger) {
      var targetTab = tabTrigger.getAttribute("data-tab") || tabTrigger.getAttribute("data-tab-link");
      if (targetTab) {
        e.preventDefault();
        switchTab(targetTab);
        window.scrollTo({ top: 0, behavior: getSettings().animations === "on" ? "smooth" : "auto" });
      }
      return;
    }

    // 2. Tema değiştirme butonları
    var themeBtn = e.target.closest("[data-theme-btn]");
    if (themeBtn) {
      var selectedTheme = themeBtn.getAttribute("data-theme-btn");
      localStorage.setItem("kalimero_theme", selectedTheme);
      applyAllSettings();
      showToast("Tema değiştirildi: " + (THEME_NAMES[selectedTheme] || selectedTheme));
      return;
    }

    // 3. Site seçenekleri (Animasyon, Glow, Kompakt)
    var optionBtn = e.target.closest("[data-option-btn]");
    if (optionBtn) {
      var optKey = optionBtn.getAttribute("data-option-btn");
      var currentVal = localStorage.getItem("kalimero_" + optKey) || (optKey === "compact" ? "off" : "on");
      var nextVal = currentVal === "on" ? "off" : "on";
      localStorage.setItem("kalimero_" + optKey, nextVal);
      applyAllSettings();

      var optNames = {
        animations: "Animasyonlar",
        glow: "Neon Parlama",
        compact: "Kompakt Görünüm"
      };
      showToast((optNames[optKey] || "Ayar") + ": " + (nextVal === "on" ? "Açık" : "Kapalı"));
      return;
    }

    // 4. Varsayılana sıfırlama butonu
    if (e.target.closest("#reset-options-btn")) {
      localStorage.setItem("kalimero_theme", "cyber-neon");
      localStorage.setItem("kalimero_animations", "on");
      localStorage.setItem("kalimero_glow", "on");
      localStorage.setItem("kalimero_compact", "off");
      applyAllSettings();
      showToast("Tüm ayarlar varsayılana sıfırlandı.");
    }
  });

  // URL hash ile doğrudan sekme açılışı (#secenekler vb.)
  var initialHash = window.location.hash.replace("#", "");
  if (initialHash && document.getElementById("tab-" + initialHash)) {
    switchTab(initialHash);
  }

  // Sayfa açılışında kayıtlı ayarları uygula
  applyAllSettings();
});
