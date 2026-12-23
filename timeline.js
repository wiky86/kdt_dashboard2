'use strict';
/* 학사 달력: script.js가 채우는 전역 newTabData에서 실제 수치를 계산한다.
   앞으로 4주 달력 격자는 날짜별 개강 회차 수로 농도를 정하고,
   데이터 로드 전에는 빈 격자로 높이만 유지한다. */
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

  /* 이번 주 월요일부터 4주(28일) 달력 날짜 목록 */
  function calendarDays(today) {
    var parts = today.split('-').map(Number);
    var dow = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2])).getUTCDay(); // 0=일
    var mondayOffset = (dow + 6) % 7;
    var start = addDays(today, -mondayOffset);
    var days = [];
    for (var i = 0; i < 28; i++) days.push(addDays(start, i));
    return days;
  }

  function mdLabel(ymd) {
    var parts = ymd.split('-').map(Number);
    return parts[1] + '월 ' + parts[2] + '일';
  }

  /* 데이터 로딩 전에도 격자 높이가 유지되도록 날짜만 먼저 그린다. */
  function renderCalendar(today, countsByDay) {
    var cal = document.getElementById('tl-cal');
    if (!cal) return;
    var days = calendarDays(today);
    setText('tl-cal-range', mdLabel(days[0]) + ' – ' + mdLabel(days[27]));

    var max = 0;
    if (countsByDay) {
      days.forEach(function (day) {
        var n = countsByDay[day] || 0;
        if (n > max) max = n;
      });
    }

    cal.innerHTML = days.map(function (day) {
      var n = countsByDay ? (countsByDay[day] || 0) : 0;
      var level = 0;
      if (n > 0 && max > 0) level = Math.max(1, Math.ceil((n / max) * 4));
      var cls = 'tl-day tl-lv' + level;
      if (day < today) cls += ' tl-day--past';
      if (day === today) cls += ' tl-day--today';
      var title = countsByDay
        ? mdLabel(day) + ' · ' + fmt(n) + '회차 개강'
        : mdLabel(day);
      return '<div class="' + cls + '" title="' + title + '">' +
        '<span class="tl-date">' + Number(day.slice(8, 10)) + '</span>' +
        (n > 0 ? '<span class="tl-n">' + fmt(n) + '</span>' : '') +
        '</div>';
    }).join('');
  }

  function update() {
    if (typeof newTabData === 'undefined' || !Array.isArray(newTabData) || newTabData.length === 0) return;
    var today = kstToday();
    var signature = today + '|' + newTabData.length + '|' + (newTabData[0] && newTabData[0].startDate) +
      '|' + (newTabData[newTabData.length - 1] && newTabData[newTabData.length - 1].startDate);
    if (signature === lastSignature) return;
    lastSignature = signature;

    var d30 = addDays(today, 30);
    var d90 = addDays(today, 90);
    var counts = [0, 0, 0];
    var future = 0;
    var institutions = new Set();
    var jobs = new Set();
    var countsByDay = {};

    newTabData.forEach(function (item) {
      if (item.institution) institutions.add(item.institution);
      if (item.ncsJob) jobs.add(item.ncsJob);
      var day = dayOf(item.startDate);
      if (!day || day < today) return;
      future++;
      countsByDay[day] = (countsByDay[day] || 0) + 1;
      if (day <= d30) counts[0]++;
      else if (day <= d90) counts[1]++;
      else counts[2]++;
    });

    renderCalendar(today, countsByDay);

    var suffix = ['회차 · 곧 개강', '회차', '회차 · 여유 있음'];
    var segs = document.querySelectorAll('.tl-seg');
    counts.forEach(function (count, i) {
      /* 비중이 작은 구간은 접미사를 생략해 건수가 잘리지 않게 한다. */
      var label = (future > 0 && count / future < 0.08) ? '회차' : suffix[i];
      setText('tl-count-' + i, fmt(count) + label);
      if (segs[i]) segs[i].style.flexGrow = String(Math.max(count, future * 0.06, 1));
    });
    setText('tl-total', fmt(future) + '회차');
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

  renderCalendar(kstToday(), null);
  update();
  setInterval(update, 1000);
})();
