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

  var canvas = document.getElementById('inv-field');
  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext('2d');
    var dots = [];
    var running = !reduced;
    function sizeField() {
      var rect = canvas.parentElement.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      canvas.style.width = rect.width + 'px';
      canvas.style.height = rect.height + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = rect.width < 700 ? 18 : 34;
      dots = [];
      for (var i = 0; i < count; i++) {
        dots.push({
          x: Math.random() * rect.width,
          y: Math.random() * rect.height,
          vx: (Math.random() - .5) * .18,
          vy: (Math.random() - .5) * .12,
          r: Math.random() * 1.3 + .4
        });
      }
    }
    function drawField() {
      var w = canvas.clientWidth;
      var h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < dots.length; i++) {
        var a = dots[i];
        if (running) {
          a.x += a.vx;
          a.y += a.vy;
          if (a.x < 0 || a.x > w) a.vx *= -1;
          if (a.y < 0 || a.y > h) a.vy *= -1;
        }
        ctx.beginPath();
        ctx.fillStyle = 'rgba(45,168,255,.55)';
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fill();
        for (var j = i + 1; j < dots.length; j++) {
          var b = dots[j];
          var dx = a.x - b.x;
          var dy = a.y - b.y;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 92) {
            ctx.strokeStyle = 'rgba(126,144,140,' + (0.16 * (1 - dist / 92)) + ')';
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
      if (running) requestAnimationFrame(drawField);
    }
    sizeField();
    drawField();
    window.addEventListener('resize', function () {
      sizeField();
      if (!running) drawField();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) running = false;
      else if (!reduced) {
        running = true;
        drawField();
      }
    });
  }

  var stages = Array.prototype.slice.call(document.querySelectorAll('[data-stage]'));
  var label = document.getElementById('flow-now');
  var actor = document.getElementById('flow-actor');
  var bar = document.getElementById('flow-bar');
  var pin = document.getElementById('flow-pin');
  var orbit = document.getElementById('did-orbit');
  var actors = [
    ['01', 'Loan officer'],
    ['02', 'Originator'],
    ['03', 'Processor'],
    ['04', 'Underwriter'],
    ['05', 'Approver'],
    ['06', 'Closer'],
    ['07', 'Funder'],
    ['08', 'Servicing']
  ];
  var nodes = [];
  if (orbit) {
    var group = document.getElementById('orbit-nodes');
    var cx = 260;
    var cy = 196;
    var radius = 112;
    actors.forEach(function (actorInfo, i) {
      var angle = (-Math.PI / 2) + (i * Math.PI / 4);
      var x = cx + Math.cos(angle) * radius;
      var y = cy + Math.sin(angle) * radius;
      var lx = cx + Math.cos(angle) * (radius + 28);
      var ly = cy + Math.sin(angle) * (radius + 28);
      var node = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      node.setAttribute('class', 'orbit-node');
      node.setAttribute('cx', x.toFixed(1));
      node.setAttribute('cy', y.toFixed(1));
      node.setAttribute('r', '7');
      var text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      text.setAttribute('class', 'orbit-node-label');
      text.setAttribute('x', lx.toFixed(1));
      text.setAttribute('y', (ly + 4).toFixed(1));
      text.setAttribute('text-anchor', Math.cos(angle) > 0.3 ? 'start' : Math.cos(angle) < -0.3 ? 'end' : 'middle');
      text.textContent = actorInfo[0] + ' ' + actorInfo[1];
      group.appendChild(node);
      group.appendChild(text);
      nodes.push({ x: x, y: y, node: node, text: text });
    });
  }

  var orbitNarration = [
    ['Access grant', 'The borrower grants access. Data stays accessible, not handed over.'],
    ['Application', 'Structured intake, documents, and Web3 ID.'],
    ['Origination', 'A lender-ready application moves into the LOS.'],
    ['Processing', 'OCR, form fields, and third-party checks.'],
    ['Underwriting', 'Credit, AUS, and decision control.'],
    ['Approval', 'A traceable, lender-approved asset.'],
    ['Closing', 'e-sign, RON, and document control.'],
    ['Funding', 'Disbursement on the same record.'],
    ['Post-close', 'Tracking and audit. UNA and UNO are in development.'],
    ['Next loan', 'The same DID re-grants access. Verified data is reused. The public chain receives a hash only.']
  ];
  var orbitActors = [
    'Borrower DID · Institution',
    'Loan officer · Institution',
    'Originator · Institution',
    'Processor · Institution',
    'Underwriter · Institution',
    'Approver · Institution',
    'Closer · Institution',
    'Funder · Institution',
    'Servicing · Institution',
    'Same lender or another lender in the network'
  ];

  function paintNarration(nowId, nextId, countId, steps, index, local) {
    var now = document.getElementById(nowId);
    var upcoming = document.getElementById(nextId);
    var count = document.getElementById(countId);
    if (!now || !count) return;
    var blend = 0;
    if (!reduced && index < steps.length - 1 && local > 0.68) {
      blend = Math.max(0, Math.min(1, (local - 0.68) / 0.32));
    }
    var fadeOut = blend < 0.5 ? blend * 2 : 1;
    var fadeIn = blend < 0.5 ? 0 : (blend - 0.5) * 2;
    var shown = blend > 0.5 ? Math.min(steps.length - 1, index + 1) : index;
    count.textContent = (shown + 1) + '/' + steps.length;
    now.querySelector('h2').textContent = steps[index][0];
    now.querySelector('p').textContent = steps[index][1];
    now.style.opacity = String(1 - fadeOut);
    now.style.transform = 'translateY(' + (-10 * fadeOut) + 'px)';
    if (upcoming) {
      var nextStep = steps[Math.min(steps.length - 1, index + 1)];
      upcoming.querySelector('h2').textContent = nextStep[0];
      upcoming.querySelector('p').textContent = nextStep[1];
      upcoming.style.opacity = String(fadeIn);
      upcoming.style.transform = 'translateY(' + (10 * (1 - fadeIn)) + 'px)';
    }
  }

  function setOrbit(phase, travel) {
    if (!orbit || !nodes.length) return;
    var pulse = document.getElementById('orbit-pulse');
    var next = document.getElementById('orbit-next');
    var litUntil = -1;
    var px = 260;
    var py = 188;
    var narrIndex = 0;
    if (phase === 'grant') {
      var t = Math.max(0, Math.min(1, travel));
      px = 260;
      py = 188 + (84 - 188) * t;
      narrIndex = 0;
      if (next) next.classList.remove('is-on');
      var grantLine = document.getElementById('grant-line');
      if (grantLine) grantLine.style.opacity = t > 0.02 ? '1' : '0';
    } else if (phase === 'next') {
      litUntil = 7;
      px = nodes[7].x;
      py = nodes[7].y;
      narrIndex = 9;
      if (next) next.classList.add('is-on');
      var grantDone = document.getElementById('grant-line');
      if (grantDone) grantDone.style.opacity = '1';
      document.querySelectorAll('.next-ring').forEach(function (ring, i) {
        ring.classList.toggle('is-on', travel > i * 0.28);
      });
    } else {
      var index = Math.max(0, Math.min(7, phase));
      var prev = index === 0 ? { x: 260, y: 84 } : nodes[index - 1];
      var dest = nodes[index];
      var u = Math.max(0, Math.min(1, travel));
      px = prev.x + (dest.x - prev.x) * u;
      py = prev.y + (dest.y - prev.y) * u;
      litUntil = u > 0.85 ? index : index - 1;
      narrIndex = index + 1;
      if (next) next.classList.remove('is-on');
      var grantKeep = document.getElementById('grant-line');
      if (grantKeep) grantKeep.style.opacity = '1';
    }
    paintNarration('orbit-slide-now', 'orbit-slide-next', 'orbit-count', orbitNarration, narrIndex, 0);
    if (actor) actor.textContent = orbitActors[narrIndex];
    nodes.forEach(function (item, i) {
      var on = i <= litUntil || (phase === 'grant' && travel > 0.92 && i === 0);
      item.node.classList.toggle('is-lit', on);
      item.text.classList.toggle('is-lit', on);
    });
    if (pulse && !reduced) {
      pulse.setAttribute('cx', px.toFixed(1));
      pulse.setAttribute('cy', py.toFixed(1));
    }
  }

  var lasStory = document.getElementById('las-story');
  if (lasStory) {
    var lasPin = document.getElementById('las-pin');
    var lasBoard = document.getElementById('las-board');
    var lasBadge = document.getElementById('las-badge');
    var lasSteps = [
      ['intake', 'Intake document', 'The loan file starts as one intake document.'],
      ['scan', 'Scanning documents', 'OCR reads the intake document.'],
      ['extract', 'Extracting OCR fields', 'Masked fields lift off the document.'],
      ['structure', 'Building the record', 'Extracted fields move onto the checklist and tick off what they fulfill.'],
      ['checks', 'Third-party checks', 'Credit, employment, and asset checks confirm the fields.'],
      ['web3', 'Web3 ID', 'The Web3 ID binds to the file and ties back to the borrower DID.'],
      ['verified', 'Verified', 'The checks are complete. The record is verified.'],
      ['seal', 'Sealed and anchored', 'The sealed record stays private. The public chain receives a hash only.'],
      ['handoff', 'Handed to underwriting', 'The sealed record moves to underwriting in the LOS.']
    ];
    var lasNarration = lasSteps.map(function (step) { return [step[1], step[2]]; });
    var checkOrder = ['application', 'documents', 'ocrfields', 'checks', 'web3'];
    var chipNames = ['borrower', 'income', 'property', 'employer'];
    function phase(index, local, stepIndex) {
      if (index > stepIndex) return 1;
      if (index < stepIndex) return 0;
      return local;
    }
    function lerp(a, b, t) { return a + (b - a) * t; }
    function lasEase(t) {
      t = Math.max(0, Math.min(1, t));
      return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    }
    function slotBox(name) {
      var slot = lasBoard.querySelector('[data-slot="' + name + '"]');
      if (!slot) return null;
      var board = lasBoard.getBoundingClientRect();
      var rect = slot.getBoundingClientRect();
      return {
        x: rect.left - board.left,
        y: rect.top - board.top,
        w: rect.width,
        h: rect.height
      };
    }
    function placeBox(el, box, opacity) {
      if (!el || !box) return;
      el.style.width = Math.max(0, box.w) + 'px';
      el.style.height = Math.max(0, box.h) + 'px';
      el.style.transform = 'translate(' + box.x.toFixed(1) + 'px,' + box.y.toFixed(1) + 'px)';
      el.style.opacity = String(opacity);
    }
    function mixBox(a, b, t) {
      return {
        x: lerp(a.x, b.x, t),
        y: lerp(a.y, b.y, t),
        w: lerp(a.w, b.w, t),
        h: lerp(a.h, b.h, t)
      };
    }
    function placeToken(token, fromName, toName, t, visible) {
      var from = slotBox(fromName);
      var to = slotBox(toName);
      var record = document.getElementById('las-record');
      if (!token || !from || !to || !record) return;
      var board = lasBoard.getBoundingClientRect();
      var card = record.getBoundingClientRect();
      var gutter = card.right - board.left - 18;
      var start = { x: from.x + from.w / 2, y: from.y + from.h / 2 };
      var end = { x: to.x + to.w / 2, y: to.y + to.h / 2 };
      var x;
      var y;
      if (t < 0.28) {
        var u = t / 0.28;
        x = lerp(start.x, gutter, u);
        y = start.y;
      } else if (t < 0.82) {
        var v = (t - 0.28) / 0.54;
        x = gutter;
        y = lerp(start.y, end.y, v);
      } else {
        var w = (t - 0.82) / 0.18;
        x = lerp(gutter, end.x, w);
        y = end.y;
      }
      token.style.transform = 'translate(' + (x - 4).toFixed(1) + 'px,' + (y - 4).toFixed(1) + 'px)';
      token.style.opacity = visible ? String(Math.min(1, t * 1.6 + 0.15)) : '0';
    }
    function renderLas(index, local) {
      var step = lasSteps[index][0];
      var scanT = phase(index, local, 1);
      var extractT = phase(index, local, 2);
      var flyT = phase(index, local, 3);
      var checkT = phase(index, local, 4);
      var idT = phase(index, local, 5);
      var sealT = phase(index, local, 7);
      var handT = phase(index, local, 8);
      var sealed = sealT > 0.18 || index > 7;
      var showRecord = index > 3 || (index === 3 && local > 0.08);
      var showLift = index === 2 || (index === 3 && flyT < 0.92);
      var showChecks = !sealed && (index > 4 || (index === 4 && checkT > 0.04));
      var showWeb3 = !sealed && (index > 5 || (index === 5 && idT > 0.04));
      lasBoard.setAttribute('data-step', step);
      lasBoard.classList.toggle('is-sealed', sealed);
      lasBoard.classList.toggle('is-handoff', handT > 0.35 || index > 8);
      lasBoard.classList.toggle('show-record', showRecord);
      lasBoard.classList.toggle('show-lift', showLift);
      lasBoard.classList.toggle('show-checks', showChecks);
      lasBoard.classList.toggle('show-web3', showWeb3);
      lasBoard.classList.toggle('is-solo', index < 2);
      var scan = document.getElementById('las-scan');
      var doc = document.getElementById('las-doc');
      if (scan && doc) {
        scan.style.opacity = index === 1 ? '1' : '0';
        scan.style.top = (18 + scanT * 68) + '%';
      }
      if (doc) {
        doc.style.opacity = sealed ? '0' : '1';
        doc.style.transform = 'none';
        doc.hidden = sealed;
      }
      void lasBoard.offsetHeight;
      var groupFly = index === 3 ? Math.max(0, Math.min(1, (flyT - 0.18) / 0.7)) : (index > 3 ? 1 : 0);
      chipNames.forEach(function (name, i) {
        var chip = lasBoard.querySelector('[data-chip="' + name + '"]');
        var lineEl = lasBoard.querySelector('[data-slot="line-' + name + '"]');
        var line = slotBox('line-' + name);
        var lift = slotBox('lift-' + name);
        var dock = showRecord ? slotBox('dock-' + name) : null;
        if (!chip || !line) return;
        var each = 0.2;
        var liftT = Math.max(0, Math.min(1, (extractT - i * each) / each));
        var slot = lift && lift.w > 0 ? lift : null;
        var docBox = doc ? doc.getBoundingClientRect() : null;
        var boardBox = lasBoard.getBoundingClientRect();
        var start = slot ? {
          x: slot.x,
          y: docBox ? docBox.bottom - boardBox.top + 4 : slot.y,
          w: slot.w,
          h: slot.h
        } : line;
        var box = slot || start;
        if (slot && index === 2) box = mixBox(start, slot, liftT);
        if (slot && index === 3 && groupFly <= 0) box = slot;
        if (groupFly > 0 && dock && dock.w > 0 && slot) box = mixBox(slot, dock, groupFly);
        if (groupFly > 0 && dock && dock.w > 0 && !slot) box = dock;
        if ((index > 3 || sealed) && dock && dock.w > 0) box = dock;
        var shown = 0;
        if (index === 2 && liftT > 0.08) shown = 1;
        if (index > 2 && !sealed) shown = 1;
        if (sealed) shown = dock && dock.w > 0 ? 1 : 0;
        if (lineEl) lineEl.style.opacity = (index === 2 && liftT > 0.2) || index > 2 ? '0.28' : '1';
        if (index < 2 && lineEl) lineEl.style.opacity = '1';
        if (shown && box && box.w > 0) placeBox(chip, box, shown);
        else chip.style.opacity = '0';
        chip.classList.toggle('is-structured', groupFly > 0.55 || index > 3);
        chip.classList.toggle('is-confirmed', !sealed && (checkT > (i + 0.55) / chipNames.length || index > 4));
      });
      checkOrder.forEach(function (name, i) {
        var item = lasBoard.querySelector('[data-check="' + name + '"]');
        var on = false;
        if (name === 'application') on = (groupFly >= 1 && flyT > 0.9) || index > 3;
        if (name === 'documents') on = (groupFly >= 1 && flyT > 0.94) || index > 3;
        if (name === 'ocrfields') on = (groupFly >= 1 && flyT > 0.98) || index > 3;
        if (name === 'checks') on = checkT > 0.82 || index > 4;
        if (name === 'web3') on = idT > 0.82 || index > 5;
        if (item) item.classList.toggle('is-on', on && showRecord);
      });
      var statusChecks = lasBoard.querySelector('[data-slot="status-checks"]');
      var statusWeb3 = lasBoard.querySelector('[data-slot="status-web3"]');
      if (statusChecks) statusChecks.classList.toggle('is-on', !sealed && (checkT > 0.82 || index > 4));
      if (statusWeb3) statusWeb3.classList.toggle('is-on', !sealed && (idT > 0.82 || index > 5));
      var sources = document.getElementById('las-sources');
      if (sources) sources.classList.toggle('is-on', showChecks);
      ['credit', 'employment', 'asset'].forEach(function (name, i) {
        var token = lasBoard.querySelector('[data-token="' + name + '"]');
        var t = Math.max(0, Math.min(1, (checkT - 0.12 - i * 0.2) / 0.4));
        var visible = showChecks && index === 4 && t > 0 && t < 0.98;
        if (index > 4 && index < 7) {
          t = 1;
          visible = false;
        }
        if (!showChecks) visible = false;
        placeToken(token, 'source-' + name, 'status-checks', t, visible);
      });
      var id = document.getElementById('las-id');
      if (id) {
        id.classList.toggle('is-on', showWeb3);
        id.style.transform = 'none';
      }
      var idToken = lasBoard.querySelector('[data-token="web3"]');
      var idMove = index > 5 ? 1 : Math.max(0, (idT - 0.12) / 0.7);
      placeToken(idToken, 'source-web3', 'status-web3', idMove, showWeb3 && index === 5 && idMove < 0.98 && !sealed);
      var verified = index > 6 || (index === 6 && local > 0.2);
      lasBadge.textContent = verified ? 'VERIFIED' : 'IN REVIEW';
      lasBadge.classList.toggle('is-verified', verified);
      document.getElementById('las-title').textContent = sealed ? 'SEALED RECORD' : (verified ? 'VERIFIED RECORD' : 'RECORD');
      var record = document.getElementById('las-record');
      if (record) {
        record.style.opacity = showRecord ? '1' : '0';
        record.style.transform = 'none';
      }
      var hash = document.getElementById('las-hash');
      var hashFrom = slotBox('hash-origin');
      var hashTo = slotBox('ledger-hash');
      var hashT = Math.max(0, Math.min(1, (sealT - 0.28) / 0.72));
      if (index > 7) hashT = 1;
      if (hash && hashFrom && hashTo && sealed && hashT > 0) {
        var hashBox = hashT < 1 ? mixBox(hashFrom, hashTo, hashT) : hashTo;
        var hashW = hash.offsetWidth || 64;
        var hashH = hash.offsetHeight || 14;
        var hx = hashBox.x + Math.max(0, (hashBox.w - hashW) / 2);
        var hy = hashBox.y + Math.max(0, (hashBox.h - hashH) / 2);
        hash.style.opacity = hashT > 0.55 ? '1' : '0';
        if (hashT > 0.55 && hashT < 0.92 && record) {
          hy = Math.max(hy, record.getBoundingClientRect().bottom - lasBoard.getBoundingClientRect().top + 4);
        }
        hash.style.transform = 'translate(' + hx.toFixed(1) + 'px,' + hy.toFixed(1) + 'px)';
      } else if (hash) {
        hash.style.opacity = '0';
      }
      paintNarration('las-slide-now', 'las-slide-next', 'las-count', lasNarration, index, local);
    }
    function updateLas() {
      if (reduced) {
        renderLas(lasSteps.length - 1, 1);
        var list = document.getElementById('las-static-steps');
        if (list) list.hidden = false;
        return;
      }
      var rect = lasStory.getBoundingClientRect();
      var scrollable = Math.max(1, lasStory.offsetHeight - lasPin.offsetHeight);
      var progress = Math.max(0, Math.min(1, -rect.top / scrollable));
      var scaled = progress * lasSteps.length;
      var index = Math.min(lasSteps.length - 1, Math.floor(scaled));
      var local = scaled - index;
      if (progress >= 1) {
        index = lasSteps.length - 1;
        local = 1;
      }
      renderLas(index, lasEase(local));
    }
    updateLas();
    window.addEventListener('scroll', updateLas, { passive: true });
    window.addEventListener('resize', updateLas);
    window.addEventListener('orientationchange', updateLas);
  }

  var losStory = document.getElementById('los-story');
  if (losStory) {
    var losPin = document.getElementById('los-pin');
    var losBoard = document.getElementById('los-board');
    var losBadge = document.getElementById('los-badge');
    var losSteps = [
      ['pending', 'File pending', 'A lender-ready application arrives from LAS after the borrower DID grant.'],
      ['origination', 'Origination', 'The lender-ready application is in the LOS.'],
      ['processing', 'Processing', 'OCR, form fields, and third-party checks stay on the same loan file.'],
      ['underwriting', 'Underwriting', 'Credit, AUS, and the decision stay on the same loan record.'],
      ['conditions', 'Conditions', 'Underwriting conditions clear on the same loan record.'],
      ['approval', 'Approval', 'The file becomes a traceable, lender-approved asset.'],
      ['roles', 'Role views', 'Borrower, lender, and processor see the same file.'],
      ['closing', 'Closing and funding', 'e-sign / RON, document control, and disbursement stay on the same record.'],
      ['anchored', 'Sealed and anchored', 'The audit record is updated. The public chain receives a hash only.'],
      ['funded', 'Funded', 'Disbursement is posted on the same record. The file is complete.'],
      ['carry', 'Carry forward', 'The borrower DID carries the file to a refinance or the next lender.']
    ];
    var losNarration = losSteps.map(function (step) { return [step[1], step[2]]; });
    var losChecks = ['application', 'processing', 'underwriting', 'approval', 'closing', 'funding'];
    var losChips = ['origination', 'processing', 'underwriting', 'approval', 'closing', 'funding'];
    function losEase(t) {
      t = Math.max(0, Math.min(1, t));
      return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    }
    function renderLos(index, local) {
      losBoard.setAttribute('data-step', losSteps[index][0]);
      losBoard.classList.toggle('show-arrive', index === 0 || index >= 10);
      losBoard.classList.toggle('show-file', index >= 1 && index < 10);
      losBoard.classList.toggle('show-pipe', index >= 1 && index < 10);
      losBoard.classList.toggle('show-conditions', index === 4);
      losBoard.classList.toggle('show-roles', index === 6);
      losBoard.classList.toggle('show-audit', index >= 8 && index < 10);
      losBoard.classList.toggle('show-ledger', index === 8 && local > 0.45 || index === 9);
      losBoard.classList.toggle('show-next', index >= 10);
      var arriveNote = document.getElementById('los-arrive-note');
      if (arriveNote) arriveNote.textContent = index >= 10 ? 'Carried by the borrower DID' : 'Arrives from LAS';
      var checkAt = { application: 1, processing: 2, underwriting: 3, approval: 5, closing: 7, funding: 7 };
      losChecks.forEach(function (name) {
        var item = losBoard.querySelector('[data-check="' + name + '"]');
        var stepIndex = checkAt[name];
        var ready = index > stepIndex || (index === stepIndex && local > 0.15);
        var on = index > stepIndex || (index === stepIndex && local > 0.45);
        if (name === 'funding') {
          ready = index > 7 || (index === 7 && local > 0.55);
          on = index > 7 || (index === 7 && local > 0.72);
        }
        if (item) {
          item.classList.toggle('is-ready', ready && index >= 1 && index < 10);
          item.classList.toggle('is-on', on);
        }
      });
      var chipAt = { origination: 1, processing: 2, underwriting: 3, approval: 5, closing: 7, funding: 7 };
      losChips.forEach(function (name) {
        var chip = losBoard.querySelector('[data-chip="' + name + '"]');
        var stepIndex = chipAt[name];
        var on = index > stepIndex || (index === stepIndex && local > 0.25) || (name === 'funding' && index === 7 && local > 0.55) || index > 7;
        if (chip) chip.classList.toggle('is-on', on && index < 10);
        if (chip) chip.classList.toggle('is-now', (index === stepIndex || (name === 'funding' && index === 7 && local > 0.5)) && index < 10);
        if (chip) chip.style.display = index >= 1 && index < 10 && (index > stepIndex || index === stepIndex || (name === 'funding' && index >= 7)) ? '' : 'none';
      });
      ['income', 'asset', 'title'].forEach(function (name, i) {
        var item = losBoard.querySelector('[data-cond="' + name + '"]');
        if (item) item.classList.toggle('is-clear', index > 4 || (index === 4 && local > (i + 1) * 0.25));
      });
      ['borrower', 'lender', 'processor'].forEach(function (name, i) {
        var item = losBoard.querySelector('[data-role="' + name + '"]');
        if (item) item.classList.toggle('is-on', index > 6 || (index === 6 && local > (i + 1) * 0.22));
      });
      var funded = index > 9 || (index === 9 && local > 0.2);
      var moving = index > 0;
      losBadge.textContent = funded ? 'FUNDED' : moving ? 'IN PROGRESS' : 'PENDING';
      losBadge.classList.toggle('is-verified', funded);
      losBadge.classList.toggle('is-progress', moving && !funded);
      document.getElementById('los-title').textContent = funded ? 'FUNDED FILE' : 'LOAN FILE';
      var intakeOn = index > 1 || (index === 1 && local > 0.35);
      var decisionOn = index > 3 || (index === 3 && local > 0.45);
      var closeOn = index > 7 || (index === 7 && local > 0.4);
      var hashOn = index > 8 || (index === 8 && local > 0.35);
      [['intake', intakeOn], ['decision', decisionOn], ['close', closeOn], ['hash', hashOn]].forEach(function (pair) {
        var row = losBoard.querySelector('[data-trail="' + pair[0] + '"]');
        if (row) {
          row.classList.toggle('is-on', pair[1]);
          row.classList.toggle('is-ready', pair[1]);
        }
      });
      [['arrive', index > 8 || (index === 8 && local > 0.12)], ['decision', decisionOn], ['close', closeOn], ['hash', hashOn]].forEach(function (pair) {
        var row = losBoard.querySelector('[data-log="' + pair[0] + '"]');
        if (row) row.classList.toggle('is-on', pair[1] && index >= 8);
      });
      var support = losSteps[index][2];
      if (index === 7) {
        support = local > 0.55
          ? 'Funding posts disbursement on the same record.'
          : 'Closing uses e-sign / RON and document control.';
      } else if (index === 8) {
        support = hashOn
          ? 'A hash is anchored to the public ledger. The public chain receives a hash only. PII stays off the chain.'
          : 'Intake, the decision, and the close are recorded on the audit record.';
      }
      losNarration[index] = [losSteps[index][1], support];
      paintNarration('los-slide-now', 'los-slide-next', 'los-count', losNarration, index, local);
    }
    function updateLos() {
      if (reduced) {
        renderLos(losSteps.length - 1, 1);
        var list = document.getElementById('los-static-steps');
        if (list) list.hidden = false;
        return;
      }
      var rect = losStory.getBoundingClientRect();
      var scrollable = Math.max(1, losStory.offsetHeight - losPin.offsetHeight);
      var progress = Math.max(0, Math.min(1, -rect.top / scrollable));
      var scaled = progress * losSteps.length;
      var index = Math.min(losSteps.length - 1, Math.floor(scaled));
      var local = scaled - index;
      if (progress >= 1) {
        index = losSteps.length - 1;
        local = 1;
      }
      renderLos(index, losEase(local));
    }
    updateLos();
    window.addEventListener('scroll', updateLos, { passive: true });
    window.addEventListener('resize', updateLos);
    window.addEventListener('orientationchange', updateLos);
  }

  if (!stages.length || !label || !bar) {
    if (orbit) setOrbit(reduced ? 'next' : 'grant', reduced ? 1 : 0.35);
    return;
  }

  function showStage(stage, index) {
    label.textContent = stage.getAttribute('data-stage');
    if (actor) actor.textContent = stage.getAttribute('data-actor') || '';
    bar.style.width = (((index + 1) / stages.length) * 100) + '%';
  }

  function zoneFocus(index) {
    if (index <= 0) return { x: 260, y: 84 };
    if (index >= 9) return { x: 260, y: 360 };
    var node = nodes[Math.min(nodes.length - 1, index - 1)];
    return node ? { x: node.x, y: node.y } : { x: 260, y: 196 };
  }

  function applyCamera(index, zoom) {
    var cam = document.getElementById('orbit-camera');
    var svg = document.getElementById('did-orbit');
    if (!cam || !svg) return;
    if (reduced || zoom <= 0.001) {
      cam.style.transform = 'translate(0px, 0px) scale(1)';
      return;
    }
    var focus = zoneFocus(index);
    var prev = cam.style.transform;
    cam.style.transform = 'none';
    var camRect = cam.getBoundingClientRect();
    var svgRect = svg.getBoundingClientRect();
    cam.style.transform = prev;
    var camW = camRect.width;
    var camH = camRect.height;
    var svgW = svgRect.width;
    var svgH = svgRect.height;
    var svgLeft = svgRect.left - camRect.left;
    var svgTop = svgRect.top - camRect.top;
    var px = svgLeft + (focus.x / 520) * svgW;
    var py = svgTop + (focus.y / 452) * svgH;
    var scale = 1 + (window.innerWidth < 800 ? 1.15 : 1.35) * zoom;
    var tx = -scale * (px - camW / 2) * zoom;
    var ty = -scale * (py - camH / 2) * zoom;
    cam.style.transform = 'translate(' + tx.toFixed(1) + 'px, ' + ty.toFixed(1) + 'px) scale(' + scale.toFixed(3) + ')';
  }

  function paintScene(index, sceneT, zoom) {
    var cam = document.getElementById('orbit-camera');
    var scenes = document.querySelectorAll('.orbit-scene');
    scenes.forEach(function (scene) {
      var on = Number(scene.getAttribute('data-scene')) === index && sceneT > 0.02;
      scene.classList.toggle('is-on', on);
      scene.style.opacity = on ? String(Math.min(1, sceneT * 1.4)) : '0';
      if (!on) return;
      scene.querySelectorAll('[data-beat]').forEach(function (el) {
        var beat = Number(el.getAttribute('data-beat'));
        el.classList.toggle('is-on', sceneT > beat * 0.22);
      });
    });
    var stage = document.querySelector('.orbit-stage');
    if (stage) stage.classList.toggle('is-scene', sceneT > 0.08 && (reduced || zoom > 0.55));
  }

  function driveOrbit(phaseAttr, travel) {
    if (phaseAttr === 'grant') setOrbit('grant', travel);
    else if (phaseAttr === 'next') setOrbit('next', travel);
    else setOrbit(parseInt(phaseAttr, 10) || 0, travel);
  }

  function ease(t) {
    t = Math.max(0, Math.min(1, t));
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  function update() {
    var track = document.getElementById('orbit-story');
    var hold = document.getElementById('orbit-pin');
    var current = 0;
    var local = 0;
    if (track && hold) {
      var rect = track.getBoundingClientRect();
      var scrollable = Math.max(1, track.offsetHeight - hold.offsetHeight);
      var progress = Math.max(0, Math.min(1, -rect.top / scrollable));
      var scaled = progress * stages.length;
      current = Math.min(stages.length - 1, Math.floor(scaled));
      local = scaled - current;
      if (progress >= 1) {
        current = stages.length - 1;
        local = 1;
      }
    }
    var travel = 0;
    var zoom = 0;
    var sceneT = 0;
    if (local < 0.18) {
      travel = ease(local / 0.18);
    } else if (local < 0.38) {
      travel = 1;
      zoom = ease((local - 0.18) / 0.2);
    } else if (local < 0.78) {
      travel = 1;
      zoom = 1;
      sceneT = ease((local - 0.38) / 0.4);
    } else {
      travel = 1;
      zoom = 1 - ease((local - 0.78) / 0.22);
      sceneT = 1 - ease((local - 0.78) / 0.16);
    }
    if (current === stages.length - 1 && local > 0.78) {
      zoom = 1;
      sceneT = 1;
    }
    var active = stages[current];
    showStage(active, current);
    driveOrbit(active.getAttribute('data-phase'), travel);
    applyCamera(current, reduced ? 0 : zoom);
    paintScene(current, sceneT, reduced ? 1 : zoom);
    if (reduced) applyCamera(current, 0);
  }
  update();
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
})();
