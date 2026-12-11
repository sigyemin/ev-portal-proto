/*
 * 메인 공지 팝업 — 배너(JSP 렌더)와 게시 중인 팝업을 슬라이더 한 창에 모아 띄운다. 노출할 항목이 없으면 열지 않는다.
 * 조회 URL·팝업 도메인은 JSP 의 MAIN_CONFIG 로 주입받는다.
 */
(function ($) {
	'use strict';

	var COOKIE_PREFIX = 'pop';
	var BANNER_ID = 'Banner';
	var AUTOPLAY_DELAY = 5000;

	var noticeSwiper = null;
	var shownIds = [];
	var popupRows = [];
	var $bannerSource = $();

	function getCookie(name) {
		var target = name + '=';
		var parts = document.cookie.split(';');
		for (var i = 0; i < parts.length; i++) {
			var item = parts[i].replace(/^\s+/, '');
			if (item.indexOf(target) === 0) { return decodeURIComponent(item.substring(target.length)); }
		}
		return null;
	}

	// 내일 0시까지 유지되는 '오늘하루 열지않기' 쿠키
	function setTodayCookie(popupId) {
		var expires = new Date();
		expires.setDate(expires.getDate() + 1);
		expires.setHours(0, 0, 0, 0);
		document.cookie = COOKIE_PREFIX + popupId + '=on; expires=' + expires.toUTCString() + '; path=/';
	}

	function isHidden(popupId) {
		return getCookie(COOKIE_PREFIX + popupId) !== null;
	}

	function imageUrl(atchId) {
		return MAIN_CONFIG.urls.viewImage + '?atch_id=' + encodeURIComponent(atchId);
	}

	function moreButton(link) {
		return $('<a>', { href: link, target: '_blank', 'class': 'button button--large button--primary' })
			.append($('<span>', { 'class': 'button__label', text: '자세히보기' }));
	}

	function headingGroup(title) {
		return $('<div>', { 'class': 'heading-group' })
			.append($('<h2>', { 'class': 'heading-title' })
				.append($('<i>', { 'class': 'svg-icon symbol-electricity', 'aria-hidden': 'true' }))
				.append(document.createTextNode(title)));
	}

	function decodeTextEntities(value) {
		var decoder = document.createElement('textarea');
		var decoded = String(value || '');

		for (var i = 0; i < 2; i++) {
			decoder.innerHTML = decoded;
			if (decoder.value === decoded) { break; }
			decoded = decoder.value;
		}
		return decoded;
	}

	function decodeTextNodes(root) {
		var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
		var node;
		while ((node = walker.nextNode())) {
			node.nodeValue = decodeTextEntities(node.nodeValue);
		}
	}

	// 관리자 본문 링크는 새 탭으로 열고, 새 탭 링크마다 title 에 '새창 열림'을 밝힌다(웹접근성)
	function markNewTabLinks($root) {
		$root.find('.main-notice__content a[href]').attr('target', '_blank');
		$root.find('a[target="_blank"]').each(function () {
			var $a = $(this);
			var label = $.trim($a.attr('title') || $a.text() || $a.find('img').attr('alt') || '');
			if (/새\s*(탭|창)/.test(label)) { return; }
			$a.attr({ title: (label ? label + ' ' : '') + '(새창 열림)', rel: 'noopener noreferrer' });
		});
	}

	// 내용이 있으면 제목·본문형, 이미지만 있으면 이미지형으로 그린다
	function buildSlide(row) {
		var title = decodeTextEntities($.trim(row.POPUP_NM || ''));
		var content = $.trim(row.POPUP_CNTNS || '');
		var img = $.trim(row.IMG_NM || '');
		var link = $.trim(row.LINK || '');

		if (!title && !content && !img) { return null; }

		var $item = $('<div>', { 'class': 'main-notice__item' });

		if (content || (!img && title)) {
			if (title) { $item.append(headingGroup(title)); }
			var $content = $('<div>', { 'class': 'main-notice__content' });
			// 관리자가 등록한 HTML 본문
			if (content) {
				$content.html(content);
				decodeTextNodes($content[0]);
			}
			if (img) { $content.append($('<img>', { src: imageUrl(img), alt: title })); }
			if (link) { $content.append($('<br>')).append(moreButton(link)); }
			$item.append($content);
		} else {
			var $image = $('<div>', { 'class': 'main-notice__image' });
			var $img = $('<img>', { src: imageUrl(img), alt: title });
			$image.append(link ? $('<a>', { href: link, target: '_blank', title: title }).append($img) : $img);
			$item.append($image);
		}

		return $('<div>', { 'class': 'swiper-slide' }).append($item);
	}

	function initSwiper() {
		var $modal = $('#modalMainNotice');
		var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		noticeSwiper = new Swiper($modal.find('.swiper-notice')[0], {
			loop: false,
			rewind: false,
			autoHeight: true,
			observer: true,
			observeParents: true,
			speed: reducedMotion ? 0 : 300,
			keyboard: { enabled: false },
			a11y: {
				enabled: true,
				containerRole: 'group',
				containerMessage: '메인 공지',
				containerRoleDescriptionMessage: '슬라이드 목록',
				itemRoleDescriptionMessage: '슬라이드',
				slideLabelMessage: '총 {{slidesLength}}개 중 {{index}}번째',
				prevSlideMessage: '이전 항목 보기',
				nextSlideMessage: '다음 항목 보기',
				firstSlideMessage: '첫 항목입니다',
				lastSlideMessage: '마지막 항목입니다',
				paginationBulletMessage: '{{index}}번째 공지 보기',
				scrollOnFocus: false
			},
			pagination: {
				el: $modal.find('.swiper-pagination')[0],
				clickable: true,
				renderBullet: function (index, className) {
					return '<button type="button" class="' + className + '" aria-label="' + (index + 1) + '번째 공지 보기" title="' + (index + 1) + '번째 공지 보기"></button>';
				}
			},
			// 마지막 항목에서 멈추고, 사용자가 조작하면 자동 재생을 끈다
			autoplay: { delay: AUTOPLAY_DELAY, disableOnInteraction: true, stopOnLastSlide: true },
			navigation: {
				nextEl: $modal.find('.swiper-button-next--popup')[0],
				prevEl: $modal.find('.swiper-button-prev--popup')[0]
			},
			on: {
				resize: function () { this.updateAutoHeight(); },
				'autoplayStart autoplayStop slideChange': syncPlayback,
				reachEnd: stopPlayback
			}
		});
		if (reducedMotion) { noticeSwiper.autoplay.stop(); }
		syncPlayback();

		// 화면 밖 슬라이드는 inert 로 막아 Tab 이 들어가지 않게 한다 — 보이지 않는 요소에 초점이 가면
		// 브라우저가 그 요소를 보이게 하려고 컨테이너를 밀어 팝업이 잘린 것처럼 보인다
		var accessFrame;
		function syncSlideAccess() {
			if (!noticeSwiper || noticeSwiper.destroyed) { return; }
			var el = noticeSwiper.el;
			el.scrollLeft = 0;
			Array.prototype.forEach.call(noticeSwiper.slides, function (slide, i) {
				var active = i === noticeSwiper.activeIndex;
				if (!active && slide.contains(document.activeElement)) {
					var next = noticeSwiper.slides[noticeSwiper.activeIndex];
					var target = next && next.querySelector('a[href], button:not([disabled])');
					(target || $modal.find('.swiper-button-toggle')[0] || el).focus({ preventScroll: true });
				}
				slide.inert = !active;
				slide.setAttribute('aria-hidden', String(!active));
			});
		}
		// rAF 는 탭이 보이지 않을 때 멈추므로 타이머로 미룬다(전환 직후 activeIndex 확정 뒤 실행)
		function scheduleSlideAccess() {
			clearTimeout(accessFrame);
			accessFrame = setTimeout(syncSlideAccess, 0);
		}
		noticeSwiper.on('slideChange slideChangeTransitionEnd resize observerUpdate update', scheduleSlideAccess);
		syncSlideAccess();
		// 슬라이더 컨테이너는 transform 으로만 움직인다 — 초점 이동으로 브라우저가 overflow 영역을 스크롤시키면 즉시 되돌린다
		noticeSwiper.el.addEventListener('scroll', resetSliderScroll, { passive: true });
		// 그래도 비활성 슬라이드 안으로 초점이 들어오면 그 슬라이드를 보여 주고 밀린 스크롤을 되돌린다
		// 브라우저는 초점 요소를 보이게 하려고 transform 전 위치 기준으로 컨테이너를 스크롤시킨다(활성 슬라이드여도 발생)
		// — 초점 이벤트 뒤에 적용되므로 즉시·다음 틱 두 번 되돌린다
		function resetSliderScroll() {
			var el = noticeSwiper && noticeSwiper.el;
			if (el && (el.scrollLeft || el.scrollTop)) { el.scrollLeft = 0; el.scrollTop = 0; }
		}
		$modal.off('focusin.slideAccess').on('focusin.slideAccess', '.swiper-notice', function (e) {
			var slide = e.target.closest('.swiper-slide');
			var index = slide ? Array.prototype.indexOf.call(noticeSwiper.slides, slide) : -1;
			if (index >= 0 && index !== noticeSwiper.activeIndex) { noticeSwiper.slideTo(index, 0); }
			resetSliderScroll();
			setTimeout(resetSliderScroll, 0);
		});

		// 이미지 로딩이 끝나야 실제 높이가 잡힌다
		$modal.find('.swiper-notice img').each(function () {
			if (this.complete) {
				noticeSwiper.updateAutoHeight();
			} else {
				$(this).on('load', function () { noticeSwiper.updateAutoHeight(); });
			}
		});
	}

	// 재생 버튼 라벨·상태를 현재 자동 재생 여부에 맞춘다
	function syncPlayback() {
		if (!noticeSwiper || !noticeSwiper.autoplay) { return; }
		var running = noticeSwiper.autoplay.running;
		var label = running ? '자동 재생 정지' : '자동 재생 시작';
		$('#modalMainNotice .swiper-button-toggle')
			.toggleClass('is-paused', !running)
			.attr({ 'aria-label': label, title: label, 'aria-disabled': String(noticeSwiper.isEnd || noticeSwiper.slides.length < 2) });
		$(noticeSwiper.wrapperEl).attr('aria-live', running ? 'off' : 'polite');
	}

	function stopPlayback() {
		if (!noticeSwiper || !noticeSwiper.autoplay) { return; }
		noticeSwiper.autoplay.stop();
		syncPlayback();
	}

	function bindControls() {
		var $modal = $('#modalMainNotice');

		$modal.on('click', '.swiper-button-toggle', function () {
			if (!noticeSwiper || !noticeSwiper.autoplay || $(this).attr('aria-disabled') === 'true') { return; }
			if (noticeSwiper.autoplay.running) {
				stopPlayback();
			} else {
				noticeSwiper.autoplay.start();
			}
		});

		// 초점·마우스가 공지 영역에 들어오면 자동 재생을 멈춘다
		$modal.on('focusin mouseenter', '.main-notice', stopPlayback);

		// 팝업이 닫히면 재생을 멈춘다(자동 노출분의 초점 복귀는 공통 uiA11y.js 가 처리)
		new MutationObserver(function () {
			if (!$modal.hasClass('is-active')) { stopPlayback(); }
		}).observe($modal[0], { attributes: true, attributeFilter: ['class'] });

		// 닫기는 ui-common 이 처리하고, 여기서는 노출 중인 공지에만 쿠키를 남긴다
		$('#btnNoticeTodayClose').on('click', function () {
			shownIds.forEach(setTodayCookie);
		});

		// 헤더 POPUP 버튼 — 닫은 팝업을 쿠키와 무관하게 다시 연다
		$('#btnMainNoticeOpen').show().on('click', function () {
			if (!render(true, this)) { alert('표시할 공지가 없습니다.'); }
		});
	}

	// 이미지만 있는 배너를 앞 슬라이드로, 제목·본문 공지를 뒤 슬라이드로 (각 묶음 안에서는 POPUP_ORD 유지)
	function orderRows(list) {
		var banners = [];
		var notices = [];
		list.forEach(function (row) {
			var content = $.trim(row.POPUP_CNTNS || '');
			var img = $.trim(row.IMG_NM || '');
			if (img && !content) { banners.push(row); } else { notices.push(row); }
		});
		return banners.concat(notices);
	}

	// 배너 슬라이드는 JSP 가 미리 그려둔 것을 원본으로 쓰고, 공지 슬라이드만 뒤에 붙인다
	// force 가 true 면 '오늘하루 열지않기' 쿠키를 무시한다(헤더 POPUP 버튼)
	// opener 는 팝업을 연 버튼 — 넘긴 경우에만 닫은 뒤 그 버튼으로 포커스가 돌아간다(자동 노출은 제외)
	function render(force, opener) {
		var $wrapper = $('#mainNoticeList');

		if (noticeSwiper) {
			noticeSwiper.destroy(true, true);
			noticeSwiper = null;
		}
		$wrapper.empty();
		shownIds = [];

		if ($bannerSource.length && (force || !isHidden(BANNER_ID))) {
			$wrapper.append($bannerSource.clone());
			shownIds.push(BANNER_ID);
		}

		orderRows(popupRows).forEach(function (row) {
			if (!force && isHidden(row.POPUP_ID)) { return; }
			var $slide = buildSlide(row);
			if (!$slide) { return; }
			shownIds.push(row.POPUP_ID);
			$wrapper.append($slide);
		});

		if (!$wrapper.children().length) { return false; }

		markNewTabLinks($wrapper);
		initSwiper();
		openModal('#modalMainNotice', opener ? { opener: opener } : {});
		return true;
	}

	function load() {
		$.ajax({
			type: 'post',
			url: MAIN_CONFIG.urls.popupList,
			dataType: 'json',
			data: { popupDmnId: MAIN_CONFIG.popupDmnId },
			success: function (obj) {
				popupRows = (obj && obj.list) ? obj.list : [];
				render(false);
			},
			// 조회에 실패해도 배너는 띄운다
			error: function () { render(false); }
		});
	}

	$(function () {
		if (!$('#modalMainNotice').length) { return; }

		$bannerSource = $('#mainNoticeList').find('[data-notice-banner]').detach();
		bindControls();
		load();
	});
})(jQuery);
