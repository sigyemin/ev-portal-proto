/* ---------------------------------------
	Filename: ui-common.js
	Description : 
	Author	: mobigen
	date	: 2026-06
	비고 : 동작용 샘플
  --------------------------------------- */

// 전역 객체 선언
window.openHelpdesk = {};

$(function () {
  // -------------------------
  // GNB 메뉴
  // -------------------------
  const $header = $(".header");
  const $gnbItems = $(".nav-gnb .gnb__item");
  const $btnMenu = $(".button--menu");
  const BREAKPOINT = 1024;

  const isMobile = () => window.innerWidth <= BREAKPOINT;

  // [PC] 마우스 호버로 메뉴 열기/닫기
  $gnbItems.on("mouseenter mouseleave focusin focusout", function (e) {
    if (isMobile()) return;

    const $this = $(this);
    const isEnter = e.type === "mouseenter" || e.type === "focusin";

    if (isEnter) {
      $gnbItems.removeClass("gnb__item--active");
      $this.addClass("gnb__item--active");
      $header.addClass("header--open");
    } else {
      if (e.type === "focusout" && e.relatedTarget && $.contains(this, e.relatedTarget)) {
        return;
      }
      $this.removeClass("gnb__item--active");

      if ($gnbItems.find(":focus").length === 0) {
        $header.removeClass("header--open");
      }
    }
  });

  // [Mobile] 햄버거 메뉴 토글
  $btnMenu.on("click", function () {
    const isOpen = $header.toggleClass("header--open").hasClass("header--open");
    const $label = $(this).find(".button__label");

    $("body").toggleClass("no-scroll", isOpen);
    $label.text(isOpen ? "메뉴닫기" : "메뉴열기");
    $(this).attr("aria-expanded", isOpen ? "true" : "false"); // 접근성

    if (isOpen && !$gnbItems.hasClass("gnb__item--active")) {
      $gnbItems.eq(0).addClass("gnb__item--active");
    } else if (!isOpen) {
      $gnbItems.removeClass("gnb__item--active");
    }
  });

  // [Mobile] 1depth 클릭 시 서브메뉴 교체
  $gnbItems.find(".gnb__link").on("click", function (e) {
    if (!isMobile()) return;

    const $item = $(this).closest(".gnb__item");
    if (!$item.find(".gnb__sub").length) return;

    e.preventDefault();
    $item.addClass("gnb__item--active").siblings().removeClass("gnb__item--active");
  });

  // PC 전환 시 Mobile 상태 초기화
  $(window).on("resize", function () {
    if (isMobile()) return;
    $("body").removeClass("no-scroll");
    $header.removeClass("header--open");
    $gnbItems.removeClass("gnb__item--active");
  });

  // -------------------------
  // 플로팅 메뉴
  // ---------------------- //
  const $window = $(window);
  const $floatingMenu = $(".floating-menu");
  const $btnTop = $(".floating-menu__btn--top");
  const $btnQuick = $(".floating-menu__btn--quick");
  const $footer = $(".footer");

  // 스크롤 위치에 따라 플로팅 메뉴 위치 조정
  function handleScroll() {
    const scrollTop = $window.scrollTop();
    const windowHeight = $window.height();
    const footerTop = $footer.length ? $footer.offset().top : $(document).height();

    // 화면 하단에서 푸터가 보이는 높이 계산
    const footerVisibleHeight = Math.max(0, scrollTop + windowHeight - footerTop);

    // 100px 이상 스크롤 시 TOP 버튼 활성화
    $btnTop.toggleClass("is-active", scrollTop > 100);

    // 푸터가 보이면 플로팅 메뉴를 푸터 위로 올림
    if (footerVisibleHeight > 0) {
      $floatingMenu.addClass("is-bottom").css("bottom", footerVisibleHeight + 40);
    } else {
      $floatingMenu.removeClass("is-bottom").css("bottom", "");
    }
  }

  // 스크롤, 리사이즈 이벤트
  $window.on("scroll.floatingMenu resize.floatingMenu", function () {
    handleScroll();

    if (!isMobile()) {
      // PC 전환 시 모든 모바일 UI 상태 초기화
      $("body").removeClass("no-scroll");
      $header.removeClass("header--open");
      $btnMenu.attr({ "aria-expanded": "false", "aria-label": "Mobile 메뉴 열기" }).find(".button__label").text("메뉴열기");
      $gnbItems.removeClass("gnb__item--active").find(".gnb__sub").removeAttr("style").siblings(".gnb__link").removeAttr("aria-expanded role");
    }
  });

  // TOP 버튼 클릭 페이지 최상단으로 이동
  $btnTop.on("click", function () {
    $("html, body").stop().animate({ scrollTop: 0 }, 150);
  });

  // Quick 버튼 토글
  $btnQuick.on("click", function () {
    const $btn = $(this);
    const isActive = $btn.toggleClass("is-active").hasClass("is-active");

    $btn.attr({
      "aria-expanded": isActive,
      "aria-label": isActive ? "퀵 메뉴 닫기" : "퀵 메뉴 열기"
    });
    $btn.find(".button__label").text(isActive ? "Close" : "Quick");
  });

  // -------------------------
  // 공통 변수
  // ---------------------- //
  const $dimmed = $(".dimmed");
  const $helpdesk = $(".helpdesk-panel");
  const $btnAi = $(".floating-menu__btn--ai");
  const $btnCloseHelpdesk = $(".helpdesk-panel__close .button");
  const $modalContainer = $(".modal-container");
  const $btnCloseModal = $(".modal .button--close, .modal__footer .button, .alert .button--close");
  const $sidepanel = $(".side-panel");
  const $bookmark = $(".button--bookmark");

  const panels = [
    { $el: $helpdesk, closeFn: () => window.closeHelpdesk() },
    { $el: $modalContainer, closeFn: () => closeModal() },
    { $el: $sidepanel, closeFn: () => window.closeSidepanel() }
  ];

  // -------------------------
  // dimmed 클릭 / ESC 키 공통 처리
  // ---------------------- //

  function closeAllActivePanels() {
    panels.forEach((panel) => {
      if (panel.$el.hasClass("is-active")) panel.closeFn();
    });
  }

  // dimmed 및 외부 영역 클릭 시 닫기
  $dimmed.on("click", closeAllActivePanels);

  // ESC 키로 활성화된 패널 닫기
  $(document).on("keydown", function (e) {
    if (e.key === "Escape") closeAllActivePanels();
  });
  
  //팝업 닫기 원복
  $(document).on("click", ".modal-container", function (e) {
    if ($(e.target).hasClass("modal-container")) closeModal();
  });


  // -------------------------
  // 공통 사이드 패널 토글 (패널 Open/Close 상태 관리)
  // ---------------------- //
  function togglePanelState(isOpen, $panel, $btn) {
    $panel.toggleClass("is-active", isOpen);
    $("body").toggleClass("no-scroll", isOpen);
    $dimmed.toggleClass("is-show", isOpen);
    $btn.attr("aria-expanded", isOpen ? "true" : "false");

    if (isOpen) {
      setTimeout(() => {
        $panel.find('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])').first().focus();
      }, 100);
    } else {
      $btn.focus();
    }
  }

  // AI 헬프데스크 패널
  window.openHelpdesk = () => togglePanelState(true, $helpdesk, $btnAi);
  window.closeHelpdesk = () => togglePanelState(false, $helpdesk, $btnAi);
  $btnAi.on("click", window.openHelpdesk);
  $btnCloseHelpdesk.on("click", window.closeHelpdesk);

  // 사이드 패널: 실제로 누른 목록 버튼을 기억해 닫을 때 초점을 복귀합니다.
  let activeSidepanel = null;
  let sidepanelOpener = null;
  let sidepanelFocusFrame = null;
  const sidepanels = Array.from(document.querySelectorAll(".side-panel"));

  sidepanels.forEach((panel) => {
    panel.tabIndex = -1;
    const isOpen = panel.classList.contains("is-active");
    panel.inert = !isOpen;
    panel.setAttribute("aria-hidden", String(!isOpen));
  });

  window.openSidepanel = (opener = document.activeElement) => {
    // 기존의 이벤트 전달 방식과 직접 버튼을 전달하는 방식 모두 지원합니다.
    const button = opener instanceof Element ? opener : opener?.currentTarget;
    const target = button?.getAttribute("aria-controls");
    const controlledPanel = target ? document.getElementById(target) : null;
    const panel = controlledPanel?.matches(".side-panel")
      ? controlledPanel
      : sidepanels.length === 1 ? sidepanels[0] : null;
    if (!panel) return;

    if (activeSidepanel) window.closeSidepanel();
    activeSidepanel = panel;
    sidepanelOpener = button instanceof HTMLElement ? button : null;
    if (sidepanelOpener) {
      if (panel.id) sidepanelOpener.setAttribute("aria-controls", panel.id);
      sidepanelOpener.setAttribute("aria-expanded", "true");
    }
    panel.inert = false;
    panel.setAttribute("aria-hidden", "false");
    panel.classList.add("is-active");
    document.body.classList.add("no-scroll");
    document.querySelectorAll(".dimmed").forEach((dimmed) => dimmed.classList.add("is-show"));
    // 첫 프레임은 visibility 전환이 시작되기 전일 수 있습니다.
    // 표시 상태와 실제 초점을 확인하고, 성공할 때까지만 다음 프레임에서 재시도합니다.
    const focusDeadline = performance.now() + 1500;
    const focusSidepanel = () => {
      sidepanelFocusFrame = null;
      if (activeSidepanel !== panel || !panel.classList.contains("is-active") || !panel.isConnected) return;
      const focused = document.activeElement;
      if (panel.contains(focused)) return;
      // 대기 중 사용자가 다른 곳으로 이동한 초점은 다시 빼앗지 않습니다.
      if (focused !== sidepanelOpener && focused !== document.body && focused !== document.documentElement) return;
      if (getComputedStyle(panel).visibility === "visible" && panel.getClientRects().length && !panel.inert) {
        panel.focus({ preventScroll: true });
      }
      if (document.activeElement !== panel && performance.now() < focusDeadline) {
        sidepanelFocusFrame = requestAnimationFrame(focusSidepanel);
      }
    };
    sidepanelFocusFrame = requestAnimationFrame(focusSidepanel);
  };

  window.closeSidepanel = () => {
    const panel = activeSidepanel || sidepanels.find((item) => item.classList.contains("is-active"));
    if (!panel) return;
    cancelAnimationFrame(sidepanelFocusFrame);
    sidepanelFocusFrame = null;
    const opener = sidepanelOpener;
    activeSidepanel = null;
    sidepanelOpener = null;
    panel.classList.remove("is-active");
    if (opener) opener.setAttribute("aria-expanded", "false");
    const hasOtherPanel = !!document.querySelector(".modal-container.is-active, .helpdesk-panel.is-active, .side-panel.is-active");
    document.body.classList.toggle("no-scroll", hasOtherPanel);
    document.querySelectorAll(".dimmed").forEach((dimmed) => dimmed.classList.toggle("is-show", hasOtherPanel));
    if (opener?.isConnected) opener.focus({ preventScroll: true });
    panel.inert = true;
    panel.setAttribute("aria-hidden", "true");
  };

  document.addEventListener("click", (event) => {
    const button = event.target.closest(".structured-list__button");
    if (button) window.openSidepanel(button);
    const closeButton = event.target.closest(".side-panel__close .button");
    if (closeButton && closeButton.closest(".side-panel").classList.contains("is-active")) {
      window.closeSidepanel();
    }
  });

  // -------------------------
  // 일반 공통 모달
  // ---------------------- //
  let $btnModalOpen;
  let modalOpenTimer = null;
  let currentModal = null;
  const modalFocusHistory = new WeakMap();
  const modalFocusSelector = 'a[href], area[href], button, input, select, textarea, iframe, object, embed, summary, audio[controls], video[controls], [contenteditable], [tabindex]';

  function isModalFocusVisible(element) {
    return !element.closest('[hidden], [inert], [aria-hidden="true"]') &&
      element.getClientRects().length > 0 &&
      !["hidden", "collapse"].includes(getComputedStyle(element).visibility);
  }

  function getActiveModal() {
    const isActive = (modal) => modal?.isConnected && modal.matches(".modal-container.is-active") && isModalFocusVisible(modal);
    if (isActive(currentModal)) return currentModal;
    return Array.from(document.querySelectorAll(".modal-container.is-active")).reverse().find(isActive) || null;
  }

  function getModalTabStops(modal) {
    const candidates = Array.from(modal.querySelectorAll(modalFocusSelector)).filter((element) =>
      element.tabIndex >= 0 && !element.matches(":disabled") && isModalFocusVisible(element)
    );
    return candidates.filter((element) => {
      if (!element.matches('input[type="radio"]') || !element.name) return true;
      const group = candidates.filter((item) => item.matches('input[type="radio"]') && item.name === element.name && item.form === element.form);
      return element === (group.find((item) => item.checked) || group[0]);
    }).sort((a, b) => (a.tabIndex || Infinity) - (b.tabIndex || Infinity));
  }

  function focusModal(modal, last = false) {
    const items = getModalTabStops(modal);
    const target = last ? items[items.length - 1] : items[0];
    if (!target) modal.setAttribute("tabindex", "-1");
    (target || modal).focus({ preventScroll: true });
  }

  // 처음부터 열린 모달과 동적으로 추가된 모달도 공통으로 처리합니다.
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Tab" || event.altKey || event.ctrlKey || event.metaKey) return;
    const modal = getActiveModal();
    if (!modal) return;
    const items = getModalTabStops(modal);
    const focused = document.activeElement;
    // AG Grid는 셀 및 tabindex=-1 버튼의 Tab 이동을 자체적으로 처리합니다.
    // 캡처 단계에서 이를 가로채면 셀 내부 버튼에 진입하기 전에 모달 처음으로 이동합니다.
    if (modal.contains(focused) && focused.closest(".ag-cell")) return;
    const index = items.indexOf(focused);
    const isOutsideOrContainer = focused === modal || !modal.contains(focused);
    if (!items.length || (index === -1 && isOutsideOrContainer) || (event.shiftKey ? index === 0 : index === items.length - 1)) {
      event.preventDefault();
      focusModal(modal, event.shiftKey);
    }
  }, true);

  let redirectingModalFocus = false;
  document.addEventListener("focusin", (event) => {
    const modal = getActiveModal();
    if (!modal || redirectingModalFocus) return;
    if (modal.contains(event.target)) {
      modalFocusHistory.set(modal, event.target);
      return;
    }
    redirectingModalFocus = true;
    try {
      const previous = modalFocusHistory.get(modal);
      if (previous?.isConnected && modal.contains(previous) && !previous.matches(":disabled") && isModalFocusVisible(previous)) {
        previous.focus({ preventScroll: true });
      } else {
        focusModal(modal);
      }
    } finally {
      redirectingModalFocus = false;
    }
  });


  function openModal(target, options = {}) {
    const { width = "auto", opener = null, onOpened = null } = options;
    const $target = $(target);

    if (!$target.hasClass("modal-container")) return;

    clearTimeout(modalOpenTimer);
    currentModal = $target[0];

    // 이미 열린창 닫기
    if (document.querySelector(".modal-container.is-active")) {
      $(".modal-container.is-active").removeClass("is-active").attr("aria-hidden", "true");
      if ($btnModalOpen) $btnModalOpen.attr("aria-expanded", "false");
    }

    $btnModalOpen = $(opener || document.activeElement).attr("aria-expanded", "true");

    $target.addClass("is-active").attr("aria-hidden", "false");

    const $modal = $target.find(".modal, .alert");

    if (width === "auto") {
      $modal.css("width", "");
    } else {
      const modalSize = typeof width === "number" ? `${width}px` : width;
      $modal.css("width", modalSize);
    }

    $("body").addClass("no-scroll");
    $dimmed.addClass("is-show");

    modalOpenTimer = setTimeout(() => {
      if (currentModal !== $target[0] || !$target.hasClass("is-active")) return;
      if (!$target[0].contains(document.activeElement)) focusModal($target[0]);
      $target.find(".datepicker-input").each(function () {
        const $input = $(this);

        if ($input.hasClass("hasDatepicker")) {
          $input.datepicker("destroy");
        }

        $input.datepicker({
          dateFormat: "yy-mm-dd",
          monthNames: ["1월", "2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월"],
          monthNamesShort: ["1월", "2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월"],
          dayNamesMin: ["일", "월", "화", "수", "목", "금", "토"]
        });
      });
      onOpened?.();
    }, 100);
  }

  function closeModal() {
    clearTimeout(modalOpenTimer);
    currentModal = null;
    $(".modal-container.is-active").removeClass("is-active").attr("aria-hidden", "true");
    $("body").removeClass("no-scroll");
    $dimmed.removeClass("is-show");

    if ($btnModalOpen) {
      $btnModalOpen.attr("aria-expanded", "false").focus();
      $btnModalOpen = null;
    }
  }

  window.openModal = openModal;

  // data-target 버튼
  $(document).on("click", "[data-target]", function () {
    const targetSize = $(this).data("target-size");

    openModal(`#${$(this).data("target")}`, {
      ...(targetSize && { width: targetSize }),
      opener: this
    });
  });

  $btnCloseModal.on("click", closeModal);

  // -------------------------
  // 글자크기 확대/축소
  // ---------------------- //
  const $btnPlus = $('[aria-label="큰글씨"]');
  const $btnMinus = $('[aria-label="작은글씨"]');

  const zoomLevels = [0.8, 0.9, 1.0, 1.1, 1.2, 1.3];
  let currentStep = 2; // 기본값 1.0

  $('[aria-label="큰글씨"], [aria-label="작은글씨"]').on("click", function () {
    const isPlus = $(this).attr("aria-label") === "큰글씨";

    if (isPlus && currentStep < zoomLevels.length - 1) currentStep++;
    if (!isPlus && currentStep > 0) currentStep--;

    $("body").css("zoom", zoomLevels[currentStep]);
  });

  // 초기 실행
  handleScroll();

  // 즐겨찾기 버튼 아이콘/타이틀 토글
  $bookmark.on("click", function (e) {
    e.preventDefault();

    const icon = $(this).find(".svg-icon");
    const currentTitle = $(this).attr("title") || "";

    if (icon.hasClass("star-fill")) {
      icon.removeClass("star-fill").addClass("star-stroke");
      if (currentTitle.includes("해제")) {
        const toggleTitle = currentTitle.replace("해제", "").trim();
        $(this).attr("title", toggleTitle);
      }
    } else {
      icon.removeClass("star-stroke").addClass("star-fill");
      if (!currentTitle.includes("해제")) {
        const toggleTitle = currentTitle ? `${currentTitle} 해제` : "해제";
        $(this).attr("title", toggleTitle);
      }
    }
  });

  // -------------------------
  //  button, a 태그 안에 있는 svg-icon에만 aria-hidden="true" 적용
  // ---------------------- //
  $("button i.svg-icon, a i.svg-icon").attr("aria-hidden", "true");

  // -------------------------
  //  dropdown
  // ---------------------- //
  $(".dropdown-selector__button").on("click", function (e) {
    e.stopPropagation();

    const $thisDropdown = $(this).closest(".dropdown");

    $(".dropdown").not($thisDropdown).removeClass("dropdown--open").find(".dropdown-selector__button").attr("aria-expanded", "false");

    // 현재 드롭다운 토글 및 접근성(aria) 상태 변경
    const isOpen = $thisDropdown.toggleClass("dropdown--open").hasClass("dropdown--open");
    $(this).attr("aria-expanded", isOpen);
  });

  $(".dropdown-container__button").on("click", function () {
    const $thisDropdown = $(this).closest(".dropdown");
    const selectedText = $(this).find(".dropdown-container__label").text();

    // 기존 선택된 스타일 및 aria 속성 초기화 후 현재 요소에 적용
    $thisDropdown.find(".dropdown-container__item").removeClass("dropdown-container__item--selected");
    $thisDropdown.find(".dropdown-container__button").attr("aria-selected", "false");

    $(this).attr("aria-selected", "true").closest(".dropdown-container__item").addClass("dropdown-container__item--selected");

    $thisDropdown.find(".dropdown-selector__button-label").text(selectedText);
    $thisDropdown.removeClass("dropdown--open").find(".dropdown-selector__button").attr("aria-expanded", "false");
  });

  // 드롭다운 바깥 영역 클릭 시 모두 닫기
  $(document).on("click", function (event) {
    // 체크박스일 경우 제외
    if ($(event.target).closest(".checkbox").length > 0) {
      return;
    }

    $(".dropdown").removeClass("dropdown--open").find(".dropdown-selector__button").attr("aria-expanded", "false");
  });

  // -------------------------
  //  accordion
  // ---------------------- //
  $(".accordion-item").each(function () {
    const $item = $(this);
    const isExpanded = $item.hasClass("accordion-item--expanded");

    $item.children(".accordion-header").find(".accordion-button").attr("aria-expanded", isExpanded ? "true" : "false");
    $item.children(".accordion-collapse").prop({ hidden: !isExpanded, inert: !isExpanded }).toggle(isExpanded);
  });

  $(".accordion-button").on("click", function () {
    const $item = $(this).closest(".accordion-item");
    const $collapse = $item.children(".accordion-collapse");
    if (!$collapse.length) return;

    // 진행 중인 애니메이션을 마무리한 뒤 다음 상태를 적용해 연속 클릭에도 상태 유지
    $collapse.stop(true, true);
    const isExpanded = !$item.hasClass("accordion-item--expanded");
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 300;

    // 닫히는 답변 안에 초점이 남지 않도록 질문 버튼으로 복귀
    if (!isExpanded && $collapse[0].contains(document.activeElement)) {
      this.focus();
    }

    $item.toggleClass("accordion-item--expanded", isExpanded);
    $(this).attr("aria-expanded", isExpanded ? "true" : "false");
    $collapse.prop("inert", !isExpanded);

    if (isExpanded) {
      $collapse.prop("hidden", false).slideDown(duration, function () {
        $(document).trigger("accordion:opened", [$item]);
      });
    } else {
      $collapse.slideUp(duration, function () {
        $(this).prop("hidden", true);
      });
    }
  });

  // -------------------------
  // datepicker
  // ---------------------- //
  $.datepicker.setDefaults($.datepicker.regional["ko"]);
  $(".datepicker-input").not(".modal-container .datepicker-input").datepicker({
    dateFormat: "yy-mm-dd",
    monthNames: ["1월", "2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월"],
    monthNamesShort: ["1월", "2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월"],
    dayNamesMin: ["일", "월", "화", "수", "목", "금", "토"]
  });
});

document.addEventListener("DOMContentLoaded", () => {
  // -------------------------
  // 룸/범위 조절 슬라이더 : input range
  // ---------------------- //
  const rangeSlider = document.getElementById("rangeSlider");
  const rangeValue = document.getElementById("rangeValue");

  if (rangeSlider && rangeValue) {
    // 슬라이더 배경색을 비율에 맞춰 업데이트
    function updateSlider() {
      const min = rangeSlider.min || 0;
      const max = rangeSlider.max || 100;
      const value = rangeSlider.value;

      const percentage = ((value - min) / (max - min)) * 100;

      // CSS 변수(--slider-progress)를 동적으로 변경하여 배경 채우기
      rangeSlider.style.setProperty("--slider-progress", `${percentage}%`);

      rangeValue.textContent = `${value} kWh`;
      rangeSlider.setAttribute("aria-valuenow", value);
      rangeSlider.setAttribute("aria-valuetext", `${value} kWh`);
    }

    updateSlider();
    rangeSlider.addEventListener("input", updateSlider);
  }

  // -------------------------
  // tab contents
  // ---------------------- //
  // 버튼에 role="tab"을 지정한 구조와 기존 li 기반 구조를 함께 지원
  document.querySelectorAll(".tab__list").forEach(tabList => {
    const tabs = Array.from(tabList.children).map(item => {
      const button = item.querySelector(".tab__button");
      if (!button) return null;
      const state = button.getAttribute("role") === "tab" ? button : item;
      if (state.getAttribute("role") !== "tab") return null;
      return { item, button, state, panel: document.getElementById(state.getAttribute("aria-controls")) };
    }).filter(Boolean);
    // 페이지 이동용 링크 메뉴는 공통 콘텐츠 탭 동작에서 제외
    if (!tabs.length) return;

    // 모바일 select는 data-tab-list로 데스크톱 탭 목록에 연결합니다.
    const tabSelects = Array.from(document.querySelectorAll("select[data-tab-list]")).filter(select =>
      tabList.id && select.dataset.tabList === tabList.id
    );

    function selectTab(selected, moveFocus = false) {
      tabs.forEach(tab => {
        const isSelected = tab === selected;
        tab.state.setAttribute("aria-selected", String(isSelected));
        tab.button.tabIndex = isSelected ? 0 : -1;
        tab.item.classList.toggle("tab__item--selected", isSelected);
        tab.button.querySelectorAll(".ir-pm").forEach(text => {
          if (text.hasAttribute("data-tab-selected") || text.textContent.trim() === "선택됨") text.remove();
        });
        if (isSelected) {
          const text = document.createElement("span");
          text.className = "ir-pm";
          text.setAttribute("data-tab-selected", "");
          text.textContent = " 선택됨";
          tab.button.appendChild(text);
        }
        if (tab.panel) {
          tab.panel.hidden = !isSelected;
          tab.panel.classList.toggle("tab-content--current", isSelected);
        }
      });
      tabSelects.forEach(select => {
        select.value = selected.state.getAttribute("aria-controls");
      });
      if (moveFocus) selected.button.focus();
    }

    tabs.forEach((tab, index) => {
      tab.button.addEventListener("click", () => {
        selectTab(tab, true);
        window.dispatchEvent(new Event("resize"));
      });
      tab.button.addEventListener("keydown", event => {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        const isVertical = tabList.getAttribute("aria-orientation") === "vertical";
        const previousKey = isVertical ? "ArrowUp" : "ArrowLeft";
        const nextKey = isVertical ? "ArrowDown" : "ArrowRight";
        let nextIndex;
        switch (event.key) {
          case previousKey: nextIndex = (index - 1 + tabs.length) % tabs.length; break;
          case nextKey: nextIndex = (index + 1) % tabs.length; break;
          case "Home": nextIndex = 0; break;
          case "End": nextIndex = tabs.length - 1; break;
          default: return;
        }
        event.preventDefault();
        selectTab(tabs[nextIndex], true);
        window.dispatchEvent(new Event("resize"));
      });
    });
    tabSelects.forEach(select => {
      select.addEventListener("change", () => {
        const selected = tabs.find(tab => tab.state.getAttribute("aria-controls") === select.value);
        if (!selected) return;
        // 모바일에서는 숨겨진 데스크톱 버튼으로 초점을 옮기지 않습니다.
        selectTab(selected);
        window.dispatchEvent(new Event("resize"));
      });
    });
    selectTab(tabs.find(tab => tab.state.getAttribute("aria-selected") === "true") || tabs[0]);
  });

  // -------------------------
  // disclosure(부가적인 정보 표시)
  // ---------------------- //
  document.addEventListener("click", (e) => {
    // 클릭된 요소 또는 그 상위 요소 중 .disclosure-button 찾기
    const btn = e.target.closest(".disclosure-button");
    if (!btn) return;

    // 해당 버튼과 연결된 부모/컨테이너 요소 탐색
    const wrapper = btn.closest(".disclosure");
    const targetId = btn.getAttribute("aria-controls");
    const container = targetId ? document.getElementById(targetId) : null;

    // 현재 열림(expanded) 상태 확인
    const isExpanded = btn.getAttribute("aria-expanded") === "true";

    if (isExpanded) {
      // 닫기
      btn.setAttribute("aria-expanded", "false");
      if (wrapper) wrapper.classList.remove("disclosure--expand");
      if (container) container.setAttribute("aria-hidden", "true");
    } else {
      // 열기
      btn.setAttribute("aria-expanded", "true");
      if (wrapper) wrapper.classList.add("disclosure--expand");
      if (container) container.setAttribute("aria-hidden", "false");
    }
  });

  // -------------------------
  // 채팅 입력창 자동 높이 조절
  // ---------------------- //
  function autoResizeTextarea(promptInput) {
    const maxHeight = 160; // 최대높이

    promptInput.style.height = "auto";

    if (promptInput.scrollHeight > maxHeight) {
      promptInput.style.height = maxHeight + "px";
      promptInput.style.overflowY = "auto";
    } else {
      promptInput.style.height = promptInput.scrollHeight + "px";
      promptInput.style.overflowY = "hidden";
    }
  }

  $(document).ready(function () {
    const $textarea = $(".chat__prompt-input");

    if ($textarea.length) {
      autoResizeTextarea($textarea[0]);
    }

    $(document).on("input", ".chat__prompt-input", function () {
      autoResizeTextarea(this);
    });
  });
});
