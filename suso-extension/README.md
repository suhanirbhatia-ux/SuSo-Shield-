# SuSo Shield Chrome extension

This unpacked Manifest V3 extension reads the currently open message in Gmail or Outlook Web and submits its subject, sender, and body to `POST /api/analyze/text`. Click Guard uses only the returned `urls[]` findings; it does not visit message links.

## Click Guard

Click Guard is enabled by default and can be switched off in the popup. It outlines only message-body links reported in the backend response. Matching unwraps Google `url?q=` and `data-saferedirecturl`, compares normalized URLs exactly, then allows an exact hostname match against a finding's non-null `domain`. The extension performs string matching only and does not infer URL risks. HIGH and MEDIUM matches show a warning; LOW matches are marked without interception. `ALLOW_CONTINUE` in `guard.js` controls whether the dialog offers **Continue anyway** (default `true`); continuing opens a new tab only after the user clicks that button.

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

## Reload and manual checks

After updating, open `chrome://extensions`, click **Reload** on SuSo Shield, then refresh the Gmail tab and open a message. Scan it from the popup before checking Click Guard.

- Use an example/reserved IP-literal URL; confirm the outline and warning show backend description and evidence.
- Use an HTML link with visible `example.com` and href `example.test`; confirm it is flagged only when the backend reports it, and both values appear as plain text.
- A clean email has no marks or interception. A LOW finding is marked but not intercepted.
- **Go back** and Esc keep you in Gmail. **Continue anyway** opens a new tab only after the button click.
- Open three messages quickly and confirm marks do not carry over. Confirm a Google `google.com/url?q=` wrapper matches.
- Turn Click Guard off and confirm marks disappear. With the backend stopped, Gmail should remain usable.
- Confirm `git diff --stat -- frontend backend` is empty and extension source contains no `innerHTML`.
