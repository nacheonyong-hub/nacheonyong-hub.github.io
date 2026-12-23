/* 보험재무주치의 — 법령·판례 검색 & 보험사 약관 공시실 (2026-12-23)
   - 국가법령정보센터 검색 폼: 빈 값 방지, 추천 검색어 입력
   - 보험사 39개사 약관 공시실: 이름 실시간 필터 + 생명/손해 탭 + 결과 개수 표시 */
(function () {
  'use strict';

  /* ---------- 1. 국가법령정보센터 법령·판례 검색 폼 ---------- */
  var form = document.getElementById('law-form');
  var queryInput = document.getElementById('q');
  var messageEl = document.getElementById('law-msg');

  function setMessage(text, isError) {
    if (!messageEl) return;
    messageEl.textContent = text || '';
    messageEl.classList.toggle('is-error', !!isError);
  }

  function cleanQuery() {
    return queryInput ? queryInput.value.replace(/\s+/g, ' ').trim() : '';
  }

  if (form && queryInput) {
    form.addEventListener('submit', function (event) {
      var value = cleanQuery();
      if (!value) {
        event.preventDefault();
        setMessage('검색어를 입력해 주세요. 예: 고지의무, 보험업법', true);
        queryInput.focus();
        return;
      }
      queryInput.value = value;
      setMessage('', false);
    });
  }

  var keywordButtons = Array.prototype.slice.call(document.querySelectorAll('.law-keyword'));
  keywordButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      if (!queryInput) return;
      var keyword = button.getAttribute('data-keyword') || button.textContent.trim();
      queryInput.value = keyword;
      keywordButtons.forEach(function (other) {
        var on = other === button;
        other.classList.toggle('is-active', on);
        other.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      setMessage('‘' + keyword + '’를 검색창에 넣었습니다. 법령 검색 또는 판례 검색을 눌러 주세요.', false);
      queryInput.focus();
      try { queryInput.setSelectionRange(keyword.length, keyword.length); } catch (e) {}
    });
  });

  if (queryInput) {
    queryInput.addEventListener('input', function () {
      if (queryInput.value.trim()) setMessage('', false);
      keywordButtons.forEach(function (other) {
        var on = other.getAttribute('data-keyword') === queryInput.value.trim();
        other.classList.toggle('is-active', on);
        other.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    });
  }

  /* ---------- 2. 보험사별 약관 공시실 필터 ---------- */
  var filterInput = document.getElementById('filter');
  var items = Array.prototype.slice.call(document.querySelectorAll('#ins-list .ins-item'));
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.ins-tab'));
  var countEl = document.getElementById('ins-count');
  var emptyEl = document.getElementById('ins-empty');
  var category = 'all';

  var labels = { all: '전체', life: '생명보험', nonlife: '손해보험' };

  function normalize(text) {
    return (text || '').toLowerCase().replace(/\s+/g, '');
  }

  items.forEach(function (item) {
    var nameEl = item.querySelector('.ins-name');
    var name = nameEl ? nameEl.textContent : item.textContent;
    item.setAttribute('data-search', normalize(name));
    item.setAttribute('data-cat', item.getAttribute('data-cat') || 'life');
  });

  // 탭에 표시되는 보험사 수를 현재 목록 기준으로 맞춘다.
  tabs.forEach(function (tab) {
    var key = tab.getAttribute('data-filter');
    var badge = tab.querySelector('b');
    if (!badge) return;
    if (key === 'all') {
      badge.textContent = String(items.length);
    } else {
      badge.textContent = String(items.filter(function (item) {
        return item.getAttribute('data-cat') === key;
      }).length);
    }
  });

  function applyFilter() {
    var raw = filterInput ? filterInput.value : '';
    var query = normalize(raw);
    var shown = 0;

    items.forEach(function (item) {
      var catOk = category === 'all' || item.getAttribute('data-cat') === category;
      var queryOk = !query || item.getAttribute('data-search').indexOf(query) !== -1;
      var on = catOk && queryOk;
      item.classList.toggle('filter-hidden', !on);
      if (on) shown += 1;
    });

    if (countEl) {
      if (query) {
        countEl.textContent = '‘' + raw.trim() + '’ 검색 결과: ' + labels[category] + ' ' + shown + '개 보험사';
      } else {
        countEl.textContent = labels[category] + ' ' + shown + '개 보험사를 표시하고 있습니다.';
      }
    }

    if (emptyEl) {
      emptyEl.hidden = shown !== 0;
    }
  }

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      category = tab.getAttribute('data-filter') || 'all';
      tabs.forEach(function (other) {
        var on = other === tab;
        other.classList.toggle('is-active', on);
        other.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      applyFilter();
    });
  });

  if (filterInput) {
    filterInput.addEventListener('input', applyFilter);
    filterInput.addEventListener('search', applyFilter);
    filterInput.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && filterInput.value) {
        filterInput.value = '';
        applyFilter();
      }
    });
  }

  applyFilter();
})();
