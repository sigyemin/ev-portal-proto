/*
 * 보조금 신청현황 조회(#modalApplyStatus) — 프로토타입 목업 조회
 *
 * [근거] 2026-12-11 상용 https://ev.or.kr/nportal/main.do 를 브라우저에서 직접 확인한 동작만 구현했다.
 *   - 카드 클릭 → 창 열림(640px) : 공통 ui-common.js 의 [data-target] 위임이 처리 (이 파일과 무관)
 *   - 필수 6개 중 하나라도 비어 있으면  #asErr = "모든 항목을 입력해 주세요."  (항목별 강조 표시는 하지 않는다)
 *   - 시/도 선택 → 시/군/구 선택지가 채워진다
 *   - POST /nportal/buySupprt/applyStatus/getApplyStatusMatch.do
 *       body: year=&carType=&localCd=&reqNo=&reqNm=   (form-urlencoded)
 *       resp: {"ok":false,"code":"NOMATCH","message":"입력한 정보와 일치하는 신청서가 없습니다.\n신청번호와 신청서에 적은 성명을 확인해 주세요.","fails":1,"limit":5}
 *     → #asErr 에 message + " (fails/limit)" 접미, #asRetry 는 hidden 유지
 *
 * [확인 불가 → 미정(개발 협의)]
 *   - ok:true 일 때의 결과 화면(표 형태·표시 항목): 상용에 조회 가능한 실데이터가 없어 확인하지 못했다.
 *     그래서 이 파일은 ok:true 를 목업하지 않고 개발 확인용 안내만 #asErr 에 남긴다.
 *   - #asRetry(「조회 결과 열기」)가 나타나는 조건: 상용에서도 hidden 상태만 확인했다.
 *   - fails 가 limit(5) 에 도달한 뒤의 동작: 상용에서 5회 실패를 시도하지 않아 미확인.
 *
 * 프로토 목 데이터는 js/proto-mock.js 라우터(getApplyStatusMatch.do / getLocalCd1.ajax)가 준다.
 */
(function ($) {
	'use strict';

	$(function () {
		var $modal = $('#modalApplyStatus');
		if (!$modal.length) { return; }

		var $form = $('#applyStatusForm');
		var $err = $('#asErr');
		var $retry = $('#asRetry');
		var $btnSearch = $('#asSearchBtn');
		var $sido = $('#asSido');
		var $local = $('#asLocal');
		var searching = false;

		function showMessage(text) {
			$err.text(text || '');
		}

		function resetMessage() {
			showMessage('');
			$retry.attr('hidden', true);
		}

		function fillLocalList(list) {
			$local.empty().append($('<option>', { value: '', text: '선택' }));
			(list || []).forEach(function (row) {
				$local.append($('<option>', { value: row.LOCAL_CD, text: row.LOCAL_NM }));
			});
			/* 목데이터에 그 시/도가 없는 경우(강원 42·전북 45, 기관 코드 9998·9999) — 조회를 막지 않도록 사유를 밝힌다 */
			if ($local.children().length < 2) {
				$local.append($('<option>', { disabled: true, text: '프로토타입 목데이터 없음(미정·개발 협의)' }));
			}
		}

		/* 시/도 → 시/군/구 연동 (프로토 라우터는 getLocalCd1.ajax 를 reuse 한다) */
		$sido.on('change', function () {
			resetMessage();
			var cd = String($sido.val() || '');
			if (!cd) { fillLocalList([]); return; }
			$.ajax({
				type: 'post',
				url: MAIN_CONFIG.urls.applyLocalCd,
				dataType: 'json',
				data: { localDo_cd: cd },
				success: function (obj) { fillLocalList(obj && obj.list ? obj.list : []); },
				error: function () { fillLocalList([]); }
			});
		});

		function requiredFields() {
			return [$('#asYear'), $('#asCarType'), $sido, $local, $('#asReqNo'), $('#asReqNm')];
		}

		function search() {
			if (searching) { return; }

			var fields = requiredFields();
			var blank = fields.some(function ($el) { return !$.trim($el.val() || ''); });
			if (blank) {
				/* 상용: 항목별 강조 없이 한 문장만 표시 (2026-12-11 실측) */
				showMessage('모든 항목을 입력해 주세요.');
				$retry.attr('hidden', true);
				return;
			}

			searching = true;
			resetMessage();
			$.ajax({
				type: 'post',
				url: MAIN_CONFIG.urls.applyStatusMatch,
				dataType: 'json',
				data: {
					year: $('#asYear').val(),
					carType: $('#asCarType').val(),
					localCd: $local.val(),
					reqNo: $('#asReqNo').val(),
					reqNm: $('#asReqNm').val()
				},
				success: function (obj) {
					if (obj && obj.ok) {
						/* 미정(개발 협의) — 상용 성공 화면 미확인 */
						console.info('[mainApplyStatus] ok:true 응답을 받았으나 조회 성공 화면은 상용 근거가 없어 구현하지 않았습니다.', obj);
						showMessage('조회 성공 결과는 상용에서 확인하지 못했습니다 — 미정(개발 협의)');
						return;
					}
					var message = (obj && obj.message) ? obj.message : '일치하는 신청서가 없습니다.';
					if (obj && obj.fails != null && obj.limit != null) {
						message += ' (' + obj.fails + '/' + obj.limit + ')';
					}
					showMessage(message);
					$retry.attr('hidden', true);
				},
				error: function () {
					showMessage('조회 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
				},
				complete: function () { searching = false; }
			});
		}

		$btnSearch.on('click', search);
		/* 상용은 form 에 onsubmit="return false;" — 엔터 입력도 조회 버튼과 같은 경로로 보낸다 */
		$form.on('submit', function (e) { e.preventDefault(); search(); });

		/* 창을 다시 열면 이전 결과를 지운다(상용도 폼에 이전 결과를 남기지 않는다 — 확인된 범위) */
		$modal.on('click', '[data-close], .modal__close button, .modal__footer .button--secondary', resetMessage);
	});
})(jQuery);
