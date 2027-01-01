(function () {
  var form = document.getElementById('access-form');
  if (!form) return;
  var status = document.getElementById('access-status');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var base = ((window.NFTI_CONFIG && window.NFTI_CONFIG.DECK_BASE_URL) || '').replace(/\/$/, '');
    if (!base) {
      status.textContent = 'The request could not be sent. Please try again, or email agarza@nftilabs.com.';
      return;
    }
    if (!form.elements.confidential.checked) {
      status.textContent = 'Please acknowledge that you will keep the presentation confidential.';
      return;
    }
    status.textContent = 'Sending your request…';
    fetch(base + '/api/access-requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        name: form.elements.name.value.trim(),
        email: form.elements.email.value.trim(),
        company: form.elements.company.value.trim(),
        role: form.elements.role.value.trim(),
        reason: form.elements.reason.value.trim(),
        confidential: true
      })
    }).then(function (r) {
      var type = r.headers.get('content-type') || '';
      if (!r.ok || type.indexOf('application/json') === -1) throw new Error('submit');
      return r.json();
    }).then(function () {
      form.reset();
      status.textContent = "Thanks. Your request has been received. If it's approved, you'll get an email with your personal access link.";
    }).catch(function () {
      status.textContent = 'The request could not be sent. Please try again, or email agarza@nftilabs.com.';
    });
  });
})();
