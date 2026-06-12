
/* ================================================
   TOKYO TOMOMAP — main.js
   ================================================ */

/* ── DOM 참조 ── */
const splash         = document.getElementById('splash');
const intro          = document.getElementById('intro');
const mainLayout     = document.getElementById('main-layout');
const mapArea        = document.getElementById('map-area');
const badgeText      = document.getElementById('badge-text');
const hintBubble     = document.getElementById('hint-bubble');
const leftInfoPanel    = document.getElementById('left-info-panel');
const locationDescText = document.getElementById('location-desc-text');

/* ── 팝업 DOM ── */
const popup       = document.getElementById('person-popup');
const popupImg    = document.getElementById('popup-img');
const popupName   = document.getElementById('popup-name');
const popupMeta   = document.getElementById('popup-meta');
const popupStory  = document.getElementById('popup-story');
const popupTags   = document.getElementById('popup-tags');

/* ── 사이드바 DOM ── */
const tomoGrid      = document.getElementById('tomo-grid');
const progressCount = document.getElementById('progress-count');

/* ══════════════════════════════
   PEOPLE 키 목록 (data.js 순서 기준)
══════════════════════════════ */
const PEOPLE_KEYS = [
  '유키', '식당아주머니', '코하루',
  '라메시구룽', '유즈', '스미레',
  '카네코센세', '미즈키', '카호리',
  '윤아', '코토'
];

/* ══════════════════════════════
   사이드바 그리드 초기화
══════════════════════════════ */
const collectedSet = new Set();

PEOPLE_KEYS.forEach(key => {
  const slot = document.createElement('div');
  slot.className   = 'tomo-slot';
  slot.dataset.key = key;

  const img = document.createElement('img');
  img.alt = key;
  img.src = '';   /* 수집 전엔 빈 이미지 */
  slot.appendChild(img);

  tomoGrid.appendChild(slot);
});

function collectPerson(key) {
  if (collectedSet.has(key)) return;
  collectedSet.add(key);

  const slot = tomoGrid.querySelector(`[data-key="${key}"]`);
  if (!slot) return;

  /* 지도 위 person-icon 안의 img src를 그대로 가져오기 */
  const mapIconEl = document.querySelector(`[data-person="${key}"] img`);
  const iconSrc   = mapIconEl ? mapIconEl.src : '';

  slot.querySelector('img').src = iconSrc;
  slot.classList.add('collected');

  /* 팡팡 등장 애니메이션 */
  slot.classList.remove('pop-in');
  void slot.offsetWidth;
  slot.classList.add('pop-in');

  progressCount.textContent = collectedSet.size;
}

/* ══════════════════════════════
   스플래시
══════════════════════════════ */
splash.addEventListener('click', () => {
  splash.classList.add('hidden');
  setTimeout(() => splash.remove(), 900);
});

/* ══════════════════════════════
   인트로 스크롤
══════════════════════════════ */
function onWindowScroll() {
  const scrollY  = window.scrollY;
  const halfway  = window.innerHeight * 0.5;
  const progress = Math.min(scrollY / halfway, 1);

  intro.style.opacity   = 1 - progress;
  intro.style.transform = `translateY(${-progress * 20}px)`;

  if (progress >= 1) {
    showMain();
  } else {
    hideMain();
  }
}

function showMain() {
  if (mainLayout.classList.contains('visible')) return;
  mainLayout.classList.add('visible');
  document.body.style.overflow = 'hidden';
  leftInfoPanel.classList.add('visible');
  hintBubble.classList.add('visible');
}

function hideMain() {
  if (!mainLayout.classList.contains('visible')) return;
  mainLayout.classList.remove('visible');
  document.body.style.overflow = '';
  leftInfoPanel.classList.remove('visible');
  hintBubble.classList.remove('visible');
}

window.addEventListener('scroll', onWindowScroll, { passive: true });
onWindowScroll();

/* ══════════════════════════════
   지도 스크롤 — 현재 구역 감지
══════════════════════════════ */
const sections = document.querySelectorAll('.map-section[data-location]');

function updateBadge() {
  const mid = mapArea.scrollTop + mapArea.clientHeight * 0.45;
  let active = sections[0];

  sections.forEach(sec => {
    if (mid >= sec.offsetTop) active = sec;
  });

  if (!active) return;

  document.getElementById('badge-text').textContent = active.dataset.location;
  locationDescText.textContent = active.dataset.desc || '';

  /* 현재 구역의 인물 아이콘만 표시 */
  document.querySelectorAll('.person-icon').forEach(icon => {
    icon.classList.remove('visible');
  });
  active.querySelectorAll('.person-icon').forEach(icon => {
    icon.classList.add('visible');
  });

  /* 현재 구역 건물만 표시 */
  document.querySelectorAll('.building-img').forEach(img => {
    img.classList.remove('visible');
  });
  active.querySelectorAll('.building-img').forEach(img => {
    img.classList.add('visible');
  });
}

mapArea.addEventListener('scroll', updateBadge, { passive: true });
updateBadge();

/* ══════════════════════════════
   호버 팝업 — 위치 계산
══════════════════════════════ */
let popupTimer = null;

function showPopup(personKey, iconEl, e) {
  const p = PEOPLE[personKey];
  if (!p) return;

  /* 내용 채우기 */
  popupImg.src           = p.imgSrc || '';
  popupImg.alt           = p.name;
  popupName.textContent  = p.name;
  popupMeta.textContent  = p.meta;

  document.getElementById('popup-behavior').textContent = p.behavior || '';
  document.getElementById('popup-relation').textContent = p.relation  || '';
  document.getElementById('popup-story').textContent    = p.story     || '';

  popupTags.innerHTML = '';
  (p.tags || []).forEach(t => {
    const span = document.createElement('span');
    span.className   = 'tag';
    span.textContent = t;
    popupTags.appendChild(span);
  });

  /* 위치: 커서 우측 + 살짝 위 */
  positionPopup(e.clientX, e.clientY);

  popup.classList.add('visible');

  /* 수집 처리 */
  collectPerson(personKey);
}

function positionPopup(cx, cy) {
  popup.style.left = '';
  popup.style.top  = '';
  popup.style.right = '';
  popup.style.bottom = '';

  const popW = 520;   /* img(~200) + body(320) 대략 */
  const popH = 480;

  const vw = window.innerWidth;
  const vh = window.innerHeight;

  const OFFSET = 16;

  let left = cx + OFFSET;
  let top  = cy - popH / 2;

  /* 오른쪽 벽 충돌 → 왼쪽으로 */
  if (left + popW > vw - 12) {
    left = cx - popW - OFFSET;
  }
  /* 하단 벽 충돌 */
  if (top + popH > vh - 12) {
    top = vh - popH - 12;
  }
  /* 상단 벽 충돌 */
  if (top < 12) top = 12;

  popup.style.left = `${left}px`;
  popup.style.top  = `${top}px`;
}

function hidePopup() {
  popup.classList.remove('visible');
}

/* ── 인물 아이콘 이벤트 ── */
document.querySelectorAll('[data-person]').forEach(el => {

  el.addEventListener('mouseenter', e => {
    clearTimeout(popupTimer);
    showPopup(el.dataset.person, el, e);
  });

  /* 아이콘 안에서 마우스 이동 → 팝업 위치 업데이트 */
  el.addEventListener('mousemove', e => {
    if (popup.classList.contains('visible')) {
      positionPopup(e.clientX, e.clientY);
    }
  });

  el.addEventListener('mouseleave', () => {
    /* 짧은 딜레이 후 닫기 (팝업으로 커서 이동 시 여유) */
    popupTimer = setTimeout(hidePopup, 120);
  });

  /* 클릭해도 수집 처리 (모바일 등 대비) */
  el.addEventListener('click', e => {
    e.stopPropagation();
    collectPerson(el.dataset.person);
  });
});

/* 팝업 위에 커서가 올라가면 팝업 유지 */
popup.style.pointerEvents = 'none'; /* 팝업 자체는 마우스 이벤트 차단 유지 */

/* ══════════════════════════════
   엔딩 섹션 — 스크롤 진입 시 페이드인
══════════════════════════════ */
const endingInner = document.getElementById('ending-inner');

if (endingInner) {
  const endingObserver = new IntersectionObserver(
    entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          endingInner.classList.add('visible');
        }
      });
    },
    { root: mapArea, threshold: 0.3 }
  );
  endingObserver.observe(document.getElementById('ending-section'));
}