import { createServer } from "node:http";
import { PDFDocument } from "pdf-lib";
import { chromium } from "playwright";

/*
 * The PDF service: `POST /pdf` with `{ "path": "/paper/<event>?pass=<pass>" }`
 * answers that page of Festio (`src/app/paper/`) as a print shop's PDF. It
 * opens Festio's own paper pages and nothing else, and keeps nothing. Who may
 * call it is Cloud Run's to check: only the app.
 */

/** The one site it opens, e.g. `https://festio.eu`. */
const ORIGIN = new URL(process.env.ORIGIN ?? "http://localhost:3000").origin;
const PORT = Number(process.env.PORT ?? 3200);
/** How long one PDF may take in all: less than the app waits (`WAIT_MS` in `src/lib/printer.ts`), with room for this service to start. */
const JOB_MS = Number(process.env.JOB_MS ?? 40_000);

const PAPER_PATH = /^\/paper\/[\w-]+\?pass=[\w.-]+$/;
const BODY_MAX = 2_000;
/** Saved this much larger, then cut to size: a page rounded a hair small would spill onto a second one. */
const SPARE_MM = 5;

const PT_PER_MM = 72 / 25.4;
const PX_PER_MM = 96 / 25.4;

const host = new URL(ORIGIN).hostname;
/* No other address even resolves. On localhost the dev server's own socket must open, or the page never starts. */
const ARGS = [
  `--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE ${host}`,
  ...(host === "localhost"
    ? [
        "--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests",
      ]
    : []),
];

let running;

/** The one Chrome, started when first needed, and again if it ever stops. */
async function browser() {
  const current = await running?.catch(() => undefined);
  if (current?.isConnected()) return current;
  running = chromium.launch({ args: ARGS });
  return running;
}

/** One paper page as a PDF, cut to size, its cut line marked (`TrimBox`). */
async function pdfOf(path) {
  const end = Date.now() + JOB_MS;
  const left = () => Math.max(1, end - Date.now());
  const context = await (
    await browser()
  ).newContext({ reducedMotion: "reduce", serviceWorkers: "block" });
  try {
    await context.route("**/*", (route) =>
      new URL(route.request().url()).origin === ORIGIN
        ? route.continue()
        : route.abort(),
    );
    const page = await context.newPage();
    /* A photo or font that failed on the way would be missing from the card without a word. One that is gone (404) is missing online too. */
    let lost = null;
    page.on("response", (response) => {
      if (response.status() >= 500) lost = `${response.status()}`;
    });
    page.on("requestfailed", (request) => {
      const ours = new URL(request.url()).origin === ORIGIN;
      const needed = ["image", "font"].includes(request.resourceType());
      const reason = request.failure()?.errorText;
      if (ours && needed && reason !== "net::ERR_ABORTED") lost = reason;
    });
    /* As on screen: the preview is what the file must match. */
    await page.emulateMedia({ media: "screen" });
    const answer = await page.goto(ORIGIN + path, { timeout: left() });
    if (answer?.status() !== 200) {
      throw new Error(`The page answered ${answer?.status()}`);
    }
    const root = page.locator("html[data-paper-ready='true']");
    await root.waitFor({ state: "attached", timeout: left() });
    const paper = await page
      .locator("[data-paper]")
      .getAttribute("data-paper", { timeout: left() });
    if (lost) throw new Error(`Part of the page is missing: ${lost}`);
    const [width, height, pages, bleed] = paper.split("x").map(Number);
    /* The dev server's own badge. */
    await page.addStyleTag({ content: "nextjs-portal { display: none }" });
    await page.setViewportSize({
      width: Math.ceil(width * PX_PER_MM),
      height: Math.ceil(height * PX_PER_MM),
    });
    const bytes = await page.pdf({
      width: `${width + SPARE_MM}mm`,
      height: `${height + SPARE_MM}mm`,
      printBackground: true,
    });
    return await cut(bytes, { width, height, pages, bleed });
  } finally {
    await context.close();
  }
}

/** Cuts the spare off each page and marks where the shop cuts. */
async function cut(bytes, { width, height, pages, bleed }) {
  const pdf = await PDFDocument.load(bytes);
  if (pdf.getPageCount() !== pages) {
    throw new Error(`${pdf.getPageCount()} pages, not ${pages}`);
  }
  const [w, h, edge] = [width, height, bleed].map((mm) => mm * PT_PER_MM);
  for (const page of pdf.getPages()) {
    /* A PDF counts from the foot; the paper is at the top. */
    page.translateContent(0, h - page.getHeight());
    page.setMediaBox(0, 0, w, h);
    page.setCropBox(0, 0, w, h);
    page.setBleedBox(0, 0, w, h);
    page.setTrimBox(edge, edge, w - 2 * edge, h - 2 * edge);
  }
  return Buffer.from(await pdf.save());
}

/** The path asked for, or null for anything but a paper page with a pass. */
async function pathAsked(request) {
  let body = "";
  for await (const chunk of request) {
    body += chunk;
    if (body.length > BODY_MAX) return null;
  }
  try {
    const path = JSON.parse(body)?.path;
    return typeof path === "string" && PAPER_PATH.test(path) ? path : null;
  } catch {
    return null;
  }
}

const server = createServer(async (request, response) => {
  if (request.method !== "POST" || request.url !== "/pdf") {
    response.writeHead(404).end();
    return;
  }
  const path = await pathAsked(request).catch(() => null);
  if (!path) {
    response.writeHead(400).end();
    return;
  }
  try {
    const pdf = await pdfOf(path);
    response.writeHead(200, { "Content-Type": "application/pdf" }).end(pdf);
  } catch (error) {
    /* Never the path: its pass is in it. */
    const reason = error instanceof Error ? error.message : String(error);
    console.error("No PDF:", reason.replace(/pass=[\w.-]+/g, "pass=…"));
    response.writeHead(502).end();
  }
});

server.listen(PORT, () => console.log(`Printer ready on ${PORT}`));

process.on("SIGTERM", async () => {
  server.close();
  await (await running?.catch(() => undefined))?.close();
  process.exit(0);
});
