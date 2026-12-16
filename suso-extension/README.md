# SuSo Shield Chrome extension

This unpacked Manifest V3 extension reads the currently open message in Gmail or Outlook Web and submits its subject, sender, and body to `POST /api/analyze/text`. Click Guard uses only the returned `urls[]` findings; it does not visit message links.

## Click Guard

Click Guard is enabled by default and can be switched off in the popup. It outlines only message-body links reported in the backend response. Matching unwraps Google `url?q=` and `data-saferedirecturl`, compares normalized URLs exactly, then allows an exact hostname match against a finding's non-null `domain`. The extension performs string matching only and does not infer URL risks. HIGH and MEDIUM matches show a warning; LOW matches are marked without interception. `ALLOW_CONTINUE` in `guard.js` controls whether the dialog offers **Continue anyway** (default `true`); continuing opens a new tab only after the user clicks that button.

## Link anatomy

The warning dialog shows a collapsed **Link parts** section for each matching finding. A second, collapsed view appears when the message's visible link text itself parses as a web address. The popup has a **Show link parts** toggle on each URL problem card. These views split the displayed string into parts. Only parts matching the returned finding receive a mark; exact evidence substrings receive a separate dotted underline. The parser is local string handling only: it does not fetch, resolve, preview, open, or follow any link.

Spaces, quotes, backslashes, and hidden Unicode characters remain visible as text; hidden characters are rendered as `⟦U+XXXX⟧` markers. Encoded paths may include a separate decoded display-only line. Long values can be expanded with in-view toggles. A non-web scheme is shown as raw text with a **Not a web link** note.

## Load the extension

1. Open `chrome://extensions` in Chrome and turn on **Developer mode**.
2. Click **Load unpacked** and select the `suso-extension/` folder in this repository.
3. Copy the extension ID shown on its card.
4. In `backend/`, copy `.env.example` to `.env` if needed, then set `EXTENSION_ORIGIN=chrome-extension://<that-id>`.
5. Start or restart the backend from `backend/` with `python -m uvicorn app.main:app --reload --port 8000`.
6. Open Gmail or Outlook Web, open a message, select the SuSo Shield extension, and click **Scan this email**.

## Backend URL

The default backend is `http://localhost:8000`. Edit **Backend URL** in the popup and click **Save** to store another URL in `chrome.storage.local`. Chrome asks for permission for that backend host. The backend must also allow the extension origin through `EXTENSION_ORIGIN`.

The selector logic for Outlook Web is isolated in `extractOutlookEmail()` in `content.js`; webmail markup changes can require selector updates. Mailbox and extension credentials belong in backend `.env` or Chrome storage, never in extension source files.

## Problems-only view and language

The popup opens in a problems-only view. It groups every URL and content finding, authentication checks with `FAIL`, and routing checks with `REVIEW`. It does not calculate or change a score, level, severity, or finding. Empty arrays and checks without results are not problems. A count line reports checks that could not run.

The headline uses only the returned `risk_level`. The screen always says this is an automated check, not proof. If no problems were found, the headline and honesty lines remain visible.

Use **English**, **हिन्दी**, or **मराठी** to change the language. The **Advanced details** switch starts OFF and is saved as `advancedView` in `chrome.storage.local`. It restores the technical dashboard, including backend summary, descriptions, reasons, limitations, and all check statuses. Advanced details only changes the popup and technical lines inside the Gmail warning dialog. It never changes Report this or the official PDF.

Simple titles and advice live in `EXPLANATIONS.en`, `EXPLANATIONS.hi`, and `EXPLANATIONS.mr` in `i18n.js`. The technical report keeps the backend's finding type, severity, description, and status as returned. The report summary is always in English. Unknown finding types use the simple `FALLBACK` explanation by default and keep their returned technical fields in the report and Advanced view. Email-derived and server-derived strings are inserted with text nodes only.

To add a finding type, confirm the backend emits it and add it to `i18n/FINDING_TYPES.md`. Add `{ title, what, todo }` for that key in all three `EXPLANATIONS` catalogs. Use short, everyday wording in the simple register. Keep the technical register unchanged: Report this carries the exact backend finding type, severity, description, redirect status, and optional evidence. Verify the inventory and translations with:

```sh
node suso-extension/i18n/check-i18n.js
```

The script checks all three languages, sentence length, and banned jargon in the default wording.

## Design, themes, and motion

All shared color tokens are defined in `theme.css`; popup styles and the existing Shadow DOM surfaces read those variables. In **Auto**, the popup follows the operating system color preference. In-page surfaces estimate Gmail or Outlook's theme from the computed message background, falling back to the operating system setting when the page color is transparent or unreadable. Photo backgrounds and overlays can make that estimate unreliable; choose **Light** or **Dark** in the popup when needed. The choice is saved in `chrome.storage.local` as `themeMode`. In-page surfaces update after page theme or message changes.

Automatic scanning is enabled by default only when the configured backend host is `localhost`, `127.0.0.1`, or `::1`; for other hosts, turn it on explicitly in the popup. Opened email content (subject, sender and body) is sent to that configured server through the existing `/api/analyze/text` pipeline. Detection reuses the existing Gmail and Outlook extraction selectors, URL and DOM changes, and caches results in the extension session so reopening a message can reuse its result. The popup's **Scan again** always requests a fresh analysis. Turn off **Scan emails automatically when I open them** to stop automatic scanning. Set `AUTO_SCAN_FEATURE_ENABLED` to `false` in `autoscan-config.js` to disable the feature. Gmail or Outlook markup changes may require selector updates; Outlook URL patterns vary; hidden tabs are not scanned. Automatic scanning runs only in visible tabs.

The result banner appears in the webmail page after a scan. The popup and banner show an indeterminate scan line with **Analysing…**, changing to **Still working…** after eight seconds. If the backend request fails, the popup keeps its existing error state and the banner closes. The score number is shown at its returned value while only the gauge arc animates. With the operating system's reduced-motion setting enabled, the arc is immediate and loading is static. Windows forced-colors mode uses system colors and visible borders.

Default finding cards show a plain title, the exact email quote, a short explanation, and a next step. Advanced details shows the full returned technical fields.

## Run checks

These dependency-free Node checks cover contrast, gauge geometry, page-theme luminance, problem grouping, view-model boundaries, sender memory, reports, URL parts, and language readability:

```sh
node suso-extension/tests/contrast.test.js
node suso-extension/tests/problems.test.js
node suso-extension/tests/view-model.test.js
node suso-extension/tests/sender-memory.test.js
node suso-extension/tests/report.test.js
node suso-extension/tests/url-anatomy.test.js
node suso-extension/i18n/check-i18n.js
```

## Sender Memory

When **Remember senders on this device** is enabled, the extension stores a versioned `senderMemory` object in `chrome.storage.local`. It contains only a normalized sender address and that sender's first/last scan times plus up to 20 `{ t, level, score, msgKey }` entries. It never stores message content, subject, recipient, URLs, evidence or headers. History is local to this browser profile and is never sent to the backend. The popup note is context only and never changes analysis results. Turn the setting off to stop reading and writing history. Use **Clear sender history** and confirm to remove all senders, or **Forget this sender** to remove one sender.

## Report This

**Report this** always creates the full English technical summary, regardless of Advanced details. It includes the time, returned risk score and level, summary, all four authentication and routing checks with statuses, sources and details, every routing finding, every URL and content finding, all scoring reasons, and all limitations. URLs are defanged. Evidence quotes are included only when selected. Sender, subject, URLs, evidence, and Analysis ID follow their checkboxes. The email body, recipient, and raw headers are never included.

The panel and popup both offer the official full-report PDF download through the existing `GET /api/report/{analysis_id}` route. Copying uses the clipboard with a select-to-copy fallback. The IT email address is blank until set by the user; the email action opens a mail draft only after a click and shortens long drafts. It never sends automatically.

Official reporting contacts are static in `report-config.js`, dated **2026-12-16**. Re-verify them before a demo; do not add contacts from message content. Only those official static website buttons can open pages, and only after a click.

## Reload and manual checks

After updating, open `chrome://extensions`, click **Reload** on SuSo Shield, then refresh Gmail or Outlook Web and open a message. Scan it from the popup before checking Click Guard. Run all commands in **Run checks**.

- Scan a benign sample: confirm the LOW headline has its caveat, the no-result line appears when needed, empty groups have no sections, and default text has no technical terms.
- Scan a suspicious sample: confirm only problem cards appear with plain titles, exact quotes, “What this means,” and “What you can do.”
- Use a message where all four checks are `NOT_FOUND`; confirm the count line appears without check names.
- Switch English, Hindi, and Marathi; confirm default wording changes and evidence quotes stay exact.
- Turn Advanced details ON and OFF; confirm the technical dashboard appears and the simple view returns.
- Open Report this; confirm all four checks, findings, reasons, and limitations appear. Confirm URLs are defanged, private email fields stay out, and PDF download works.
- Use an example/reserved suspicious web address; confirm the outline and warning show plain wording and exact evidence.
- Use an HTML link with visible `example.com` and href `example.test`; confirm it is flagged only when the backend reports it, and both values appear as plain text.
- A clean email has no marks or interception. A LOW finding is marked but not intercepted.
- **Go back** and Esc keep you in Gmail. **Continue anyway** opens a new tab only after the button click.
- Open three messages quickly and confirm marks do not carry over. Confirm a Google `google.com/url?q=` wrapper matches.
- Turn Click Guard off and confirm marks disappear. With the backend stopped, Gmail should remain usable.
- Confirm gauge, loading, themes, reduced motion, and **Run another** work as before.
- Confirm `git diff --stat -- frontend backend` is empty and all email text is added as text nodes.
