/*
 * 메인 슬라이더 공통 생성 — 반복 없이 원본 슬라이드만 쓰고, 화면 밖 슬라이드는 보조기기·초점에서 제외한다.
 * 방향키(←/→)는 초점이 있는 슬라이더에서만 동작한다.
 */
(function (window) {
	'use strict';

	window.createMainSwiper = function (target, label, options) {
		var element = typeof target === 'string' ? document.querySelector(target) : target;
		if (!element) { return null; }
		var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		var wrapperEl = element.querySelector('.swiper-wrapper');
		var isList = wrapperEl && wrapperEl.tagName === 'UL';
		var params = {};
		var key;

		for (key in options) {
			if (Object.prototype.hasOwnProperty.call(options, key)) { params[key] = options[key]; }
		}
		params.init = false;
		params.loop = false;
		params.rewind = false;
		if (params.watchOverflow === undefined) { params.watchOverflow = true; }
		params.watchSlidesProgress = true;
		params.speed = reducedMotion ? 0 : 300;
		params.keyboard = { enabled: false };
		params.a11y = {
			enabled: true,
			containerRole: 'group',
			containerMessage: label,
			containerRoleDescriptionMessage: '슬라이드 목록',
			slideRole: isList ? 'listitem' : 'group',
			itemRoleDescriptionMessage: '슬라이드',
			slideLabelMessage: '총 {{slidesLength}}개 중 {{index}}번째',
			prevSlideMessage: '이전 항목 보기',
			nextSlideMessage: '다음 항목 보기',
			firstSlideMessage: '첫 항목입니다',
			lastSlideMessage: '마지막 항목입니다',
			scrollOnFocus: false
		};

		var swiper = new window.Swiper(element, params);
		element.tabIndex = 0;
		if (isList) { wrapperEl.setAttribute('role', 'list'); }

		function syncVisibleSlides() {
			if (swiper.destroyed || !element.getClientRects().length) { return; }
			var viewport = element.getBoundingClientRect();
			if (!viewport.width) { return; }
			Array.prototype.forEach.call(swiper.slides, function (slide) {
				var rect = slide.getBoundingClientRect();
				var visible = rect.right > viewport.left + 1 && rect.left < viewport.right - 1;
				if (!visible && slide.contains(document.activeElement)) { element.focus({ preventScroll: true }); }
				slide.inert = !visible;
				slide.setAttribute('aria-hidden', String(!visible));
			});
		}

		var frame;
		function scheduleSlideSync() {
			window.cancelAnimationFrame(frame);
			frame = window.requestAnimationFrame(syncVisibleSlides);
		}
		swiper.on('afterInit resize observerUpdate update setTranslate transitionEnd', scheduleSlideSync);
		swiper.on('destroy', function () { window.cancelAnimationFrame(frame); });

		element.addEventListener('keydown', function (e) {
			if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.closest('input, textarea, select, [contenteditable]')) { return; }
			if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') { return; }
			e.preventDefault();
			e.stopPropagation();
			if (swiper.autoplay) { swiper.autoplay.stop(); }
			if (e.key === 'ArrowLeft') { swiper.slidePrev(); } else { swiper.slideNext(); }
		});

		swiper.init();
		return swiper;
	};
})(window);
