/**
 * src/lib/extractText.ts
 *
 * Client-side text extraction helpers:
 *   1. extractTextFromPdf(file)   — uses pdfjs-dist
 *   2. extractTextFromImage(file, onProgress) — uses tesseract.js (eng + nep)
 *
 * Both libraries are dynamically imported so they never run on the server.
 */

export interface OcrProgress {
  status: string;
  /** 0 to 100 */
  percent: number;
}

/**
 * Extract plain text from a PDF file in the browser using pdfjs-dist.
 */
export async function extractTextFromPdf(file: File): Promise<string> {
  const pdfjsLib = await import("pdfjs-dist");

  // Point the worker to the static copy in /public so Next.js Terser
  // does not choke on ES module syntax in pdf.worker.min.mjs
  pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  const pageTexts: string[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const strings = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .filter(Boolean);

    if (strings.length > 0) {
      pageTexts.push(strings.join(" "));
    }
  }

  return pageTexts.join("\n\n").trim();
}

export interface OcrOptions {
  threshold?: boolean;
  psm?: "auto" | "single_block";
  lang?: "eng+nep" | "nep" | "eng";
}

/**
 * Clean common OCR artifacts: stray pipes/tildes, extra spaces, excess blank lines.
 */
export function cleanOcrText(raw: string): string {
  return raw
    .replace(/[|~`]/g, " ")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Preprocess a textbook photo in the browser before OCR:
 *   1. Resize proportionally to max 1600px wide
 *   2. Convert to grayscale
 *   3. Boost contrast gently (and optional binary threshold)
 */
export async function preprocessImageForOcr(
  file: File,
  options?: { threshold?: boolean }
): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not load image for preprocessing."));
      el.src = objectUrl;
    });

    const maxWidth = 1600;
    const scale = img.width > maxWidth ? maxWidth / img.width : 1;
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return objectUrl;
    }

    ctx.drawImage(img, 0, 0, width, height);
    const imageData = ctx.getImageData(0, 0, width, height);
    const d = imageData.data;

    // Grayscale + contrast boost (or binary threshold)
    const contrast = 1.35;
    const useThreshold = Boolean(options?.threshold);
    for (let i = 0; i < d.length; i += 4) {
      const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      let val = Math.min(
        255,
        Math.max(0, Math.round((gray - 128) * contrast + 128))
      );
      if (useThreshold) {
        val = val >= 140 ? 255 : 0;
      }
      d[i] = val;
      d[i + 1] = val;
      d[i + 2] = val;
    }
    ctx.putImageData(imageData, 0, 0);
    return canvas.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export interface OcrResult {
  text: string;
  confidence: number;
}

/**
 * Preprocess + extract text and average confidence (0–100) from a photo
 * using tesseract.js with configurable language, PSM, and thresholding.
 */
export async function extractTextWithConfidence(
  file: File,
  onProgress?: (progress: OcrProgress) => void,
  options?: OcrOptions
): Promise<OcrResult> {
  const processedDataUrl = await preprocessImageForOcr(file, {
    threshold: options?.threshold,
  });
  const { createWorker, PSM } = await import("tesseract.js");

  const ocrLang = options?.lang ?? "eng+nep";
  const worker = await createWorker(ocrLang, 1, {
    logger: (message) => {
      if (!onProgress) return;
      const rawProgress =
        typeof message.progress === "number" ? message.progress : 0;
      const percent = Math.min(100, Math.max(0, Math.round(rawProgress * 100)));
      onProgress({
        status: message.status ?? "Working",
        percent,
      });
    },
  });

  try {
    if (options?.psm === "single_block") {
      await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_BLOCK });
    }
    const { data } = await worker.recognize(processedDataUrl);
    return {
      text: cleanOcrText(data.text ?? ""),
      confidence: typeof data.confidence === "number" ? Math.round(data.confidence) : 0,
    };
  } finally {
    await worker.terminate();
  }
}

/**
 * Extract text from a textbook photo in the browser using tesseract.js
 * with both English (`eng`) and Nepali (`nep`) language models.
 */
export async function extractTextFromImage(
  file: File,
  onProgress?: (progress: OcrProgress) => void
): Promise<string> {
  const res = await extractTextWithConfidence(file, onProgress);
  return res.text;
}
