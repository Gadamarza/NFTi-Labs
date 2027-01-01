(function () {
  'use strict';
  var cfg = window.NFTI_CONFIG || {};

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

  document.querySelectorAll('#brief-form, #footer-brief, form[data-brief-form]').forEach(function (brief) {
    brief.addEventListener('submit', function (e) {
      e.preventDefault();
      if (val(brief, 'website')) return;
      var btn = brief.querySelector('[type="submit"]');
      btn.disabled = true;
      setStatus(brief, '', 'Sending your brief…');
      var payload = {
        name: val(brief, 'name'),
        organization: val(brief, 'organization'),
        email: val(brief, 'email'),
        interest: val(brief, 'interest'),
        message: val(brief, 'message'),
        _subject: 'NFTi Labs brief request',
        _template: 'table',
        _captcha: 'false'
      };
      var endpoint = cfg.BRIEF_ENDPOINT || '/api/brief';
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload)
      }).then(function (r) {
        if (r.ok) return r.json().catch(function () { return { ok: true }; });
        if (!r.ok && cfg.BRIEF_FALLBACK) {
          return fetch(cfg.BRIEF_FALLBACK, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(payload)
          }).then(function (fr) {
            if (!fr.ok) throw new Error('fallback');
            return fr.json();
          });
        }
        throw new Error('brief');
      }).then(function () {
        brief.reset();
        setStatus(brief, 'ok', 'Thanks. Your brief was received. We will reply by email.');
      }).catch(function () {
        setStatus(brief, 'err', 'The brief could not be sent. Email agarza@nftilabs.com and we will follow up.');
      }).then(function () {
        btn.disabled = false;
      });
    });
  });

  function postJson(url, body) {
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) {
        if (!r.ok) {
          var err = new Error(data.error || 'request');
          err.status = r.status;
          throw err;
        }
        return data;
      });
    });
  }

  var access = document.getElementById('access-form');
  if (access) {
    access.addEventListener('submit', function (e) {
      e.preventDefault();
      if (val(access, 'website')) return;
      var endpoint = cfg.DECK_REQUEST_ENDPOINT;
      var btn = access.querySelector('[type="submit"]');
      if (!endpoint) {
        setStatus(access, 'err', 'The deck request endpoint is not configured yet. The request was not sent.');
        return;
      }
      var postUrl = endpoint;
      try {
        if (location.protocol !== 'file:') postUrl = '/api/investors/request';
      } catch (e) {}
      if (!access.elements.confidential.checked) {
        setStatus(access, 'err', 'Please acknowledge that you will keep the presentation confidential.');
        return;
      }
      btn.disabled = true;
      setStatus(access, '', 'Sending your request…');
      postJson(postUrl, {
        name: val(access, 'name'),
        email: val(access, 'email'),
        company: val(access, 'company'),
        role: val(access, 'role'),
        reason: val(access, 'reason'),
        confidential: true
      }).catch(function (err) {
        if (postUrl !== endpoint && err && (err.status === 404 || err.status === 405)) {
          return postJson(endpoint, {
            name: val(access, 'name'),
            email: val(access, 'email'),
            company: val(access, 'company'),
            role: val(access, 'role'),
            reason: val(access, 'reason'),
            confidential: true
          });
        }
        throw err;
      }).then(function () {
        access.reset();
        setStatus(access, 'ok', "Thanks. Your request has been received. If it's approved, you'll get an email with your personal access link.");
      }).catch(function () {
        setStatus(access, 'err', 'The request could not be sent. Try again, or email agarza@nftilabs.com.');
      }).then(function () { btn.disabled = false; });
    });
  }

  var resend = document.getElementById('resend-form');
  if (resend) {
    resend.addEventListener('submit', function (e) {
      e.preventDefault();
      var endpoint = cfg.DECK_RESEND_ENDPOINT || cfg.DECK_REQUEST_ENDPOINT;
      var btn = resend.querySelector('[type="submit"]');
      if (!endpoint) {
        setStatus(resend, 'err', 'The deck request endpoint is not configured yet. The request was not sent.');
        return;
      }
      var postUrl = endpoint;
      try {
        if (location.protocol !== 'file:') postUrl = '/api/investors/resend';
      } catch (e) {}
      btn.disabled = true;
      setStatus(resend, '', 'Sending…');
      postJson(postUrl, { action: 'resend', email: val(resend, 'email') }).then(function () {
        setStatus(resend, 'ok', "If that email is approved, a new access link is on its way.");
      }).catch(function () {
        setStatus(resend, 'ok', "If that email is approved, a new access link is on its way.");
      }).then(function () { btn.disabled = false; });
    });
  }
})();
