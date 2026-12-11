const preview = document.querySelector('#readerMaterialPreview');
const materials = document.querySelector('.reader-materials');

if (preview && materials && typeof preview.showModal === 'function') {
  const title = preview.querySelector('#readerMaterialTitle');
  const externalLink = preview.querySelector('.reader-material-external');
  const frameHost = preview.querySelector('.reader-material-frame');
  const status = preview.querySelector('.reader-material-status');
  const controls = preview.querySelector('.reader-pdf-controls');
  const pageLabel = controls.querySelector('.reader-pdf-page');
  const previous = controls.querySelector('.reader-pdf-prev');
  const next = controls.querySelector('.reader-pdf-next');
  const pdfBase = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/';
  let active = null;

  function setStatus(message) {
    status.textContent = message;
    status.hidden = !message;
  }

  async function showPDFPage(session, pageNumber) {
    previous.disabled = true;
    next.disabled = true;
    setStatus(status.dataset.loading);
    try {
      const page = await session.document.getPage(pageNumber);
      if (active !== session) return;
      const naturalWidth = page.getViewport({ scale: 1 }).width;
      const cssWidth = Math.min(frameHost.clientWidth, 960);
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      const viewport = page.getViewport({ scale: cssWidth * pixelRatio / naturalWidth });
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      canvas.style.width = `${cssWidth}px`;
      canvas.setAttribute('aria-label', `${pageNumber} / ${session.document.numPages}`);
      await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
      if (active !== session) return;
      frameHost.replaceChildren(canvas);
      frameHost.scrollTop = 0;
      session.page = pageNumber;
      pageLabel.textContent = `${pageNumber} / ${session.document.numPages}`;
      previous.disabled = pageNumber === 1;
      next.disabled = pageNumber === session.document.numPages;
      controls.hidden = false;
      setStatus('');
    } catch {
      if (active === session) setStatus(status.dataset.error);
    }
  }

  async function openPDF(url, session) {
    setStatus(status.dataset.loading);
    try {
      const pdf = await import('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs');
      if (active !== session) return;
      pdf.GlobalWorkerOptions.workerSrc = `${pdfBase}pdf.worker.min.mjs`;
      session.loading = pdf.getDocument({ url, isEvalSupported: false });
      session.document = await session.loading.promise;
      if (active === session) await showPDFPage(session, 1);
    } catch {
      if (active === session) setStatus(status.dataset.error);
    }
  }

  previous.addEventListener('click', () => showPDFPage(active, active.page - 1));
  next.addEventListener('click', () => showPDFPage(active, active.page + 1));

  materials.addEventListener('click', (event) => {
    const link = event.target.closest('a[data-preview]');
    if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

    event.preventDefault();
    const video = link.hasAttribute('data-preview-video');
    const lessonTitle = link.closest('details').querySelector(':scope > summary').textContent;
    const resourceType = link.querySelector('.reader-material-label').textContent;
    title.textContent = video ? link.lastElementChild.textContent : `${lessonTitle} · ${resourceType}`;
    externalLink.href = link.href;
    preview.showModal();
    if (video) {
      const frame = document.createElement('iframe');
      frame.src = link.dataset.preview;
      frame.title = title.textContent;
      frame.allow = 'encrypted-media; fullscreen; picture-in-picture';
      frame.allowFullscreen = true;
      frameHost.replaceChildren(frame);
    } else {
      active = {};
      void openPDF(link.dataset.preview, active);
    }
  });

  preview.addEventListener('close', () => {
    const loading = active?.loading;
    active = null;
    if (loading) void loading.destroy().catch(() => {});
    frameHost.replaceChildren();
    controls.hidden = true;
    setStatus('');
  });
}
