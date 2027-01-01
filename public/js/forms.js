(function () {
  'use strict';
  var cfg = window.NFTI_CONFIG || {};
  var base = String(cfg.DECK_BASE_URL || '').replace(/\/$/, '');

  function statusEl(form) {
    return form.querySelector('[data-form-status]');
  }
  function setStatus(form, kind, text) {
    var el = statusEl(form);
    if (!el) return;
    el.className = 'form-status ' + kind;
    el.textContent = text;
  }
  function val(form, name) {
    var field = form.elements[name];
    return field ? String(field.value || '').trim() : '';
  }
  function endpoint(path) {
    return base ? base + path : '';
  }
  function postJson(url, body) {
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body)
    }).then(function (r) {
      var type = r.headers.get('content-type') || '';
      return r.text().then(function (text) {
        var data = {};
        if (type.indexOf('application/json') !== -1) {
          try { data = JSON.parse(text); } catch (e) { data = {}; }
        }
        if (!r.ok || type.indexOf('application/json') === -1) {
          var err = new Error((data && data.error) || 'submit');
          err.status = r.status;
          throw err;
        }
        return data;
      });
    });
  }

  document.querySelectorAll('#brief-form, #footer-brief, form[data-brief-form]').forEach(function (brief) {
    brief.addEventListener('submit', function (e) {
      e.preventDefault();
      if (val(brief, 'website')) return;
      var btn = brief.querySelector('[type="submit"]');
      var url = endpoint('/api/briefs');
      if (!url) {
        setStatus(brief, 'err', 'The brief could not be sent. Please email agarza@nftilabs.com and we will follow up.');
        return;
      }
      btn.disabled = true;
      setStatus(brief, '', 'Sending your brief…');
      postJson(url, {
        name: val(brief, 'name'),
        organization: val(brief, 'organization'),
        email: val(brief, 'email'),
        interest: val(brief, 'interest'),
        message: val(brief, 'message')
      }).then(function () {
        brief.reset();
        setStatus(brief, 'ok', 'Thanks. Your brief was received. We will reply by email.');
      }).catch(function () {
        setStatus(brief, 'err', 'The brief could not be sent. Please try again, or email agarza@nftilabs.com and we will follow up.');
      }).then(function () {
        btn.disabled = false;
      });
    });
  });

  var access = document.getElementById('access-form');
  if (access) {
    access.addEventListener('submit', function (e) {
      e.preventDefault();
      if (val(access, 'website')) return;
      var btn = access.querySelector('[type="submit"]');
      var url = endpoint('/api/access-requests');
      if (!access.elements.confidential.checked) {
        setStatus(access, 'err', 'Please acknowledge that you will keep the presentation confidential.');
        return;
      }
      if (!url) {
        setStatus(access, 'err', 'The request could not be sent. Please try again, or email agarza@nftilabs.com.');
        return;
      }
      btn.disabled = true;
      setStatus(access, '', 'Sending your request…');
      postJson(url, {
        name: val(access, 'name'),
        email: val(access, 'email'),
        company: val(access, 'company'),
        role: val(access, 'role'),
        reason: val(access, 'reason'),
        confidential: true
      }).then(function () {
        access.reset();
        setStatus(access, 'ok', "Thanks. Your request has been received. If it's approved, you'll get an email with your personal access link.");
      }).catch(function () {
        setStatus(access, 'err', 'The request could not be sent. Please try again, or email agarza@nftilabs.com.');
      }).then(function () { btn.disabled = false; });
    });
  }

  var resend = document.getElementById('resend-form');
  if (resend) {
    resend.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = resend.querySelector('[type="submit"]');
      var url = endpoint('/api/access-requests');
      if (!url) {
        setStatus(resend, 'err', 'The access link could not be resent. Please try again, or email agarza@nftilabs.com.');
        return;
      }
      btn.disabled = true;
      setStatus(resend, '', 'Sending…');
      postJson(url, { action: 'resend', email: val(resend, 'email') }).then(function () {
        setStatus(resend, 'ok', "If that email is approved, a new access link is on its way.");
      }).catch(function () {
        setStatus(resend, 'err', 'The access link could not be resent. Please try again, or email agarza@nftilabs.com.');
      }).then(function () { btn.disabled = false; });
    });
  }
})();
