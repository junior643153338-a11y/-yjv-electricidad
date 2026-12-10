import { createWorker } from 'tesseract.js';
import workerPath from 'tesseract.js/dist/worker.min.js?url';
import wasmJs from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url';

export async function readInvoice(file, progress) {
  const worker = await createWorker('spa', 1, {
    workerPath,
    corePath: wasmJs,
    // Models are downloaded; invoice bytes are processed in the browser worker.
    langPath: 'https://cdn.jsdelivr.net/npm/@tesseract.js-data/spa@1.0.0/4.0.0_best_int',
    logger: progress,
    workerBlobURL: false
  });
  try {
    return (await worker.recognize(file)).data.text;
  } finally {
    await worker.terminate();
  }
}
