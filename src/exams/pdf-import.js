import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/build/pdf.mjs';
import { invoke } from '@tauri-apps/api/core';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { splitExerciseCaptures } from './pdf-text.js';

GlobalWorkerOptions.workerSrc = workerUrl;

function pdfOptions(bytes) {
  return { data: bytes.slice(), useSystemFonts: true, wasmUrl: new URL('pdf-wasm/', document.baseURI).href };
}

async function recognizePage(page) {
  const base = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({ scale: Math.min(2, 4000 / Math.max(base.width, base.height)) });
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('No se pudo preparar la imagen para OCR.');
  const lines = await invoke('recognize_exam_page', { image: Array.from(new Uint8Array(await blob.arrayBuffer())) });
  return { lines, height: canvas.height };
}

export async function inspectPdf(file, onProgress) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  const task = getDocument(pdfOptions(bytes));
  try {
    const pdf = await task.promise;
    const pages = [];
    const warnings = [];
    for (let number = 1; number <= pdf.numPages; number++) {
      onProgress(number, pdf.numPages, true);
      const page = await pdf.getPage(number);
      try {
        pages.push(await recognizePage(page));
      } catch (error) {
        console.error(`No se pudo reconocer la página ${number}:`, error);
        warnings.push(`Página ${number}: ${String(error)}`);
        pages.push({ lines: [], height: 1 });
      }
      page.cleanup();
    }
    return {
      bytes, hash, pageCount: pdf.numPages, exercises: splitExerciseCaptures(pages),
      needsOcr: warnings.length > 0, usedOcr: true, warnings,
    };
  } finally {
    await task.destroy();
  }
}

export async function drawPdfPage(bytes, number, canvas) {
  const task = getDocument(pdfOptions(bytes));
  try {
    const pdf = await task.promise;
    const page = await pdf.getPage(number);
    const viewport = page.getViewport({ scale: 1.25 });
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
    page.cleanup();
  } finally {
    await task.destroy();
  }
}

export async function drawPdfCapture(bytes, number, capture, canvas) {
  const pageCanvas = document.createElement('canvas');
  await drawPdfPage(bytes, number, pageCanvas);
  const top = Math.floor(capture.top * pageCanvas.height);
  const bottom = Math.min(pageCanvas.height, Math.ceil(capture.bottom * pageCanvas.height));
  if (top < 0 || bottom <= top) throw new Error('El recorte guardado no es válido.');
  canvas.width = pageCanvas.width;
  canvas.height = bottom - top;
  canvas.getContext('2d').drawImage(pageCanvas, 0, top, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
}
