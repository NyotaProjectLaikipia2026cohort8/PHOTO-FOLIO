/**
 * NYOTA Laikipia County Cohort 8 — Contact Form API
 *
 * Deploy as a Google Apps Script Web App:
 * Execute as: Me
 * Who has access: Anyone
 *
 * Required Script Property:
 * SPREADSHEET_ID = ID of the Google Sheet used for enquiries
 *
 * Optional Script Property:
 * NOTIFICATION_EMAIL = email address to receive new-enquiry alerts
 */

const CONFIG = Object.freeze({
  SHEET_NAME: 'Enquiries',
  HEADERS: ['Timestamp', 'Name', 'Email', 'Topic', 'Subject', 'Message', 'Source'],
  MAX_PER_EMAIL_PER_DAY: 5,
  MAX_NAME: 100,
  MAX_EMAIL: 160,
  MAX_TOPIC: 100,
  MAX_SUBJECT: 140,
  MAX_MESSAGE: 4000
});

function setup() {
  const spreadsheetId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!spreadsheetId) throw new Error('Add SPREADSHEET_ID in Project Settings → Script Properties first.');
  const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
  let sheet = spreadsheet.getSheetByName(CONFIG.SHEET_NAME);
  if (!sheet) sheet = spreadsheet.insertSheet(CONFIG.SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(CONFIG.HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, CONFIG.HEADERS.length).setFontWeight('bold');
  }
  // Request the optional email-notification authorization during setup.
  MailApp.getRemainingDailyQuota();
  return 'Setup complete. Spreadsheet connected: ' + spreadsheet.getName();
}

function doGet() {
  return jsonOutput_({
    ok: true,
    service: 'NYOTA Cohort 8 Contact API',
    message: 'Contact endpoint is running. Submit enquiries using the website form.'
  });
}

function doPost(e) {
  try {
    const data = (e && e.parameter) ? e.parameter : {};

    // Quietly accept bot traps without storing or notifying.
    if (String(data.website || '').trim()) {
      return jsonOutput_({ ok: true, message: 'Received.' });
    }

    const enquiry = validateEnquiry_(data);
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);

    try {
      enforceRateLimit_(enquiry.email);
      const spreadsheetId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
      if (!spreadsheetId) throw new Error('The administrator has not configured the spreadsheet.');

      const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
      let sheet = spreadsheet.getSheetByName(CONFIG.SHEET_NAME);
      if (!sheet) {
        sheet = spreadsheet.insertSheet(CONFIG.SHEET_NAME);
        sheet.appendRow(CONFIG.HEADERS);
        sheet.setFrozenRows(1);
        sheet.getRange(1, 1, 1, CONFIG.HEADERS.length).setFontWeight('bold');
      } else if (sheet.getLastRow() === 0) {
        sheet.appendRow(CONFIG.HEADERS);
        sheet.setFrozenRows(1);
      }

      sheet.appendRow([
        new Date(),
        safeCell_(enquiry.name),
        safeCell_(enquiry.email),
        safeCell_(enquiry.topic),
        safeCell_(enquiry.subject),
        safeCell_(enquiry.message),
        'NYOTA Cohort 8 Visual Chronicle'
      ]);

      notifyAdministrator_(enquiry);
    } finally {
      lock.releaseLock();
    }

    return jsonOutput_({ ok: true, message: 'Your enquiry has been received.' });
  } catch (error) {
    console.error('Contact form error: ' + (error && error.stack ? error.stack : error));
    return jsonOutput_({
      ok: false,
      message: 'We could not process your enquiry. Please email samterrencekabatha@gmail.com directly.'
    });
  }
}

function validateEnquiry_(data) {
  const value = key => String(data[key] || '').trim();
  const enquiry = {
    name: value('name'),
    email: value('email').toLowerCase(),
    topic: value('topic'),
    subject: value('subject') || value('topic'),
    message: value('message')
  };

  if (!enquiry.name || enquiry.name.length > CONFIG.MAX_NAME) throw new Error('Invalid name.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(enquiry.email) || enquiry.email.length > CONFIG.MAX_EMAIL) {
    throw new Error('Invalid email address.');
  }
  if (!enquiry.topic || enquiry.topic.length > CONFIG.MAX_TOPIC) throw new Error('Invalid enquiry topic.');
  if (enquiry.subject.length > CONFIG.MAX_SUBJECT) throw new Error('Subject is too long.');
  if (!enquiry.message || enquiry.message.length > CONFIG.MAX_MESSAGE) throw new Error('Invalid message.');
  return enquiry;
}

function enforceRateLimit_(email) {
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, email);
  const key = 'contact_' + Utilities.base64EncodeWebSafe(digest).slice(0, 40);
  const cache = CacheService.getScriptCache();
  const count = Number(cache.get(key) || 0);
  if (count >= CONFIG.MAX_PER_EMAIL_PER_DAY) {
    throw new Error('Daily enquiry limit reached for this email address.');
  }
  cache.put(key, String(count + 1), 86400);
}

function safeCell_(value) {
  // Prevent spreadsheet formula injection from visitor-controlled values.
  const text = String(value || '');
  return /^[=+@\-]/.test(text) ? "'" + text : text;
}

function notifyAdministrator_(enquiry) {
  const recipient = PropertiesService.getScriptProperties().getProperty('NOTIFICATION_EMAIL');
  if (!recipient) return;

  const subject = '[NYOTA Cohort 8] New contact enquiry: ' + enquiry.subject;
  const body = [
    'A new enquiry was received through the NYOTA Cohort 8 Visual Chronicle.',
    '',
    'Name: ' + enquiry.name,
    'Email: ' + enquiry.email,
    'Topic: ' + enquiry.topic,
    'Subject: ' + enquiry.subject,
    '',
    'Message:',
    enquiry.message
  ].join('\n');

  MailApp.sendEmail(recipient, subject, body, { replyTo: enquiry.email, name: 'NYOTA Cohort 8 Contact Desk' });
}

function jsonOutput_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
