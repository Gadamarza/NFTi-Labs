(function () {
  function setupFaq() {
    Array.prototype.forEach.call(document.querySelectorAll('.tok-faq .glow-card'), function (card, index) {
      if (card.dataset.faqReady === '1') return;
      var heading = card.querySelector('h3');
      var answer = card.querySelector('p');
      if (!heading || !answer) return;
      card.dataset.faqReady = '1';
      card.classList.add('faq-item');
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'faq-toggle';
      button.setAttribute('aria-expanded', index === 0 ? 'true' : 'false');
      button.appendChild(heading);
      var panel = document.createElement('div');
      panel.className = 'faq-panel';
      panel.appendChild(answer);
      card.insertBefore(button, card.firstChild);
      card.appendChild(panel);
      card.classList.toggle('is-open', index === 0);
      panel.hidden = index !== 0;
      button.addEventListener('click', function () {
        var open = button.getAttribute('aria-expanded') !== 'true';
        document.querySelectorAll('.tok-faq .faq-item').forEach(function (item) {
          var itemButton = item.querySelector('.faq-toggle');
          var itemPanel = item.querySelector('.faq-panel');
          var itemOpen = open && item === card;
          item.classList.toggle('is-open', itemOpen);
          if (itemButton) itemButton.setAttribute('aria-expanded', itemOpen ? 'true' : 'false');
          if (itemPanel) itemPanel.hidden = !itemOpen;
        });
      });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setupFaq);
  else setupFaq();
})();
