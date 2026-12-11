/*
 * 공통 접근성 보완 — 조회 후 그려지는 아코디언 여닫기, 체크박스 Enter 체크, 팝업 닫힌 뒤 초점 복귀.
 */
(function () {
	'use strict';

	// ui-common.js 는 로드 시점에 있던 아코디언만 여닫으므로, 조회 후 그려지는 아코디언(FAQ 등)은 이 함수로 같은 방식으로 여닫는다
	window.toggleAccordionItem = function (item) {
		var $item = $(item);
		var $collapse = $item.children('.accordion-collapse');
		if (!$collapse.length) { return; }
		$collapse.stop(true, true);
		var expanded = !$item.hasClass('accordion-item--expanded');
		var duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 300;
		var button = $item.find('.accordion-button')[0];

		// 닫히는 답변 안에 초점이 남지 않도록 질문 버튼으로 복귀
		if (!expanded && button && $collapse[0].contains(document.activeElement)) { button.focus(); }

		$item.toggleClass('accordion-item--expanded', expanded);
		$(button).attr('aria-expanded', expanded ? 'true' : 'false');
		$collapse.prop('inert', !expanded);
		if (expanded) {
			$collapse.prop('hidden', false).slideDown(duration);
		} else {
			$collapse.slideUp(duration, function () { $(this).prop('hidden', true); });
		}
	};

	// 체크박스는 브라우저 기본으로 Enter 토글이 없어 Space 와 같이 동작하게 한다
	// (ag-grid 셀 안 체크박스는 board-grid.js 가 처리, 페이지가 먼저 처리한 Enter 는 건너뜀)
	function onCheckboxEnter(e) {
		var el = e.target;
		if (e.key !== 'Enter' || e.defaultPrevented || e.repeat) { return; }
		if (el.tagName !== 'INPUT' || el.type !== 'checkbox' || el.disabled || el.closest('.ag-cell')) { return; }
		e.preventDefault();
		el.click();
	}

	document.addEventListener('keydown', onCheckboxEnter);

	// 초점을 페이지 처음(body)에 두어 다음 Tab 이 건너뛰기 링크로 가게 한다
	function focusPageStart() {
		var body = document.body;
		var skipLink = document.querySelector('.skip-accessibility__link');
		var originalTabIndex = body.getAttribute('tabindex');

		// body 에서 하위 요소로 초점이 옮겨갈 땐 body 에 blur 가 오지 않으므로, 다른 요소가 초점을 받는 시점에 되돌린다
		function cleanup(e) {
			if (e && e.target === body) { return; }
			body.removeEventListener('keydown', moveToSkipLink);
			document.removeEventListener('focusin', cleanup);
			if (originalTabIndex === null) { body.removeAttribute('tabindex'); } else { body.setAttribute('tabindex', originalTabIndex); }
		}
		function moveToSkipLink(e) {
			if (e.target !== body || e.key !== 'Tab' || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey || !skipLink) { return; }
			e.preventDefault();
			skipLink.focus();
			cleanup();
		}

		body.setAttribute('tabindex', '-1');
		body.addEventListener('keydown', moveToSkipLink);
		body.focus({ preventScroll: true });
		document.addEventListener('focusin', cleanup);
	}

	// 진입 시 자동으로 뜬 팝업처럼 연 버튼이 없어 닫힌 뒤 초점이 갈 곳을 잃으면(문서 또는 닫힌 팝업 안에 남음)
	// 다른 팝업이 열려 있지 않을 때 페이지 처음으로 옮긴다 — 연 버튼이 있으면 그 버튼으로 이미 돌아가 있으므로 건너뜀
	function onModalClassChange(mutations) {
		mutations.forEach(function (m) {
			var modal = m.target;
			if (modal.classList.contains('is-active') || String(m.oldValue).indexOf('is-active') < 0) { return; }
			var active = document.activeElement;
			var lost = !active || active === document.body || active === document.documentElement || modal.contains(active);
			if (lost && !document.querySelector('.modal-container.is-active')) { focusPageStart(); }
		});
	}

	document.addEventListener('DOMContentLoaded', function () {
		var observer = new MutationObserver(onModalClassChange);
		Array.prototype.forEach.call(document.querySelectorAll('.modal-container'), function (modal) {
			observer.observe(modal, { attributes: true, attributeFilter: ['class'], attributeOldValue: true });
		});
	});
})();
