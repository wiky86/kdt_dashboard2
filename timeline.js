'use strict';
/* E 개강 타임라인: script.js가 채우는 전역 newTabData에서 실제 수치를 계산한다.
   데이터 로드/새로고침을 폴링으로 감지해 막대와 요약을 갱신한다. */
(function () {
  var fmt = function (n) { return n.toLocaleString('ko-KR'); };
  var lastSignature = '';

  function setText(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function kstToday() {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit'
    }).format(new Date());
  }

  function addDays(ymd, days) {
    var parts = ymd.split('-').map(Number);
    var d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + days));
    return d.toISOString().slice(0, 10);
  }

  function dayOf(value) {
    var m = String(value || '').match(/^\d{4}-\d{2}-\d{2}/);
    return m ? m[0] : '';
  }

  function update() {
    if (typeof newTabData === 'undefined' || !Array.isArray(newTabData) || newTabData.length === 0) return;
    var signature = newTabData.length + '|' + (newTabData[0] && newTabData[0].startDate) +
      '|' + (newTabData[newTabData.length - 1] && newTabData[newTabData.length - 1].startDate);
    if (signature === lastSignature) return;
    lastSignature = signature;

    var today = kstToday();
    var d30 = addDays(today, 30);
    var d90 = addDays(today, 90);
    var counts = [0, 0, 0];
    var future = 0;
    var institutions = new Set();
    var jobs = new Set();

    newTabData.forEach(function (item) {
      if (item.institution) institutions.add(item.institution);
      if (item.ncsJob) jobs.add(item.ncsJob);
      var day = dayOf(item.startDate);
      if (!day || day < today) return;
      future++;
      if (day <= d30) counts[0]++;
      else if (day <= d90) counts[1]++;
      else counts[2]++;
    });

    var suffix = ['회차 · 곧 개강', '회차', '회차 · 여유 있음'];
    var segs = document.querySelectorAll('.tl-seg');
    counts.forEach(function (count, i) {
      /* 비중이 작은 구간은 접미사를 생략해 건수가 잘리지 않게 한다. */
      var label = (future > 0 && count / future < 0.08) ? '회차' : suffix[i];
      setText('tl-count-' + i, fmt(count) + label);
      if (segs[i]) segs[i].style.flexGrow = String(Math.max(count, future * 0.06, 1));
    });
    setText('tl-total', '개강 예정 ' + fmt(future) + '회차 분포');
    setText('tl-sessions', fmt(newTabData.length) + '회차');
    setText('tl-institutions', fmt(institutions.size) + '곳');
    setText('tl-jobs', fmt(jobs.size) + '개');
    setText('tl-big', fmt(counts[0]));
  }

  function applyRange(range) {
    var today = kstToday();
    var from, to;
    if (range === 0) { from = today; to = addDays(today, 30); }
    else if (range === 1) { from = addDays(today, 31); to = addDays(today, 90); }
    else { from = addDays(today, 91); to = ''; }

    var fromEl = document.getElementById('startDateFrom');
    var toEl = document.getElementById('startDateTo');
    if (fromEl) fromEl.value = from;
    if (toEl) toEl.value = to;

    /* 적용된 개강일 조건이 보이도록 고급 필터를 펼친다. */
    var advanced = document.getElementById('advancedFilters');
    if (advanced && advanced.style.display === 'none' && typeof toggleAdvancedFilters === 'function') {
      toggleAdvancedFilters();
    }
    if (typeof performSearch === 'function') performSearch();
    var results = document.getElementById('searchResults');
    if (results) results.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  document.querySelectorAll('.tl-seg').forEach(function (seg) {
    seg.addEventListener('click', function () {
      applyRange(Number(seg.getAttribute('data-range')));
    });
  });

  update();
  setInterval(update, 1000);
})();
