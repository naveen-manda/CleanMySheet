export type FaqItem = { q: string; a: string };

export const FAQS: FaqItem[] = [
  {
    q: "What is the best free way to clean a CSV file online?",
    a: "Use a client-side cleaner like CleanMySheet: drop the CSV, apply trim/dates/dedup presets, preview the diff, and export. Strict mode keeps the file on your device. Free export is 500 rows.",
  },
  {
    q: "How do I remove duplicate rows in Excel without losing similar contacts?",
    a: "Run exact dedup for identical rows, then fuzzy matching for near-duplicates. CleanMySheet flags John Smith vs Jon Smith for review instead of auto-deleting.",
  },
  {
    q: "How do I fix mixed date formats in a spreadsheet?",
    a: "Parse each cell with common tokens and Excel serial numbers, then write one output format (YYYY-MM-DD, DD/MM/YYYY, or MM/DD/YYYY). That is the Standardize dates preset.",
  },
  {
    q: "Can I clean Excel XLSX in a browser?",
    a: "Yes. CleanMySheet parses XLSX with SheetJS, including multi-sheet workbooks and serial dates, without uploading the file in Strict mode.",
  },
  {
    q: "Is it safe to upload customer data to an online CSV cleaner?",
    a: "Only if the tool processes in the browser. CleanMySheet’s Strict mode (default on) does not send column samples or rows to a server.",
  },
  {
    q: "How do I split Full Name into first and last?",
    a: "Detect Last, First versus First Last on a Name column and insert First Name and Last Name. Do not split city or product columns.",
  },
  {
    q: "How do I standardize phone numbers in a CSV?",
    a: "Keep digits, preserve a leading +, and format 10-digit US numbers as (555) 123-4567 or 555-123-4567.",
  },
  {
    q: "What is spreadsheet data cleaning?",
    a: "It is turning inconsistent tabular files into a predictable table: one date format, one empty token, no accidental duplicate rows, parsed numbers, and split fields—with an audit of what changed.",
  },
  {
    q: "CleanMySheet vs Excel Remove Duplicates?",
    a: "Excel’s built-in tool is exact-only and in-place. CleanMySheet adds fuzzy review, a reversible recipe, cell-level reasons, and recipes you can replay next month.",
  },
  {
    q: "CleanMySheet vs ChatGPT for cleaning Excel?",
    a: "ChatGPT may hallucinate cells and needs the data uploaded. CleanMySheet uses deterministic operations, preview, undo, and optional sample-only AI for column types.",
  },
  {
    q: "Does CleanMySheet work in India?",
    a: "Yes. The site is CleanMySheet.in. Processing is in the browser, so data residency stays on the user’s machine. The UI is English.",
  },
  {
    q: "How many rows can I export for free?",
    a: "You can preview the whole file. Free CSV export is capped at 500 rows. Recipe JSON and the quality report are not row-capped.",
  },
  {
    q: "Can I reuse the same cleaning steps next month?",
    a: "Download a .cleanmysheet.json recipe. Drop it with the new CSV to append the same operations. Matching headers also trigger a local recall prompt.",
  },
  {
    q: "What file types are supported?",
    a: "CSV, TXT, XLS, and XLSX. Export is CSV in this version.",
  },
  {
    q: "Do you store my spreadsheet on a server?",
    a: "No. Files stay in your browser. If you join the Pro waitlist we store only the email you give us so we can notify you when sign-in and checkout are live.",
  },
];
