// Turns rows into a CSV spreadsheet file (opens in Excel / Google Sheets) and downloads it in the browser.

/** Tells Excel the file is UTF-8, so characters like "−" show correctly. */
const UTF8_MARKER = String.fromCodePoint(0xfeff)

/**
 * One cell, made safe for CSV: wrapped in quotes (so commas and new lines stay in one cell), and text that
 * starts with = + - @ gets a ' in front, so a spreadsheet never runs it as a formula.
 */
function csvCell(value: string | number) {
  let text = String(value)
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return `"${text.replaceAll('"', '""')}"`
}

export function toCsv(rows: (string | number)[][]) {
  return rows.map((row) => row.map(csvCell).join(',')).join('\r\n')
}

/** Downloads rows as a .csv file with the given name. */
export function downloadCsv(fileName: string, rows: (string | number)[][]) {
  const blob = new Blob([UTF8_MARKER + toCsv(rows)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  // Free the file from memory once the browser has started the download.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
