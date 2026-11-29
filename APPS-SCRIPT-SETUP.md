# NYOTA Cohort 8 Contact Form — Google Apps Script Setup

The website contact form stores enquiries in a Google Sheet using a Google Apps Script Web App. The Apps Script source is in `Code.gs`; the website submits form data from `assets/js/main.js`.

## 1. Create the enquiries spreadsheet

1. Create a new Google Sheet in the Google account that will own the contact backend.
2. Give it a clear name, for example **NYOTA Cohort 8 Enquiries**.
3. Copy the spreadsheet ID from its URL. It is the value between `/d/` and `/edit`.

The script automatically creates a tab named **Enquiries** and adds its column headings on the first submission.

## 2. Create the Apps Script project

1. Visit https://script.google.com/ and create a new standalone project.
2. Name it **NYOTA Cohort 8 Contact API**.
3. Replace the contents of `Code.gs` with the complete code in this repository's `Code.gs`.
4. In Apps Script, open **Project Settings** → **Script Properties** → **Add script property**.
5. Add these properties:

| Property | Value |
|---|---|
| `SPREADSHEET_ID` | The spreadsheet ID copied in step 1 |
| `NOTIFICATION_EMAIL` | Optional email address that should receive new-enquiry alerts |

Do not put the spreadsheet ID or any credentials in the public website JavaScript.

## 3. Authorize and deploy

1. Save the project.
2. In **Project Settings** → **Script Properties**, add the spreadsheet property first. Then select the `setup` function from the function selector and click **Run** once. Approve the Google Sheets and email permissions. The setup function creates the Enquiries tab and checks the optional email-notification permission.
3. Click **Deploy** → **New deployment**.
4. Select the gear icon and choose **Web app**.
5. Set **Execute as** to **Me**.
6. Set **Who has access** to **Anyone** so visitors can submit without signing into Google.
7. Click **Deploy** and copy the Web App URL. It should end in `/exec`.

The script writes to the spreadsheet as the deploying Google account. Keep the spreadsheet private; do not publish it to the web.

## 4. Connect the website

1. Open `assets/js/main.js` in this repository.
2. Find `PASTE_YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE`.
3. Replace that exact placeholder with your deployed Web App URL, keeping the quotation marks.
4. Commit the change to `main`.

Example format (use your own URL, not this example):

```js
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec";
```

## 5. Test end-to-end

1. Open the live website's Contact page.
2. Submit a test enquiry using an email address you can access.
3. Open the private Google Sheet and confirm a new row appears in the **Enquiries** tab.
4. If `NOTIFICATION_EMAIL` is configured, check that inbox too.
5. If you change Apps Script code later, use **Deploy** → **Manage deployments** → **Edit** → **New version** → **Deploy**. The Web App URL normally remains the same for an edited deployment.

## Security and browser limitations

- The server validates required fields and maximum lengths.
- A hidden honeypot field filters basic automated submissions.
- A per-email daily limit is applied using Apps Script cache (up to five accepted submissions per email per day).
- Visitor-controlled values are protected against spreadsheet formula injection.
- The website uses a simple URL-encoded POST with `mode: "no-cors"` to avoid browser preflight/CORS issues with Apps Script. Browsers intentionally hide the response body for this request. The page can report that the request was dispatched, but **cannot prove that Google Sheets stored it**. Always verify the test row in the spreadsheet.
- This public form is not an identity-verification system. The per-email limit is a basic abuse control, not strong authentication.
- Do not collect passwords, payment details, national ID numbers or confidential personal data through this form.

## Files

- `Code.gs` — Google Apps Script server-side endpoint.
- `assets/js/main.js` — frontend form submission and existing site interactions.
- `contact.html` — contact form interface.
