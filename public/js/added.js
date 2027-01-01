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

  function paintNarration(nowId, nextId, countId, steps, index, local) {
    var now = document.getElementById(nowId);
    var upcoming = document.getElementById(nextId);
    var count = document.getElementById(countId);
    if (!now || !count) return;
    var blend = 0;
    if (!reduced && index < steps.length - 1 && local > 0.68) {
      blend = Math.max(0, Math.min(1, (local - 0.68) / 0.32));
    }
    var shown = blend > 0.5 ? Math.min(steps.length - 1, index + 1) : index;
    count.textContent = (shown + 1) + '/' + steps.length;
    now.querySelector('h2').textContent = steps[index][0];
    now.querySelector('p').textContent = steps[index][1];
    now.style.opacity = String(1 - blend);
    now.style.transform = 'translateY(' + (-12 * blend) + 'px)';
    if (upcoming) {
      var nextStep = steps[Math.min(steps.length - 1, index + 1)];
      upcoming.querySelector('h2').textContent = nextStep[0];
      upcoming.querySelector('p').textContent = nextStep[1];
      upcoming.style.opacity = String(blend);
      upcoming.style.transform = 'translateY(' + (14 * (1 - blend)) + 'px)';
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
    } else if (phase === 'next') {
      litUntil = 7;
      px = nodes[7].x;
      py = nodes[7].y;
      narrIndex = 9;
      if (next) next.classList.add('is-on');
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
    }
    paintNarration('orbit-slide-now', 'orbit-slide-next', 'orbit-count', orbitNarration, narrIndex, reduced ? 0 : travel);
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
      ['review', 'Loan file in review', 'The record is not verified yet.'],
      ['docs', 'Documents feed in', 'Borrower documents enter the application file.'],
      ['ocr', 'Extracting OCR fields', 'OCR reads the documents and fills the form fields.'],
      ['checks', 'Checking the record', 'Application, documents, OCR fields, third-party checks, and Web3 ID.'],
      ['verified', 'Verified', 'The checks are complete. The record is verified.'],
      ['seal', 'Sealed and anchored', 'The verified record is sealed into the loan audit record. A hash is anchored. The public chain receives a hash only.'],
      ['handoff', 'Handed to underwriting', 'The record moves to underwriting in the LOS.']
    ];
    var lasNarration = lasSteps.map(function (step) { return [step[1], step[2]]; });
    var checkOrder = ['application', 'documents', 'ocrfields', 'checks', 'web3'];
    function lasEase(t) {
      t = Math.max(0, Math.min(1, t));
      return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    }
    function renderLas(index, local) {
      var step = lasSteps[index][0];
      var docsOn = index > 1 || (index === 1 && local > 0.15);
      var ocrOn = index > 2 || (index === 2 && local > 0.2);
      lasBoard.setAttribute('data-step', step);
      lasBoard.classList.toggle('docs-in', docsOn);
      lasBoard.classList.toggle('ocr-on', ocrOn);
      var scan = lasBoard.querySelector('.las-scan');
      var field = lasBoard.querySelector('.las-field');
      if (scan) {
        scan.style.opacity = index === 2 ? '1' : '0';
        scan.style.top = (22 + local * 52) + '%';
      }
      if (field) field.style.width = (index > 2 ? 100 : index === 2 ? Math.round(local * 100) : 0) + '%';
      checkOrder.forEach(function (name, i) {
        var item = lasBoard.querySelector('[data-check="' + name + '"]');
        var on = index > 3 || (index === 3 && local > (i + 0.45) / checkOrder.length);
        if (item) item.classList.toggle('is-on', on);
      });
      var verified = index > 4 || (index === 4 && local > 0.12) || (index === 3 && local > 0.78);
      lasBadge.textContent = verified ? 'VERIFIED' : 'IN REVIEW';
      lasBadge.classList.toggle('is-verified', verified);
      document.getElementById('las-title').textContent = verified ? 'VERIFIED RECORD' : 'RECORD';
      var sealOn = index > 5 || (index === 5 && local > 0.22);
      var hashOn = index > 5 || (index === 5 && local > 0.58);
      var handoffOn = index > 6 || (index === 6 && local > 0.3);
      var seal = lasBoard.querySelector('[data-trail="seal"]');
      var hash = lasBoard.querySelector('[data-trail="hash"]');
      var handoff = lasBoard.querySelector('[data-trail="handoff"]');
      if (seal) seal.classList.toggle('is-on', sealOn);
      if (hash) hash.classList.toggle('is-on', hashOn);
      if (handoff) handoff.classList.toggle('is-on', handoffOn);
      var support = lasSteps[index][2];
      if (index === 3) {
        var labels = ['Application is recorded on the loan file.', 'Documents are attached to the same loan file.', 'OCR form fields are added to the record.', 'Third-party checks are recorded on the file.', 'The Web3 ID is attached to the record.'];
        var lit = 0;
        checkOrder.forEach(function (name, i) {
          if (local > (i + 0.45) / checkOrder.length) lit = i;
        });
        support = labels[lit];
      } else if (index === 5) {
        support = hashOn
          ? 'A hash is anchored to the public ledger. The public chain receives a hash only. PII stays off the chain.'
          : 'The verified record is sealed into the loan audit record.';
      }
      lasNarration[index] = [lasSteps[index][1], support];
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
      ['approval', 'Approval', 'The file becomes a traceable, lender-approved asset.'],
      ['closing', 'Closing and funding', 'e-sign / RON, document control, and disbursement stay on the same record.'],
      ['anchored', 'Sealed and anchored', 'The audit record is updated. The public chain receives a hash only.'],
      ['funded', 'Funded', 'Disbursement is posted on the same record. The file is complete.']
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
      losChecks.forEach(function (name, i) {
        var item = losBoard.querySelector('[data-check="' + name + '"]');
        var stepIndex = i + 1;
        var on = index > stepIndex || (index === stepIndex && local > 0.4) || (index === 5 && name === 'funding' && local > 0.62);
        if (name === 'closing') on = index > 5 || (index === 5 && local > 0.28);
        if (name === 'funding') on = index > 5 || (index === 5 && local > 0.62) || index > 6;
        if (item) item.classList.toggle('is-on', on);
      });
      losChips.forEach(function (name, i) {
        var chip = losBoard.querySelector('[data-chip="' + name + '"]');
        var stepIndex = name === 'funding' ? 5 : i + 1;
        var on = index > stepIndex || (index === stepIndex && local > 0.25) || (name === 'funding' && index === 5 && local > 0.55) || index >= 6;
        if (chip) chip.classList.toggle('is-on', on);
        if (chip) chip.classList.toggle('is-now', index === stepIndex || (name === 'funding' && index === 5 && local > 0.5));
      });
      var funded = index > 7 || (index === 7 && local > 0.2);
      var moving = index > 0;
      losBadge.textContent = funded ? 'FUNDED' : moving ? 'IN PROGRESS' : 'PENDING';
      losBadge.classList.toggle('is-verified', funded);
      losBadge.classList.toggle('is-progress', moving && !funded);
      document.getElementById('los-title').textContent = funded ? 'FUNDED FILE' : 'LOAN FILE';
      var intakeOn = index > 1 || (index === 1 && local > 0.35);
      var decisionOn = index > 3 || (index === 3 && local > 0.45);
      var closeOn = index > 5 || (index === 5 && local > 0.4);
      var hashOn = index > 6 || (index === 6 && local > 0.35);
      [['intake', intakeOn], ['decision', decisionOn], ['close', closeOn], ['hash', hashOn]].forEach(function (pair) {
        var row = losBoard.querySelector('[data-trail="' + pair[0] + '"]');
        if (row) row.classList.toggle('is-on', pair[1]);
      });
      var support = losSteps[index][2];
      if (index === 5) {
        support = local > 0.55
          ? 'Funding posts disbursement on the same record.'
          : 'Closing uses e-sign / RON and document control.';
      } else if (index === 6) {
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

  function driveOrbit(phaseAttr, travel) {
    if (reduced) {
      setOrbit('next', 1);
      nodes.forEach(function (item) {
        item.node.classList.add('is-lit');
        item.text.classList.add('is-lit');
      });
      var nextGroup = document.getElementById('orbit-next');
      if (nextGroup) nextGroup.classList.add('is-on');
      return;
    }
    if (phaseAttr === 'grant') setOrbit('grant', travel);
    else if (phaseAttr === 'next') setOrbit('next', travel);
    else setOrbit(parseInt(phaseAttr, 10) || 0, travel);
  }

  function ease(t) {
    t = Math.max(0, Math.min(1, t));
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  function update() {
    if (reduced) {
      showStage(stages[stages.length - 1], stages.length - 1);
      driveOrbit('next', 1);
      paintNarration('orbit-slide-now', 'orbit-slide-next', 'orbit-count', orbitNarration, orbitNarration.length - 1, 0);
      return;
    }
    var track = document.getElementById('orbit-story');
    var hold = document.getElementById('orbit-pin');
    var current = 0;
    var travel = 0;
    if (track && hold) {
      var rect = track.getBoundingClientRect();
      var scrollable = Math.max(1, track.offsetHeight - hold.offsetHeight);
      var progress = Math.max(0, Math.min(1, -rect.top / scrollable));
      var scaled = progress * stages.length;
      current = Math.min(stages.length - 1, Math.floor(scaled));
      var local = scaled - current;
      if (progress >= 1) {
        current = stages.length - 1;
        local = 1;
      }
      travel = ease(local);
    }
    var active = stages[current];
    showStage(active, current);
    driveOrbit(active.getAttribute('data-phase'), travel);
  }
  update();
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
})();
