/**
 * AlejaManuscriptViewer.js
 * Mesa de luz museográfica limpia para examinar la cartica original ilustrada:
 * - Dos modos claros: "Vista Completa" y "Lupa Óptica 2.6×" (sin pistas ni marcadores).
 * - Lupa óptica circular en oro rosa que sigue suavemente el cursor o el tacto.
 * - Cierre por botón, clic fuera o tecla Escape.
 */

export class AlejaManuscriptViewer {
  constructor(letterConfig = null) {
    this.letter = letterConfig;
    this.mode = 'clean'; // 'clean' | 'loupe'
    if (this.letter) {
      this.createDom();
    }
  }

  createDom() {
    this.overlay = document.createElement('div');
    this.overlay.className = 'codex-explorer-overlay';
    this.overlay.innerHTML = `
      <div class="codex-explorer-shell" role="dialog" aria-modal="true" aria-label="Mesa de luz de carta ilustrada">
        <header class="codex-topbar">
          <div class="codex-topbar-title">
            <span class="codex-kicker" id="aleja-codex-kicker"></span>
            <h3 id="aleja-codex-title"></h3>
          </div>

          <div class="codex-mode-tabs" role="tablist">
            <button type="button" class="codex-mode-btn is-active" data-mode="clean">
              <span id="aleja-tab-clean">Vista Completa</span>
            </button>
            <button type="button" class="codex-mode-btn" data-mode="loupe">
              <span id="aleja-tab-loupe">Lupa Óptica 2.6×</span>
            </button>
          </div>

          <div class="codex-topbar-actions">
            <button type="button" class="codex-close-btn" id="aleja-codex-close" title="Cerrar mesa de luz">&times;</button>
          </div>
        </header>

        <div class="codex-workspace is-basic-aleja">
          <div class="codex-stage-viewport" id="aleja-codex-viewport">
            <div class="codex-canvas-wrap" id="aleja-codex-canvas-wrap">
              <img class="codex-manuscript-img" id="aleja-codex-img" src="" alt="Carta ilustrada" draggable="false" />
            </div>

            <div class="codex-optical-loupe aleja-loupe" id="aleja-codex-loupe" hidden></div>
          </div>

          <footer class="aleja-codex-caption-bar" id="aleja-codex-caption"></footer>
        </div>
      </div>
    `;

    document.body.appendChild(this.overlay);

    this.kickerEl = this.overlay.querySelector('#aleja-codex-kicker');
    this.titleEl = this.overlay.querySelector('#aleja-codex-title');
    this.tabCleanEl = this.overlay.querySelector('#aleja-tab-clean');
    this.tabLoupeEl = this.overlay.querySelector('#aleja-tab-loupe');
    this.viewportEl = this.overlay.querySelector('#aleja-codex-viewport');
    this.imgEl = this.overlay.querySelector('#aleja-codex-img');
    this.loupeEl = this.overlay.querySelector('#aleja-codex-loupe');
    this.captionEl = this.overlay.querySelector('#aleja-codex-caption');

    this.bindEvents();
  }

  bindEvents() {
    this.overlay.querySelector('#aleja-codex-close').addEventListener('click', () => this.close());
    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) this.close();
    });

    document.addEventListener('keydown', (e) => {
      if (!this.overlay.classList.contains('active')) return;
      if (e.key === 'Escape') this.close();
    });

    this.overlay.querySelectorAll('.codex-mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.setMode(btn.getAttribute('data-mode'));
      });
    });

    const moveLoupe = (clientX, clientY) => {
      if (this.mode !== 'loupe' || !this.letter) return;
      const rect = this.imgEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const relX = clientX - rect.left;
      const relY = clientY - rect.top;

      if (relX < 0 || relY < 0 || relX > rect.width || relY > rect.height) {
        this.loupeEl.hidden = true;
        return;
      }

      this.loupeEl.hidden = false;
      const vpRect = this.viewportEl.getBoundingClientRect();
      const loupeSize = 216;
      const zoom = 2.6;

      this.loupeEl.style.left = `${clientX - vpRect.left - loupeSize / 2}px`;
      this.loupeEl.style.top = `${clientY - vpRect.top - loupeSize / 2}px`;
      this.loupeEl.style.backgroundImage = `url("${this.letter.image}")`;
      this.loupeEl.style.backgroundSize = `${rect.width * zoom}px ${rect.height * zoom}px`;

      const bgX = -(relX * zoom - loupeSize / 2);
      const bgY = -(relY * zoom - loupeSize / 2);
      this.loupeEl.style.backgroundPosition = `${bgX}px ${bgY}px`;
    };

    this.viewportEl.addEventListener('pointermove', (e) => {
      if (this.mode === 'loupe') moveLoupe(e.clientX, e.clientY);
    });
    this.viewportEl.addEventListener('pointerleave', () => {
      this.loupeEl.hidden = true;
    });
    this.viewportEl.addEventListener('touchmove', (e) => {
      if (this.mode === 'loupe' && e.touches && e.touches.length === 1) {
        e.preventDefault();
        moveLoupe(e.touches[0].clientX, e.touches[0].clientY);
      }
    }, { passive: false });
  }

  open(initialMode = 'clean') {
    if (!this.letter || !this.overlay) return;
    this.kickerEl.textContent = this.letter.kicker || '';
    this.titleEl.textContent = this.letter.title || '';
    this.imgEl.src = this.letter.image;
    this.imgEl.alt = this.letter.caption || this.letter.title || '';
    if (this.tabCleanEl && this.letter.cleanTabLabel) {
      this.tabCleanEl.textContent = this.letter.cleanTabLabel;
    }
    if (this.tabLoupeEl && this.letter.loupeTabLabel) {
      this.tabLoupeEl.textContent = this.letter.loupeTabLabel;
    }

    this.overlay.classList.add('active');
    this.setMode(initialMode === 'loupe' ? 'loupe' : 'clean');
  }

  close() {
    if (!this.overlay) return;
    this.overlay.classList.remove('active');
    this.loupeEl.hidden = true;
  }

  setMode(mode) {
    this.mode = mode === 'loupe' ? 'loupe' : 'clean';
    this.overlay.setAttribute('data-explorer-mode', this.mode);
    this.overlay.querySelectorAll('.codex-mode-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-mode') === this.mode);
    });
    if (this.mode !== 'loupe') {
      this.loupeEl.hidden = true;
    }
    if (this.captionEl) {
      this.captionEl.textContent = this.mode === 'loupe'
        ? (this.letter.loupeHint || this.letter.caption || '')
        : (this.letter.caption || '');
    }
  }
}
