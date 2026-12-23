/**
 * main.js
 * Orquestador principal de Libro Aleja:
 * doble página abierta en escritorio, lectura vertical adaptable en móvil,
 * chasis físico calibrado contra .stf__block, navegación directa al índice físico,
 * Mesa de Luz limpia con Lupa Óptica 2.6× y reflejos sutiles de luz.
 */

import './styles/book.css';
import { PageFlip } from 'page-flip';
import { bookMetadata, manuscriptLetters, chapters } from './chapters/chaptersData.js';
import { VitalPulseCanvas } from './components/VitalPulseCanvas.js';
import { AudioController } from './components/AudioController.js';
import { BookRenderer } from './components/BookRenderer.js';
import { Lightbox } from './components/Lightbox.js';
import { AlejaManuscriptViewer } from './components/AlejaManuscriptViewer.js';

document.addEventListener('DOMContentLoaded', () => {
  const resolveAssetUrl = (relPath) => new URL(relPath, window.location.href).href;
  const rootStyle = document.documentElement.style;
  rootStyle.setProperty('--tex-desk', `url("${resolveAssetUrl('images/ambient_desk_aleja.webp')}")`);
  rootStyle.setProperty('--tex-paper', `url("${resolveAssetUrl('images/paper_cotton_tile.webp')}")`);
  rootStyle.setProperty('--parchment-a-verso', `url("${resolveAssetUrl('images/parchment_aleja_a_verso.webp')}")`);
  rootStyle.setProperty('--parchment-a-recto', `url("${resolveAssetUrl('images/parchment_aleja_a_recto.webp')}")`);
  rootStyle.setProperty('--parchment-b-verso', `url("${resolveAssetUrl('images/parchment_aleja_b_verso.webp')}")`);
  rootStyle.setProperty('--parchment-b-recto', `url("${resolveAssetUrl('images/parchment_aleja_b_recto.webp')}")`);
  rootStyle.setProperty('--cover-front', `url("${resolveAssetUrl('images/cover_aleja_front.webp')}")`);
  rootStyle.setProperty('--cover-back', `url("${resolveAssetUrl('images/cover_aleja_back.webp')}")`);

  if (bookMetadata?.title) {
    document.title = `${bookMetadata.title} · ${bookMetadata.subtitle}`;
  }

  const pulseEffect = new VitalPulseCanvas('petals-canvas');
  const audioController = new AudioController({});
  const lightbox = new Lightbox();
  const manuscriptViewer = new AlejaManuscriptViewer(manuscriptLetters);

  const renderer = new BookRenderer('flipbook');
  renderer.render();

  const bookEl = document.getElementById('flipbook');
  const bookStageEl = document.getElementById('book-stage');
  const bookChassisEl = document.getElementById('book-chassis');
  const deskShadowEl = bookChassisEl?.querySelector('.book-desk-shadow');
  const stackLeftEl = document.getElementById('stack-left');
  const stackRightEl = document.getElementById('stack-right');
  const silkRibbonEl = document.getElementById('silk-ribbon');
  const isMobileViewport = () => window.innerWidth <= 860;
  const mobileInit = isMobileViewport();

  const updateChassisBounds = () => {
    if (!bookChassisEl) return;
    if (isMobileViewport()) {
      bookChassisEl.style.maxWidth = '';
      bookChassisEl.style.maxHeight = '';
      return;
    }
    const availH = Math.max(460, window.innerHeight - 110);
    const availW = Math.max(680, window.innerWidth - 64);
    const spreadRatio = 920 / 640; // 1.4375
    const fitW = Math.min(availW, availH * spreadRatio, 1080);
    bookChassisEl.style.maxWidth = `${Math.floor(fitW)}px`;
    bookChassisEl.style.maxHeight = `${Math.floor(availH)}px`;
    if (bookEl) {
      bookEl.style.maxHeight = `${Math.floor(availH)}px`;
    }
  };

  updateChassisBounds();

  const pageFlip = new PageFlip(bookEl, {
    width: mobileInit ? 355 : 460,
    height: mobileInit ? 525 : 640,
    size: 'stretch',
    minWidth: mobileInit ? 290 : 310,
    maxWidth: mobileInit ? 460 : 540,
    minHeight: mobileInit ? 430 : 430,
    maxHeight: mobileInit ? Math.min(680, window.innerHeight - 84) : Math.min(730, window.innerHeight - 110),
    maxShadowOpacity: 0.42,
    showCover: true,
    mobileScrollSupport: false,
    usePortrait: mobileInit,
    autoSize: true,
    drawShadow: true,
    flippingTime: mobileInit ? 620 : 820,
    useMouseEvents: false,
    disableFlipByClick: false
  });

  pageFlip.loadFromHTML(document.querySelectorAll('#flipbook .page'));
  const totalPages = pageFlip.getPageCount(); // 24 (0 front, 1..22 interior, 23 back)

  window.addEventListener('pointermove', (e) => {
    const xPct = ((e.clientX / window.innerWidth) * 100).toFixed(1);
    const yPct = ((e.clientY / window.innerHeight) * 100).toFixed(1);
    rootStyle.setProperty('--light-x', `${xPct}%`);
    rootStyle.setProperty('--light-y', `${yPct}%`);
  }, { passive: true });

  let isFlipping = false;
  let flipLockUntil = 0;
  let lastTouchTime = 0;

  pageFlip.on('changeState', (e) => {
    isFlipping = (e.data === 'flipping');
  });

  const canFlip = () => {
    if (isFlipping) return false;
    if (pageFlip.getState() === 'flipping') return false;
    if (Date.now() < flipLockUntil) return false;
    return true;
  };

  const safeFlipNext = () => {
    if (!canFlip()) return;
    const current = pageFlip.getCurrentPageIndex();
    if (current >= totalPages - 1) return;
    isFlipping = true;
    flipLockUntil = Date.now() + (isMobileViewport() ? 640 : 840);
    setTimeout(() => audioController.playFlipSound(), 50);
    pageFlip.flipNext();
  };

  const safeFlipPrev = () => {
    if (!canFlip()) return;
    const current = pageFlip.getCurrentPageIndex();
    if (current <= 0) return;
    isFlipping = true;
    flipLockUntil = Date.now() + (isMobileViewport() ? 640 : 840);
    setTimeout(() => audioController.playFlipSound(), 50);
    pageFlip.flipPrev();
  };

  const safeFlipTo = (targetIndex) => {
    if (!canFlip()) return;
    const current = pageFlip.getCurrentPageIndex();
    if (targetIndex === current) return;
    isFlipping = true;
    flipLockUntil = Date.now() + (isMobileViewport() ? 680 : 880);
    setTimeout(() => audioController.playFlipSound(), 50);
    pageFlip.flip(targetIndex);
  };

  const INTERACTIVE_SELECTOR = 'button, a, [data-full-img], [data-open-manuscript], .chapter-item-btn';

  let touchStartX = 0;
  let touchStartY = 0;
  let touchStartTime = 0;

  bookEl.addEventListener('touchstart', (e) => {
    if (e.touches && e.touches.length === 1) {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      touchStartTime = Date.now();
    }
  }, { passive: true });

  bookEl.addEventListener('touchend', (e) => {
    if (!e.changedTouches || e.changedTouches.length !== 1) return;
    const touchEndX = e.changedTouches[0].clientX;
    const touchEndY = e.changedTouches[0].clientY;
    const diffX = touchEndX - touchStartX;
    const diffY = touchEndY - touchStartY;
    const duration = Date.now() - touchStartTime;

    if (Math.abs(diffX) > 42 && Math.abs(diffX) > Math.abs(diffY) * 1.3 && duration < 650) {
      lastTouchTime = Date.now();
      if (diffX < 0) safeFlipNext();
      else safeFlipPrev();
      return;
    }

    if (Math.abs(diffX) < 14 && Math.abs(diffY) < 14 && duration < 350) {
      if (e.target.closest(INTERACTIVE_SELECTOR)) return;
      lastTouchTime = Date.now();

      if (pageFlip.getCurrentPageIndex() === 0) {
        safeFlipTo(1);
        return;
      }

      const rect = bookEl.getBoundingClientRect();
      const tapX = touchEndX - rect.left;
      if (tapX > rect.width * 0.58) safeFlipNext();
      else if (tapX < rect.width * 0.42) safeFlipPrev();
    }
  }, { passive: true });

  bookEl.addEventListener('click', (e) => {
    const startBtn = e.target.closest('#btn-start-book');
    if (startBtn) {
      e.preventDefault();
      e.stopPropagation();
      safeFlipTo(1);
      return;
    }

    const tocBtn = e.target.closest('.chapter-item-btn');
    if (tocBtn) {
      e.preventDefault();
      e.stopPropagation();
      const target = parseInt(tocBtn.getAttribute('data-target-page'), 10);
      if (!isNaN(target)) safeFlipTo(target);
      return;
    }

    const manuscriptTrigger = e.target.closest('[data-open-manuscript]');
    if (manuscriptTrigger) {
      e.preventDefault();
      e.stopPropagation();
      const raw = manuscriptTrigger.getAttribute('data-open-manuscript');
      const letterIdx = raw !== null && !isNaN(parseInt(raw, 10)) ? parseInt(raw, 10) : 0;
      manuscriptViewer.open(letterIdx, 'clean');
      return;
    }

    const photoTrigger = e.target.closest('[data-full-img]');
    if (photoTrigger) {
      e.preventDefault();
      e.stopPropagation();
      const src = photoTrigger.getAttribute('data-full-img');
      const cap = photoTrigger.getAttribute('data-caption') || '';
      if (src) lightbox.open(src, cap);
      return;
    }

    if (Date.now() - lastTouchTime < 500) return;

    if (pageFlip.getCurrentPageIndex() === 0) {
      safeFlipTo(1);
      return;
    }

    const rect = bookEl.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    if (clickX > rect.width * 0.62) safeFlipNext();
    else if (clickX < rect.width * 0.38) safeFlipPrev();
  });

  const syncPhysicalChassis = (pageIndex) => {
    if (!bookChassisEl || !bookEl) return;
    const isCoverFront = pageIndex === 0;
    const isCoverBack = pageIndex >= totalPages - 1;
    const landscape = pageFlip.getOrientation() === 'landscape';

    const blockEl = bookEl.querySelector('.stf__block') || bookEl;
    const chassisRect = bookChassisEl.getBoundingClientRect();
    const blockRect = blockEl.getBoundingClientRect();
    const bx = blockRect.left - chassisRect.left;
    const by = blockRect.top - chassisRect.top;
    const bw = blockRect.width;
    const bh = blockRect.height;
    if (!bw || !bh) return;

    let shiftX = 0;
    if (landscape) {
      if (isCoverFront) shiftX = -(bw * 0.25);
      else if (isCoverBack) shiftX = bw * 0.25;
    }
    bookChassisEl.style.setProperty('--cover-shift-x', `${shiftX.toFixed(1)}px`);

    const progress = Math.max(0, Math.min(1, pageIndex / Math.max(1, totalPages - 1)));
    const minStack = 3;
    const maxStack = 12;
    const leftW = isCoverBack ? 10 : (minStack + progress * (maxStack - minStack));
    const rightW = isCoverFront ? 10 : (minStack + (1 - progress) * (maxStack - minStack));
    bookChassisEl.style.setProperty('--stack-left-w', `${leftW.toFixed(1)}px`);
    bookChassisEl.style.setProperty('--stack-right-w', `${rightW.toFixed(1)}px`);

    const stackTop = by + 5;
    const stackHeight = Math.max(0, bh - 10);

    if (stackLeftEl) {
      const leftAnchor = (landscape && isCoverFront) ? (bx + bw * 0.5) : bx;
      stackLeftEl.style.top = `${stackTop}px`;
      stackLeftEl.style.height = `${stackHeight}px`;
      stackLeftEl.style.left = `${(leftAnchor - leftW).toFixed(1)}px`;
    }

    if (stackRightEl) {
      const rightAnchor = (landscape && isCoverBack) ? (bx + bw * 0.5) : (bx + bw);
      stackRightEl.style.top = `${stackTop}px`;
      stackRightEl.style.height = `${stackHeight}px`;
      stackRightEl.style.left = `${rightAnchor.toFixed(1)}px`;
    }

    if (deskShadowEl) {
      let shLeft = bx - leftW - 2;
      let shWidth = bw + leftW + rightW + 4;
      if (landscape && isCoverFront) {
        shLeft = bx + bw * 0.5 - 2;
        shWidth = bw * 0.5 + rightW + 6;
      } else if (landscape && isCoverBack) {
        shLeft = bx - leftW - 4;
        shWidth = bw * 0.5 + leftW + 6;
      }
      deskShadowEl.style.left = `${shLeft.toFixed(1)}px`;
      deskShadowEl.style.top = `${(by + 10).toFixed(1)}px`;
      deskShadowEl.style.width = `${shWidth.toFixed(1)}px`;
      deskShadowEl.style.height = `${(bh - 4).toFixed(1)}px`;
    }

    if (silkRibbonEl) {
      silkRibbonEl.style.left = `${(bx + bw * 0.5).toFixed(1)}px`;
      silkRibbonEl.style.top = `${(by + bh - 4).toFixed(1)}px`;
    }
  };

  window.addEventListener('resize', () => {
    updateChassisBounds();
    if (pageFlip) {
      pageFlip.update();
      requestAnimationFrame(() => syncPhysicalChassis(pageFlip.getCurrentPageIndex()));
    }
  });

  const prevBtn = document.getElementById('btn-prev-page');
  const nextBtn = document.getElementById('btn-next-page');
  const pageIndicator = document.getElementById('page-indicator');
  const openTocBtn = document.getElementById('btn-open-toc');
  const fullscreenBtn = document.getElementById('btn-toggle-fullscreen');

  const formatSpreadLabel = (pageIndex) => {
    if (pageIndex === 0) return 'Cubierta';
    if (pageIndex >= totalPages - 1) return 'Colofón';
    const orientation = pageFlip.getOrientation();
    if (orientation === 'landscape') {
      const left = pageIndex % 2 === 1 ? pageIndex : pageIndex - 1;
      const right = Math.min(left + 1, totalPages - 2);
      if (left === 1) return 'Págs. 01–02 · Índice';
      const ch = chapters.find((c) => c.targetPage === left);
      return ch ? `Págs. ${String(left).padStart(2, '0')}–${String(right).padStart(2, '0')} · Cap. ${ch.numberRoman}` : `Págs. ${String(left).padStart(2, '0')}–${String(right).padStart(2, '0')}`;
    }
    return `Pág. ${String(pageIndex).padStart(2, '0')} de ${totalPages - 2}`;
  };

  let lastPageIndex = 0;

  const updateNav = (pageIndex) => {
    const isCoverFront = pageIndex === 0;
    const isCoverBack = pageIndex >= totalPages - 1;
    const isOpen = !isCoverFront && !isCoverBack;

    if (bookStageEl) bookStageEl.classList.toggle('is-open', isOpen);
    if (bookChassisEl) {
      bookChassisEl.classList.toggle('is-cover-front', isCoverFront);
      bookChassisEl.classList.toggle('is-open', isOpen);
      bookChassisEl.classList.toggle('is-cover-back', isCoverBack);
      requestAnimationFrame(() => syncPhysicalChassis(pageIndex));
    }

    if (pageIndicator) pageIndicator.textContent = formatSpreadLabel(pageIndex);
    if (openTocBtn) openTocBtn.classList.toggle('is-active', pageIndex === 1 || pageIndex === 2);
    if (prevBtn) prevBtn.disabled = isCoverFront;
    if (nextBtn) nextBtn.disabled = isCoverBack;
  };

  updateNav(0);

  pageFlip.on('flip', (e) => {
    const pageIndex = e.data;
    const direction = pageIndex >= lastPageIndex ? 1 : -1;
    lastPageIndex = pageIndex;
    isFlipping = false;
    flipLockUntil = Date.now() + 140;
    updateNav(pageIndex);

    const rect = bookEl.getBoundingClientRect();
    pulseEffect.emitPageTurnSparkles(rect.left + rect.width * 0.5, rect.top + rect.height * 0.5, direction);

    if (silkRibbonEl) {
      silkRibbonEl.classList.remove('is-swaying-next', 'is-swaying-prev');
      void silkRibbonEl.offsetWidth;
      silkRibbonEl.classList.add(direction >= 0 ? 'is-swaying-next' : 'is-swaying-prev');
    }

    bookEl.classList.remove('is-spread-revealing');
    void bookEl.offsetWidth;
    bookEl.classList.add('is-spread-revealing');
  });

  if (prevBtn) prevBtn.addEventListener('click', () => safeFlipPrev());
  if (nextBtn) nextBtn.addEventListener('click', () => safeFlipNext());
  if (openTocBtn) openTocBtn.addEventListener('click', () => safeFlipTo(isMobileViewport() ? 2 : 1));
  if (pageIndicator) pageIndicator.addEventListener('click', () => safeFlipTo(isMobileViewport() ? 2 : 1));

  document.addEventListener('keydown', (e) => {
    if (document.querySelector('.lightbox-overlay.active, .folio-desk-overlay.active')) return;
    if (e.key === 'ArrowRight') safeFlipNext();
    if (e.key === 'ArrowLeft') safeFlipPrev();
  });

  if (fullscreenBtn) {
    fullscreenBtn.addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    });
  }
});
