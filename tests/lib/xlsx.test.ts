import { strFromU8, unzipSync } from "fflate";
import { expect, test } from "vitest";
import { type Cell, toXlsx } from "@/lib/xlsx";

/* The sheets written as a real Excel file, opened again as the zip of XML it is. */

async function written(rows: Cell[][], names = ["One"]) {
  const file = await toXlsx(
    names.map((name) => ({
      name,
      widths: [20],
      bold: [],
      sticky: false,
      rows,
    })),
  );
  const parts = unzipSync(new Uint8Array(file));
  return (path: string) => strFromU8(parts[path]);
}

test("every sheet is there, in order", async () => {
  const read = await written([["x"]], ["Summary", "Replies"]);
  const names = [
    ...read("xl/workbook.xml").matchAll(/<sheet [^>]*name="([^"]+)"/g),
  ];
  expect(names.map((match) => match[1])).toEqual(["Summary", "Replies"]);
});

test("a guest's words stay text, never a formula", async () => {
  const read = await written([["=1+1"]]);
  expect(read("xl/sharedStrings.xml")).toContain("<t>=1+1</t>");
  expect(read("xl/worksheets/sheet1.xml")).not.toContain("<f");
});

test("letters and signs of every language come through", async () => {
  const read = await written([["Ștefan & Őri 🎉"]]);
  expect(read("xl/sharedStrings.xml")).toContain("Ștefan &amp; Őri 🎉");
});

test("characters an Excel file can't hold are dropped, line breaks kept", async () => {
  const read = await written([["a\u0000b\u000Bc\uD800d\ne"]]);
  expect(read("xl/sharedStrings.xml")).toContain("abcd\ne");
});

test("a date is a real date, a number a number", async () => {
  const read = await written([[{ date: "2029-01-10T14:00" }, 3, null]]);
  const values = [
    ...read("xl/worksheets/sheet1.xml").matchAll(/<v>([^<]+)<\/v>/g),
  ].map((match) => Number(match[1]));
  expect(values).toHaveLength(2);
  expect(values[0]).toBeCloseTo(47128.583333, 5);
  expect(values[1]).toBe(3);
  /* Shown as a date: the cell has a style of its own, and the format is there. */
  expect(read("xl/worksheets/sheet1.xml")).toMatch(/<c r="A1"[^>]* s="[1-9]/);
  expect(read("xl/styles.xml")).toContain("yyyy-mm-dd hh:mm");
});

test("bold rows are bold, a sticky first row is frozen", async () => {
  const sheet = { name: "One", widths: [20], rows: [["Head"], ["x"]] };
  const read = async (bold: number[], sticky: boolean) => {
    const parts = unzipSync(
      new Uint8Array(await toXlsx([{ ...sheet, bold, sticky }])),
    );
    return {
      sheet: strFromU8(parts["xl/worksheets/sheet1.xml"]),
      styles: strFromU8(parts["xl/styles.xml"]),
    };
  };
  const plain = await read([], false);
  const styled = await read([0], true);
  expect(plain.styles).not.toContain("<b/>");
  expect(styled.styles).toContain("<b/>");
  /* The heading alone has a style of its own. */
  expect(styled.sheet).toMatch(/<c r="A1" s="\d+"/);
  expect(styled.sheet).not.toMatch(/<c r="A2" s=/);
  expect(plain.sheet).not.toContain('state="frozen"');
  expect(styled.sheet).toMatch(/<pane ySplit="1"[^>]*state="frozen"/);
});
