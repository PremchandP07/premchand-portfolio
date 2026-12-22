/**
 * Google Apps Script — Portfolio contact form mailer (100% free).
 * Deploy as Web App: Execute as "Me", Who has access "Anyone".
 * Frontend: src/lib/apps-script-contact.ts POSTs JSON (Content-Type text/plain)
 * and treats the request as delivered only when the response is {"ok":true}.
 */
var RECIPIENT = 'premchandp.cse@gmail.com';
var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function doGet(e) {
  return ContentService.createTextOutput('Contact mailer is running.')
    .setMimeType(ContentService.MimeType.TEXT);
}

function doPost(e) {
  var data;
  try {
    data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (parseError) {
    return json({ ok: false, error: 'Invalid request format.' });
  }

  // Honeypot spam check (hidden "website" field must stay empty).
  if (data.website) {
    return json({ ok: false, error: 'Unable to process this submission.' });
  }

  var name = clean(data.name, 100);
  var email = clean(data.email, 254);
  var subject = clean(data.subject, 160).replace(/[\r\n]+/g, ' ');
  var message = String(data.message || '').trim();

  if (!name || !email || !subject || !message) {
    return json({ ok: false, error: 'Please fill in all required fields.' });
  }
  if (name.length < 2) return json({ ok: false, error: 'Please enter your full name.' });
  if (!EMAIL_PATTERN.test(email)) return json({ ok: false, error: 'Please enter a valid email address.' });
  if (subject.length < 2) return json({ ok: false, error: 'Please enter a subject.' });
  if (message.length < 10) return json({ ok: false, error: 'Your message must be at least 10 characters.' });
  if (message.length > 4000) return json({ ok: false, error: 'Your message must be under 4000 characters.' });

  var submittedAt = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'dd MMM yyyy, hh:mm:ss a') + ' IST';

  var body =
    'New message from your portfolio contact form\n\n' +
    'Name: ' + name + '\n' +
    'Email: ' + email + '\n' +
    'Subject: ' + subject + '\n' +
    'Submitted: ' + submittedAt + '\n\n' +
    'Message:\n' + message + '\n';

  try {
    MailApp.sendEmail({
      to: RECIPIENT,
      replyTo: email,
      name: 'Portfolio Contact',
      subject: '[Portfolio Contact] ' + subject,
      body: body
    });
  } catch (sendError) {
    console.error('MailApp.sendEmail failed: ' + sendError);
    return json({ ok: false, error: 'Email delivery failed. Please try again shortly.' });
  }

  return json({ ok: true, message: 'Email sent successfully.', submittedAt: submittedAt });
}

function clean(value, maxLength) {
  return String(value || '').replace(/[\r\n\u0000]+/g, ' ').trim().slice(0, maxLength);
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
