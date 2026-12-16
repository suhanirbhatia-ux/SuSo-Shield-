# SuSo Shield Chrome extension

This unpacked Manifest V3 extension reads the currently open message in Gmail or Outlook Web and submits its subject, sender, and body to `POST /api/analyze/text`. Click Guard uses only the returned `urls[]` findings; it does not visit message links.

## Click Guard

Click Guard is enabled by default and can be switched off in the popup. It outlines only message-body links reported in the backend response. Matching unwraps Google `url?q=` and `data-saferedirecturl`, compares normalized URLs exactly, then allows an exact hostname match against a finding's non-null `domain`. The extension performs string matching only and does not infer URL risks. HIGH and MEDIUM matches show a warning; LOW matches are marked without interception. `ALLOW_CONTINUE` in `guard.js` controls whether the dialog offers **Continue anyway** (default `true`); continuing opens a new tab only after the user clicks that button.

## Link anatomy

The warning dialog shows a default-open **Link anatomy** section for the normalized destination of each matching backend finding. A second, collapsed view appears when the message's visible link text itself parses as a web URL. The popup has a **Show link anatomy** toggle on each URL finding card. These views split the displayed string into scheme, user information, host labels, port, path, query, and fragment. Only host labels matching the backend finding's `domain` receive the **Reported by analysis** style; exact evidence substrings receive a separate dotted underline. The parser is local string handling only: it does not fetch, resolve, preview, open, or follow any URL.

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

## Plain language mode

The popup starts in English with **Plain language: ON**. Use **English**, **हिन्दी**, or **मराठी** to change the language, and use the plain language switch to hide or show only the extra explanations. Both choices are saved in `chrome.storage.local` as `lang` and `plainMode`. Changing language redraws the current result locally and does not send another backend request. The Click Guard dialog reads the same settings and updates if they change while it is open.

Original backend summaries, reasons, finding descriptions, evidence, status values, scores, and limitations remain as returned. Friendly notes are added underneath findings. Unknown `finding_type` values use the generic safety note. Email-derived and backend-derived text is inserted as text nodes.

To add a finding type, first confirm that the backend analyzer emits it, add it to `i18n/FINDING_TYPES.md`, then add `{ title, what, todo }` under that key in `EXPLANATIONS.en`, `EXPLANATIONS.hi`, and `EXPLANATIONS.mr` in `i18n.js`. Keep explanations general and do not repeat evidence quotes. Verify the inventory and translations with:

```sh
node suso-extension/i18n/check-i18n.js
```

The fixed status vocabulary and its glossary are checked by the same script.

## Design, themes, and motion

All shared color tokens are defined in `theme.css`; popup styles and the existing Shadow DOM surfaces read those variables. In **Auto**, the popup follows the operating system color preference. In-page surfaces estimate Gmail or Outlook's theme from the computed message background, falling back to the operating system setting when the page color is transparent or unreadable. Photo backgrounds and overlays can make that estimate unreliable; choose **Light** or **Dark** in the popup when needed. The choice is saved in `chrome.storage.local` as `themeMode`. In-page surfaces update after page theme or message changes.

The result banner appears in the webmail page after a popup-triggered scan; this extension does not automatically scan messages when opened. The popup and banner show an indeterminate scan line with **Analysing…**, changing to **Still working…** after eight seconds. If the backend request fails, the popup keeps its existing error state and the banner closes. The score number is shown at its returned value while only the gauge arc animates. With the operating system's reduced-motion setting enabled, the arc is immediate and loading is static. Windows forced-colors mode uses system colors and visible borders.

Finding cards put the exact backend evidence in a monospace block first, followed by severity/type and the backend description. Long evidence can be expanded. Localized finding titles and plain-language notes appear when available; the raw backend finding type remains visible alongside a localized title.

## Run checks

These dependency-free Node checks cover token contrast in both themes, gauge geometry, page-theme luminance parsing, existing extension helpers, and localization completeness:

```sh
node suso-extension/tests/contrast.test.js
node suso-extension/tests/sender-memory.test.js
node suso-extension/tests/report.test.js
node suso-extension/tests/url-anatomy.test.js
node suso-extension/i18n/check-i18n.js
```

## Sender Memory

When **Remember senders on this device** is enabled, the extension stores a versioned `senderMemory` object in `chrome.storage.local`. It contains only a normalized sender address and that sender's first/last scan times plus up to 20 `{ t, level, score, msgKey }` entries. It never stores message content, subject, recipient, URLs, evidence or headers. History is local to this browser profile and is never sent to the backend. The popup note is context only and never changes analysis results. Turn the setting off to stop reading and writing history. Use **Clear sender history** and confirm to remove all senders, or **Forget this sender** to remove one sender.

## Report This

**Report this** creates a plain-text preview from the current backend result and the selected checkboxes. It includes the returned risk result, finding types/severities/descriptions, authentication and routing statuses, and up to the first two limitations. Optional URLs are defanged before being placed in the preview; evidence quotes, sender, subject and Analysis ID are separately controlled. It does not include the message body, raw headers, attachments or recipient. Copying uses the clipboard with a select-to-copy fallback. The IT email address is blank until set by the user; the email action opens a mail draft only after a click and shortens long drafts. It never sends automatically.

Official reporting contacts are static in `report-config.js`, dated **2026-12-16**. Re-verify them before a demo; do not add contacts from message content. Only those official static website buttons can open pages, and only after a click.

## Reload and manual checks

After updating, open `chrome://extensions`, click **Reload** on SuSo Shield, then refresh the Gmail tab and open a message. Scan it from the popup before checking Click Guard. For this change, verify English/Hindi/Marathi switching, Link anatomy, Sender Memory, and Report This. Run the pure JavaScript tests and localization check with `node suso-extension/tests/sender-memory.test.js`, `node suso-extension/tests/report.test.js`, `node suso-extension/tests/url-anatomy.test.js`, and `node suso-extension/i18n/check-i18n.js`.

- Use an example/reserved IP-literal URL; confirm the outline and warning show backend description and evidence.
- Use an HTML link with visible `example.com` and href `example.test`; confirm it is flagged only when the backend reports it, and both values appear as plain text.
- A clean email has no marks or interception. A LOW finding is marked but not intercepted.
- **Go back** and Esc keep you in Gmail. **Continue anyway** opens a new tab only after the button click.
- Open three messages quickly and confirm marks do not carry over. Confirm a Google `google.com/url?q=` wrapper matches.
- Turn Click Guard off and confirm marks disappear. With the backend stopped, Gmail should remain usable.
- Confirm `git diff --stat -- frontend backend` is empty and extension source inserts message text only as text nodes.
