// KalimeroTR Abone Sayacı Modülü
// Gerçek abone sayını SUBSCRIBER_COUNT değerine yaz; sahte rastgele artırma kapalıdır.
(function () {
  const SUBSCRIBER_COUNT = 0; // Güncel abone sayını buraya gir

  function formatCount(num) {
    return new Intl.NumberFormat("tr-TR").format(num);
  }

  function renderSubscriberCounter() {
    const targets = document.querySelectorAll("[data-sub-counter], #liveSubCount, .live-sub-count");
    targets.forEach((el) => {
      el.textContent = formatCount(SUBSCRIBER_COUNT);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", renderSubscriberCounter);
  } else {
    renderSubscriberCounter();
  }
})();
