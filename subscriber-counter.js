// KalimeroTR Abone Sayacı Modülü
// Güncel abone sayını SUBSCRIBER_COUNT değerine yaz.
(function () {
  const SUBSCRIBER_COUNT = 0;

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
