import writeExcelFile from "write-excel-file/node";

/** Text, a number, a wall-clock `YYYY-MM-DDTHH:MM`, or nothing. */
export type Cell = string | number | { date: string } | null;

export interface Sheet {
  name: string;
  /** Each column's width, in characters. */
  widths: number[];
  /** The rows drawn bold, by index. */
  bold: number[];
  /** The first row stays in view. */
  sticky: boolean;
  rows: Cell[][];
}

/** A cell as the library takes it. Text is always text, never a formula; the library drops the characters a file can't hold. */
function toCell(cell: Cell | undefined, bold: boolean) {
  if (cell === null || cell === undefined) return null;
  if (typeof cell === "number") return { value: cell, type: Number };
  if (typeof cell === "object") {
    return {
      /* Excel has no time zones: it shows the UTC reading as it is. */
      value: new Date(`${cell.date}Z`),
      type: Date,
      format: "yyyy-mm-dd hh:mm",
    };
  }
  return {
    value: cell,
    type: String,
    ...(bold && { fontWeight: "bold" as const }),
  };
}

/** The sheets as an Excel file. */
export function toXlsx(sheets: Sheet[]): Promise<Buffer> {
  return writeExcelFile(
    sheets.map(({ name, widths, bold, sticky, rows }) => ({
      sheet: name,
      columns: widths.map((width) => ({ width })),
      stickyRowsCount: sticky ? 1 : undefined,
      data: rows.map((row, at) =>
        row.map((cell) => toCell(cell, bold.includes(at))),
      ),
    })),
  ).toBuffer();
}
