/** 게시판 ag-grid 공통 옵션 팩토리 — 페이지 옵션과 얕은 병합(페이지 값 우선) */
(function (global) {
  var LOADING_TIMEOUT = 5000;
  var TITLE_MIN_WIDTH = 240;

  var BASE = {
    rowData: [],
    domLayout: 'autoHeight',
    defaultColDef: { resizable: false, sortable: true, unSortIcon: true, sortingOrder: ['asc', 'desc'] },
    suppressCellFocus: false,
    suppressRowClickSelection: true,
    // 첫 조회 응답 전에는 '조회된 내용이 없습니다.' 대신 로딩 표시
    loading: true,
    overlayLoadingTemplate: '<span>조회 중입니다.</span>',
    overlayNoRowsTemplate: '<span>조회된 내용이 없습니다.</span>'
  };

  function stopLoading(api) {
    if (api.boardGridLoading === false) return;
    api.boardGridLoading = false;
    api.setGridOption('loading', false);
  }

  // 생성 직후의 초기 rowData 반영은 건너뛰고, 첫 조회 응답(비동기)부터 로딩 해제
  function onGridReady(params) {
    var api = params.api;
    api.boardGridLoading = true;
    setTimeout(function () {
      api.boardGridReady = true;
      setTimeout(function () { stopLoading(api); }, LOADING_TIMEOUT);
    }, 0);
  }

  // 생성 직후 데이터를 바로 채우는 화면도 있으므로 행이 있으면 즉시 해제
  function onRowDataUpdated(params) {
    var api = params.api;
    var hasRows = typeof api.getDisplayedRowCount === 'function' && api.getDisplayedRowCount() > 0;
    if (api.boardGridReady || hasRows) stopLoading(api);
  }

  // 페이지가 같은 이벤트를 쓰더라도 덮이지 않도록 공통 핸들러를 앞에 이어 붙인다
  function chain(baseFn, pageFn) {
    return function (params) {
      baseFn(params);
      if (typeof pageFn === 'function') pageFn(params);
    };
  }

  /**
   * 게시글 제목 등에 저장된 HTML 엔티티(&apos; &middot; &quot; &rsquo; ...)를 사람이 읽는 글자로 되돌린다.
   * 관리자 시스템이 값을 엔티티로 인코딩해 저장하는데, 목록은 XSS 방지를 위해 텍스트로 삽입하므로
   * 그대로 두면 엔티티가 화면에 글자 그대로 노출된다.
   * textarea 의 innerHTML 은 엔티티만 해석하고 태그를 실행하지 않으며, 반환값은 호출부에서 다시
   * 텍스트(textContent)로 넣으므로 기존의 XSS 안전성은 그대로 유지된다.
   */
  global.boardDecodeEntities = function (value) {
    if (value == null) return '';
    var text = String(value);
    if (text.indexOf('&') < 0) return text;
    var holder = document.createElement('textarea');
    holder.innerHTML = text;
    return holder.value;
  };

  // 모바일에서 flex 제목 컬럼이 기본 최소폭(50px)까지 줄어 "..." 만 보이는 것을 막는다.
  // 폭을 직접 지정한 컬럼은 건드리지 않는다.
  function applyTitleMinWidth(columnDefs) {
    if (!$.isArray(columnDefs)) return;
    columnDefs.forEach(function (col) {
      if (!col || col.headerName !== '제목') return;
      if (col.width != null || col.minWidth != null || col.flex == null) return;
      col.minWidth = TITLE_MIN_WIDTH;
    });
  }

  // ---- 키보드 접근성 ------------------------------------------------
  var HELP_ID = 'agGridKeyHelp';
  var HELP_TEXT = 'Tab·Shift+Tab 또는 방향키로 셀을 이동합니다. 링크·버튼·체크박스가 있는 셀에서 Tab 키로 내부 요소에 진입합니다. Enter로 링크를, Enter·Space로 버튼과 체크박스를 실행합니다.';

  // 그리드 사용법 안내문(스크린리더 전용)을 한 번만 만든다
  function ensureHelp() {
    if (document.getElementById(HELP_ID)) return;
    var p = document.createElement('p');
    p.id = HELP_ID;
    p.className = 'ir-pm';
    p.textContent = HELP_TEXT;
    document.body.appendChild(p);
  }

  var CELL_ACTION = 'button:not(:disabled), a[href], input[type="checkbox"]:not(:disabled)';

  // 셀 이동·정렬은 ag-grid 에 맡기고, 셀 안 버튼·링크·체크박스 진입과 실행만 직접 처리한다
  // 셀에 요소가 여러 개면 Tab/Shift+Tab 으로 차례로 옮기고, 끝에서는 ag-grid 의 셀 이동에 넘긴다
  function handleGridActionKey(params) {
    var event = params.event;
    var cell = event.target.closest('.ag-cell');
    var actions = cell ? Array.prototype.slice.call(cell.querySelectorAll(CELL_ACTION)) : [];
    if (!actions.length) return false;

    var index = -1;
    actions.some(function (el, i) { if (el.contains(event.target)) { index = i; return true; } return false; });
    var isActionFocused = index >= 0;
    var action = isActionFocused ? actions[index] : actions[0];
    var isCheckbox = action.tagName === 'INPUT';
    if (event.key === 'Tab') {
      var next = event.shiftKey ? (isActionFocused ? index - 1 : -1) : (isActionFocused ? index + 1 : 0);
      if (next >= 0 && next < actions.length) {
        event.preventDefault();
        actions[next].focus();
        return true;
      }
      return false;
    }
    // 체크박스는 브라우저 기본으로 Enter 토글이 없어 초점이 있어도 직접 클릭한다
    var isActivation = event.key === 'Enter' || (event.key === ' ' && (action.tagName === 'BUTTON' || isCheckbox));
    if (isActivation) {
      if (!isActionFocused || (isCheckbox && event.key === 'Enter')) {
        event.preventDefault();
        if (!event.repeat) action.click();
      }
      return true;
    }
    return false;
  }

  // 셀 안 버튼·링크는 Tab 순서에서 빼 ag-grid 셀 이동과 겹치지 않게 한다
  function untabCellActions(root) {
    var nodes = (root || document).querySelectorAll('.ag-cell button, .ag-cell a[href], .ag-cell input[type="checkbox"]');
    Array.prototype.forEach.call(nodes, function (el) { el.tabIndex = -1; });
  }

  // 그리드 요소를 알 수 없는 콜백에서는 렌더가 끝난 뒤 문서 전체 그리드를 정리한다
  function scheduleUntab() {
    setTimeout(function () { untabCellActions(document); }, 0);
  }

  // 페이지 옵션(ariaLabel)을 받아 ag-grid 공통 접근성 옵션을 만든다 — 소량 목록이라 모든 행·열을 렌더링한다
  function a11yOptions(label) {
    return {
      suppressCellFocus: false,
      suppressHeaderFocus: false,
      ensureDomOrder: true,
      suppressColumnVirtualisation: true,
      suppressRowVirtualisation: true,
      animateRows: false,
      onGridReady: function (params) {
        ensureHelp();
        var heading = document.querySelector('h1.heading-subject');
        var name = label || (heading ? $.trim(heading.textContent) + ' 목록' : '');
        if (name) params.api.setGridAriaProperty('label', name);
        params.api.setGridAriaProperty('describedby', HELP_ID);
      },
      onModelUpdated: scheduleUntab,
      onViewportChanged: scheduleUntab
    };
  }

  // 컬럼·기본 컬럼의 키 처리를 공통 처리기로 맞춘다(구 방식의 Tab/Enter/Space 전부 차단 대체)
  function applyActionKey(merged) {
    merged.defaultColDef = $.extend({}, merged.defaultColDef, { suppressKeyboardEvent: handleGridActionKey });
    if ($.isArray(merged.columnDefs)) {
      merged.columnDefs.forEach(function (col) {
        if (col && col.cellRenderer) col.suppressKeyboardEvent = handleGridActionKey;
      });
    }
  }

  /**
   * 팩토리를 쓰지 않는 그리드에 공통 접근성 옵션을 입힌다(페이지 콜백은 공통 처리 뒤에 이어 실행).
   * @param {Object} opts ag-grid 옵션
   * @param {string} label 그리드 이름(스크린리더 안내)
   * @return {Object} 병합된 옵션
   */
  global.boardGridA11y = function (opts, label) {
    opts = opts || {};
    var base = a11yOptions(label || opts.ariaLabel);
    var merged = $.extend({}, base, opts);
    delete merged.ariaLabel;
    merged.onGridReady = chain(base.onGridReady, opts.onGridReady);
    merged.onModelUpdated = chain(base.onModelUpdated, opts.onModelUpdated);
    merged.onViewportChanged = chain(base.onViewportChanged, opts.onViewportChanged);
    applyActionKey(merged);
    return merged;
  };

  global.boardGridActionKey = handleGridActionKey;

  global.boardGridOptions = function (opts) {
    opts = opts || {};
    var merged = $.extend({}, BASE, opts);
    applyTitleMinWidth(merged.columnDefs);
    merged.onGridReady = chain(onGridReady, opts.onGridReady);
    merged.onRowDataUpdated = chain(onRowDataUpdated, opts.onRowDataUpdated);
    return global.boardGridA11y(merged, opts.ariaLabel);
  };
})(window);
