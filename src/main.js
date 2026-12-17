/**
 * main.js
 * Orquestador principal del libro interactivo.
 */

import './styles/book.css';
import { PageFlip } from 'page-flip';
import confetti from 'canvas-confetti';
import { bookMetadata } from './chapters/chaptersData.js';
import { VitalPulseCanvas } from './components/VitalPulseCanvas.js';
import { AudioController } from './components/AudioController.js';
import { BookRenderer } from './components/BookRenderer.js';
import { Lightbox } from './components/Lightbox.js';
import { ChaptersModal } from './components/ChaptersModal.js';

document.addEventListener('DOMContentLoaded', () => {
  const resolveAssetUrl = (relPath) => new URL(relPath, window.location.href).href;
  const rootStyle = document.documentElement.style;
  rootStyle.setProperty('--tex-desk', `url("${resolveAssetUrl('images/ambient_desk_aleja.webp')}")`);
  rootStyle.setProperty('--tex-paper', `url("${resolveAssetUrl('images/paper_cotton_tile.webp')}")`);
  rootStyle.setProperty('--cover-front', `url("${resolveAssetUrl('images/cover_aleja_front.webp')}")`);
  rootStyle.setProperty('--cover-back', `url("${resolveAssetUrl('images/cover_aleja_back.webp')}")`);

  if (bookMetadata.title) {
    document.title = `${bookMetadata.title} · ${bookMetadata.subtitle}`;
  }

  window.addEventListener('pointermove', (e) => {
    const xPct = ((e.clientX / window.innerWidth) * 100).toFixed(1);
    const yPct = ((e.clientY / window.innerHeight) * 100).toFixed(1);
    rootStyle.setProperty('--light-x', `${xPct}%`);
    rootStyle.setProperty('--light-y', `${yPct}%`);
  }, { passive: true });

  // 1. Inicializar efecto afectivo de fondo
  const pulseEffect = new VitalPulseCanvas('petals-canvas');

  // 2. Inicializar libro directamente
  initBook();

  function initBook() {
    const audioController = new AudioController(bookMetadata.songDetails);
    const lightbox = new Lightbox();

    const renderer = new BookRenderer('flipbook');
    renderer.render();

    const bookEl = document.getElementById('flipbook');
    const bookChassisEl = document.getElementById('book-chassis');
    const deskShadowEl = bookChassisEl?.querySelector('.book-desk-shadow');
    const stackRightEl = document.getElementById('stack-right');
    const silkRibbonEl = document.getElementById('silk-ribbon');
    const isMobile = () => window.innerWidth <= 768;
    const mobileInit = isMobile();
    const baseWidth = mobileInit ? 350 : 480;
    const baseHeight = mobileInit ? 450 : 620;

    const updateChassisBounds = () => {
      if (!bookChassisEl) return;
      if (isMobile()) {
        bookChassisEl.style.maxWidth = '';
        bookChassisEl.style.maxHeight = '';
        return;
      }
      const availH = Math.max(460, window.innerHeight - 108);
      const availW = Math.max(360, window.innerWidth - 48);
      const ratio = 480 / 620;
      const fitW = Math.min(availW, availH * ratio, 540);
      bookChassisEl.style.maxWidth = `${Math.floor(fitW)}px`;
      bookChassisEl.style.maxHeight = `${Math.floor(availH)}px`;
      if (bookEl) {
        bookEl.style.maxHeight = `${Math.floor(availH)}px`;
      }
    };

    updateChassisBounds();

    const pageFlip = new PageFlip(bookEl, {
      width: baseWidth,
      height: baseHeight,
      size: 'stretch',
      minWidth: mobileInit ? 290 : 340,
      maxWidth: mobileInit ? 460 : 540,
      minHeight: mobileInit ? 375 : 440,
      maxHeight: mobileInit ? Math.min(620, window.innerHeight - 84) : Math.min(720, window.innerHeight - 108),
      maxShadowOpacity: mobileInit ? 0.3 : 0.45,
      showCover: true,
      mobileScrollSupport: false,
      usePortrait: true,
      autoSize: true,
      drawShadow: true,
      flippingTime: mobileInit ? 600 : 750,
      useMouseEvents: false,
      disableFlipByClick: false
    });

    pageFlip.loadFromHTML(document.querySelectorAll('#flipbook .page'));
    const totalPages = pageFlip.getPageCount();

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
      flipLockUntil = Date.now() + (isMobile() ? 650 : 800);
      setTimeout(() => audioController.playFlipSound(), 50);
      pageFlip.flipNext();
    };

    const safeFlipPrev = () => {
      if (!canFlip()) return;
      const current = pageFlip.getCurrentPageIndex();
      if (current <= 0) return;
      isFlipping = true;
      flipLockUntil = Date.now() + (isMobile() ? 650 : 800);
      setTimeout(() => audioController.playFlipSound(), 50);
      pageFlip.flipPrev();
    };

    const safeFlipTo = (target) => {
      if (!canFlip()) return;
      const current = pageFlip.getCurrentPageIndex();
      if (target === current) return;
      isFlipping = true;
      flipLockUntil = Date.now() + (isMobile() ? 700 : 850);
      setTimeout(() => audioController.playFlipSound(), 50);
      pageFlip.flip(target);
    };

    // Gestos táctiles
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
      if (e.changedTouches && e.changedTouches.length === 1) {
        const touchEndX = e.changedTouches[0].clientX;
        const touchEndY = e.changedTouches[0].clientY;
        const diffX = touchEndX - touchStartX;
        const diffY = touchEndY - touchStartY;
        const duration = Date.now() - touchStartTime;

        if (Math.abs(diffX) > 40 && Math.abs(diffX) > Math.abs(diffY) * 1.3 && duration < 600) {
          lastTouchTime = Date.now();
          if (diffX < 0) safeFlipNext();
          else safeFlipPrev();
          return;
        }

        if (Math.abs(diffX) < 15 && Math.abs(diffY) < 15 && duration < 350) {
          const target = e.target;
          if (target.closest('button, a, .clean-photo-frame, .chapter-item-btn, input, select')) return;

          lastTouchTime = Date.now();
          if (pageFlip.getCurrentPageIndex() === 0) {
            safeFlipTo(1);
            return;
          }

          const rect = bookEl.getBoundingClientRect();
          const tapX = touchEndX - rect.left;
          if (tapX > rect.width * 0.55) safeFlipNext();
          else if (tapX < rect.width * 0.45) safeFlipPrev();
        }
      }
    }, { passive: true });

    bookEl.addEventListener('click', (e) => {
      if (Date.now() - lastTouchTime < 500) return;
      if (e.target.closest('button, a, .clean-photo-frame, .chapter-item-btn, input, select')) return;

      if (pageFlip.getCurrentPageIndex() === 0) {
        safeFlipTo(1);
        return;
      }

      const rect = bookEl.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      if (clickX > rect.width * 0.55) safeFlipNext();
      else if (clickX < rect.width * 0.45) safeFlipPrev();
    });

    const syncPhysicalChassis = (pageIndex) => {
      if (!bookChassisEl || !bookEl) return;
      const bx = bookEl.offsetLeft;
      const by = bookEl.offsetTop;
      const bw = bookEl.offsetWidth;
      const bh = bookEl.offsetHeight;
      if (!bw || !bh) return;

      const isCoverFront = pageIndex === 0;
      const isCoverBack = pageIndex >= totalPages - 1;
      const progress = Math.max(0, Math.min(1, pageIndex / Math.max(1, totalPages - 1)));
      const rightW = isCoverBack ? 0 : Math.max(4, Math.round(11 - progress * 7));

      bookChassisEl.classList.toggle('is-cover-front', isCoverFront);
      bookChassisEl.classList.toggle('is-cover-back', isCoverBack);
      bookChassisEl.classList.toggle('is-open', !isCoverFront && !isCoverBack);
      bookChassisEl.style.setProperty('--stack-right-w', `${rightW}px`);

      if (stackRightEl) {
        stackRightEl.style.top = `${by + 5}px`;
        stackRightEl.style.height = `${Math.max(0, bh - 10)}px`;
        stackRightEl.style.left = `${(bx + bw).toFixed(1)}px`;
      }

      if (deskShadowEl) {
        deskShadowEl.style.left = `${(bx - 3).toFixed(1)}px`;
        deskShadowEl.style.top = `${(by + 10).toFixed(1)}px`;
        deskShadowEl.style.width = `${(bw + rightW + 7).toFixed(1)}px`;
        deskShadowEl.style.height = `${(bh - 4).toFixed(1)}px`;
      }

      if (silkRibbonEl) {
        silkRibbonEl.style.left = `${(bx + bw * 0.14).toFixed(1)}px`;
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

    const chaptersModal = new ChaptersModal((targetPage) => safeFlipTo(targetPage));
    const prevBtn = document.getElementById('btn-prev-page');
    const nextBtn = document.getElementById('btn-next-page');
    const pageIndicator = document.getElementById('page-indicator');
    const toggleMusicBtn = document.getElementById('btn-toggle-music');
    const openTocBtn = document.getElementById('btn-open-toc');
    const fullscreenBtn = document.getElementById('btn-toggle-fullscreen');
    const bookStageEl = document.querySelector('.book-stage');

    const updateNav = (pageIndex) => {
      const isOpen = pageIndex > 0 && pageIndex < totalPages - 1;
      if (bookStageEl) bookStageEl.classList.toggle('is-open', isOpen);
      requestAnimationFrame(() => syncPhysicalChassis(pageIndex));

      if (pageIndicator) {
        if (pageIndex === 0) pageIndicator.textContent = "Portada";
        else if (pageIndex >= totalPages - 1) pageIndicator.textContent = "Contratapa";
        else pageIndicator.textContent = `Pág. ${pageIndex} de ${totalPages - 2}`;
      }
      if (prevBtn) prevBtn.disabled = pageIndex === 0;
      if (nextBtn) nextBtn.disabled = pageIndex >= totalPages - 1;
    };

    updateNav(0);

    let lastPageIndex = 0;

    pageFlip.on('flip', (e) => {
      const pageIndex = e.data;
      const direction = pageIndex >= lastPageIndex ? 1 : -1;
      lastPageIndex = pageIndex;
      isFlipping = false;
      flipLockUntil = Date.now() + 150;
      updateNav(pageIndex);

      if (silkRibbonEl) {
        silkRibbonEl.classList.remove('is-swaying-next', 'is-swaying-prev');
        void silkRibbonEl.offsetWidth;
        silkRibbonEl.classList.add(direction >= 0 ? 'is-swaying-next' : 'is-swaying-prev');
      }

      if (pageIndex === 5) {
        confetti({
          particleCount: 25,
          spread: 60,
          origin: { y: 0.6 },
          colors: ['#e07a5f', '#d67d8d', '#ffffff', '#f2cc8f']
        });
      }
    });

    const startBtn = document.getElementById('btn-start-book');
    if (startBtn) {
      startBtn.addEventListener('click', (e) => {
        e.preventDefault();
        safeFlipTo(1);
      });
    }

    if (prevBtn) prevBtn.addEventListener('click', () => safeFlipPrev());
    if (nextBtn) nextBtn.addEventListener('click', () => safeFlipNext());
    if (openTocBtn) openTocBtn.addEventListener('click', () => chaptersModal.open());
    if (pageIndicator) pageIndicator.addEventListener('click', () => chaptersModal.open());

    document.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') safeFlipNext();
      if (e.key === 'ArrowLeft') safeFlipPrev();
    });

    // Lightbox en fotos y láminas de alta resolución
    document.querySelectorAll('[data-full-img]').forEach(frame => {
      frame.addEventListener('click', (e) => {
        e.stopPropagation();
        const src = frame.getAttribute('data-full-img');
        const cap = frame.getAttribute('data-caption') || '';
        if (src) lightbox.open(src, cap);
      });
    });

    if (toggleMusicBtn) {
      toggleMusicBtn.addEventListener('click', () => {
        audioController.toggleMusic();
      });
    }

    if (fullscreenBtn) {
      fullscreenBtn.addEventListener('click', () => {
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch(() => {});
        } else {
          if (document.exitFullscreen) document.exitFullscreen();
        }
      });
    }
  }
});
