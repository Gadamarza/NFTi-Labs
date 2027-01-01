(function () {
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var steps = Array.prototype.slice.call(document.querySelectorAll('.reveal-step'));
  if (reduced || !('IntersectionObserver' in window)) {
    steps.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.28, rootMargin: '0px 0px -8% 0px' });
    steps.forEach(function (el) { io.observe(el); });
  }

  var stages = Array.prototype.slice.call(document.querySelectorAll('[data-stage]'));
  var label = document.getElementById('flow-now');
  var bar = document.getElementById('flow-bar');
  if (!stages.length || !label || !bar) return;
  function update() {
    var current = 0;
    stages.forEach(function (stage, i) {
      if (stage.getBoundingClientRect().top < window.innerHeight * 0.55) current = i;
    });
    label.textContent = stages[current].getAttribute('data-stage');
    bar.style.width = (((current + 1) / stages.length) * 100) + '%';
  }
  update();
  window.addEventListener('scroll', update, { passive: true });
})();
