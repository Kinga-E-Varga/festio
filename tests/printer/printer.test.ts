import { spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { createServer, type Server } from "node:http";
import { PDFDocument } from "pdf-lib";
import { afterAll, beforeAll, expect, test } from "vitest";

/*
 * The PDF service (`printer/server.mjs`), with a small site of the test's own
 * in Festio's place.
 */

const SITE_PORT = 3298;
const PORT = 3299;
const ELSEWHERE_PORT = 3297;
const PT_PER_MM = 72 / 25.4;

let site: Server;
let printer: ChildProcess;
const visited: string[] = [];

const sheet =
  '<section style="width:111mm;height:154mm;break-after:page">x</section>';
const ready = (paper: string, sheets: number) =>
  `<html data-paper-ready="true"><body style="margin:0"><main data-paper="${paper}">${sheet.repeat(sheets)}</main></body></html>`;
/** A ready card with a picture at this address. */
const withImage = (src: string) =>
  ready("111x154x2x3", 2).replace("<main", `<img src="${src}"><main`);
const PAGES: Record<string, string> = {
  "/paper/card": ready("111x154x2x3", 2),
  "/paper/short": ready("111x154x2x3", 1),
  "/paper/broken-photo": withImage("/broken.jpg"),
  "/paper/gone-photo": withImage("/gone.jpg"),
  "/paper/elsewhere": withImage(`http://localhost:${ELSEWHERE_PORT}/x.jpg`),
  "/paper/slow":
    '<html><body><main data-paper="111x154x2x3"></main></body></html>',
};

beforeAll(async () => {
  site = createServer((request, response) => {
    const path = (request.url ?? "").split("?")[0];
    visited.push(path);
    if (path === "/broken.jpg") {
      response.writeHead(500).end();
      return;
    }
    const page = PAGES[path];
    response.writeHead(page ? 200 : 404, { "Content-Type": "text/html" });
    response.end(page);
  });
  site.listen(SITE_PORT);
  await once(site, "listening");
  printer = spawn("node", ["printer/server.mjs"], {
    env: {
      ...process.env,
      ORIGIN: `http://localhost:${SITE_PORT}`,
      PORT: String(PORT),
      JOB_MS: "4000",
    },
    stdio: ["ignore", "pipe", "inherit"],
  });
  await once(printer.stdout!, "data");
});

afterAll(async () => {
  const exited = once(printer, "exit");
  printer.kill("SIGTERM");
  await exited;
  site.close();
});

const ask = (path: unknown) =>
  fetch(`http://localhost:${PORT}/pdf`, {
    method: "POST",
    body: JSON.stringify({ path }),
  });

test("it opens paper pages with a pass and nothing else", async () => {
  visited.length = 0;
  const refused = [
    "https://example.com/",
    "//example.com/paper/x?pass=1",
    "/paper/../dashboard",
    "/paper/../dashboard?pass=1",
    "/paper/x",
    "/paper/x?pass=",
    "/paper/x?pass=1&next=/dashboard",
    "@example.com/paper/x?pass=1",
    7,
    undefined,
  ];
  for (const path of refused) {
    expect((await ask(path)).status, String(path)).toBe(400);
  }
  expect(visited).toEqual([]);
});

test("a card's PDF is its exact size, the cut line 3 mm in", async () => {
  const answer = await ask("/paper/card?pass=1.a");
  expect(answer.status).toBe(200);
  expect(answer.headers.get("content-type")).toBe("application/pdf");
  const pdf = await PDFDocument.load(await answer.arrayBuffer());
  expect(pdf.getPageCount()).toBe(2);
  for (const page of pdf.getPages()) {
    const { width, height } = page.getMediaBox();
    expect(width / PT_PER_MM).toBeCloseTo(111, 1);
    expect(height / PT_PER_MM).toBeCloseTo(154, 1);
    expect(page.getBleedBox()).toEqual(page.getMediaBox());
    const trim = page.getTrimBox();
    expect(trim.x / PT_PER_MM).toBeCloseTo(3, 1);
    expect(trim.y / PT_PER_MM).toBeCloseTo(3, 1);
    expect(trim.width / PT_PER_MM).toBeCloseTo(105, 1);
    expect(trim.height / PT_PER_MM).toBeCloseTo(148, 1);
  }
});

test("no PDF of a page that isn't ready, isn't there or lacks a side", async () => {
  for (const event of ["slow", "missing", "short"]) {
    expect((await ask(`/paper/${event}?pass=1.a`)).status, event).toBe(502);
  }
});

test("a photo that fails to load stops the PDF; one that is gone doesn't", async () => {
  expect((await ask("/paper/broken-photo?pass=1.a")).status).toBe(502);
  expect((await ask("/paper/gone-photo?pass=1.a")).status).toBe(200);
});

test("a paper page can load nothing from another site", async () => {
  let asked = 0;
  const elsewhere = createServer((_, response) => {
    asked += 1;
    response.end();
  });
  elsewhere.listen(ELSEWHERE_PORT);
  await once(elsewhere, "listening");
  expect((await ask("/paper/elsewhere?pass=1.a")).status).toBe(200);
  elsewhere.close();
  expect(asked).toBe(0);
});
