/**
 * BookRenderer.js
 * Motor editorial de Libro Aleja:
 * arquitectura de doble página con papel algodón francés, acuarelas gouache integradas sin recuadros
 * opacos, tipografía manuscrita en tinta natural y ajuste armónico alrededor de cada ramo botánico.
 */

import { bookMetadata, manuscriptLetter, chapters, bookPages } from '../chapters/chaptersData.js';

export class BookRenderer {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
  }

  render() {
    if (!this.container) return;
    this.container.innerHTML = '';

    this.container.appendChild(this.createFrontCover());

    bookPages.forEach((pageData) => {
      this.container.appendChild(this.createPageElement(pageData));
    });

    this.container.appendChild(this.createBackCover());
  }

  createFrontCover() {
    const div = document.createElement('div');
    div.className = 'page page-cover page-cover-front theme-aleja-cover';
    div.setAttribute('data-density', 'hard');
    div.innerHTML = `
      <div class="cover-antique-bg aleja-cover-bg"></div>
      <div class="linen-sheen-layer"></div>

      <div class="cover-medallion-content">
        <span class="cover-edition-kicker">${bookMetadata.editionLabel}</span>

        <div class="cover-oval-medallion-slot">
          <div class="cover-heart-emblem" aria-hidden="true">
            <svg viewBox="0 0 64 26" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M4 14 H19 L23 7 L27 20 L32 4 L37 18 L41 14 H60" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" opacity="0.88"/>
            </svg>
          </div>
          <h1 class="cover-gold-title aleja-title">${bookMetadata.title}</h1>
          <div class="cover-gold-divider aleja-divider"></div>
          <p class="cover-gold-subtitle">${bookMetadata.subtitle}</p>
        </div>

        <div class="cover-lower-action-slot">
          <div class="cover-monogram-seal">
            <span class="monogram-letters">${bookMetadata.monogram}</span>
            <span class="monogram-years">${bookMetadata.coverYears}</span>
          </div>

          <button class="btn-open-book cover-open-btn" id="btn-start-book" type="button">
            <span>${bookMetadata.coverOpenLabel}</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="5" y1="12" x2="19" y2="12"></line>
              <polyline points="12 5 19 12 12 19"></polyline>
            </svg>
          </button>
        </div>
      </div>
    `;
    return div;
  }

  createBackCover() {
    const div = document.createElement('div');
    div.className = 'page page-cover page-cover-back theme-aleja-cover';
    div.setAttribute('data-density', 'hard');
    div.innerHTML = `
      <div class="cover-antique-bg aleja-cover-bg back"></div>
      <div class="linen-sheen-layer"></div>

      <div class="cover-medallion-content back">
        <span class="colophon-route">${bookMetadata.colophonPlace}</span>

        <div class="cover-oval-medallion-slot is-back">
          <p class="colophon-dedication">«${bookMetadata.dedication}»</p>
          <div class="cover-gold-divider aleja-divider is-short"></div>
          <span class="monogram-letters">${bookMetadata.monogram}</span>
        </div>

        <p class="colophon-credits">${bookMetadata.colophonNote}</p>
      </div>
    `;
    return div;
  }

  createPageElement(data) {
    const page = document.createElement('div');
    const sideClass = data.side === 'verso' ? 'page-verso' : 'page-recto';
    const parchmentClass = `parchment-${data.parchmentVariant || 'a'}`;
    const layoutClass = `layout-${data.gouacheLayout || 'tr_bl'}`;
    page.className = `page page-cotton page-parchment ${sideClass} ${parchmentClass} ${layoutClass} page-num-${data.pageNumber} tpl-${data.type}`;
    page.setAttribute('data-page-num', data.pageNumber);

    let bodyHtml = '';
    switch (data.type) {
      case 'ex_libris':
        bodyHtml = this.renderExLibris(data);
        break;
      case 'table_of_contents':
        bodyHtml = this.renderTableOfContents(data);
        break;
      case 'reserved_plate':
        bodyHtml = this.renderReservedPlate(data);
        break;
      case 'manuscript_letter_plate':
        bodyHtml = this.renderManuscriptLetterPlate(data);
        break;
      case 'poetic_chapter_plate':
        bodyHtml = this.renderPoeticChapterPlate(data);
        break;
      case 'chapter_prose':
        bodyHtml = this.renderChapterProse(data);
        break;
      default:
        bodyHtml = `<div class="editorial-sheet"></div>`;
    }

    const folioStr = String(data.pageNumber).padStart(2, '0');
    const gouacheHtml = data.gouacheArt
      ? `<img src="${data.gouacheArt}" alt="" class="aleja-painted-scene" loading="eager" />`
      : '';

    page.innerHTML = `
      <div class="cotton-paper-grain" aria-hidden="true"></div>
      <div class="aleja-gouache-stage" aria-hidden="true">${gouacheHtml}</div>
      <div class="spine-gutter-shadow" aria-hidden="true"></div>
      <div class="editorial-sheet">
        ${bodyHtml}
        <footer class="sheet-folio-bar">
          <span class="folio-number">${folioStr}</span>
        </footer>
      </div>
    `;

    return page;
  }

  renderExLibris(data) {
    return `
      <div class="ex-libris-layout">
        <span class="editorial-kicker">${data.kicker}</span>

        <div class="ex-libris-pulse-ornament" aria-hidden="true">
          <svg viewBox="0 0 120 26" fill="none">
            <path d="M6 14 H36 L43 7 L49 20 L55 5 L61 18 L66 14 H114" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" opacity="0.72"/>
          </svg>
        </div>

        <div class="ex-libris-monogram-line">
          <span class="seal-top">${data.stampTop}</span>
          <strong class="seal-monogram">${bookMetadata.monogram}</strong>
          <span class="seal-bottom">${data.stampBottom}</span>
        </div>

        <figure class="ex-libris-quote-figure">
          <blockquote class="ex-libris-epigraph">
            ${data.quote}
          </blockquote>
          ${data.quoteAuthor ? `
            <figcaption class="ex-libris-citation">
              <cite class="ex-libris-author">— ${data.quoteAuthor}</cite>
              ${data.quoteMeta ? `<span class="ex-libris-award">${data.quoteMeta}</span>` : ''}
            </figcaption>
          ` : ''}
        </figure>
      </div>
    `;
  }

  renderTableOfContents(data) {
    const listHtml = chapters.map((ch) => {
      const pageStr = String(ch.targetPage).padStart(2, '0');
      return `
        <button class="toc-editorial-item chapter-item-btn" type="button" data-target-page="${ch.targetPage}">
          <span class="toc-ch-roman">${ch.numberRoman}</span>
          <span class="toc-ch-body">
            <span class="toc-ch-name">${ch.title}</span>
            <span class="toc-ch-sub">${ch.description}</span>
          </span>
          <span class="toc-ch-rule"></span>
          <span class="toc-ch-folio">${ch.isUpcoming ? `${data.upcomingBadge || 'Pronto'} · ${pageStr}` : pageStr}</span>
        </button>
      `;
    }).join('');

    return `
      <div class="toc-kinfolk-layout">
        <header class="toc-header-block">
          <span class="editorial-kicker">${data.kicker}</span>
          <h2 class="toc-display-title">${data.title}</h2>
          <p class="toc-display-subtitle">${data.subtitle}</p>
        </header>

        <nav class="toc-items-stack" aria-label="Índice de capítulos">
          ${listHtml}
        </nav>
      </div>
    `;
  }

  renderReservedPlate(data) {
    return `
      <div class="plate-layout plate-reserved">
        <header class="plate-top-meta">
          <span class="plate-ch-tag">${data.chapterRoman}</span>
          <span class="plate-archive-id">${data.archiveCode}</span>
        </header>

        <div class="plate-stage">
          <div class="reserved-deboss-mount">
            <div class="reserved-empty-well">
              <span class="archival-corner ac-tl is-empty"></span>
              <span class="archival-corner ac-tr is-empty"></span>
              <span class="archival-corner ac-bl is-empty"></span>
              <span class="archival-corner ac-br is-empty"></span>

              <div class="reserved-center-emblem" aria-hidden="true">
                <svg viewBox="0 0 56 56" fill="none">
                  <rect x="8" y="14" width="40" height="28" rx="3" stroke="currentColor" stroke-width="1.15" stroke-dasharray="3 3"/>
                  <path d="M10 16 L28 30 L46 16" stroke="currentColor" stroke-width="1"/>
                </svg>
                <span class="reserved-plus-hint">${data.reservedTitle}</span>
              </div>
            </div>

            <p class="reserved-official-caption">«${data.reservedCaption}»</p>
          </div>

          <div class="cinema-ticket-stub" aria-hidden="true">
            <div class="ticket-perforation left"></div>
            <div class="ticket-inner">
              <span class="ticket-kicker">${data.ticketTop}</span>
              <span class="ticket-main">${data.ticketBottom}</span>
            </div>
            <div class="ticket-perforation right"></div>
          </div>
        </div>
      </div>
    `;
  }

  renderManuscriptLetterPlate(data) {
    const imgSrc = manuscriptLetter?.image || '';
    const caption = manuscriptLetter?.caption || '';

    return `
      <div class="plate-layout plate-manuscript-aleja">
        <header class="plate-top-meta is-right-biased">
          <span class="plate-ch-tag">${data.chapterRoman}</span>
          <span class="plate-archive-id">${data.archiveCode}</span>
        </header>

        <div class="codex-miniature-stage aleja-letter-stage">
          <div class="codex-parchment-mount clean-photo-frame" data-open-manuscript="clean" title="${data.zoomHint}">
            <div class="codex-miniature-viewport">
              <img src="${imgSrc}" alt="${caption}" class="codex-miniature-img" loading="eager" />
              <div class="photo-emulsion-sheen"></div>
              <span class="photo-magnify-pill" aria-hidden="true">${data.zoomHint}</span>
            </div>
            <div class="codex-mount-caption-bar">
              <span class="codex-date-label">${data.dateLabel}</span>
            </div>
          </div>

          <div class="codex-ink-actions aleja-ink-actions">
            <button type="button" class="ink-action-link is-primary" data-open-manuscript="clean">
              <span>✦ ${data.ctaPrimary}</span>
            </button>
            <span class="ink-action-sep" aria-hidden="true">·</span>
            <button type="button" class="ink-action-link" data-open-manuscript="loupe">
              <span>${data.ctaLoupe}</span>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  renderPoeticChapterPlate(data) {
    return `
      <div class="plate-layout plate-poetic-verso">
        <header class="plate-top-meta">
          <span class="plate-ch-tag">${data.chapterRoman}</span>
          <span class="plate-archive-id">${data.archiveCode}</span>
        </header>

        <div class="poetic-verso-center">
          <div class="poetic-emblem-rule" aria-hidden="true">✦</div>
          <h2 class="poetic-verso-title">${data.plateTitle}</h2>
          <p class="poetic-verso-subtitle">${data.plateSubtitle}</p>
          <div class="aleja-ink-divider" aria-hidden="true">
            <svg viewBox="0 0 110 12" fill="none" preserveAspectRatio="none">
              <path d="M2 7.5 Q24 3.8, 48 6.4 T94 5.2 Q103 4.8, 108 6" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" opacity="0.65"/>
            </svg>
          </div>
          <blockquote class="poetic-verso-quote">${data.plateQuote}</blockquote>
          <span class="poetic-verso-stamp">${data.plateStamp}</span>
        </div>
      </div>
    `;
  }

  renderChapterProse(data) {
    const paragraphsHtml = data.paragraphs.map((text, idx) => {
      const cls = idx === 0
        ? 'prose-paragraph has-dropcap'
        : `prose-paragraph${idx === 1 ? ' is-second-para' : ''}`;
      return `<p class="${cls}">${text}</p>`;
    }).join('');

    const compactClass = data.isCompactProse ? 'is-compact-prose' : '';

    return `
      <article class="prose-editorial-layout ${compactClass}">
        <header class="prose-running-head">
          <span>${data.runningHead}</span>
        </header>

        <div class="prose-flow-wrap">
          <div class="aleja-corner-wrap" aria-hidden="true"></div>

          <div class="prose-title-group">
            <span class="prose-chapter-label">${data.roman}</span>
            <h2 class="prose-chapter-heading">${data.title}</h2>
            ${data.subtitle ? `<p class="prose-chapter-song-sub">${data.subtitle}</p>` : ''}
            <div class="aleja-ink-divider" aria-hidden="true">
              <svg viewBox="0 0 110 12" fill="none" preserveAspectRatio="none">
                <path d="M2 7.5 Q24 3.8, 48 6.4 T94 5.2 Q103 4.8, 108 6" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" opacity="0.65"/>
                <path d="M12 9.2 Q36 7.8, 66 8.4" stroke="currentColor" stroke-width="0.65" stroke-linecap="round" opacity="0.32"/>
              </svg>
            </div>
          </div>

          ${paragraphsHtml}
        </div>

        <div class="prose-footer-vignette has-painted-scene">
          ${data.closingSign ? `<p class="prose-closing-signature">${data.closingSign}</p>` : ''}
        </div>
      </article>
    `;
  }
}
