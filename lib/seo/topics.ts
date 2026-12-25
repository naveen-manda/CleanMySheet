import { FREE_EXPORT_ROW_CAP } from "@/lib/constants";

const FREE_CAP_LABEL = FREE_EXPORT_ROW_CAP.toLocaleString("en-US");

export type SeoTopic = {
  slug: string;
  title: string;
  h1: string;
  description: string;
  keywords: string[];
  answer: string;
  steps: string[];
  sections: { heading: string; body: string }[];
  related: string[];
};

export const TOPICS: SeoTopic[] = [
  {
    slug: "clean-csv-online",
    title: "Clean CSV Online (Free, In-Browser)",
    h1: "Clean a CSV online without uploading it",
    description:
      "Clean CSV files in your browser: trim spaces, fix dates, remove duplicates, split names, and export. CleanMySheet never uploads your sheet in Strict mode.",
    keywords: ["clean csv online", "csv cleaner", "fix messy csv", "csv data cleaning tool"],
    answer:
      "CleanMySheet cleans CSV files entirely in your browser. Drop a file, review a scan of issues, apply presets (trim, dates, duplicates, names, phones), then export. Strict mode is on by default so column samples never leave the device.",
    steps: [
      "Drop a .csv file or try the sample dataset",
      "Read the scan: duplicates, dates, phones, empties",
      "Apply recommended presets or search for a fix",
      "Preview Original, Cleaned, and Diff",
      `Download CSV (free up to ${FREE_CAP_LABEL} rows) plus a recipe and quality report`,
    ],
    sections: [
      {
        heading: "What “clean CSV” actually means",
        body: "A messy CSV usually has extra spaces, mixed date formats (03/14/22 vs March 14 2022), duplicate contacts, N/A placeholders, and names in Last, First order. Cleaning is applying reversible, named operations—not asking a chatbot to rewrite your rows. CleanMySheet records why each cell changed.",
      },
      {
        heading: "Why not paste the file into ChatGPT?",
        body: "Large language models can invent values, drop rows, or reformat columns inconsistently. They also require you to send data to a server. CleanMySheet uses deterministic rules first (dates, numbers, trim, dedup). Optional AI classification sends only column samples, and only if you turn Strict mode off.",
      },
      {
        heading: "CSV vs Excel",
        body: "The same engine parses CSV (PapaParse) and Excel/XLSX (SheetJS), including Excel serial dates and multiple sheets. If you have an .xlsx, use the clean Excel workflow; the recipe still exports as CSV for the MVP.",
      },
    ],
    related: ["remove-duplicate-rows", "standardize-dates", "clean-excel-file", "privacy-first-data-cleaning"],
  },
  {
    slug: "clean-excel-file",
    title: "Clean Excel Files Online (XLSX, In-Browser)",
    h1: "Clean Excel (XLSX) files in the browser",
    description:
      "Fix Excel spreadsheets locally: serial dates, accounting negatives, duplicates, multi-sheet workbooks. CleanMySheet parses XLSX in your browser.",
    keywords: ["clean excel file", "xlsx cleaner", "excel data cleaning", "fix excel dates"],
    answer:
      "CleanMySheet opens .xlsx in the browser, lets you pick a sheet, converts Excel serial dates, strips accounting parentheses from numbers, and applies the same recipes as CSV. Your workbook is not uploaded in Strict mode.",
    steps: [
      "Drop an .xlsx or .xls file",
      "Pick the sheet if the workbook has more than one",
      "Apply Finance or CRM presets, or search individual fixes",
      "Lock ID columns so keys are never rewritten",
      "Export cleaned CSV and keep the recipe for next month",
    ],
    sections: [
      {
        heading: "Excel serial dates",
        body: "Excel often stores 44927 instead of a calendar date. CleanMySheet detects serials in date columns and writes ISO dates (YYYY-MM-DD) or DD/MM and MM/DD output from the catalog.",
      },
      {
        heading: "Accounting negatives",
        body: "Finance exports use (1,234.00) for negatives. The Clean numbers preset turns that into -1234 and strips ₹, Rs, $, €, and similar symbols.",
      },
    ],
    related: ["clean-csv-online", "standardize-dates", "clean-finance-spreadsheet", "european-number-format"],
  },
  {
    slug: "remove-duplicate-rows",
    title: "Remove Duplicate Rows from CSV or Excel",
    h1: "Remove duplicate rows from a spreadsheet",
    description:
      "Delete exact duplicate rows and review fuzzy matches (John Smith vs Jon Smith). CleanMySheet keeps the first row and never auto-deletes near-duplicates.",
    keywords: ["remove duplicate rows", "deduplicate csv", "excel remove duplicates", "fuzzy duplicate finder"],
    answer:
      "Exact duplicates are hashed on unlocked columns and extras are dropped, keeping the first row. Fuzzy duplicates (high Levenshtein similarity) open a review list so you accept or keep both. ID columns can be locked so keys are not part of a destructive hash.",
    steps: [
      "Upload CSV or Excel",
      "Lock ID / primary key columns",
      "Apply Remove exact duplicates",
      "Optionally apply Fuzzy duplicate detection and review pairs",
      "Export the reduced file",
    ],
    sections: [
      {
        heading: "Exact vs fuzzy",
        body: "Exact matching is for identical copies (same email, same name, same amount). Fuzzy matching catches typos and near-matches. Auto-deleting fuzzy rows is how CRM tools lose real people—CleanMySheet requires a click.",
      },
      {
        heading: "Duplicate keys",
        body: "Two rows can share an email but disagree on phone. The Duplicate keys preset drops extras that share email or ID while keeping the first record.",
      },
    ],
    related: ["clean-csv-online", "crm-contact-cleanup", "fuzzy-duplicate-finder", "privacy-first-data-cleaning"],
  },
  {
    slug: "fuzzy-duplicate-finder",
    title: "Fuzzy Duplicate Finder for Spreadsheets",
    h1: "Find near-duplicate rows (fuzzy matching)",
    description:
      "Flag similar spreadsheet rows with Levenshtein matching. Review John Smith vs Jon Smith before anything is deleted.",
    keywords: ["fuzzy duplicate finder", "near duplicate rows", "similar contacts csv"],
    answer:
      "CleanMySheet groups similar rows using normalized Levenshtein similarity (default ~85%) after blocking on a short key prefix so large files stay usable. Matches appear in a review drawer; nothing is removed until you mark a pair as a duplicate.",
    steps: [
      "Run a scan after upload",
      "Add Fuzzy duplicate detection from search or Recommended",
      "Open Review fuzzy pairs",
      "Mark Duplicate or Keep both",
      "Undo anytime",
    ],
    sections: [
      {
        heading: "Not an LLM guess",
        body: "Similarity is a string distance, not a model hallucination. You can undo the whole step from the recipe list.",
      },
    ],
    related: ["remove-duplicate-rows", "crm-contact-cleanup", "clean-csv-online"],
  },
  {
    slug: "standardize-dates",
    title: "Standardize Dates in CSV and Excel",
    h1: "Standardize mixed date formats in a spreadsheet",
    description:
      "Convert 14/03/2022, March 14 2022, and Excel serials to YYYY-MM-DD, DD/MM/YYYY, or MM/DD/YYYY. Runs in the browser.",
    keywords: ["standardize dates excel", "fix date format csv", "excel serial date", "convert dates to iso"],
    answer:
      "CleanMySheet infers day-first vs month-first from unambiguous samples in the column (14/03 must be DMY; 03/14 must be MDY). Output defaults to YYYY-MM-DD. Catalog presets write DD/MM/YYYY or MM/DD/YYYY. Ambiguous 03/04/2022 is left unchanged if the column does not reveal the order.",
    steps: [
      "Upload the file",
      "Search “dates” or apply Standardize dates",
      "Use Dates as DD/MM/YYYY if you need that output",
      "Hover changed cells to see the conversion reason",
    ],
    sections: [
      {
        heading: "Ambiguous 03/04/22",
        body: "If one part is greater than 12, that side is the day. If every sample is 03/04-style, we do not guess month vs day—we leave those cells as they are rather than assuming US month-first.",
      },
    ],
    related: ["clean-excel-file", "clean-finance-spreadsheet", "clean-csv-online"],
  },
  {
    slug: "split-names",
    title: "Split Full Names into First and Last",
    h1: "Split names in a CSV (Last, First and First Last)",
    description:
      "Split Full Name into First Name and Last Name. Handles Last, First and First M Last. Only name columns are touched.",
    keywords: ["split names excel", "split full name csv", "first last name column"],
    answer:
      "Name splitting runs only on columns whose header looks like Name / Full Name (not City). Last, First becomes First + Last; First Middle Last uses the last token as surname. Original name is kept; new columns are inserted.",
    steps: [
      "Upload contacts",
      "Apply Extract first/last name or the CRM Cleanup bundle",
      "Lock ID columns",
      "Export",
    ],
    sections: [
      {
        heading: "We do not split San Francisco",
        body: "Two-word cells are not assumed to be people. Targeting is header-based so product names and cities stay intact.",
      },
    ],
    related: ["crm-contact-cleanup", "format-phone-numbers", "format-emails", "clean-csv-online"],
  },
  {
    slug: "format-phone-numbers",
    title: "Format Phone Numbers in a Spreadsheet",
    h1: "Format phone numbers in CSV or Excel",
    description:
      "Normalize phones to +91 98765 43210 international form. Optional US parens/dashed presets stay in the catalog.",
    keywords: ["format phone numbers excel", "normalize phone csv", "clean mobile numbers spreadsheet"],
    answer:
      "CleanMySheet uses the + / 00 country codes already in the column to format the rest. Default output is international (e.g. +91 98765 43210 or +1 415 555 0100). 10-digit Indian mobiles are not rewritten as US (555) numbers. Apply Format phone numbers from the catalog. Columns are detected by header (phone, mobile, cell, WhatsApp) or sample values. Aadhaar / PAN / SSN columns are skipped.",
    steps: [
      "Upload the contact file",
      "Search “phone” and apply Format phone numbers",
      "Review Diff view",
      "Export",
    ],
    sections: [
      {
        heading: "Not a carrier lookup",
        body: "This is formatting, not validating that a number is in service. Invalid short strings are left alone.",
      },
    ],
    related: ["format-emails", "crm-contact-cleanup", "split-names"],
  },
  {
    slug: "format-emails",
    title: "Clean and Normalize Email Columns",
    h1: "Format emails in a spreadsheet (trim + lowercase)",
    description:
      "Lowercase and trim email columns, then optionally extract the domain for segmentation. Runs locally.",
    keywords: ["clean email list csv", "normalize emails excel", "extract email domain spreadsheet"],
    answer:
      "The Format emails preset lowercases and trims values that look like addresses. Extract domain from email adds a Domain column (example.com) for lead segmentation without sending the list to a server.",
    steps: [
      "Drop the marketing or CRM export",
      "Apply Format emails",
      "Optionally apply Extract domain from email",
      "Deduplicate on email if needed",
    ],
    sections: [
      {
        heading: "Duplicates on email",
        body: "After normalizing case, john@x.com and John@x.com become the same key so exact dedup can collapse them.",
      },
    ],
    related: ["crm-contact-cleanup", "remove-duplicate-rows", "format-phone-numbers"],
  },
  {
    slug: "trim-whitespace-csv",
    title: "Trim Extra Spaces in CSV or Excel",
    h1: "Trim whitespace in spreadsheet cells",
    description:
      "Remove leading, trailing, and doubled internal spaces from CSV/Excel columns. Unify N/A and NULL separately.",
    keywords: ["trim whitespace csv", "remove extra spaces excel", "trim cells online"],
    answer:
      "Trim whitespace collapses internal spaces and strips edges. Unify empty values is a separate step that maps N/A, NULL, -, and similar placeholders to a true blank so you can toggle them independently.",
    steps: ["Upload", "Apply Trim whitespace", "Apply Unify empty values if placeholders remain", "Export"],
    sections: [
      {
        heading: "Why two steps?",
        body: "Analysts sometimes need to keep the letters N/A as a category. Splitting trim from empty-unify keeps that choice in the recipe.",
      },
    ],
    related: ["clean-csv-online", "unify-empty-values", "remove-duplicate-rows"],
  },
  {
    slug: "unify-empty-values",
    title: "Unify N/A, NULL, and Blank Cells",
    h1: "Turn N/A, NULL, and dashes into blank cells",
    description:
      "Standardize empty placeholders in spreadsheets so analysis and pivots treat missing data consistently.",
    keywords: ["replace n/a with blank excel", "unify null csv", "empty placeholder spreadsheet"],
    answer:
      "CleanMySheet maps n/a, NA, NULL, none, nil, #N/A, -, and similar tokens to blank. Numeric and boolean cells are left alone. Combine with Drop empty rows/columns to delete all-blank records.",
    steps: ["Scan the file", "Apply Unify empty values", "Optionally Drop empty rows/columns"],
    sections: [
      {
        heading: "Survey data",
        body: "Google Forms and Typeform exports often mix blanks and “N/A”. The Survey responses bundle trims, unifies empties, maps yes/no, and deduplicates.",
      },
    ],
    related: ["clean-survey-data", "trim-whitespace-csv", "drop-empty-rows"],
  },
  {
    slug: "drop-empty-rows",
    title: "Delete Empty Rows and Columns",
    h1: "Drop empty rows and columns from a spreadsheet",
    description: "Remove entirely blank rows and columns after unifying placeholders. Local, reversible.",
    keywords: ["delete empty rows excel", "remove blank columns csv"],
    answer:
      "Drop empty rows/columns removes records where every cell is blank and columns where every value is blank. Run Unify empty values first so N/A counts as empty.",
    steps: ["Unify empty values", "Apply Drop empty rows/columns", "Check row counts in the toolbar"],
    sections: [
      {
        heading: "Not the same as filtering",
        body: "This is structural cleanup of raw exports, not a data filter on a category column.",
      },
    ],
    related: ["unify-empty-values", "clean-csv-online"],
  },
  {
    slug: "crm-contact-cleanup",
    title: "CRM Contact Cleanup (Names, Phone, Email, Dupes)",
    h1: "Clean CRM contacts from a spreadsheet export",
    description:
      "CRM Cleanup preset: trim, unify empties, split names, format phones and emails, remove exact duplicates — in the browser.",
    keywords: ["CRM contact cleanup", "clean hubspot export", "dedupe salesforce csv", "clean leads spreadsheet"],
    answer:
      "The CRM Cleanup bundle is a named recipe: trim, unify empties, split names, format phones to international form (+91 98765 43210), lowercase emails, then exact dedup. Lock ID columns. Replay next month with a .cleanmysheet.json recipe.",
    steps: [
      "Export contacts from your CRM as CSV/XLSX",
      "Drop the file on CleanMySheet",
      "Apply CRM Cleanup (or search CRM)",
      "Review fuzzy pairs if the scan found near-duplicates",
      "Import the cleaned CSV back",
    ],
    sections: [
      {
        heading: "HubSpot, Salesforce, Zoho, Sheets",
        body: "Any tabular export works. We do not connect live to those APIs in this version; you stay on files, which is safer for Strict mode.",
      },
    ],
    related: ["split-names", "format-phone-numbers", "format-emails", "remove-duplicate-rows"],
  },
  {
    slug: "clean-finance-spreadsheet",
    title: "Clean Finance and Accounting Spreadsheets",
    h1: "Clean QuickBooks and finance CSV/Excel exports",
    description:
      "Convert accounting negatives, strip currency symbols, standardize dates. Finance preset runs locally.",
    keywords: ["clean quickbooks export", "accounting negative parentheses", "finance csv cleaner"],
    answer:
      "The Financial statements preset trims, unifies empties, converts text to numbers (including ($1,234) → -1234 and ₹1,23,456.78), and standardizes dates to ISO. Clean numbers auto-detects grouping; European number format remains an override for 1.234,56.",
    steps: ["Drop the ledger export", "Apply Financial statements", "Lock account-code columns if needed", "Export"],
    sections: [
      {
        heading: "Audit trail",
        body: "Download the markdown quality report for counts of dates and numbers converted. Pro removes the CleanMySheet footer line.",
      },
    ],
    related: ["standardize-dates", "european-number-format", "clean-excel-file"],
  },
  {
    slug: "european-number-format",
    title: "Convert European Numbers (1.234,56) in CSV",
    h1: "Convert European number format to 1234.56",
    description: "Parse 1.234,56 and 12,50 into real numbers for analysis. In-browser, reversible.",
    keywords: ["european number format csv", "convert comma decimal excel", "1.234,56 to number"],
    answer:
      "The European number format preset treats dot as thousands and comma as decimal. Accounting parentheses still mean negative. Clean numbers auto-detects Indian 1,23,456.78, EU 1.234,56, and US 1,234.56, and strips ₹ / Rs / INR as well as $ € £ ¥.",
    steps: ["Upload", "Search “europe” or European number format", "Confirm Diff", "Export"],
    sections: [
      {
        heading: "Auto-detect vs override",
        body: "Clean numbers infers Indian, EU, or US grouping from the column. Use European number format when you want to force 1.234,56 parsing.",
      },
    ],
    related: ["clean-finance-spreadsheet", "standardize-dates"],
  },
  {
    slug: "clean-survey-data",
    title: "Clean Survey Responses (Google Forms, Typeform)",
    h1: "Clean survey spreadsheet exports",
    description:
      "Unify empties, trim, map Y/1/true to Yes, deduplicate. Built for Google Forms and Typeform CSV.",
    keywords: ["clean google forms csv", "typeform cleanup", "survey data cleaning"],
    answer:
      "The Survey responses bundle trims text, unifies N/A-style blanks, maps yes/no synonyms, and removes exact duplicate submissions. Likert text is not rewritten; we do not invent scale scores.",
    steps: ["Download responses as CSV", "Apply Survey responses", "Standardize dates if you have timestamps", "Export"],
    sections: [
      {
        heading: "Gender columns",
        body: "If a column is named gender or sex, Standardize gender maps M/Male/Man to Male without sending answers to an API.",
      },
    ],
    related: ["unify-empty-values", "trim-whitespace-csv", "map-yes-no"],
  },
  {
    slug: "map-yes-no",
    title: "Standardize Yes/No Columns in Excel",
    h1: "Map Y, 1, true → Yes in a spreadsheet",
    description: "Normalize boolean-like survey and CRM fields to Yes/No.",
    keywords: ["standardize yes no excel", "convert 1 0 to yes no csv"],
    answer:
      "Yes/No mapping converts y, yes, true, 1 to Yes and n, no, false, 0 to No on columns whose headers look like yes/no, opt-in, consent, or active. Other values are left unchanged.",
    steps: ["Identify the column header", "Apply Standardize yes/no", "Review Diff"],
    sections: [
      { heading: "Not a type cast", body: "Output stays text Yes/No for human exports, not Excel TRUE/FALSE." },
    ],
    related: ["clean-survey-data", "crm-contact-cleanup"],
  },
  {
    slug: "split-address",
    title: "Split Address into Street, City, State, Zip",
    h1: "Split a US address column in a CSV",
    description:
      "Parse “123 Main St, Springfield, IL 62704” into street, city, state, zip when the pattern matches.",
    keywords: ["split address excel", "parse street city state zip csv"],
    answer:
      "Split address runs on Address-like headers and only keeps new columns if enough rows match city/state/ZIP patterns. Low-confidence parses are rolled back so you do not get junk columns.",
    steps: ["Upload mailing list", "Apply Split address", "Check new Street/City/State/Zip columns"],
    sections: [
      {
        heading: "International addresses",
        body: "Non-US formats often will not match. Leave the original column; do not force a split.",
      },
    ],
    related: ["crm-contact-cleanup", "hr-employee-data", "clean-csv-online"],
  },
  {
    slug: "hr-employee-data",
    title: "Clean HR Employee Spreadsheets",
    h1: "Clean HRIS and employee roster exports",
    description:
      "Format names, phones, emails, and addresses. SSN-like columns are locked, never masked or uploaded.",
    keywords: ["clean employee excel", "HRIS csv cleanup", "hr spreadsheet cleaner"],
    answer:
      "The HR employee data bundle trims, splits names and addresses, formats phone/email, and title-cases people fields. Columns matching SSN, SIN, or national ID are locked so they are not rewritten. Strict mode stays on by default.",
    steps: ["Drop the roster", "Confirm SSN columns show a lock", "Apply HR employee data", "Export"],
    sections: [
      {
        heading: "We do not mask SSN",
        body: "Masking the wrong column is worse than leaving it. Locking is the safe default until a column picker exists.",
      },
    ],
    related: ["split-names", "split-address", "privacy-first-data-cleaning"],
  },
  {
    slug: "privacy-first-data-cleaning",
    title: "Private Spreadsheet Cleaner (Nothing Uploaded)",
    h1: "Clean spreadsheets without uploading your data",
    description:
      "Client-side CSV/Excel cleaner. Strict mode default: no column samples leave the browser. Built for India and global teams who cannot send PII to a cloud model.",
    keywords: [
      "private csv cleaner",
      "clean excel without uploading",
      "spreadsheet cleaning India",
      "GDPR csv cleaner",
      "data never leaves browser",
    ],
    answer:
      "Parsing and cleaning run in JavaScript on your device. Strict mode is on by default, so optional Haiku column classification is off. Files are not stored on CleanMySheet servers. Auth is only requested at download if you connect Supabase.",
    steps: ["Keep Strict on", "Drop the file", "Clean and preview", "Download locally"],
    sections: [
      {
        heading: "India, EU, and healthcare ops",
        body: "If policy forbids sending personal data to a US API, stay in Strict mode. The product still works; type detection is heuristic-only.",
      },
      {
        heading: "Recipes stay portable",
        body: "A .cleanmysheet.json file is operations and column locks—not your rows. You can share a recipe without sharing the sheet.",
      },
    ],
    related: ["clean-csv-online", "clean-excel-file", "crm-contact-cleanup"],
  },
  {
    slug: "spreadsheet-cleaner-vs-chatgpt",
    title: "Spreadsheet Cleaner vs ChatGPT",
    h1: "Why a rule-based cleaner beats ChatGPT for CSV cleanup",
    description:
      "Compare CleanMySheet to pasting data into ChatGPT: audit trail, no hallucinations, privacy, instant preview.",
    keywords: ["chatgpt clean csv", "ai spreadsheet cleaner vs rules", "excel gpt duplicates"],
    answer:
      "ChatGPT can rewrite tables but may invent cells and requires an upload. CleanMySheet applies named, reversible operations with a per-cell reason and a downloadable quality report. Use an LLM only as an optional type hint on samples, never as the row engine.",
    steps: ["Try the sample dataset", "Toggle a recipe step off", "Undo with Ctrl+Z", "Compare with a chatbot paste"],
    sections: [
      {
        heading: "When a model still helps",
        body: "Ambiguous column types on messy headers. Turn Strict off to send ~15 sample values per unsure column to Haiku. Full rows still stay local.",
      },
    ],
    related: ["privacy-first-data-cleaning", "clean-csv-online", "remove-duplicate-rows"],
  },
  {
    slug: "fill-missing-down",
    title: "Fill Down Blank Cells in CSV",
    h1: "Fill missing values from the row above",
    description: "Forward-fill blank spreadsheet cells from the previous row. Common for exported grouped reports.",
    keywords: ["fill down excel online", "forward fill csv", "ffill spreadsheet"],
    answer:
      "Fill missing down copies the last non-blank value into following blanks, per column, skipping locked columns. Useful when Excel exports repeat a category only on the first row of a group.",
    steps: ["Upload the grouped export", "Search fill down", "Inspect Diff", "Export"],
    sections: [
      {
        heading: "Not interpolation",
        body: "Numeric gaps are not linearly interpolated in this version. Fill-down is last-observation carried forward only.",
      },
    ],
    related: ["clean-excel-file", "unify-empty-values"],
  },
  {
    slug: "hubspot-csv-cleanup",
    title: "Clean HubSpot Contact CSV Exports",
    h1: "Clean a HubSpot contact or company CSV",
    description:
      "Trim, split names, format phones and emails, and dedupe HubSpot exports in the browser before re-import.",
    keywords: ["clean hubspot csv", "hubspot contact export cleanup", "dedupe hubspot spreadsheet"],
    answer:
      "Export contacts from HubSpot as CSV, drop the file on CleanMySheet, apply CRM Cleanup, lock Record ID, then re-import. Exact duplicates collapse after emails are lowercased. Near-duplicates wait for review.",
    steps: [
      "In HubSpot, export the object as CSV",
      "Drop the file on CleanMySheet",
      "Lock Record ID / hs_object_id",
      "Apply CRM Cleanup",
      "Re-import or use as a list",
    ],
    sections: [
      {
        heading: "Do not send HubSpot PII to a chatbot",
        body: "A CRM export often includes emails, phones, and deal notes. Strict mode keeps that file on the device while you normalize columns.",
      },
    ],
    related: ["crm-contact-cleanup", "format-emails", "remove-duplicate-rows"],
  },
  {
    slug: "salesforce-csv-cleanup",
    title: "Clean Salesforce Data Loader CSV",
    h1: "Clean Salesforce CSV before Data Loader",
    description:
      "Normalize Salesforce lead and contact CSVs: dates, phones, emails, duplicates. Local processing.",
    keywords: ["salesforce csv cleanup", "data loader clean csv", "salesforce duplicate leads"],
    answer:
      "CleanMySheet prepares Salesforce Data Loader files: ISO dates, formatted phones, lowercase emails, and exact duplicate removal. Lock Id so Salesforce keys are not rewritten. Fuzzy pairs are review-only.",
    steps: ["Export the report or dataloader CSV", "Lock Id", "Apply CRM Cleanup + Standardize dates", "Load"],
    sections: [
      {
        heading: "Picklists",
        body: "We do not remap Salesforce picklist values. Yes/No mapping is only for boolean-like headers.",
      },
    ],
    related: ["crm-contact-cleanup", "standardize-dates", "hubspot-csv-cleanup"],
  },
  {
    slug: "google-sheets-csv",
    title: "Clean a Google Sheets CSV Export",
    h1: "Download Google Sheets as CSV and clean it locally",
    description:
      "File → Download → CSV from Google Sheets, then clean duplicates, dates, and phones in the browser.",
    keywords: ["clean google sheets csv", "google sheets data cleaning", "sheets export duplicates"],
    answer:
      "Google Sheets has no private, recipe-based cleaner. Download CSV, drop it on CleanMySheet, apply presets, and upload the result back (File → Import) if you still want it in Sheets.",
    steps: ["File → Download → Comma-separated values", "Drop on CleanMySheet", "Apply presets", "Import the CSV back"],
    sections: [
      {
        heading: "Why not a Sheets add-on yet",
        body: "Add-ons require OAuth and cloud access. A file workflow keeps Strict mode honest: nothing leaves the browser.",
      },
    ],
    related: ["clean-csv-online", "clean-survey-data", "privacy-first-data-cleaning"],
  },
  {
    slug: "xls-to-clean-csv",
    title: "Convert XLS/XLSX to a Clean CSV",
    h1: "Turn a messy Excel file into a clean CSV",
    description:
      "Parse XLS/XLSX in the browser, clean dates and numbers, export CSV. No desktop Excel required.",
    keywords: ["xlsx to csv cleaner", "convert excel to clean csv", "xls cleaner online"],
    answer:
      `Drop .xls or .xlsx, pick a sheet, run cleaning presets, and download CSV. Excel serial dates and accounting negatives are converted before export. Free export is ${FREE_CAP_LABEL} rows; Pro is unlimited.`,
    steps: ["Drop the workbook", "Choose the sheet", "Apply Financial or CRM presets", "Download CSV"],
    sections: [
      {
        heading: "Formulas",
        body: "SheetJS typically gives cached calculated values, not the formula text. If a cell is blank in the export, recalculate in Excel first.",
      },
    ],
    related: ["clean-excel-file", "clean-csv-online", "clean-finance-spreadsheet"],
  },
];

export function getTopic(slug: string) {
  return TOPICS.find((t) => t.slug === slug);
}

export const TOPIC_SLUGS = TOPICS.map((t) => t.slug);
