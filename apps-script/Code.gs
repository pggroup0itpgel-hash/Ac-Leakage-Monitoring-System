/**
 * AC Leakage - Apps Script OTP + Sheet Sync API
 * Deploy as Web App:
 * - Execute as: Me
 * - Who has access: Anyone
 */

const SHEET_ID = '1yecFSz_FrKQ0UFsavuwZjL_-AwvHTJbyx6_NMT9fN6M';
const OTP_TTL_MS = 10 * 60 * 1000;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
// IT admins that must always receive OTP (also auto-added to `admins` tab if missing).
const BOOTSTRAP_IT_ADMIN_EMAILS = ['verify.software2040@pgel.in'];
// OTP emails are sent FROM this address (requires Gmail "Send mail as" on script owner, or deploy as this user).
const DEFAULT_OTP_SENDER_EMAIL = 'verify.software2040@pgel.in';
const DEFAULT_OTP_SENDER_NAME = 'AC Leakage Monitoring';
const FIREBASE_RTDB_URL = 'https://ac-leakage-monitor-418ed-default-rtdb.asia-southeast1.firebasedatabase.app';

const TAB = {
  activity: 'activity_logs',
  admins: 'admins',
  employees: 'employees',
  settings: 'settings',
  locations: 'locations',
  plants: 'plants',
  lines: 'lines',
  defects: 'defects',
  otp: 'otp',
  reports: 'defectreports_locationplantwise',
  productCatalog: 'product_catalog',
  uiSettings: 'ui_settings',
  setupSheet: 'setup_sheet',
  monthlySettings: 'monthly_report_settings',
  emailLogs: 'email_activity_logs',
  operatorsByPlant: 'operators_by_plant',
  operatorAliases: 'operator_aliases'
};

const DEFAULT_OPERATORS_BY_PLANT = {
  BHIWADI: {
    'NGM(4020)': [
      'Abhishek', 'Amit', 'Amit Kumar', 'Anil', 'Antima', 'Anuj', 'Arvind', 'Ashish', 'Badal', 'Basant Pandey',
      'Bhupendra', 'Deepak', 'Deepshika', 'Dev Singh', 'Dharmendra', 'Dinesh', 'Dinesh Kumar', 'Durgesh',
      'Ghanshyam', 'Harsh', 'Himanshu', 'Jagnarayan', 'Jitendra', 'Kaushal', 'Lalit', 'Mahesh', 'Manish',
      'Mohit', 'Mukesh', 'Narendra', 'Nitesh', 'Parvez', 'Pawan', 'Pinku', 'Pintu', 'Radhe', 'Rahul', 'Raju',
      'Ramesh', 'Ritesh', 'Ritik', 'Rohan', 'Rohit', 'Roshan', 'Santosh', 'Satish', 'Satyendra', 'Sonu',
      'Sumit', 'Suraj', 'Suresh', 'Tarun', 'Tarun Pandey', 'Umesh', 'Vikas', 'Vikash', 'Vinod', 'Visamber',
      'Vishal', 'Yuvraj'
    ],
    'PGTL(2040)': [
      'Abhishek', 'Amrit', 'Anikesh', 'Anish', 'Anish Prakash', 'Anjali', 'Anurag', 'Bhagwati', 'Brajesh',
      'Chhotelal', 'Dip Raj', 'Divakar', 'Gautam', 'Guddi', 'Hari Ram', 'Harpet', 'Jaypal', 'Jitendra',
      'Jitendra Kumar', 'Kuldeep', 'Kushum', 'Lalita', 'Laxman', 'Manish', 'Mukesh', 'Mukesh Kumar', 'Neeraj',
      'Nitesh', 'Pankaj', 'Prem Pal', 'Priyanshu', 'Rahul', 'Rajesh', 'Rajesh Kumar', 'Raju', 'Ravi', 'Reetesh',
      'Rishu', 'Rohit', 'Roshan', 'Sachin', 'Sharmila', 'Shivam', 'SK', 'Sonu', 'Sunita', 'Suraj', 'Tinku',
      'Umesh', 'Vijay', 'Vikas', 'Vikas Kumar', 'Vikash', 'Vikash Kumar', 'Vipin'
    ]
  },
  Pune: {
    NGM: [
      'Aakash', 'Abhi Singh', 'Abhinandan', 'Abhinandan Singh', 'Aditya', 'Aditya Deshmukh', 'Ajay',
      'Akash Paswan', 'Akshay', 'Aman', 'Aman Kumar', 'Amit', 'Anjum Sheikh', 'Arjun', 'Arun', 'Arun Kumar',
      'Asha', 'Ashish', 'Avinash', 'Bablu', 'Badal', 'Balbir', 'Baliram', 'Balram Thakur', 'Balveer Singh',
      'Barman', 'Bhagwat', 'Bharman Kumar', 'Bhola', 'Bhulan Yadav', 'Bhupesh', 'Bhushan', 'Bhushan Lal',
      'Chandan', 'Chandan Kumar', 'Chhotu', 'Chikku', 'Deepak', 'Deshmukh', 'Deva', 'Devkumar', 'Dushyant',
      'Ganesh', 'Gauri Shankar', 'Goutam Kumar', 'Govind', 'Guddu', 'Gulshan', 'Gulshan Kumar', 'Hanuman',
      'Harishankar', 'Harpal', 'Hasan', 'Jitendra', 'Jitendra Nigam', 'Karan Yadav', 'Kundan', 'Lavkush',
      'Mangesh', 'Manish', 'Manjeet', 'Manjeet Rawat', 'Mayur', 'MD Sufiyan', 'Mofijul', 'Mukesh', 'Nagendra',
      'Nameez', 'Namesh', 'Nandlal', 'Narendra', 'Naveen', 'Nitesh', 'Om Prakash', 'Pankaj', 'Pankaj Das',
      'Pappu', 'Pawan', 'Pintu', 'Popat', 'Pradeep', 'Prashant', 'Praveen', 'Prem', 'Rahul', 'Rajesh Jha',
      'Rajnish', 'Rakesh', 'Ram', 'Rama', 'Ramchandra', 'Ramesh', 'Rameshwar', 'Ramya', 'Rava', 'Ravan',
      'Ravi', 'Rinku', 'Rinku Devi', 'Robine', 'Roman', 'Roman Lal', 'Sagar', 'Sajid', 'Sandeep', 'Sanjay',
      'Sanjeev', 'Saroj', 'Sartaj', 'Sarwan', 'Sateer Ahmed', 'Satendra', 'Sathyabhan', 'Satish',
      'Satya Prabha Panda', 'Satyabrata Panda', 'Satyam', 'Saurabh', 'Shabbir', 'Shani', 'Shankar',
      'Shiv Kumar', 'Shiva', 'Shyam', 'Shyam Kumar', 'Sohail', 'Sufiyan', 'Sujit', 'Sunny', 'Suraj',
      'Surendra', 'Suresh', 'Swapnil Bade', 'Swatantra', 'Swatantra Nigam', 'Tinku', 'Tirendar', 'Toofan',
      'Vicky', 'Vikas', 'Vikash', 'Vikram', 'Vimal', 'Vishal', 'Vishwakarma', 'Yogesh', 'Yogesh Jagrap'
    ],
    PGTL: [
      'Aakash', 'Abhay', 'Abhay Gupta', 'Akash Paswan', 'Akram', 'Akram Kumar', 'Aman', 'Amit', 'Amit Murmu',
      'Amrish', 'Ankit', 'Ankit Pandey', 'Anup', 'Anup Kumar', 'Arjun', 'Arun', 'Arun Kumar', 'Avinash',
      'Bablu', 'Badal', 'Badal Kumar', 'Balbir', 'Balbir Singh', 'Baliram', 'Baliram Thakur', 'Balram',
      'Balram Thakur', 'Bhavesh', 'Bhim', 'Bhola', 'Chandan', 'Chhotu', 'Chotu Kumar', 'Deepak',
      'Deepak Singh', 'Deepu', 'Devidin', 'Dheeraj', 'Dipanshu', 'Durgesh', 'Eaklak', 'Ganesh', 'Govind',
      'Guddu', 'Gulshan', 'Gulshan Kumar', 'Harishankar', 'Harpal', 'Hasan', 'Indea Seah', 'Indrajeet',
      'Jitendra', 'Kamal', 'Kamal Singh', 'Kamesur', 'Karan', 'Karod', 'Lal Singh', 'Manish', 'Manjeet',
      'Mofijul', 'Mukesh', 'Nagendra', 'Nandkishor', 'Nandlal', 'Nitesh', 'Nitish', 'Om Prakash', 'Pankaj',
      'Pappu', 'Pawan', 'Pintu', 'Pradeep', 'Prakash', 'Prashant', 'Prathum', 'Prem', 'Premchand',
      'Purpraful', 'Raghuvir', 'Rahul', 'Rajesh', 'Rajesh Jha', 'Rajnish', 'Rakesh', 'Ram', 'Ramchandra',
      'Rameshwar Khade', 'Ramkesh', 'Ravi', 'Ravindra', 'Rinki', 'Rinku', 'Rinku Devi', 'Ritesh', 'Rupesh',
      'Sachin', 'Sahil', 'Sajit Kumar', 'Sambhu', 'Sams Nizami', 'Sandeep', 'Sandeep Singh', 'Sanjay',
      'Sanni', 'Sartaj', 'Sarwan', 'Sarven Kumar', 'Satendra', 'Satish', 'Satyam', 'Shailendra', 'Shankar',
      'Shashussani', 'Shiv Kumar', 'Shiva', 'Shivshankar', 'Shubham', 'Siddharth', 'Sohail', 'Sujit',
      'Sundarlal', 'Suraj', 'Surendra', 'Surendra Kumar', 'Tinku', 'Varman', 'Vicky', 'Vikas', 'Vikash',
      'Vikram', 'Vishal', 'Vishwakarma'
    ]
  }
};

function doPost(e) {
  try {
    const payload = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const action = String(payload.action || '').trim();
    let result;

    if (action === 'sendOtp') result = sendOtp_(payload);
    else if (action === 'verifyOtp') result = verifyOtp_(payload);
    else if (action === 'getConfig') result = getConfig_(payload);
    else if (action === 'syncSettings') result = syncSettings_(payload);
    else if (action === 'syncDefectReport') result = syncDefectReport_(payload);
    else if (action === 'logActivity') result = logActivity_(payload);
    else if (action === 'getActivityLogs') result = getActivityLogs_(payload);
    else if (action === 'getEmailLogs') result = getEmailLogs_(payload);
    else if (action === 'getDefectReports') result = getDefectReports_(payload);
    else if (action === 'getMonthlyReportSettings') result = getMonthlyReportSettings_(payload);
    else if (action === 'saveMonthlyReportSettings') result = saveMonthlyReportSettings_(payload);
    else if (action === 'previewMonthlyReport') result = previewMonthlyReport_(payload);
    else if (action === 'sendMonthlyReports') result = sendMonthlyPlantLeakageReports(payload);
    else if (action === 'setupMonthlyTrigger') result = setupMonthlyReportTrigger_(payload);
    else if (action === 'applySetupSheet') result = applySetupSheet_(payload);
    else if (action === 'listPlantOperators') result = listAllPlantOperators();
    else if (action === 'migrateOperatorNames') result = migrateLegacyOperatorNames(payload);
    else if (action === 'getStatus') result = getStatus_(payload);
    else throw new Error('Unsupported action: ' + action);

    return json_(Object.assign({ ok: true }, result || {}));
  } catch (err) {
    return json_({ ok: false, error: err.message || 'Unknown error' });
  }
}

function json_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function normalizeEmail_(email) {
  return String(email || '').trim().toLowerCase();
}

function generateOtp_() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function randomToken_() {
  return Utilities.getUuid() + '-' + Utilities.getUuid();
}

function getSheet_() {
  const props = PropertiesService.getScriptProperties();
  const propId = String(props.getProperty('SHEET_ID') || '').trim();
  const id = (SHEET_ID && SHEET_ID !== 'PASTE_YOUR_GOOGLE_SHEET_ID_HERE') ? SHEET_ID : propId;
  if (!id) {
    throw new Error('Google Sheet is not configured. Set SHEET_ID in Code.gs or in Apps Script Project Settings → Script properties (key: SHEET_ID).');
  }
  return SpreadsheetApp.openById(id);
}

function getStatus_() {
  const props = PropertiesService.getScriptProperties();
  const propId = String(props.getProperty('SHEET_ID') || '').trim();
  const configured = (!!SHEET_ID && SHEET_ID !== 'PASTE_YOUR_GOOGLE_SHEET_ID_HERE') || !!propId;
  const tabs = Object.keys(TAB).map((k) => TAB[k]);
  const sender = getOtpSender_();
  let scriptOwner = '';
  try { scriptOwner = Session.getActiveUser().getEmail() || ''; } catch (_) {}
  let remainingEmailQuota = null;
  try { remainingEmailQuota = MailApp.getRemainingDailyQuota(); } catch (_) {}
  return {
    serverTime: new Date().toISOString(),
    sheetConfigured: configured,
    requiredTabs: tabs,
    otpSenderEmail: sender.email,
    otpSenderName: sender.name,
    scriptOwnerEmail: scriptOwner,
    remainingEmailQuota: remainingEmailQuota
  };
}

function getUiSetting_(key) {
  const sh = ensureTab_(TAB.uiSettings, ['key', 'value', 'updatedAt']);
  const values = sh.getDataRange().getValues();
  const want = String(key || '').trim();
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][0] || '').trim() === want) return String(values[i][1] || '').trim();
  }
  return '';
}

function setUiSetting_(key, value) {
  const sh = ensureTab_(TAB.uiSettings, ['key', 'value', 'updatedAt']);
  const values = sh.getDataRange().getValues();
  const want = String(key || '').trim();
  for (let i = 1; i < values.length; i++) {
    if (String(values[i][0] || '').trim() === want) {
      sh.getRange(i + 1, 2).setValue(value);
      sh.getRange(i + 1, 3).setValue(new Date());
      return;
    }
  }
  sh.appendRow([want, value, new Date()]);
}

function getOtpSender_() {
  const props = PropertiesService.getScriptProperties();
  const email = normalizeEmail_(
    getUiSetting_('otpSenderEmail') ||
    props.getProperty('OTP_SENDER_EMAIL') ||
    DEFAULT_OTP_SENDER_EMAIL
  );
  const name = String(
    getUiSetting_('otpSenderName') ||
    props.getProperty('OTP_SENDER_NAME') ||
    DEFAULT_OTP_SENDER_NAME
  ).trim() || DEFAULT_OTP_SENDER_NAME;
  return { email: email, name: name };
}

function ensureOtpSenderUiSettings_() {
  const legacyWrongSender = 'verify.software.2040@pgel.in';
  const current = normalizeEmail_(getUiSetting_('otpSenderEmail'));
  if (!current || current === normalizeEmail_(legacyWrongSender)) {
    setUiSetting_('otpSenderEmail', DEFAULT_OTP_SENDER_EMAIL);
  }
  if (!getUiSetting_('otpSenderName')) setUiSetting_('otpSenderName', DEFAULT_OTP_SENDER_NAME);
}

function sendOtpEmail_(toEmail, subject, htmlBody) {
  sendSystemEmail_(toEmail, '', subject, htmlBody);
}

function normalizeEmailList_(input) {
  let rawList = [];
  if (!input) return [];
  if (Array.isArray(input)) {
    rawList = input.map((e) => normalizeEmail_(e)).filter(Boolean);
  } else {
    rawList = String(input)
      .split(/[,;\s]+/)
      .map((e) => normalizeEmail_(e))
      .filter(Boolean);
  }
  const seen = {};
  const out = [];
  for (let i = 0; i < rawList.length; i++) {
    const email = rawList[i];
    if (!seen[email]) {
      seen[email] = true;
      out.push(email);
    }
  }
  return out;
}

let __operatorAliasesCache = null;
function getOperatorAliasesCached_(forceRefresh) {
  if (__operatorAliasesCache && !forceRefresh) return __operatorAliasesCache;
  const aliases = [];
  try {
    const sh = ensureTab_(TAB.operatorAliases, ['location', 'plant', 'fromName', 'toName', 'updatedAt']);
    const rows = sh.getDataRange().getValues();
    for (let i = 1; i < rows.length; i++) {
      const loc = String(rows[i][0] || '').trim() || '*';
      const plant = String(rows[i][1] || '').trim() || '*';
      const fromName = String(rows[i][2] || '').replace(/\s+/g, ' ').trim();
      const toName = String(rows[i][3] || '').replace(/\s+/g, ' ').trim();
      if (!fromName || !toName) continue;
      aliases.push({ location: loc, plant: plant, fromName: fromName, toName: toName });
    }
  } catch (_) {}
  __operatorAliasesCache = aliases;
  return aliases;
}

function normalizeOperatorName_(rawName, plant, location, aliases) {
  const cleaned = String(rawName == null ? '' : rawName).replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  const list = Array.isArray(aliases) ? aliases : getOperatorAliasesCached_(false);
  if (!list.length) return cleaned;
  const low = cleaned.toLowerCase();
  const canonPlant = canonicalPlantName_(plant || '');
  const canonLoc = canonicalLocationName_(location || '');
  for (let i = 0; i < list.length; i++) {
    const rule = list[i] || {};
    const ruleLoc = String(rule.location || '*').trim();
    const rulePlant = String(rule.plant || '*').trim();
    const fromLow = String(rule.fromName || '').replace(/\s+/g, ' ').trim().toLowerCase();
    const toClean = String(rule.toName || '').replace(/\s+/g, ' ').trim();
    if (!fromLow || !toClean || low !== fromLow) continue;
    const locOk = ruleLoc === '*' || !ruleLoc || canonicalLocationName_(ruleLoc) === canonLoc;
    const plantOk = rulePlant === '*' || !rulePlant || canonicalPlantName_(rulePlant).toLowerCase() === canonPlant.toLowerCase();
    if (locOk && plantOk) return toClean;
  }
  return cleaned;
}

function sendSystemEmail_(toEmails, ccEmails, subject, htmlBody, plainBody, attachments) {
  const sender = getOtpSender_();
  const toList = normalizeEmailList_(toEmails);
  const ccList = normalizeEmailList_(ccEmails);

  if (!toList.length) {
    throw new Error('At least one recipient (To) email is required.');
  }

  const toStr = toList.join(',');
  const ccStr = ccList.join(',');
  const plain = plainBody || 'Please view this message in an email client that supports HTML.';

  const mailOpts = {
    htmlBody: htmlBody,
    name: sender.name,
    replyTo: sender.email,
    from: sender.email
  };
  if (ccStr) mailOpts.cc = ccStr;
  if (attachments && attachments.length) mailOpts.attachments = attachments;

  try {
    GmailApp.sendEmail(toStr, subject, plain, mailOpts);
    return;
  } catch (gmailErr) {
    const gmailMsg = gmailErr && gmailErr.message ? gmailErr.message : String(gmailErr);
    if (/too many times|quota|limit/i.test(gmailMsg)) {
      let rem = '';
      try { rem = ' (Remaining daily quota: ' + MailApp.getRemainingDailyQuota() + ')'; } catch (_) {}
      throw new Error('Daily Google email quota exceeded' + rem + ': ' + gmailMsg);
    }
    try {
      const basicMailOpts = {
        to: toStr,
        subject: subject,
        htmlBody: htmlBody,
        body: plain,
        name: sender.name,
        replyTo: sender.email,
        from: sender.email
      };
      if (ccStr) basicMailOpts.cc = ccStr;
      if (attachments && attachments.length) basicMailOpts.attachments = attachments;
      MailApp.sendEmail(basicMailOpts);
      return;
    } catch (mailErr) {
      const mailMsg = mailErr && mailErr.message ? mailErr.message : String(mailErr);
      if (/too many times|quota|limit/i.test(mailMsg)) {
        let rem = '';
        try { rem = ' (Remaining daily quota: ' + MailApp.getRemainingDailyQuota() + ')'; } catch (_) {}
        throw new Error('Daily Google email quota exceeded' + rem + ': ' + mailMsg);
      }
      const aliasIssue = (gmailMsg + ' ' + mailMsg).toLowerCase();
      if (aliasIssue.indexOf('from') >= 0 || aliasIssue.indexOf('alias') >= 0 || aliasIssue.indexOf('address') >= 0) {
        const fallbackOpts = {
          to: toStr,
          subject: subject,
          htmlBody: htmlBody,
          body: plain,
          name: sender.name,
          replyTo: sender.email
        };
        if (ccStr) fallbackOpts.cc = ccStr;
        if (attachments && attachments.length) fallbackOpts.attachments = attachments;
        MailApp.sendEmail(fallbackOpts);
        return;
      }
      throw new Error(
        'Failed to send email to ' + toStr + ' (CC: ' + (ccStr || 'none') + '). ' +
        (mailMsg || gmailMsg)
      );
    }
  }
}

function ensureTab_(name, headers) {
  const ss = getSheet_();
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0 && headers && headers.length) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
  }
  return sh;
}

function appendRow_(tabName, headers, row) {
  const sh = ensureTab_(tabName, headers);
  sh.appendRow(row);
}

function getRowsAsObjects_(sh) {
  const values = sh.getDataRange().getValues();
  if (!values || values.length < 2) return [];
  const headers = values[0].map((h) => String(h || '').trim());
  const rows = [];
  for (let i = 1; i < values.length; i++) {
    const row = {};
    for (let j = 0; j < headers.length; j++) {
      if (!headers[j]) continue;
      row[headers[j]] = values[i][j];
    }
    rows.push(row);
  }
  return rows;
}

function getBootstrapAdminUsers_() {
  const out = {};
  BOOTSTRAP_IT_ADMIN_EMAILS.forEach(function(email) {
    const norm = normalizeEmail_(email);
    if (!norm) return;
    out[norm] = {
      email: norm,
      role: 'it_admin',
      allowedPlants: ['*'],
      allowedLocations: ['*'],
      canSubmitDefects: true
    };
  });
  return out;
}

function ensureBootstrapAdmins_() {
  const adminsSh = ensureTab_(TAB.admins, ['email', 'role', 'allowedPlants', 'allowedLocations', 'canSubmitDefects', 'updatedAt']);
  const values = adminsSh.getDataRange().getValues();
  const existing = {};
  for (let i = 1; i < values.length; i++) {
    const e = normalizeEmail_(values[i][0]);
    if (e) existing[e] = true;
  }
  const legacyWrongAdmin = normalizeEmail_('verify.software.2040@pgel.in');
  BOOTSTRAP_IT_ADMIN_EMAILS.forEach(function(email) {
    const norm = normalizeEmail_(email);
    if (!norm || existing[norm]) return;
    adminsSh.appendRow([norm, 'it_admin', '*', '*', 'true', new Date()]);
    existing[norm] = true;
  });
  if (legacyWrongAdmin && existing[legacyWrongAdmin] && !existing[normalizeEmail_(DEFAULT_OTP_SENDER_EMAIL)]) {
    adminsSh.appendRow([normalizeEmail_(DEFAULT_OTP_SENDER_EMAIL), 'it_admin', '*', '*', 'true', new Date()]);
  }
}

function getUsersFromSheetsByRole_() {
  ensureBootstrapAdmins_();
  const admins = ensureTab_(TAB.admins, ['email', 'role', 'allowedPlants', 'allowedLocations', 'canSubmitDefects', 'updatedAt']);
  const employees = ensureTab_(TAB.employees, ['email', 'role', 'allowedPlants', 'allowedLocations', 'canSubmitDefects', 'updatedAt']);

  const adminUsers = getBootstrapAdminUsers_();
  const employeeUsers = {};
  const load = (sh, defaultRole, target) => {
    const values = sh.getDataRange().getValues();
    for (let i = 1; i < values.length; i++) {
      const email = normalizeEmail_(values[i][0]);
      if (!email) continue;
      target[email] = {
        email: email,
        role: values[i][1] || defaultRole,
        allowedPlants: parseCsv_(values[i][2]) || ['*'],
        allowedLocations: parseCsv_(values[i][3]) || ['*'],
        canSubmitDefects: String(values[i][4]).toLowerCase() === 'false' ? false : true
      };
    }
  };
  load(admins, 'it_admin', adminUsers);
  load(employees, 'employee', employeeUsers);
  return { adminUsers, employeeUsers };
}

function getUsersFromSheets_() {
  const byRole = getUsersFromSheetsByRole_();
  return Object.assign({}, byRole.adminUsers, byRole.employeeUsers);
}

function resolveUserProfileForSource_(email, source) {
  const byRole = getUsersFromSheetsByRole_();
  const s = String(source || '').trim().toLowerCase();
  if (s === 'dashboard') return byRole.adminUsers[email] || null;
  if (s === 'qr-report' || s === 'qr') return byRole.employeeUsers[email] || byRole.adminUsers[email] || null;
  return byRole.adminUsers[email] || byRole.employeeUsers[email] || null;
}

function parseCsv_(v) {
  const s = String(v || '').trim();
  if (!s) return null;
  return s.split(',').map(x => x.trim()).filter(Boolean);
}

function findColIndex_(headers, possibleNames) {
  if (!headers || !headers.length) return -1;
  for (let i = 0; i < headers.length; i++) {
    const h = String(headers[i] || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    for (let j = 0; j < possibleNames.length; j++) {
      const target = possibleNames[j].toLowerCase().replace(/[^a-z0-9]/g, '');
      if (h === target) return i;
    }
  }
  return -1;
}

function getConfig_(payload) {
  payload = payload || {};
  const byRole = getUsersFromSheetsByRole_();
  const users = Object.assign({}, byRole.adminUsers, byRole.employeeUsers);
  const config = {
    users: {},
    plants: {},
    locations: {},
    scannerCards: [],
    defectMaster: {}
  };
  Object.keys(users).forEach((email) => {
    const u = users[email];
    config.users[email.replace(/\./g, ',')] = {
      email: u.email,
      role: u.role || 'employee',
      allowedPlants: u.allowedPlants || ['*'],
      allowedLocations: u.allowedLocations || ['*'],
      canSubmitDefects: u.canSubmitDefects !== false,
      canManageScanner: ['it_admin', 'full_access'].includes(u.role)
    };
  });
  config.adminUsers = {};
  config.employeeUsers = {};
  Object.keys(byRole.adminUsers).forEach((email) => {
    config.adminUsers[email.replace(/\./g, ',')] = byRole.adminUsers[email];
  });
  Object.keys(byRole.employeeUsers).forEach((email) => {
    config.employeeUsers[email.replace(/\./g, ',')] = byRole.employeeUsers[email];
  });

  const plantsSh = ensureTab_(TAB.plants, ['plant', 'location', 'updatedAt']);
  const locationsSh = ensureTab_(TAB.locations, ['location', 'plant', 'updatedAt']);
  const linesSh = ensureTab_(TAB.lines, ['plant', 'line', 'location', 'updatedAt']);
  const defectsSh = ensureTab_(TAB.defects, ['defectKey', 'configJson', 'updatedAt']);
  const productCatalogSh = ensureTab_(TAB.productCatalog, ['location', 'productName', 'linesCsv', 'defectsCsv', 'stagesCsv', 'jointsJson', 'image1', 'image2', 'updatedAt']);
  const uiSettingsSh = ensureTab_(TAB.uiSettings, ['key', 'value', 'updatedAt']);
  const setupSheetSh = ensureTab_(TAB.setupSheet, ['location', 'productName', 'linesCsv', 'defectsCsv', 'stagesCsv', 'jointsJson', 'image1', 'image2', 'updatedAt']);

  // 1. Read locations tab with dynamic header detection
  const locRows = locationsSh.getDataRange().getValues();
  if (locRows.length > 1) {
    const locHeaders = locRows[0];
    let locCol = findColIndex_(locHeaders, ['location', 'locationname', 'loc', 'city']);
    let plantCol = findColIndex_(locHeaders, ['plant', 'plantname', 'unit']);

    if (locCol < 0 && plantCol < 0) {
      locCol = 0;
      if (locHeaders.length > 1) {
        const h1 = String(locHeaders[1] || '').toLowerCase();
        if (h1.indexOf('plant') >= 0 || h1.indexOf('unit') >= 0) plantCol = 1;
      }
    } else if (locCol < 0) {
      locCol = plantCol === 0 ? 1 : 0;
    }

    for (let i = 1; i < locRows.length; i++) {
      const locVal = locCol >= 0 ? String(locRows[i][locCol] || '').trim() : '';
      const plantVal = plantCol >= 0 ? String(locRows[i][plantCol] || '').trim() : '';
      if (!locVal && !plantVal) continue;

      if (locVal) {
        config.locations[locVal] = config.locations[locVal] || { plants: {} };
      }
      if (plantVal) {
        config.plants[plantVal] = config.plants[plantVal] || { locations: [], lines: [] };
      }
      if (locVal && plantVal) {
        if (config.plants[plantVal].locations.indexOf(locVal) < 0) {
          config.plants[plantVal].locations.push(locVal);
        }
        config.locations[locVal].plants[plantVal] = config.locations[locVal].plants[plantVal] || { lines: [] };
      }
    }
  }

  // 2. Read plants tab with dynamic header detection
  const plantRows = plantsSh.getDataRange().getValues();
  if (plantRows.length > 1) {
    const pHeaders = plantRows[0];
    let plantCol = findColIndex_(pHeaders, ['plant', 'plantname', 'unit']);
    let locCol = findColIndex_(pHeaders, ['location', 'locationname', 'loc', 'city']);
    let linesCol = findColIndex_(pHeaders, ['line', 'lines', 'linescsv']);

    if (plantCol < 0) plantCol = 0;

    for (let i = 1; i < plantRows.length; i++) {
      const plantVal = String(plantRows[i][plantCol] || '').trim();
      if (!plantVal) continue;
      config.plants[plantVal] = config.plants[plantVal] || { locations: [], lines: [] };

      const locVal = locCol >= 0 ? String(plantRows[i][locCol] || '').trim() : '';
      if (locVal) {
        if (config.plants[plantVal].locations.indexOf(locVal) < 0) {
          config.plants[plantVal].locations.push(locVal);
        }
        config.locations[locVal] = config.locations[locVal] || { plants: {} };
        config.locations[locVal].plants[plantVal] = config.locations[locVal].plants[plantVal] || { lines: [] };
      }

      if (linesCol >= 0) {
        const lcsv = parseCsv_(plantRows[i][linesCol]) || [];
        lcsv.forEach(ln => {
          if (config.plants[plantVal].lines.indexOf(ln) < 0) config.plants[plantVal].lines.push(ln);
          if (locVal && config.locations[locVal].plants[plantVal]) {
            if (config.locations[locVal].plants[plantVal].lines.indexOf(ln) < 0) {
              config.locations[locVal].plants[plantVal].lines.push(ln);
            }
          }
        });
      }
    }
  }

  // 3. Read lines tab with dynamic header detection
  const lineRows = linesSh.getDataRange().getValues();
  if (lineRows.length > 1) {
    const lHeaders = lineRows[0];
    let plantCol = findColIndex_(lHeaders, ['plant', 'plantname', 'unit']);
    let lineCol = findColIndex_(lHeaders, ['line', 'linename', 'lines']);
    let locCol = findColIndex_(lHeaders, ['location', 'locationname', 'loc', 'city']);

    if (plantCol < 0 && lineCol < 0) {
      plantCol = 0;
      lineCol = 1;
    } else if (plantCol < 0) {
      plantCol = lineCol === 0 ? 1 : 0;
    } else if (lineCol < 0) {
      lineCol = plantCol === 0 ? 1 : 0;
    }

    for (let i = 1; i < lineRows.length; i++) {
      const plantVal = plantCol >= 0 ? String(lineRows[i][plantCol] || '').trim() : '';
      const lineVal = lineCol >= 0 ? String(lineRows[i][lineCol] || '').trim() : '';
      const locVal = locCol >= 0 ? String(lineRows[i][locCol] || '').trim() : '';
      if (!plantVal || !lineVal) continue;

      config.plants[plantVal] = config.plants[plantVal] || { locations: [], lines: [] };
      if (config.plants[plantVal].lines.indexOf(lineVal) < 0) config.plants[plantVal].lines.push(lineVal);

      if (locVal) {
        config.locations[locVal] = config.locations[locVal] || { plants: {} };
        config.locations[locVal].plants[plantVal] = config.locations[locVal].plants[plantVal] || { lines: [] };
        if (config.locations[locVal].plants[plantVal].lines.indexOf(lineVal) < 0) {
          config.locations[locVal].plants[plantVal].lines.push(lineVal);
        }
        if (config.plants[plantVal].locations.indexOf(locVal) < 0) {
          config.plants[plantVal].locations.push(locVal);
        }
      }
    }
  }

  // 4. Also discover active plants, locations, and operators from defect reports tab so no recorded data is missed
  config.operatorsFromData = {};
  const addDataOperator_ = function(locVal, plantVal, rawOp) {
    const p = canonicalPlantName_(plantVal || '');
    const l = String(locVal || '').trim() || 'Pune';
    if (!p) return;
    const op = normalizeOperatorName_(rawOp || '', p, l);
    if (!op || op.toLowerCase() === 'unknown' || op === '-') return;
    config.operatorsFromData[l] = config.operatorsFromData[l] || {};
    config.operatorsFromData[l][p] = config.operatorsFromData[l][p] || [];
    if (config.operatorsFromData[l][p].indexOf(op) < 0) {
      config.operatorsFromData[l][p].push(op);
    }
  };
  if (!payload.skipReportScan) {
  try {
    const repSh = ensureTab_(TAB.reports, ['timestamp', 'plant', 'location', 'line']);
    const repRows = repSh.getDataRange().getValues();
    for (let i = 1; i < repRows.length; i++) {
      const p = String(repRows[i][1] || '').trim();
      const l = String(repRows[i][2] || '').trim();
      const ln = String(repRows[i][3] || '').trim();
      const op = String(repRows[i][10] || '').trim();
      if (!p && !l) continue;
      if (p) {
        config.plants[p] = config.plants[p] || { locations: [], lines: [] };
        if (ln && config.plants[p].lines.indexOf(ln) < 0) config.plants[p].lines.push(ln);
      }
      if (l) {
        config.locations[l] = config.locations[l] || { plants: {} };
      }
      if (p && l) {
        if (config.plants[p].locations.indexOf(l) < 0) config.plants[p].locations.push(l);
        config.locations[l].plants[p] = config.locations[l].plants[p] || { lines: [] };
        if (ln && config.locations[l].plants[p].lines.indexOf(ln) < 0) {
          config.locations[l].plants[p].lines.push(ln);
        }
      }
      if (op) addDataOperator_(l, p, op);
    }
  } catch (_) {}
  }

  const defects = defectsSh.getDataRange().getValues();
  for (let i = 1; i < defects.length; i++) {
    const key = String(defects[i][0] || '').trim();
    if (!key) continue;
    try {
      config.defectMaster[key] = JSON.parse(String(defects[i][1] || '{}'));
    } catch (_) {
      config.defectMaster[key] = {};
    }
  }

  config.defectsByLocation = {};
  const dbSh = ensureTab_('defects_by_location', ['location', 'defectsCsv', 'updatedAt']);
  const dbv = dbSh.getDataRange().getValues();
  for (let i = 1; i < dbv.length; i++) {
    const loc = String(dbv[i][0] || '').trim();
    const csv = String(dbv[i][1] || '').trim();
    if (!loc) continue;
    config.defectsByLocation[loc] = csv ? csv.split(',').map(function (s) { return s.trim(); }).filter(Boolean) : ['Assembly Line Defect', 'Headershop Defect', 'HE Shop Defect'];
  }
  config.productCatalog = {};
  config.productCatalogByLocation = {};
  config.uiSecurity = { settingsPin: '1234', excelPin: '1234' };
  const uiRows = uiSettingsSh.getDataRange().getValues();
  for (let i = 1; i < uiRows.length; i++) {
    const key = String(uiRows[i][0] || '').trim();
    const value = String(uiRows[i][1] || '').trim();
    if (!key) continue;
    if (key === 'settingsPin') config.uiSecurity.settingsPin = value || '1234';
    if (key === 'excelPin') config.uiSecurity.excelPin = value || '1234';
    if (key === 'otpSenderEmail') config.otpSenderEmail = value || DEFAULT_OTP_SENDER_EMAIL;
    if (key === 'otpSenderName') config.otpSenderName = value || DEFAULT_OTP_SENDER_NAME;
  }
  const pcv = productCatalogSh.getDataRange().getValues();
  for (let i = 1; i < pcv.length; i++) {
    const location = String(pcv[i][0] || '').trim();
    const productName = String(pcv[i][1] || '').trim();
    if (!productName) continue;
    const payload = {
      lines: parseCsv_(pcv[i][2]) || [],
      defects: parseCsv_(pcv[i][3]) || [],
      detectionStages: parseCsv_(pcv[i][4]) || [],
      joints: [],
      images: {
        image1: String(pcv[i][6] || ''),
        image2: String(pcv[i][7] || '')
      }
    };
    try {
      payload.joints = JSON.parse(String(pcv[i][5] || '[]')) || [];
    } catch (_) {
      payload.joints = [];
    }
    if (location) {
      if (!config.productCatalogByLocation[location]) config.productCatalogByLocation[location] = {};
      config.productCatalogByLocation[location][productName] = payload;
    } else {
      config.productCatalog[productName] = payload;
    }
  }
  config.operatorsByPlant = {};
  const opSh = ensureTab_(TAB.operatorsByPlant, ['location', 'plant', 'operatorsCsv', 'updatedAt']);
  let opRows = opSh.getDataRange().getValues();
  if (opRows.length <= 1) {
    Object.keys(DEFAULT_OPERATORS_BY_PLANT).forEach(function(defLoc) {
      const pMap = DEFAULT_OPERATORS_BY_PLANT[defLoc] || {};
      Object.keys(pMap).forEach(function(defPlant) {
        const list = pMap[defPlant] || [];
        if (list.length) {
          opSh.appendRow([defLoc, defPlant, list.join(','), new Date()]);
        }
      });
    });
    opRows = opSh.getDataRange().getValues();
  }
  for (let i = 1; i < opRows.length; i++) {
    const loc = String(opRows[i][0] || '').trim() || '*';
    const plant = String(opRows[i][1] || '').trim();
    const csv = String(opRows[i][2] || '').trim();
    if (!plant) continue;
    const ops = csv ? csv.split(',').map(function(s) { return s.trim(); }).filter(Boolean) : [];
    config.operatorsByPlant[loc] = config.operatorsByPlant[loc] || {};
    config.operatorsByPlant[loc][plant] = ops;
  }
  config.operatorAliases = getOperatorAliasesCached_(true);
  applySetupSheetOverrides_(config, getRowsAsObjects_(setupSheetSh));
  rebuildPlantsFromLocations_(config);
  try {
    const monthlyRes = getMonthlyReportSettings_();
    if (monthlyRes && monthlyRes.settings) {
      config.monthlyReportSettings = monthlyRes.settings;
    }
  } catch (e) {
    console.warn('Could not load monthlyReportSettings in getConfig:', e);
  }
  return { config: config };
}

function rebuildPlantsFromLocations_(config) {
  config.plants = config.plants || {};
  config.locations = config.locations || {};

  // 1. Sync from locations -> plants
  Object.keys(config.locations).forEach((loc) => {
    const locPlants = (config.locations[loc] && config.locations[loc].plants) || {};
    Object.keys(locPlants).forEach((plant) => {
      config.plants[plant] = config.plants[plant] || { locations: [], lines: [] };
      if (config.plants[plant].locations.indexOf(loc) < 0) config.plants[plant].locations.push(loc);
      const lines = locPlants[plant].lines || [];
      lines.forEach((ln) => {
        if (config.plants[plant].lines.indexOf(ln) < 0) config.plants[plant].lines.push(ln);
      });
    });
  });

  // 2. Sync from plants -> locations
  Object.keys(config.plants).forEach((plant) => {
    const p = config.plants[plant] || {};
    const locs = p.locations || [];
    const lines = p.lines || [];
    locs.forEach((loc) => {
      if (!loc) return;
      config.locations[loc] = config.locations[loc] || { plants: {} };
      config.locations[loc].plants[plant] = config.locations[loc].plants[plant] || { lines: [] };
      lines.forEach((ln) => {
        if (config.locations[loc].plants[plant].lines.indexOf(ln) < 0) {
          config.locations[loc].plants[plant].lines.push(ln);
        }
      });
    });
  });

  // 3. Fallback only if totally empty sheet
  if (Object.keys(config.locations).length === 0 && Object.keys(config.plants).length === 0) {
    config.locations['Pune'] = { plants: { 'PGTL': { lines: [] } } };
    config.plants['PGTL'] = { locations: ['Pune'], lines: [] };
  }
}

function applySetupSheetOverrides_(config, setupRows) {
  (setupRows || []).forEach((raw) => {
    const section = String(raw.section || raw.entity || raw.type || '').trim().toLowerCase();
    const email = normalizeEmail_(raw.email || '');
    const role = String(raw.role || 'employee').trim();
    const allowedPlants = parseCsv_(raw.allowedPlants || raw.allowed_plants) || ['*'];
    const allowedLocations = parseCsv_(raw.allowedLocations || raw.allowed_locations) || ['*'];
    const canSubmitDefects = String(raw.canSubmitDefects || raw.can_submit_defects || 'true').toLowerCase() !== 'false';
    const location = String(raw.location || '').trim();
    const plant = String(raw.plant || '').trim();
    const line = String(raw.line || '').trim();
    const productName = String(raw.productName || raw.product || '').trim();
    const defectsCsv = String(raw.defectsCsv || raw.defects || '').trim();
    const linesCsv = String(raw.linesCsv || raw.lines || '').trim();
    const stagesCsv = String(raw.stagesCsv || raw.stages || '').trim();
    const jointsJson = String(raw.jointsJson || raw.joints || '').trim();
    const image1 = String(raw.image1 || '').trim();
    const image2 = String(raw.image2 || '').trim();
    const settingKey = String(raw.settingKey || raw.key || '').trim();
    const settingValue = String(raw.settingValue || raw.value || '').trim();

    const inferredSection = section
      || (email ? 'user' : '')
      || (settingKey ? 'ui' : '')
      || (productName ? 'product' : '')
      || (location && plant ? 'hierarchy' : '')
      || (location && defectsCsv ? 'defect' : '');

    if (inferredSection === 'user') {
      if (!email) return;
      config.users[email.replace(/\./g, ',')] = {
        email,
        role,
        allowedPlants,
        allowedLocations,
        canSubmitDefects,
        canManageScanner: ['it_admin', 'full_access'].includes(role)
      };
      return;
    }

    if (inferredSection === 'ui') {
      if (!settingKey) return;
      config.uiSecurity = config.uiSecurity || { settingsPin: '1234', excelPin: '1234' };
      if (settingKey === 'settingsPin' || settingKey === 'excelPin') {
        config.uiSecurity[settingKey] = settingValue || config.uiSecurity[settingKey];
      }
      return;
    }

    if (inferredSection === 'hierarchy') {
      if (!location || !plant) return;
      config.locations[location] = config.locations[location] || { plants: {} };
      config.locations[location].plants[plant] = config.locations[location].plants[plant] || { lines: [] };
      if (line && config.locations[location].plants[plant].lines.indexOf(line) < 0) {
        config.locations[location].plants[plant].lines.push(line);
      }
      return;
    }

    if (inferredSection === 'defect') {
      if (!location) return;
      config.defectsByLocation[location] = defectsCsv
        ? defectsCsv.split(',').map((s) => s.trim()).filter(Boolean)
        : ['Assembly Line Defect', 'Headershop Defect', 'HE Shop Defect'];
      return;
    }

    if (inferredSection === 'product') {
      if (!productName) return;
      const payload = {
        lines: parseCsv_(linesCsv) || [],
        defects: parseCsv_(defectsCsv) || [],
        detectionStages: parseCsv_(stagesCsv) || [],
        joints: [],
        images: { image1, image2 }
      };
      try { payload.joints = JSON.parse(jointsJson || '[]') || []; } catch (_) { payload.joints = []; }
      if (location) {
        config.productCatalogByLocation[location] = config.productCatalogByLocation[location] || {};
        config.productCatalogByLocation[location][productName] = payload;
      } else {
        config.productCatalog[productName] = payload;
      }
    }
  });
}

function sendOtp_(payload) {
  ensureBootstrapAdmins_();
  ensureOtpSenderUiSettings_();
  const email = normalizeEmail_(payload.email);
  const source = String(payload.source || '').trim().toLowerCase();
  if (!email) throw new Error('Email required');

  const profile = resolveUserProfileForSource_(email, source);
  if (!profile) {
    throw new Error('This email is not authorized. Please contact IT Admin.');
  }

  const otp = generateOtp_();
  const expiresAt = Date.now() + OTP_TTL_MS;
  const otpHash = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, otp));

  appendRow_(TAB.otp,
    ['createdAt', 'email', 'otpHash', 'otpPlain', 'expiresAt', 'used', 'attempts'],
    [new Date(), email, otpHash, otp, new Date(expiresAt), 'false', 0]
  );

  const html = [
    '<div style="font-family:Segoe UI,Arial,sans-serif;background:#f3f4f6;padding:24px">',
    '  <div style="max-width:520px;margin:0 auto;background:#fff;border-radius:14px;overflow:hidden;border:1px solid #e5e7eb">',
    '    <div style="background:#0f172a;color:#fff;padding:16px 18px;font-weight:800;letter-spacing:0.2px;text-align:center">',
    '      AC Leakage Monitoring',
    '    </div>',
    '    <div style="padding:18px 18px 8px;color:#111827">',
    '      <div style="font-size:14px;color:#374151;margin-bottom:10px">Hello,</div>',
    '      <div style="font-size:14px;color:#374151;margin-bottom:14px">Your login verification code is:</div>',
    '      <div style="background:#eef2ff;border:1px solid #c7d2fe;border-radius:12px;padding:18px;text-align:center">',
    '        <div style="font-size:38px;font-weight:900;letter-spacing:10px;color:#111827">' + otp + '</div>',
    '      </div>',
    '      <div style="font-size:12px;color:#6b7280;margin-top:12px">Valid for 10 minutes. Do not share with anyone.</div>',
    '    </div>',
    '    <div style="padding:12px 18px 18px;color:#6b7280;font-size:12px">',
    '      If you did not request this, please ignore this email.',
    '    </div>',
    '  </div>',
    '</div>'
  ].join('');
  sendOtpEmail_(email, 'AC Leakage Monitoring — Login Verification Code', html);

  logActivity_({ email: email, role: profile.role, activity: 'otp_sent', source: source || 'code.gs' });
  return { message: 'OTP sent' };
}

function verifyOtp_(payload) {
  ensureBootstrapAdmins_();
  const email = normalizeEmail_(payload.email);
  const source = String(payload.source || '').trim().toLowerCase();
  const otp = String(payload.otp || '').trim();
  if (!email || !otp) throw new Error('Email and OTP required');

  const profile = resolveUserProfileForSource_(email, source);
  if (!profile) {
    throw new Error('This email is not authorized. Please contact IT Admin.');
  }

  const sh = ensureTab_(TAB.otp, ['createdAt', 'email', 'otpHash', 'otpPlain', 'expiresAt', 'used', 'attempts']);
  const values = sh.getDataRange().getValues();
  let targetRow = -1;
  for (let i = values.length - 1; i >= 1; i--) {
    if (normalizeEmail_(values[i][1]) === email) {
      targetRow = i + 1;
      break;
    }
  }
  if (targetRow < 0) throw new Error('OTP not found');

  const row = sh.getRange(targetRow, 1, 1, 7).getValues()[0];
  const expiresAt = new Date(row[4]).getTime();
  const used = String(row[5]).toLowerCase() === 'true';
  const attempts = Number(row[6] || 0);
  if (used) throw new Error('OTP already used');
  if (Date.now() > expiresAt) throw new Error('OTP expired');
  if (attempts >= 5) throw new Error('Too many attempts');

  const incomingHash = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, otp));
  const dbHash = String(row[2] || '');
  if (incomingHash !== dbHash) {
    sh.getRange(targetRow, 7).setValue(attempts + 1);
    throw new Error('Invalid OTP');
  }

  sh.getRange(targetRow, 6).setValue('true');
  const token = randomToken_();
  const tokenExpiresAt = Date.now() + SESSION_TTL_MS;

  logActivity_({ email: email, role: profile.role, activity: 'otp_verified', source: source || 'code.gs' });
  return {
    token: token,
    tokenExpiresAt: tokenExpiresAt,
    profile: profile,
    user: { email: email }
  };
}

function logActivity_(payload) {
  appendRow_(TAB.activity,
    ['timestamp', 'email', 'role', 'activity', 'source', 'meta'],
    [
      new Date(),
      normalizeEmail_(payload.email),
      String(payload.role || ''),
      String(payload.activity || ''),
      String(payload.source || 'web'),
      JSON.stringify(payload.meta || {})
    ]
  );
  return { logged: true };
}

function syncDefectReport_(payload) {
  const report = payload.report || {};
  const scope = payload.scope || {};
  const qty = Number(report.quantity);
  const row = [
    new Date(report.timestamp || Date.now()),
    String(scope.plant || report.plant || ''),
    String(scope.location || report.location || ''),
    String(report.productionLine || ''),
    String(report.type || ''),
    String(report.defectType || ''),
    String(report.joint || ''),
    String(report.severity || ''),
    String(report.shift || ''),
    String(report.action || ''),
    String(report.operatorName || ''),
    String(report.reportedBy || ''),
    Number.isFinite(qty) && qty > 0 ? qty : 1,
    JSON.stringify(report)
  ];
  const headers = ['timestamp', 'plant', 'location', 'line', 'type', 'defectType', 'joint', 'severity', 'shift', 'action', 'operatorName', 'reportedBy', 'quantity', 'rawJson'];
  appendRow_(TAB.reports, headers, row);
  const location = String(scope.location || report.location || '').trim();
  if (location) {
    const tabName = getLocationReportTabName_(location);
    appendRow_(tabName, headers, row);
  }
  return { synced: true };
}

function getLocationReportTabName_(location) {
  const safe = String(location || 'unknown')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return 'reports_' + (safe || 'unknown');
}

function getActivityLogs_(payload) {
  const limit = Math.max(1, Math.min(500, Number(payload.limit || 100)));
  const sh = ensureTab_(TAB.activity, ['timestamp', 'email', 'role', 'activity', 'source', 'meta']);
  const values = sh.getDataRange().getValues();
  const rows = [];
  for (let i = values.length - 1; i >= 1 && rows.length < limit; i--) {
    const activity = String(values[i][3] || '');
    if (
      activity.indexOf('login') >= 0 ||
      activity.indexOf('otp') >= 0 ||
      activity.indexOf('submit') >= 0 ||
      activity.indexOf('settings') >= 0
    ) {
      rows.push({
        timestamp: values[i][0] ? new Date(values[i][0]).toISOString() : '',
        email: normalizeEmail_(values[i][1]),
        role: String(values[i][2] || ''),
        activity: activity,
        source: String(values[i][4] || ''),
        meta: String(values[i][5] || '')
      });
    }
  }
  return { logs: rows };
}

function readSheetDefectRows_(maxRows) {
  const sh = ensureTab_(TAB.reports, ['timestamp', 'plant', 'location', 'line', 'type', 'defectType', 'joint', 'severity', 'shift', 'action', 'operatorName', 'reportedBy', 'quantity', 'rawJson']);
  const values = sh.getDataRange().getValues();
  const out = [];
  const cap = maxRows && maxRows > 0 ? maxRows : values.length;
  for (let i = values.length - 1; i >= 1 && out.length < cap; i--) {
    let rawObj = {};
    try {
      rawObj = JSON.parse(String(values[i][13] || '{}')) || {};
    } catch (_) {
      rawObj = {};
    }
    let qty = Number(values[i][12]);
    if (!Number.isFinite(qty) || qty <= 0) {
      // Old rows: column 13 holds rawJson (pre-fix layout had no quantity column)
      try {
        const raw1 = JSON.parse(String(values[i][12] || '{}'));
        qty = Number(raw1.quantity);
        if (!Object.keys(rawObj).length && raw1 && typeof raw1 === 'object') rawObj = raw1;
      } catch (_) {}
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      qty = Number(rawObj.quantity);
    }
    if (!Number.isFinite(qty) || qty <= 0) qty = 1;

    const rawTs = (rawObj && rawObj.timestamp) ? rawObj.timestamp : (values[i][0] || '');
    const parsedTs = parseRecordDate_(rawTs) || parseRecordDate_(values[i][0]);
    const isoTs = parsedTs ? parsedTs.toISOString() : String(rawTs || '');

    const rowPlant = String(values[i][1] || rawObj.plant || '').trim();
    const rowLoc = String(values[i][2] || rawObj.location || '').trim();
    out.push({
      timestamp: isoTs,
      plant: rowPlant,
      location: rowLoc,
      productionLine: String(values[i][3] || rawObj.productionLine || rawObj.line || '').trim(),
      type: String(values[i][4] || rawObj.type || '').trim(),
      defectType: String(values[i][5] || rawObj.defectType || '').trim(),
      joint: String(values[i][6] || rawObj.joint || '').trim(),
      severity: String(values[i][7] || rawObj.severity || '').trim(),
      shift: String(values[i][8] || rawObj.shift || '').trim(),
      action: String(values[i][9] || rawObj.action || '').trim(),
      operatorName: normalizeOperatorName_(values[i][10] || rawObj.operatorName || '', rowPlant, rowLoc),
      reportedBy: String(values[i][11] || rawObj.reportedBy || '').trim(),
      quantity: qty
    });
  }
  return out;
}

function getDefectReports_(payload) {
  payload = payload || {};
  const limit = Math.max(1, Math.min(5000, Number(payload.limit || 1000)));
  return { reports: readSheetDefectRows_(limit) };
}

function getFirebaseRtdbBaseUrl_() {
  const props = PropertiesService.getScriptProperties();
  const raw = String(props.getProperty('FIREBASE_RTDB_URL') || FIREBASE_RTDB_URL || '').trim();
  return raw.replace(/\/+$/, '');
}

function normalizeFirebaseDefectRecord_(rec, fallbackPlant, fallbackLocation) {
  rec = rec || {};
  const qty = Number(rec.quantity);
  const fbPlant = canonicalPlantName_(rec.plant || fallbackPlant || 'PGTL');
  const fbLoc = fallbackLocation || rec.location || 'Pune';
  return {
    timestamp: rec.timestamp || rec.createdAt || '',
    plant: fbPlant,
    location: fbLoc,
    productionLine: String(rec.productionLine || rec.line || '').trim(),
    type: String(rec.type || rec.unitType || rec.unit || '').trim(),
    defectType: String(rec.defectType || '').trim(),
    joint: String(rec.joint || rec.jointNo || '').trim(),
    severity: String(rec.severity || '').trim(),
    shift: String(rec.shift || '').trim(),
    action: String(rec.action || '').trim(),
    operatorName: normalizeOperatorName_(rec.operatorName || '', fbPlant, fbLoc),
    reportedBy: String(rec.reportedBy || '').trim(),
    quantity: Number.isFinite(qty) && qty > 0 ? qty : 1
  };
}

function fetchFirebaseJsonNode_(baseUrl, nodePath) {
  const res = UrlFetchApp.fetch(baseUrl + '/' + nodePath + '.json', {
    method: 'get',
    muteHttpExceptions: true
  });
  const code = res.getResponseCode();
  if (code < 200 || code >= 300) {
    throw new Error('Firebase HTTP ' + code + ' on ' + nodePath);
  }
  const text = res.getContentText() || 'null';
  return JSON.parse(text);
}

function fetchFirebaseReports_() {
  const baseUrl = getFirebaseRtdbBaseUrl_();
  if (!baseUrl) {
    return { ok: false, reports: [], error: 'FIREBASE_RTDB_URL not configured' };
  }

  let lastErr = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const out = [];
      const reqs = [
        { url: baseUrl + '/leakageReports.json', method: 'get', muteHttpExceptions: true },
        { url: baseUrl + '/leakageReportsByPlant.json', method: 'get', muteHttpExceptions: true }
      ];
      const responses = (typeof UrlFetchApp.fetchAll === 'function')
        ? UrlFetchApp.fetchAll(reqs)
        : reqs.map(function(r) { return UrlFetchApp.fetch(r.url, { method: 'get', muteHttpExceptions: true }); });

      const legCode = responses[0].getResponseCode();
      if (legCode < 200 || legCode >= 300) throw new Error('Firebase HTTP ' + legCode + ' on leakageReports');
      const legacy = JSON.parse(responses[0].getContentText() || 'null');
      if (legacy && typeof legacy === 'object') {
        Object.keys(legacy).forEach(function(k) {
          const entry = legacy[k];
          if (!entry || typeof entry !== 'object') return;
          // Business rule: all Firebase main dashboard data belongs to Pune scope.
          out.push(normalizeFirebaseDefectRecord_(entry, entry.plant || 'PGTL', 'Pune'));
        });
      }

      const segCode = responses[1].getResponseCode();
      if (segCode < 200 || segCode >= 300) throw new Error('Firebase HTTP ' + segCode + ' on leakageReportsByPlant');
      const segregated = JSON.parse(responses[1].getContentText() || 'null');
      if (segregated && typeof segregated === 'object') {
        Object.keys(segregated).forEach(function(plantKey) {
          const plantReports = segregated[plantKey];
          if (!plantReports || typeof plantReports !== 'object') return;
          Object.keys(plantReports).forEach(function(k) {
            const entry = plantReports[k];
            if (!entry || typeof entry !== 'object') return;
            // Business rule: all Firebase main dashboard data belongs to Pune scope.
            out.push(normalizeFirebaseDefectRecord_(entry, entry.plant || plantKey, 'Pune'));
          });
        });
      }

      return { ok: true, reports: out };
    } catch (err) {
      lastErr = err;
      if (attempt === 0) {
        try { Utilities.sleep(800); } catch (_) {}
      }
    }
  }
  const errMsg = lastErr && lastErr.message ? lastErr.message : String(lastErr || 'Unknown Firebase error');
  Logger.log('fetchFirebaseReports_ error: ' + errMsg);
  return { ok: false, reports: [], error: errMsg };
}

function getAllDefectReportsForReport_() {
  const sheetReports = readSheetDefectRows_(0);
  const fbRes = fetchFirebaseReports_();
  if (!fbRes.ok) {
    return sheetReports;
  }

  // Match dashboard logic: Pune is served from Firebase; non-Pune comes from Google Sheet.
  const merged = fbRes.reports.slice();
  sheetReports.forEach(function(r) {
    if (canonicalLocationName_(r.location || 'Pune') === 'pune') return;
    merged.push(Object.assign({}, r, {
      plant: canonicalPlantName_(r.plant || ''),
      location: String(r.location || '').trim()
    }));
  });
  return merged;
}

function syncSettings_(payload) {
  const settings = payload.settings || {};
  const actorEmail = normalizeEmail_(payload.actorEmail || '');

  ensureTab_(TAB.settings, ['timestamp', 'actorEmail', 'rawJson'])
    .appendRow([new Date(), actorEmail, JSON.stringify(settings)]);

  const plants = settings.plants || {};
  const users = settings.users || {};
  const adminUsers = settings.adminUsers || {};
  const employeeUsers = settings.employeeUsers || {};
  const defectMaster = settings.defectMaster || {};

  const plantsSh = ensureTab_(TAB.plants, ['plant', 'location', 'updatedAt']);
  const locationsSh = ensureTab_(TAB.locations, ['location', 'plant', 'updatedAt']);
  const linesSh = ensureTab_(TAB.lines, ['plant', 'line', 'location', 'updatedAt']);
  const defectsSh = ensureTab_(TAB.defects, ['defectKey', 'configJson', 'updatedAt']);
  const productCatalogSh = ensureTab_(TAB.productCatalog, ['location', 'productName', 'linesCsv', 'defectsCsv', 'stagesCsv', 'jointsJson', 'image1', 'image2', 'updatedAt']);
  const uiSettingsSh = ensureTab_(TAB.uiSettings, ['key', 'value', 'updatedAt']);
  const adminsSh = ensureTab_(TAB.admins, ['email', 'role', 'allowedPlants', 'allowedLocations', 'canSubmitDefects', 'updatedAt']);
  const employeesSh = ensureTab_(TAB.employees, ['email', 'role', 'allowedPlants', 'allowedLocations', 'canSubmitDefects', 'updatedAt']);

  clearDataRows_(plantsSh);
  clearDataRows_(locationsSh);
  clearDataRows_(linesSh);
  clearDataRows_(defectsSh);
  clearDataRows_(productCatalogSh);
  clearDataRows_(uiSettingsSh);
  clearDataRows_(adminsSh);
  clearDataRows_(employeesSh);

  const locH = locationsSh.getDataRange().getValues()[0] || [];
  const locColIdx = findColIndex_(locH, ['location', 'locationname', 'loc']);
  const isLocFirst = locColIdx === 0 || (locColIdx === -1 && locH.length > 0 && String(locH[0] || '').toLowerCase().indexOf('loc') >= 0);

  const linesH = linesSh.getDataRange().getValues()[0] || [];
  const linesHasLocCol = findColIndex_(linesH, ['location', 'locationname', 'loc', 'city']) >= 0;

  Object.keys(plants).forEach((plant) => {
    const locations = (plants[plant] && plants[plant].locations) || [];
    const lines = (plants[plant] && plants[plant].lines) || [];
    if (locations.length) {
      locations.forEach((location) => {
        plantsSh.appendRow([plant, location, new Date()]);
        if (isLocFirst) {
          locationsSh.appendRow([location, plant, new Date()]);
        } else {
          locationsSh.appendRow([plant, location, new Date()]);
        }
        if (linesHasLocCol) {
          lines.forEach((line) => linesSh.appendRow([plant, line, location, new Date()]));
        }
      });
      if (!linesHasLocCol) {
        lines.forEach((line) => linesSh.appendRow([plant, line, new Date()]));
      }
    } else {
      plantsSh.appendRow([plant, '', new Date()]);
      lines.forEach((line) => linesSh.appendRow(linesHasLocCol ? [plant, line, '', new Date()] : [plant, line, new Date()]));
    }
  });

  const writeUser = (u, fallbackKey, forceRole) => {
    const row = [
      normalizeEmail_(u.email || String(fallbackKey || '').replace(/,/g, '.')),
      forceRole || u.role || 'employee',
      (u.allowedPlants || ['*']).join(','),
      (u.allowedLocations || ['*']).join(','),
      String(u.canSubmitDefects !== false),
      new Date()
    ];
    if (String(row[1] || '').includes('admin') || row[1] === 'it_admin' || row[1] === 'full_access') adminsSh.appendRow(row);
    else employeesSh.appendRow(row);
  };

  Object.keys(adminUsers).forEach((key) => {
    writeUser(adminUsers[key] || {}, key, (adminUsers[key] && adminUsers[key].role) || 'admin');
  });
  Object.keys(employeeUsers).forEach((key) => {
    writeUser(employeeUsers[key] || {}, key, 'employee');
  });
  if (!Object.keys(adminUsers).length && !Object.keys(employeeUsers).length) Object.keys(users).forEach((key) => {
    const u = users[key] || {};
    writeUser(u, key, u.role || 'employee');
  });

  Object.keys(defectMaster).forEach((k) => {
    defectsSh.appendRow([k, JSON.stringify(defectMaster[k] || {}), new Date()]);
  });

  const defectsByLoc = settings.defectsByLocation || {};
  const dbLocSh = ensureTab_('defects_by_location', ['location', 'defectsCsv', 'updatedAt']);
  clearDataRows_(dbLocSh);
  Object.keys(defectsByLoc).forEach((loc) => {
    const arr = defectsByLoc[loc] || [];
    dbLocSh.appendRow([loc, arr.join(','), new Date()]);
  });
  const globalCatalog = settings.productCatalog || {};
  Object.keys(globalCatalog).forEach((productName) => {
    const p = globalCatalog[productName] || {};
    productCatalogSh.appendRow([
      '',
      productName,
      (p.lines || []).join(','),
      (p.defects || []).join(','),
      (p.detectionStages || []).join(','),
      JSON.stringify(p.joints || []),
      (p.images && p.images.image1) || '',
      (p.images && p.images.image2) || '',
      new Date()
    ]);
  });
  const locationCatalog = settings.productCatalogByLocation || {};
  Object.keys(locationCatalog).forEach((loc) => {
    const bucket = locationCatalog[loc] || {};
    Object.keys(bucket).forEach((productName) => {
      const p = bucket[productName] || {};
      productCatalogSh.appendRow([
        loc,
        productName,
        (p.lines || []).join(','),
        (p.defects || []).join(','),
        (p.detectionStages || []).join(','),
        JSON.stringify(p.joints || []),
        (p.images && p.images.image1) || '',
        (p.images && p.images.image2) || '',
        new Date()
      ]);
    });
  });
  const reportHeaders = ['timestamp', 'plant', 'location', 'line', 'type', 'defectType', 'joint', 'severity', 'shift', 'action', 'operatorName', 'reportedBy', 'quantity', 'rawJson'];
  Object.keys(settings.locations || {}).forEach((loc) => {
    ensureTab_(getLocationReportTabName_(loc), reportHeaders);
  });
  const uiSecurity = settings.uiSecurity || {};
  uiSettingsSh.appendRow(['settingsPin', String(uiSecurity.settingsPin || '1234'), new Date()]);
  uiSettingsSh.appendRow(['excelPin', String(uiSecurity.excelPin || '1234'), new Date()]);

  const operatorsByPlant = settings.operatorsByPlant || {};
  const opSh = ensureTab_(TAB.operatorsByPlant, ['location', 'plant', 'operatorsCsv', 'updatedAt']);
  clearDataRows_(opSh);
  Object.keys(operatorsByPlant).forEach((loc) => {
    const pMap = operatorsByPlant[loc] || {};
    if (Array.isArray(pMap)) {
      opSh.appendRow(['*', loc, pMap.join(','), new Date()]);
      return;
    }
    Object.keys(pMap).forEach((plant) => {
      const arr = Array.isArray(pMap[plant]) ? pMap[plant] : [];
      if (arr.length) {
        opSh.appendRow([loc, plant, arr.join(','), new Date()]);
      }
    });
  });

  const operatorAliases = Array.isArray(settings.operatorAliases) ? settings.operatorAliases : [];
  const aliasSh = ensureTab_(TAB.operatorAliases, ['location', 'plant', 'fromName', 'toName', 'updatedAt']);
  clearDataRows_(aliasSh);
  operatorAliases.forEach((rule) => {
    if (!rule) return;
    const fromName = String(rule.fromName || '').trim();
    const toName = String(rule.toName || '').trim();
    if (!fromName || !toName) return;
    aliasSh.appendRow([
      String(rule.location || '*').trim() || '*',
      String(rule.plant || '*').trim() || '*',
      fromName,
      toName,
      new Date()
    ]);
  });
  __operatorAliasesCache = null;

  if (settings.monthlyReportSettings) {
    try {
      saveMonthlyReportSettings_({
        settings: settings.monthlyReportSettings,
        actorEmail: actorEmail
      });
    } catch (e) {
      console.warn('Could not sync monthlyReportSettings in syncSettings_:', e);
    }
  }

  logActivity_({
    email: actorEmail,
    role: 'it_admin',
    activity: 'settings_synced',
    source: 'code.gs',
    meta: { plants: Object.keys(plants).length, users: Object.keys(users).length }
  });

  return { synced: true };
}

function clearDataRows_(sh) {
  const rows = sh.getLastRow();
  if (rows > 1) sh.getRange(2, 1, rows - 1, sh.getMaxColumns()).clearContent();
}

function applySetupSheet_(payload) {
  const actorEmail = normalizeEmail_(payload.actorEmail || 'setup_sheet@system');
  const cfg = getConfig_().config;
  const result = syncSettings_({ settings: cfg, actorEmail: actorEmail });
  logActivity_({
    email: actorEmail,
    role: 'it_admin',
    activity: 'setup_sheet_applied',
    source: 'code.gs'
  });
  return Object.assign({ applied: true }, result || {});
}

// Manual runner (visible in Apps Script function dropdown)
function applySetupSheet() {
  return applySetupSheet_({ actorEmail: 'manual_setup_sheet@script' });
}

// ==========================================
// MONTHLY PLANT-WISE AUTO REPORT SYSTEM
// ==========================================

function canonicalLocationName_(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  const low = raw.toLowerCase();
  if (low === 'pune') return 'pune';
  if (low === 'supa') return 'supa';
  return low;
}

function canonicalPlantName_(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  const token = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (token === 'NGM') return 'NGM';
  if (token === 'PGTL') return 'PGTL';
  if (token.indexOf('PLANT2') === 0 || token === 'PLANTII') return 'Plant-2';
  return raw;
}

function getIstNowParts_() {
  const istMs = Date.now() + (330 * 60 * 1000);
  const d = new Date(istMs);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: d.getUTCHours()
  };
}

function getIstMonthBounds_(targetYear, targetMonth) {
  const startDate = new Date(Date.UTC(targetYear, targetMonth - 1, 1, 0, 0, 0, 0) - (330 * 60 * 1000));
  const endDate = new Date(Date.UTC(targetYear, targetMonth, 1, 0, 0, 0, 0) - (330 * 60 * 1000) - 1);
  return { startDate: startDate, endDate: endDate };
}

function resolveTargetMonthYearIst_(targetMonth, targetYear) {
  const istNow = getIstNowParts_();
  let m = Number(targetMonth);
  let y = Number(targetYear);
  if (!m || m < 1 || m > 12) {
    if (istNow.month === 1) {
      m = 12;
      y = y || (istNow.year - 1);
    } else {
      m = istNow.month - 1;
      y = y || istNow.year;
    }
  } else {
    y = y || istNow.year;
  }
  return { month: m, year: y };
}

function parseScheduleHour_(rawVal, fallbackHour) {
  if (rawVal === undefined || rawVal === null || String(rawVal).trim() === '') return fallbackHour;
  const n = Number(rawVal);
  if (!Number.isFinite(n) || n < 0 || n > 23) return fallbackHour;
  return Math.floor(n);
}

function getMonthlyReportSettings_(payload) {
  const headers = ['Scope / Level', 'Target Name', 'To Email(s)', 'CC Email(s)', 'Key / System Code', 'Updated At'];
  const sh = ensureTab_(TAB.monthlySettings, headers);
  const values = sh.getDataRange().getValues();
  const settings = {
    enabled: true,
    defaultTo: DEFAULT_OTP_SENDER_EMAIL,
    defaultCc: '',
    locationRoutes: {},
    plantRoutes: {},
    sendDayOfMonth: 1,
    sendHour: 0
  };

  for (let i = 1; i < values.length; i++) {
    const col0 = String(values[i][0] || '').trim();
    const col1 = String(values[i][1] || '').trim();
    const col2 = String(values[i][2] || '').trim();
    const col3 = String(values[i][3] || '').trim();
    const col4 = String(values[i][4] || '').trim();

    if (!col0 && !col1) continue;

    // Structured Multi-Column Format
    if (col0 === 'Global Default') {
      if (col2) settings.defaultTo = col2;
      if (col3) settings.defaultCc = col3;
    } else if (col0 === 'Location Route') {
      const loc = col1;
      if (loc) settings.locationRoutes[loc] = { to: col2, cc: col3 };
    } else if (col0 === 'Plant Route') {
      const plant = col1;
      if (plant) settings.plantRoutes[plant] = { to: col2, cc: col3 };
    } else if (col0 === 'System' && col1.indexOf('Trigger') >= 0) {
      if (col4) settings.enabled = col4.toLowerCase() !== 'false';
    } else if (col0 === 'Schedule' && col1.indexOf('Hour') >= 0) {
      // Migrate legacy hardcoded 'Hour of Day (8 AM)' = '8' to 0 (12:00 AM midnight IST)
      if (col1 === 'Hour of Day (8 AM)' && col4 === '8') {
        settings.sendHour = 0;
      } else {
        settings.sendHour = parseScheduleHour_(col4, 0);
      }
    } else if (col0 === 'Schedule' && col1.indexOf('Day of Month') >= 0) {
      if (col4) settings.sendDayOfMonth = Math.max(1, Math.min(28, Number(col4) || 1));
    }

    // Legacy Key-Value Format Fallback
    if (col0 === 'enabled') settings.enabled = col1.toLowerCase() !== 'false';
    else if (col0 === 'defaultTo') settings.defaultTo = col1 || DEFAULT_OTP_SENDER_EMAIL;
    else if (col0 === 'defaultCc') settings.defaultCc = col1;
    else if (col0 === 'sendDayOfMonth') settings.sendDayOfMonth = Number(col1) || 1;
    else if (col0 === 'sendHour') settings.sendHour = parseScheduleHour_(col1, 0);
    else if (col0.indexOf('loc_') === 0) {
      const locName = col0.substring(4);
      try {
        settings.locationRoutes[locName] = JSON.parse(col1);
      } catch (_) {
        settings.locationRoutes[locName] = { to: col1, cc: col2 || '' };
      }
    } else if (col0.indexOf('plant_') === 0) {
      const plantName = col0.substring(6);
      try {
        settings.plantRoutes[plantName] = JSON.parse(col1);
      } catch (_) {
        settings.plantRoutes[plantName] = { to: col1, cc: col2 || '' };
      }
    }
  }
  return { settings: settings };
}

function saveMonthlyReportSettings_(payload) {
  const settings = Object.assign({}, payload.settings || {});
  const actorEmail = normalizeEmail_(payload.actorEmail || '');
  const headers = ['Scope / Level', 'Target Name', 'To Email(s)', 'CC Email(s)', 'Key / System Code', 'Updated At'];
  const sh = ensureTab_(TAB.monthlySettings, headers);

  const sendDay = Math.max(1, Math.min(28, Number(settings.sendDayOfMonth) || 1));
  const sendHour = parseScheduleHour_(settings.sendHour, 0);
  settings.sendDayOfMonth = sendDay;
  settings.sendHour = sendHour;

  // Clear existing rows and ensure clear headers
  sh.clear();
  sh.getRange(1, 1, 1, headers.length).setValues([headers]);
  try {
    sh.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#f1f5f9');
  } catch (_) {}

  // System & Schedule Configuration
  sh.appendRow(['System', 'Automated Email Trigger', '', '', String(settings.enabled !== false), new Date()]);
  sh.appendRow(['Global Default', 'All Plants & Locations', String(settings.defaultTo || DEFAULT_OTP_SENDER_EMAIL), String(settings.defaultCc || ''), 'default', new Date()]);
  sh.appendRow(['Schedule', 'Day of Month', '', '', String(sendDay), new Date()]);
  sh.appendRow(['Schedule', 'Hour of Day (IST 0-23, 0 = 12 AM)', '', '', String(sendHour), new Date()]);

  // Location-level Routes
  const locRoutes = settings.locationRoutes || {};
  Object.keys(locRoutes).forEach(function(loc) {
    const r = locRoutes[loc] || {};
    sh.appendRow(['Location Route', String(loc), String(r.to || ''), String(r.cc || ''), JSON.stringify(r), new Date()]);
  });

  // Plant-specific Routes
  const routes = settings.plantRoutes || {};
  Object.keys(routes).forEach(function(plant) {
    const r = routes[plant] || {};
    sh.appendRow(['Plant Route', String(plant), String(r.to || ''), String(r.cc || ''), JSON.stringify(r), new Date()]);
  });

  let triggerSync = null;
  try {
    if (settings.enabled !== false) {
      triggerSync = setupMonthlyReportTrigger_({ sendDayOfMonth: sendDay, sendHour: sendHour });
    } else {
      triggerSync = removeMonthlyReportTriggers_();
    }
  } catch (trigErr) {
    triggerSync = { ok: false, error: trigErr && trigErr.message ? trigErr.message : String(trigErr) };
  }

  logActivity_({
    email: actorEmail,
    role: 'it_admin',
    activity: 'monthly_report_settings_saved',
    source: 'code.gs',
    meta: {
      enabled: settings.enabled,
      sendDayOfMonth: sendDay,
      sendHour: sendHour,
      defaultTo: settings.defaultTo,
      defaultCc: settings.defaultCc,
      locationsConfigured: Object.keys(locRoutes).length,
      plantsConfigured: Object.keys(routes).length
    }
  });

  return { saved: true, settings: settings, trigger: triggerSync };
}

function escapeHtml_(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function computePlantMetrics_(records) {
  records = records || [];
  let totalLeaks = 0;
  let criticalCount = 0;
  let majorCount = 0;
  let minorCount = 0;
  let reworkCount = 0;
  let scrapCount = 0;
  let acceptedCount = 0;

  const defectCounts = {};
  const lineCounts = {};
  const shiftCounts = {};
  const unitCounts = {};
  const jointCounts = {};
  const operatorCounts = {};

  records.forEach(function(r) {
    const qty = Number(r.quantity) > 0 ? Number(r.quantity) : 1;
    totalLeaks += qty;
    const sev = String(r.severity || '').toLowerCase();
    if (sev === 'critical') criticalCount += qty;
    else if (sev === 'major') majorCount += qty;
    else minorCount += qty;

    const act = String(r.action || '').toLowerCase();
    if (act.indexOf('rework') >= 0) reworkCount += qty;
    else if (act.indexOf('scrap') >= 0) scrapCount += qty;
    else if (act.indexOf('accept') >= 0) acceptedCount += qty;

    const def = String(r.defectType || 'Other').trim();
    defectCounts[def] = (defectCounts[def] || 0) + qty;

    const line = String(r.line || r.productionLine || 'Unknown').trim();
    lineCounts[line] = (lineCounts[line] || 0) + qty;

    const shift = String(r.shift || 'General').trim();
    shiftCounts[shift] = (shiftCounts[shift] || 0) + qty;

    const unit = String(r.type || r.unitType || r.unit || 'Other').trim();
    unitCounts[unit] = (unitCounts[unit] || 0) + qty;

    const joint = String(r.joint || r.jointNo || '').trim();
    if (joint) {
      jointCounts[joint] = (jointCounts[joint] || 0) + qty;
    }

    const op = normalizeOperatorName_(r.operatorName || '', r.plant, r.location) || 'Unknown';
    operatorCounts[op] = (operatorCounts[op] || 0) + qty;
  });

  const sortedDefects = Object.keys(defectCounts).map(function(k) {
    return { name: k, count: defectCounts[k], pct: totalLeaks > 0 ? Math.round((defectCounts[k] / totalLeaks) * 100) : 0 };
  }).sort(function(a, b) { return b.count - a.count; });

  const sortedUnits = Object.keys(unitCounts).map(function(k) {
    return { name: k, count: unitCounts[k], pct: totalLeaks > 0 ? Math.round((unitCounts[k] / totalLeaks) * 100) : 0 };
  }).sort(function(a, b) { return b.count - a.count; });

  const sortedLines = Object.keys(lineCounts).map(function(k) {
    return { name: k, count: lineCounts[k] };
  }).sort(function(a, b) { return b.count - a.count; });

  const sortedShifts = Object.keys(shiftCounts).map(function(k) {
    return { name: k, count: shiftCounts[k] };
  }).sort(function(a, b) { return b.count - a.count; });

  const sortedJoints = Object.keys(jointCounts).map(function(k) {
    return { name: k, count: jointCounts[k] };
  }).sort(function(a, b) { return b.count - a.count; }).slice(0, 5);

  const sortedOperators = Object.keys(operatorCounts).map(function(k) {
    return { name: k, count: operatorCounts[k], pct: totalLeaks > 0 ? Math.round((operatorCounts[k] / totalLeaks) * 100) : 0 };
  }).sort(function(a, b) { return b.count - a.count; });

  return {
    totalLeaks: totalLeaks,
    criticalCount: criticalCount,
    majorCount: majorCount,
    minorCount: minorCount,
    reworkCount: reworkCount,
    scrapCount: scrapCount,
    acceptedCount: acceptedCount,
    sortedDefects: sortedDefects,
    sortedUnits: sortedUnits,
    sortedLines: sortedLines,
    sortedShifts: sortedShifts,
    sortedJoints: sortedJoints,
    sortedOperators: sortedOperators
  };
}

function buildSixMonthBucketsIst_(targetYear, targetMonth) {
  const shortMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const buckets = [];
  for (let offset = 5; offset >= 0; offset--) {
    let m = targetMonth - offset;
    let y = targetYear;
    while (m <= 0) {
      m += 12;
      y -= 1;
    }
    const b = getIstMonthBounds_(y, m);
    buckets.push({
      year: y,
      month: m,
      label: shortMonths[m - 1] + "'" + String(y).slice(-2),
      isCurrentReportMonth: offset === 0,
      startDate: b.startDate,
      endDate: b.endDate
    });
  }
  return buckets;
}

function computeSixMonthCountsForGroup_(allReports, canonLoc, canonPlant, buckets) {
  const counts = buckets.map(function() { return 0; });
  let total = 0;
  (allReports || []).forEach(function(r) {
    const rLoc = canonicalLocationName_(r.location || '');
    const rPlant = canonicalPlantName_(r.plant || '');
    if (canonLoc && rLoc !== canonLoc) return;
    if (rPlant.toLowerCase() !== canonPlant.toLowerCase()) return;
    const dt = parseRecordDate_(r.timestamp);
    if (!dt) return;
    const qty = Number(r.quantity) > 0 ? Number(r.quantity) : 1;
    for (let i = 0; i < buckets.length; i++) {
      if (dt >= buckets[i].startDate && dt <= buckets[i].endDate) {
        counts[i] += qty;
        total += qty;
        break;
      }
    }
  });
  return { counts: counts, total: total };
}

function buildSinglePlantSectionHtml_(grp, monthLabel, isMultiPlant) {
  const plantName = escapeHtml_(grp.plant || 'PGTL');
  const locationName = escapeHtml_(grp.location || 'Pune');
  const records = grp.records || [];
  const metrics = computePlantMetrics_(records);
  const totalLeaks = metrics.totalLeaks;

  if (totalLeaks === 0) {
    return [
      '<div style="background:#f0fdf4;border:1px solid #86efac;border-left:4px solid #22c55e;border-radius:8px;padding:10px 14px;margin-bottom:10px;">',
      '  <span style="display:inline-block;background:#22c55e;color:#ffffff;font-size:10px;font-weight:800;padding:2px 7px;border-radius:999px;text-transform:uppercase;margin-right:8px;">ZERO DEFECT</span>',
      '  <span style="font-size:12px;font-weight:700;color:#15803d;">' + plantName + ' (' + locationName + '):</span>',
      '  <span style="font-size:12px;color:#166534;"> 0 leakage entries recorded during <b>' + escapeHtml_(monthLabel) + '</b>.</span>',
      '</div>'
    ].join('');
  }

  const miniRows = function(items, maxItems, showPct) {
    const slice = (items || []).slice(0, maxItems || 6);
    if (!slice.length) return '<tr><td colspan="2" style="padding:6px 8px;color:#64748b;font-size:11px;text-align:center;">No data</td></tr>';
    return slice.map(function(it) {
      const val = showPct ? (it.count + ' <span style="color:#64748b;font-weight:500;">(' + it.pct + '%)</span>') : String(it.count);
      return '<tr style="border-bottom:1px solid #f1f5f9;"><td style="padding:5px 8px;color:#1e293b;font-size:11px;">' + escapeHtml_(it.name) + '</td><td style="padding:5px 8px;text-align:right;font-weight:700;color:#0f172a;font-size:11px;white-space:nowrap;">' + val + '</td></tr>';
    }).join('');
  };

  const kpiStrip = [
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;">',
    '  <tr>',
    '    <td style="padding:7px 8px;text-align:center;border-right:1px solid #e2e8f0;"><div style="font-size:9px;color:#1d4ed8;font-weight:700;">TOTAL</div><div style="font-size:16px;font-weight:800;color:#1e3a8a;">' + totalLeaks + '</div></td>',
    '    <td style="padding:7px 8px;text-align:center;border-right:1px solid #e2e8f0;"><div style="font-size:9px;color:#b91c1c;font-weight:700;">CRITICAL</div><div style="font-size:16px;font-weight:800;color:#991b1b;">' + metrics.criticalCount + '</div></td>',
    '    <td style="padding:7px 8px;text-align:center;border-right:1px solid #e2e8f0;"><div style="font-size:9px;color:#c2410c;font-weight:700;">MAJOR</div><div style="font-size:16px;font-weight:800;color:#9a3412;">' + metrics.majorCount + '</div></td>',
    '    <td style="padding:7px 8px;text-align:center;border-right:1px solid #e2e8f0;"><div style="font-size:9px;color:#15803d;font-weight:700;">MINOR</div><div style="font-size:16px;font-weight:800;color:#166534;">' + metrics.minorCount + '</div></td>',
    '    <td style="padding:7px 8px;text-align:center;border-right:1px solid #e2e8f0;"><div style="font-size:9px;color:#a16207;font-weight:700;">REWORK</div><div style="font-size:16px;font-weight:800;color:#854d0e;">' + metrics.reworkCount + '</div></td>',
    '    <td style="padding:7px 8px;text-align:center;"><div style="font-size:9px;color:#be185d;font-weight:700;">SCRAP</div><div style="font-size:16px;font-weight:800;color:#9d174d;">' + metrics.scrapCount + '</div></td>',
    '  </tr>',
    '</table>'
  ].join('');

  const compactBox = function(title, rowsHtml) {
    return [
      '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border:1px solid #e2e8f0;border-radius:6px;overflow:hidden;margin-bottom:8px;">',
      '  <thead style="background:#f1f5f9;"><tr><th colspan="2" style="padding:5px 8px;text-align:left;font-size:10px;text-transform:uppercase;color:#334155;font-weight:800;">' + title + '</th></tr></thead>',
      '  <tbody>' + rowsHtml + '</tbody>',
      '</table>'
    ].join('');
  };

  const shiftSummary = metrics.sortedShifts.map(function(s) {
    return escapeHtml_(s.name) + ': <b>' + s.count + '</b>';
  }).join(' &nbsp;|&nbsp; ');

  return [
    kpiStrip,
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:6px;">',
    '  <tr>',
    '    <td width="50%" valign="top" style="padding-right:5px;">' + compactBox('Unit Breakdown', miniRows(metrics.sortedUnits, 6, true)) + compactBox('Line Breakdown', miniRows(metrics.sortedLines, 6, false)) + '</td>',
    '    <td width="50%" valign="top" style="padding-left:5px;">' + compactBox('Defect Categories', miniRows(metrics.sortedDefects, 6, true)) + compactBox('Top Leakage Joints', miniRows(metrics.sortedJoints, 5, false)) + '</td>',
    '  </tr>',
    '</table>',
    compactBox('Operator-wise Leakage (' + plantName + ')', miniRows(metrics.sortedOperators, 15, true)),
    shiftSummary ? ('<div style="font-size:11px;color:#475569;background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:6px 10px;"><b>Shift Distribution:</b> ' + shiftSummary + '</div>') : ''
  ].join('\n');
}

function buildMonthlyReportHtml_(plantOrGroups, locationName, monthLabel, records, totalLeaks, sixMonthBuckets) {
  let groups = [];
  if (Array.isArray(plantOrGroups)) {
    groups = plantOrGroups;
  } else {
    groups = [{
      plant: String(plantOrGroups || 'PGTL').trim(),
      location: String(locationName || 'Pune').trim(),
      records: records || []
    }];
  }

  let grandTotalLeaks = 0;
  let grandCritical = 0;
  let grandMajor = 0;
  let grandMinor = 0;
  let grandRework = 0;
  let grandScrap = 0;
  let grandAccepted = 0;

  const groupMetricsList = groups.map(function(grp) {
    const met = computePlantMetrics_(grp.records || []);
    grandTotalLeaks += met.totalLeaks;
    grandCritical += met.criticalCount;
    grandMajor += met.majorCount;
    grandMinor += met.minorCount;
    grandRework += met.reworkCount;
    grandScrap += met.scrapCount;
    grandAccepted += met.acceptedCount;
    return {
      grp: grp,
      metrics: met
    };
  });

  const isMultiPlant = groups.length > 1;
  const generatedDate = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'dd MMM yyyy, hh:mm a') + ' IST';

  const uniqueLocations = [];
  groups.forEach(function(g) {
    const loc = g.location || 'Pune';
    if (uniqueLocations.indexOf(loc) < 0) uniqueLocations.push(loc);
  });
  const locDisplay = uniqueLocations.join(', ');
  const plantNames = groups.map(function(g) { return g.plant; });
  const plantDisplay = isMultiPlant ? plantNames.join(', ') : (plantNames[0] || 'PGTL');

  const locBadge = '<span style="display:inline-block;background-color:#334155;border:1px solid #475569;border-radius:5px;padding:4px 10px;font-size:11px;font-weight:700;color:#ffffff;margin-right:6px;margin-bottom:4px;"><b style="color:#93c5fd;">LOCATION:</b> ' + escapeHtml_(locDisplay) + '</span>';
  const plantBadge = '<span style="display:inline-block;background-color:#334155;border:1px solid #475569;border-radius:5px;padding:4px 10px;font-size:11px;font-weight:700;color:#ffffff;margin-right:6px;margin-bottom:4px;"><b style="color:#93c5fd;">' + (isMultiPlant ? 'PLANTS (' + groups.length + '):' : 'PLANT:') + '</b> ' + escapeHtml_(plantDisplay) + '</span>';
  const periodBadge = '<span style="display:inline-block;background-color:#334155;border:1px solid #475569;border-radius:5px;padding:4px 10px;font-size:11px;font-weight:700;color:#ffffff;margin-bottom:4px;"><b style="color:#93c5fd;">PERIOD:</b> ' + escapeHtml_(monthLabel) + '</span>';

  // Consolidated Plant Summary Table (shown for single & multi-plant for a crisp overview)
  const summaryRows = groupMetricsList.map(function(item) {
    const pName = escapeHtml_(item.grp.plant);
    const lName = escapeHtml_(item.grp.location);
    const m = item.metrics;
    const isClean = m.totalLeaks === 0;
    const statusBadge = isClean
      ? '<span style="display:inline-block;background:#dcfce7;color:#166534;font-weight:700;padding:2px 7px;border-radius:4px;font-size:10px;">&#10003; Zero</span>'
      : '<span style="display:inline-block;background:#fee2e2;color:#991b1b;font-weight:700;padding:2px 7px;border-radius:4px;font-size:10px;">' + m.totalLeaks + ' Leaks</span>';
    return [
      '<tr style="border-bottom:1px solid #e2e8f0;">',
      '  <td style="padding:7px 8px;font-weight:700;color:#0f172a;">' + pName + '</td>',
      '  <td style="padding:7px 6px;color:#475569;">' + lName + '</td>',
      '  <td style="padding:7px 6px;text-align:center;font-weight:800;color:' + (isClean ? '#166534' : '#1e3a8a') + ';">' + m.totalLeaks + '</td>',
      '  <td style="padding:7px 6px;text-align:center;font-weight:700;color:#991b1b;">' + m.criticalCount + '</td>',
      '  <td style="padding:7px 6px;text-align:center;font-weight:700;color:#9a3412;">' + m.majorCount + '</td>',
      '  <td style="padding:7px 6px;text-align:center;font-weight:700;color:#166534;">' + m.minorCount + '</td>',
      '  <td style="padding:7px 6px;text-align:center;font-weight:700;color:#854d0e;">' + m.reworkCount + '</td>',
      '  <td style="padding:7px 6px;text-align:center;font-weight:700;color:#9d174d;">' + m.scrapCount + '</td>',
      '  <td style="padding:7px 8px;">' + statusBadge + '</td>',
      '</tr>'
    ].join('');
  }).join('\n');

  const multiPlantSummaryTable = [
    '<div style="margin-bottom:16px;">',
    '  <div style="font-size:12px;font-weight:800;color:#0f172a;margin-bottom:6px;text-transform:uppercase;letter-spacing:0.4px;">',
    (isMultiPlant ? 'Consolidated Plant Summary (' + groups.length + ' Plants)' : 'Plant Monthly Summary'),
    '  </div>',
    '  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border:1px solid #cbd5e1;border-radius:6px;overflow:hidden;font-size:11px;">',
    '    <thead style="background:#1e293b;color:#ffffff;text-transform:uppercase;font-size:10px;">',
    '      <tr>',
    '        <th style="padding:7px 8px;text-align:left;">Plant</th>',
    '        <th style="padding:7px 6px;text-align:left;">Location</th>',
    '        <th style="padding:7px 6px;text-align:center;">Total</th>',
    '        <th style="padding:7px 6px;text-align:center;">Crit</th>',
    '        <th style="padding:7px 6px;text-align:center;">Maj</th>',
    '        <th style="padding:7px 6px;text-align:center;">Min</th>',
    '        <th style="padding:7px 6px;text-align:center;">Rework</th>',
    '        <th style="padding:7px 6px;text-align:center;">Scrap</th>',
    '        <th style="padding:7px 8px;text-align:left;">Status</th>',
    '      </tr>',
    '    </thead>',
    '    <tbody>',
    summaryRows,
    isMultiPlant ? [
      '      <tr style="background:#f1f5f9;font-weight:800;border-top:2px solid #94a3b8;">',
      '        <td style="padding:7px 8px;color:#0f172a;" colspan="2">TOTAL</td>',
      '        <td style="padding:7px 6px;text-align:center;color:#1e3a8a;">' + grandTotalLeaks + '</td>',
      '        <td style="padding:7px 6px;text-align:center;color:#991b1b;">' + grandCritical + '</td>',
      '        <td style="padding:7px 6px;text-align:center;color:#9a3412;">' + grandMajor + '</td>',
      '        <td style="padding:7px 6px;text-align:center;color:#166534;">' + grandMinor + '</td>',
      '        <td style="padding:7px 6px;text-align:center;color:#854d0e;">' + grandRework + '</td>',
      '        <td style="padding:7px 6px;text-align:center;color:#9d174d;">' + grandScrap + '</td>',
      '        <td style="padding:7px 8px;color:#334155;">' + (grandTotalLeaks === 0 ? 'All Leak-Free' : grandTotalLeaks + ' Total') + '</td>',
      '      </tr>'
    ].join('') : '',
    '    </tbody>',
    '  </table>',
    '</div>'
  ].join('\n');

  // 6-Month Leakage History Table
  let sixMonthTableHtml = '';
  if (Array.isArray(sixMonthBuckets) && sixMonthBuckets.length === 6) {
    const colTotals = [0, 0, 0, 0, 0, 0];
    let grand6MTotal = 0;

    const trendRows = groups.map(function(grp) {
      const counts = (grp.sixMonthCounts && grp.sixMonthCounts.length === 6) ? grp.sixMonthCounts : [0, 0, 0, 0, 0, 0];
      const rowTotal = grp.sixMonthTotal !== undefined
        ? grp.sixMonthTotal
        : counts.reduce(function(a, b) { return a + b; }, 0);
      grand6MTotal += rowTotal;
      counts.forEach(function(c, idx) { colTotals[idx] += c; });

      const cells = counts.map(function(c, idx) {
        const bg = idx === 5 ? 'background:#eff6ff;font-weight:800;color:#1e3a8a;' : 'color:#334155;font-weight:600;';
        return '<td style="padding:7px 6px;text-align:center;' + bg + '">' + c + '</td>';
      }).join('');

      return [
        '<tr style="border-bottom:1px solid #e2e8f0;">',
        '  <td style="padding:7px 8px;font-weight:700;color:#0f172a;">' + escapeHtml_(grp.plant) + ' <span style="color:#64748b;font-weight:500;">(' + escapeHtml_(grp.location) + ')</span></td>',
        cells,
        '  <td style="padding:7px 8px;text-align:center;font-weight:800;color:#0f172a;background:#f8fafc;">' + rowTotal + '</td>',
        '</tr>'
      ].join('');
    }).join('\n');

    const monthHeaders = sixMonthBuckets.map(function(b) {
      const tag = b.isCurrentReportMonth ? '*' : '';
      return '<th style="padding:7px 6px;text-align:center;">' + escapeHtml_(b.label + tag) + '</th>';
    }).join('');

    sixMonthTableHtml = [
      '<div style="margin-bottom:16px;">',
      '  <div style="font-size:12px;font-weight:800;color:#0f172a;margin-bottom:6px;text-transform:uppercase;letter-spacing:0.4px;">Last 6 Months Leakage Trend <span style="font-size:10px;font-weight:600;color:#64748b;text-transform:none;">(* = Current Report Month)</span></div>',
      '  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border:1px solid #cbd5e1;border-radius:6px;overflow:hidden;font-size:11px;">',
      '    <thead style="background:#0f172a;color:#ffffff;font-size:10px;">',
      '      <tr>',
      '        <th style="padding:7px 8px;text-align:left;">Plant (Location)</th>',
      monthHeaders,
      '        <th style="padding:7px 8px;text-align:center;">6M Total</th>',
      '      </tr>',
      '    </thead>',
      '    <tbody>',
      trendRows,
      isMultiPlant ? [
        '      <tr style="background:#f1f5f9;font-weight:800;border-top:2px solid #94a3b8;">',
        '        <td style="padding:7px 8px;color:#0f172a;">TOTAL</td>',
        colTotals.map(function(c) { return '<td style="padding:7px 6px;text-align:center;color:#1e3a8a;">' + c + '</td>'; }).join(''),
        '        <td style="padding:7px 8px;text-align:center;color:#0f172a;">' + grand6MTotal + '</td>',
        '      </tr>'
      ].join('') : '',
      '    </tbody>',
      '  </table>',
      '</div>'
    ].join('\n');
  }

  // Concise individual sections for each plant
  const plantSectionsHtml = groups.map(function(grp) {
    const pName = escapeHtml_(grp.plant);
    const lName = escapeHtml_(grp.location);
    const innerHtml = buildSinglePlantSectionHtml_(grp, monthLabel, isMultiPlant);

    if (isMultiPlant) {
      if (!grp.records || grp.records.length === 0) {
        return innerHtml;
      }
      return [
        '<div style="margin-bottom:14px;border:1px solid #cbd5e1;border-radius:8px;padding:12px 14px;background:#ffffff;">',
        '  <div style="border-bottom:2px solid #3b82f6;padding-bottom:6px;margin-bottom:10px;">',
        '    <span style="font-size:14px;font-weight:800;color:#0f172a;">' + pName + '</span> <span style="font-size:12px;font-weight:600;color:#64748b;">(' + lName + ')</span>',
        '  </div>',
        innerHtml,
        '</div>'
      ].join('\n');
    }
    return innerHtml;
  }).join('\n');

  const executiveCallout = [
    '<div style="background:#f8fafc;border-left:4px solid #3b82f6;padding:10px 14px;border-radius:0 6px 6px 0;margin-bottom:14px;">',
    '  <p style="margin:0;font-size:12px;color:#334155;line-height:1.5;">',
    isMultiPlant
      ? 'Consolidated report for <b>' + escapeHtml_(plantDisplay) + '</b> (' + escapeHtml_(locDisplay) + ') — <b>' + escapeHtml_(monthLabel) + '</b>: <b>' + grandTotalLeaks + '</b> total leak(s) (Critical: ' + grandCritical + ', Major: ' + grandMajor + ', Minor: ' + grandMinor + ').'
      : 'Monthly report for <b>' + escapeHtml_(groups[0].plant) + ' (' + escapeHtml_(groups[0].location) + ')</b> — <b>' + escapeHtml_(monthLabel) + '</b>: <b>' + grandTotalLeaks + '</b> total leak(s) (Critical: ' + grandCritical + ', Major: ' + grandMajor + ', Minor: ' + grandMinor + ').',
    '  </p>',
    '</div>'
  ].join('');

  return [
    '<!DOCTYPE html>',
    '<html>',
    '<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>',
    '<body style="margin:0;padding:0;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,Helvetica,Arial,sans-serif;">',
    '  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f8fafc;padding:16px 0;">',
    '    <tr>',
    '      <td align="center">',
    '        <table role="presentation" width="100%" style="max-width:720px;background-color:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;" cellspacing="0" cellpadding="0">',
    '          <tr>',
    '            <td bgcolor="#1e293b" style="background-color:#1e293b !important;background:#1e293b;padding:20px 22px;text-align:left;color:#ffffff;border-bottom:3px solid #3b82f6;">',
    '              <div style="font-size:11px;font-weight:900;letter-spacing:1.8px;text-transform:uppercase;color:#93c5fd;margin-bottom:4px;">PG GROUP</div>',
    '              <h1 style="margin:0 0 10px 0;font-size:19px;font-weight:800;color:#ffffff;line-height:1.25;">' + (isMultiPlant ? 'Monthly AC Leakage Report (Consolidated)' : 'Monthly AC Leakage Report') + '</h1>',
    '              <div>' + locBadge + plantBadge + periodBadge + '</div>',
    '            </td>',
    '          </tr>',
    '          <tr>',
    '            <td style="padding:18px 20px;">',
    executiveCallout,
    multiPlantSummaryTable,
    sixMonthTableHtml,
    plantSectionsHtml,
    '              <div style="margin-top:14px;padding:10px 14px;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:6px;color:#166534;font-size:11px;line-height:1.45;">',
    '                <b>EXCEL REPORT ATTACHED (.xls):</b> Complete record-level defect sheet and summary workbook attached.',
    '              </div>',
    '              <div style="margin-top:10px;padding:10px 14px;background:#fef2f2;border:1px solid #fecaca;border-radius:6px;color:#991b1b;font-size:11px;line-height:1.45;">',
    '                <b>AUTOMATED NOTICE:</b> Auto-generated by PG Group AC Leakage Monitoring System. Please do not reply directly.',
    '              </div>',
    '            </td>',
    '          </tr>',
    '          <tr>',
    '            <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:12px 20px;text-align:center;font-size:11px;color:#64748b;">',
    '              Generated on ' + generatedDate + ' | AC Leakage Monitoring Portal | PG Group',
    '            </td>',
    '          </tr>',
    '        </table>',
    '      </td>',
    '    </tr>',
    '  </table>',
    '</body>',
    '</html>'
  ].join('\n');
}

function parseRecordDate_(ts) {
  if (ts === null || ts === undefined || ts === '') return null;
  if (ts instanceof Date) return isNaN(ts.getTime()) ? null : ts;
  if (typeof ts === 'number' && Number.isFinite(ts)) {
    const ms = ts < 1e12 ? ts * 1000 : ts;
    const dn = new Date(ms);
    return isNaN(dn.getTime()) ? null : dn;
  }
  if (typeof ts === 'object') {
    if (ts.seconds !== undefined) return parseRecordDate_(Number(ts.seconds));
    if (ts._seconds !== undefined) return parseRecordDate_(Number(ts._seconds));
    return null;
  }

  const s = String(ts).trim();
  if (!s) return null;

  if (/^\d{10,13}$/.test(s)) {
    const num = Number(s);
    const ms = num < 1e12 ? num * 1000 : num;
    const dn = new Date(ms);
    return isNaN(dn.getTime()) ? null : dn;
  }

  // Prefer DD/MM/YYYY (en-IN format) before native Date(s) which defaults to MM/DD/YYYY
  const dmy = s.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})(?:[,\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?)?$/i);
  if (dmy) {
    let p1 = Number(dmy[1]);
    let p2 = Number(dmy[2]);
    const year = Number(dmy[3]);
    let day = p1;
    let month = p2;
    if (p1 <= 12 && p2 > 12) {
      month = p1;
      day = p2;
    }
    let hour = dmy[4] ? Number(dmy[4]) : 0;
    const min = dmy[5] ? Number(dmy[5]) : 0;
    const sec = dmy[6] ? Number(dmy[6]) : 0;
    const ampm = dmy[7] ? dmy[7].toLowerCase() : '';
    if (ampm === 'pm' && hour < 12) hour += 12;
    if (ampm === 'am' && hour === 12) hour = 0;
    // Interpret naive local date strings in IST (+05:30)
    const utcMs = Date.UTC(year, month - 1, day, hour, min, sec, 0) - (330 * 60 * 1000);
    const d2 = new Date(utcMs);
    if (!isNaN(d2.getTime())) return d2;
  }

  const d = new Date(s);
  if (!isNaN(d.getTime())) return d;
  return null;
}

function createMonthlyReportExcelAttachment_(plantOrGroups, locationName, monthLabel, records) {
  let groups = [];
  if (Array.isArray(plantOrGroups)) {
    groups = plantOrGroups;
  } else {
    groups = [{
      plant: String(plantOrGroups || 'PGTL').trim(),
      location: String(locationName || 'Pune').trim(),
      records: records || []
    }];
  }

  const isMulti = groups.length > 1;
  const cleanMonth = String(monthLabel || 'Monthly_Report').replace(/[^a-zA-Z0-9_-]/g, '_');
  const cleanTag = isMulti ? 'Consolidated_MultiPlant' : String(groups[0].plant || 'PGTL').replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = 'PG_Group_AC_Leakage_Report_' + cleanTag + '_' + cleanMonth + '.xls';

  const escapeXml = function(val) {
    if (val == null) return '';
    return String(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  };

  const defectRowsXml = [];
  let grandTotalQty = 0;
  let grandCritical = 0;
  let grandMajor = 0;
  let grandMinor = 0;
  let grandRework = 0;
  let grandScrap = 0;
  let grandAccepted = 0;

  groups.forEach(function(grp) {
    const pName = grp.plant || 'PGTL';
    const lName = grp.location || 'Pune';
    const recs = grp.records || [];

    if (recs.length === 0) {
      defectRowsXml.push([
        '    <Row ss:Height="20">',
        '      <Cell ss:StyleID="DataCellCenter"><Data ss:Type="String">-</Data></Cell>',
        '      <Cell ss:StyleID="DataCell"><Data ss:Type="String">' + escapeXml(lName) + '</Data></Cell>',
        '      <Cell ss:StyleID="DataCell"><Data ss:Type="String">' + escapeXml(pName) + '</Data></Cell>',
        '      <Cell ss:StyleID="DataCell" ss:MergeAcross="9"><Data ss:Type="String">No leakage entries have been recorded in the AC Leakage Monitoring System for this month (Zero Defects Logged).</Data></Cell>',
        '    </Row>'
      ].join(''));
      return;
    }

    recs.forEach(function(r) {
      const q = Number(r.quantity) > 0 ? Number(r.quantity) : 1;
      grandTotalQty += q;
      const sev = String(r.severity || '').toLowerCase();
      let sevStyle = 'DataCellCenter';
      if (sev === 'critical') { grandCritical += q; sevStyle = 'CriticalBadge'; }
      else if (sev === 'major') { grandMajor += q; sevStyle = 'MajorBadge'; }
      else { grandMinor += q; sevStyle = 'MinorBadge'; }

      const act = String(r.action || '').toLowerCase();
      if (act.indexOf('rework') >= 0) grandRework += q;
      else if (act.indexOf('scrap') >= 0) grandScrap += q;
      else if (act.indexOf('accept') >= 0) grandAccepted += q;

      let formattedDate = '';
      const dt = parseRecordDate_(r.timestamp);
      if (dt) {
        try {
          formattedDate = Utilities.formatDate(dt, 'Asia/Kolkata', 'yyyy-MM-dd HH:mm:ss');
        } catch (_) {
          formattedDate = String(r.timestamp);
        }
      } else {
        formattedDate = String(r.timestamp || '');
      }

      defectRowsXml.push([
        '    <Row ss:Height="19">',
        '      <Cell ss:StyleID="DataCellCenter"><Data ss:Type="String">' + escapeXml(formattedDate) + '</Data></Cell>',
        '      <Cell ss:StyleID="DataCell"><Data ss:Type="String">' + escapeXml(r.location || lName) + '</Data></Cell>',
        '      <Cell ss:StyleID="DataCell"><Data ss:Type="String">' + escapeXml(r.plant || pName) + '</Data></Cell>',
        '      <Cell ss:StyleID="DataCell"><Data ss:Type="String">' + escapeXml(r.type || '-') + '</Data></Cell>',
        '      <Cell ss:StyleID="DataCell"><Data ss:Type="String">' + escapeXml(r.productionLine || '-') + '</Data></Cell>',
        '      <Cell ss:StyleID="DataCell"><Data ss:Type="String">' + escapeXml(r.defectType || '-') + '</Data></Cell>',
        '      <Cell ss:StyleID="DataCell"><Data ss:Type="String">' + escapeXml(r.joint || '-') + '</Data></Cell>',
        '      <Cell ss:StyleID="' + sevStyle + '"><Data ss:Type="String">' + escapeXml(r.severity || '-') + '</Data></Cell>',
        '      <Cell ss:StyleID="DataCellCenter"><Data ss:Type="String">' + escapeXml(r.shift || '-') + '</Data></Cell>',
        '      <Cell ss:StyleID="DataCell"><Data ss:Type="String">' + escapeXml(r.action || '-') + '</Data></Cell>',
        '      <Cell ss:StyleID="DataCellNumber"><Data ss:Type="Number">' + q + '</Data></Cell>',
        '      <Cell ss:StyleID="DataCell"><Data ss:Type="String">' + escapeXml(r.operatorName || '-') + '</Data></Cell>',
        '      <Cell ss:StyleID="DataCell"><Data ss:Type="String">' + escapeXml(r.reportedBy || '-') + '</Data></Cell>',
        '    </Row>'
      ].join(''));
    });
  });

  const generatedTime = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd HH:mm:ss') + ' IST';

  // Executive summary worksheet rows
  const executiveTableRowsXml = [];
  if (isMulti) {
    executiveTableRowsXml.push([
      '   <Row ss:Height="22">',
      '    <Cell ss:StyleID="SectionHeader"><Data ss:Type="String">Plant Name</Data></Cell>',
      '    <Cell ss:StyleID="SectionHeader"><Data ss:Type="String">Location</Data></Cell>',
      '    <Cell ss:StyleID="SectionHeader"><Data ss:Type="String">Total Leaks</Data></Cell>',
      '    <Cell ss:StyleID="SectionHeader"><Data ss:Type="String">Critical</Data></Cell>',
      '    <Cell ss:StyleID="SectionHeader"><Data ss:Type="String">Major</Data></Cell>',
      '    <Cell ss:StyleID="SectionHeader"><Data ss:Type="String">Minor</Data></Cell>',
      '    <Cell ss:StyleID="SectionHeader"><Data ss:Type="String">Monthly Status</Data></Cell>',
      '   </Row>'
    ].join(''));

    groups.forEach(function(grp) {
      const met = computePlantMetrics_(grp.records || []);
      const statusText = met.totalLeaks === 0 ? 'Zero Leakage Logged' : met.totalLeaks + ' Leaks Logged';
      executiveTableRowsXml.push([
        '   <Row ss:Height="20">',
        '    <Cell ss:StyleID="DataCell"><Data ss:Type="String">' + escapeXml(grp.plant) + '</Data></Cell>',
        '    <Cell ss:StyleID="DataCell"><Data ss:Type="String">' + escapeXml(grp.location) + '</Data></Cell>',
        '    <Cell ss:StyleID="DataCellNumber"><Data ss:Type="Number">' + met.totalLeaks + '</Data></Cell>',
        '    <Cell ss:StyleID="DataCellNumber"><Data ss:Type="Number">' + met.criticalCount + '</Data></Cell>',
        '    <Cell ss:StyleID="DataCellNumber"><Data ss:Type="Number">' + met.majorCount + '</Data></Cell>',
        '    <Cell ss:StyleID="DataCellNumber"><Data ss:Type="Number">' + met.minorCount + '</Data></Cell>',
        '    <Cell ss:StyleID="DataCell"><Data ss:Type="String">' + escapeXml(statusText) + '</Data></Cell>',
        '   </Row>'
      ].join(''));
    });

    executiveTableRowsXml.push([
      '   <Row ss:Height="22">',
      '    <Cell ss:StyleID="SectionHeader"><Data ss:Type="String">TOTAL (ALL PLANTS)</Data></Cell>',
      '    <Cell ss:StyleID="SectionHeader"><Data ss:Type="String">All Locations</Data></Cell>',
      '    <Cell ss:StyleID="SectionHeader"><Data ss:Type="Number">' + grandTotalQty + '</Data></Cell>',
      '    <Cell ss:StyleID="SectionHeader"><Data ss:Type="Number">' + grandCritical + '</Data></Cell>',
      '    <Cell ss:StyleID="SectionHeader"><Data ss:Type="Number">' + grandMajor + '</Data></Cell>',
      '    <Cell ss:StyleID="SectionHeader"><Data ss:Type="Number">' + grandMinor + '</Data></Cell>',
      '    <Cell ss:StyleID="SectionHeader"><Data ss:Type="String">' + (grandTotalQty === 0 ? 'All Plants Leak-Free' : 'Consolidated Total') + '</Data></Cell>',
      '   </Row>'
    ].join(''));
  } else {
    const singleGrp = groups[0] || {};
    executiveTableRowsXml.push([
      '   <Row ss:Height="22">',
      '    <Cell ss:StyleID="SectionHeader"><Data ss:Type="String">Report Scope Parameter</Data></Cell>',
      '    <Cell ss:StyleID="SectionHeader"><Data ss:Type="String">Value</Data></Cell>',
      '   </Row>',
      '   <Row ss:Height="20">',
      '    <Cell ss:StyleID="DataCell"><Data ss:Type="String">Plant Name</Data></Cell>',
      '    <Cell ss:StyleID="DataCell"><Data ss:Type="String">' + escapeXml(singleGrp.plant || 'PGTL') + '</Data></Cell>',
      '   </Row>',
      '   <Row ss:Height="20">',
      '    <Cell ss:StyleID="DataCell"><Data ss:Type="String">Location</Data></Cell>',
      '    <Cell ss:StyleID="DataCell"><Data ss:Type="String">' + escapeXml(singleGrp.location || 'Pune') + '</Data></Cell>',
      '   </Row>',
      '   <Row ss:Height="20">',
      '    <Cell ss:StyleID="DataCell"><Data ss:Type="String">Report Month / Year</Data></Cell>',
      '    <Cell ss:StyleID="DataCell"><Data ss:Type="String">' + escapeXml(monthLabel || '') + '</Data></Cell>',
      '   </Row>',
      '   <Row ss:Height="20">',
      '    <Cell ss:StyleID="DataCell"><Data ss:Type="String">Generated Timestamp</Data></Cell>',
      '    <Cell ss:StyleID="DataCell"><Data ss:Type="String">' + escapeXml(generatedTime) + '</Data></Cell>',
      '   </Row>',
      '   <Row ss:Height="12"><Cell ss:StyleID="DataCell"/><Cell ss:StyleID="DataCell"/></Row>',
      '   <Row ss:Height="22">',
      '    <Cell ss:StyleID="SectionHeader"><Data ss:Type="String">Key Performance Indicator (KPI)</Data></Cell>',
      '    <Cell ss:StyleID="SectionHeader"><Data ss:Type="String">Total Count (Qty)</Data></Cell>',
      '   </Row>',
      '   <Row ss:Height="20">',
      '    <Cell ss:StyleID="DataCell"><Data ss:Type="String">Total Leakage Incidents</Data></Cell>',
      '    <Cell ss:StyleID="DataCellNumber"><Data ss:Type="Number">' + grandTotalQty + '</Data></Cell>',
      '   </Row>',
      '   <Row ss:Height="20">',
      '    <Cell ss:StyleID="DataCell"><Data ss:Type="String">Critical Severity Leaks</Data></Cell>',
      '    <Cell ss:StyleID="DataCellNumber"><Data ss:Type="Number">' + grandCritical + '</Data></Cell>',
      '   </Row>',
      '   <Row ss:Height="20">',
      '    <Cell ss:StyleID="DataCell"><Data ss:Type="String">Major Severity Leaks</Data></Cell>',
      '    <Cell ss:StyleID="DataCellNumber"><Data ss:Type="Number">' + grandMajor + '</Data></Cell>',
      '   </Row>',
      '   <Row ss:Height="20">',
      '    <Cell ss:StyleID="DataCell"><Data ss:Type="String">Minor Severity Leaks</Data></Cell>',
      '    <Cell ss:StyleID="DataCellNumber"><Data ss:Type="Number">' + grandMinor + '</Data></Cell>',
      '   </Row>',
      '   <Row ss:Height="20">',
      '    <Cell ss:StyleID="DataCell"><Data ss:Type="String">Rework Action Units</Data></Cell>',
      '    <Cell ss:StyleID="DataCellNumber"><Data ss:Type="Number">' + grandRework + '</Data></Cell>',
      '   </Row>',
      '   <Row ss:Height="20">',
      '    <Cell ss:StyleID="DataCell"><Data ss:Type="String">Scrapped Units</Data></Cell>',
      '    <Cell ss:StyleID="DataCellNumber"><Data ss:Type="Number">' + grandScrap + '</Data></Cell>',
      '   </Row>',
      '   <Row ss:Height="20">',
      '    <Cell ss:StyleID="DataCell"><Data ss:Type="String">Accepted / Normal Units</Data></Cell>',
      '    <Cell ss:StyleID="DataCellNumber"><Data ss:Type="Number">' + grandAccepted + '</Data></Cell>',
      '   </Row>'
    ].join(''));
  }

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<?mso-application progid="Excel.Sheet"?>',
    '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"',
    ' xmlns:o="urn:schemas-microsoft-com:office:office"',
    ' xmlns:x="urn:schemas-microsoft-com:office:excel"',
    ' xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"',
    ' xmlns:html="http://www.w3.org/TR/REC-html40">',
    ' <DocumentProperties xmlns="urn:schemas-microsoft-com:office:office">',
    '  <Author>PG Group Quality Team</Author>',
    '  <LastAuthor>PG Group AC Leakage Monitoring System</LastAuthor>',
    '  <Created>' + new Date().toISOString() + '</Created>',
    '  <Company>PG GROUP</Company>',
    ' </DocumentProperties>',
    ' <Styles>',
    '  <Style ss:ID="Default" ss:Name="Normal">',
    '   <Alignment ss:Vertical="Center"/>',
    '   <Font ss:FontName="Segoe UI" x:Family="Swiss" ss:Size="10" ss:Color="#1E293B"/>',
    '  </Style>',
    '  <Style ss:ID="HeaderStyle">',
    '   <Alignment ss:Horizontal="Center" ss:Vertical="Center" ss:WrapText="1"/>',
    '   <Borders>',
    '    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#0F172A"/>',
    '    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#0F172A"/>',
    '    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#0F172A"/>',
    '    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#0F172A"/>',
    '   </Borders>',
    '   <Font ss:FontName="Segoe UI" ss:Size="10" ss:Color="#FFFFFF" ss:Bold="1"/>',
    '   <Interior ss:Color="#1E293B" ss:Pattern="Solid"/>',
    '  </Style>',
    '  <Style ss:ID="TitleStyle">',
    '   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>',
    '   <Font ss:FontName="Segoe UI" ss:Size="13" ss:Color="#FFFFFF" ss:Bold="1"/>',
    '   <Interior ss:Color="#0F172A" ss:Pattern="Solid"/>',
    '  </Style>',
    '  <Style ss:ID="SubtitleStyle">',
    '   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>',
    '   <Font ss:FontName="Segoe UI" ss:Size="10" ss:Color="#FFFFFF"/>',
    '   <Interior ss:Color="#334155" ss:Pattern="Solid"/>',
    '  </Style>',
    '  <Style ss:ID="SectionHeader">',
    '   <Alignment ss:Horizontal="Left" ss:Vertical="Center"/>',
    '   <Font ss:FontName="Segoe UI" ss:Size="10" ss:Color="#0F172A" ss:Bold="1"/>',
    '   <Interior ss:Color="#E2E8F0" ss:Pattern="Solid"/>',
    '  </Style>',
    '  <Style ss:ID="DataCell">',
    '   <Borders>',
    '    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>',
    '    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>',
    '    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>',
    '    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>',
    '   </Borders>',
    '   <Font ss:FontName="Segoe UI" ss:Size="10" ss:Color="#1E293B"/>',
    '  </Style>',
    '  <Style ss:ID="DataCellCenter">',
    '   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>',
    '   <Borders>',
    '    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>',
    '    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>',
    '    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>',
    '    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>',
    '   </Borders>',
    '   <Font ss:FontName="Segoe UI" ss:Size="10" ss:Color="#1E293B"/>',
    '  </Style>',
    '  <Style ss:ID="DataCellNumber">',
    '   <Alignment ss:Horizontal="Right" ss:Vertical="Center"/>',
    '   <Borders>',
    '    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>',
    '    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>',
    '    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>',
    '    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>',
    '   </Borders>',
    '   <Font ss:FontName="Segoe UI" ss:Size="10" ss:Color="#0F172A" ss:Bold="1"/>',
    '   <NumberFormat ss:Format="#,##0"/>',
    '  </Style>',
    '  <Style ss:ID="CriticalBadge">',
    '   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>',
    '   <Borders>',
    '    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>',
    '    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>',
    '    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>',
    '    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>',
    '   </Borders>',
    '   <Font ss:FontName="Segoe UI" ss:Size="10" ss:Color="#991B1B" ss:Bold="1"/>',
    '   <Interior ss:Color="#FEE2E2" ss:Pattern="Solid"/>',
    '  </Style>',
    '  <Style ss:ID="MajorBadge">',
    '   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>',
    '   <Borders>',
    '    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>',
    '    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>',
    '    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>',
    '    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>',
    '   </Borders>',
    '   <Font ss:FontName="Segoe UI" ss:Size="10" ss:Color="#9A3412" ss:Bold="1"/>',
    '   <Interior ss:Color="#FFEDD5" ss:Pattern="Solid"/>',
    '  </Style>',
    '  <Style ss:ID="MinorBadge">',
    '   <Alignment ss:Horizontal="Center" ss:Vertical="Center"/>',
    '   <Borders>',
    '    <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>',
    '    <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>',
    '    <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>',
    '    <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#E2E8F0"/>',
    '   </Borders>',
    '   <Font ss:FontName="Segoe UI" ss:Size="10" ss:Color="#166534" ss:Bold="1"/>',
    '   <Interior ss:Color="#DCFCE7" ss:Pattern="Solid"/>',
    '  </Style>',
    ' </Styles>',
    ' <Worksheet ss:Name="Defect Records">',
    '  <Table ss:DefaultRowHeight="19">',
    '   <Column ss:Width="135"/>',
    '   <Column ss:Width="95"/>',
    '   <Column ss:Width="85"/>',
    '   <Column ss:Width="105"/>',
    '   <Column ss:Width="115"/>',
    '   <Column ss:Width="135"/>',
    '   <Column ss:Width="115"/>',
    '   <Column ss:Width="85"/>',
    '   <Column ss:Width="65"/>',
    '   <Column ss:Width="105"/>',
    '   <Column ss:Width="65"/>',
    '   <Column ss:Width="115"/>',
    '   <Column ss:Width="115"/>',
    '   <Row ss:Height="24">',
    '    <Cell ss:StyleID="HeaderStyle"><Data ss:Type="String">Timestamp</Data></Cell>',
    '    <Cell ss:StyleID="HeaderStyle"><Data ss:Type="String">Location</Data></Cell>',
    '    <Cell ss:StyleID="HeaderStyle"><Data ss:Type="String">Plant</Data></Cell>',
    '    <Cell ss:StyleID="HeaderStyle"><Data ss:Type="String">Unit Type</Data></Cell>',
    '    <Cell ss:StyleID="HeaderStyle"><Data ss:Type="String">Production Line</Data></Cell>',
    '    <Cell ss:StyleID="HeaderStyle"><Data ss:Type="String">Defect Type</Data></Cell>',
    '    <Cell ss:StyleID="HeaderStyle"><Data ss:Type="String">Joint / Location</Data></Cell>',
    '    <Cell ss:StyleID="HeaderStyle"><Data ss:Type="String">Severity</Data></Cell>',
    '    <Cell ss:StyleID="HeaderStyle"><Data ss:Type="String">Shift</Data></Cell>',
    '    <Cell ss:StyleID="HeaderStyle"><Data ss:Type="String">Action Taken</Data></Cell>',
    '    <Cell ss:StyleID="HeaderStyle"><Data ss:Type="String">Quantity</Data></Cell>',
    '    <Cell ss:StyleID="HeaderStyle"><Data ss:Type="String">Operator Name</Data></Cell>',
    '    <Cell ss:StyleID="HeaderStyle"><Data ss:Type="String">Reported By</Data></Cell>',
    '   </Row>',
    defectRowsXml.join('\n'),
    '  </Table>',
    ' </Worksheet>',
    ' <Worksheet ss:Name="Executive Summary">',
    '  <Table ss:DefaultRowHeight="20">',
    '   <Column ss:Width="220"/>',
    '   <Column ss:Width="140"/>',
    '   <Column ss:Width="100"/>',
    '   <Column ss:Width="90"/>',
    '   <Column ss:Width="90"/>',
    '   <Column ss:Width="90"/>',
    '   <Column ss:Width="160"/>',
    '   <Row ss:Height="28">',
    '    <Cell ss:StyleID="TitleStyle" ss:MergeAcross="' + (isMulti ? 6 : 1) + '"><Data ss:Type="String">PG GROUP - AC LEAKAGE MONITORING SYSTEM</Data></Cell>',
    '   </Row>',
    '   <Row ss:Height="22">',
    '    <Cell ss:StyleID="SubtitleStyle" ss:MergeAcross="' + (isMulti ? 6 : 1) + '"><Data ss:Type="String">' + (isMulti ? 'Monthly Multi-Plant Executive Performance Summary' : 'Monthly Performance Executive Summary') + '</Data></Cell>',
    '   </Row>',
    '   <Row ss:Height="12"><Cell ss:StyleID="DataCell"/><Cell ss:StyleID="DataCell"/></Row>',
    executiveTableRowsXml.join('\n'),
    '  </Table>',
    ' </Worksheet>',
    '</Workbook>'
  ].join('\n');

  return Utilities.newBlob(xml, 'application/vnd.ms-excel', fileName);
}

function createMonthlyReportCsvBlob_(plantOrGroups, locationName, monthLabel, records) {
  let groups = [];
  if (Array.isArray(plantOrGroups)) {
    groups = plantOrGroups;
  } else {
    groups = [{
      plant: String(plantOrGroups || 'PGTL').trim(),
      location: String(locationName || 'Pune').trim(),
      records: records || []
    }];
  }

  const isMulti = groups.length > 1;
  const cleanMonth = String(monthLabel || 'Monthly_Report').replace(/[^a-zA-Z0-9_-]/g, '_');
  const cleanTag = isMulti ? 'Consolidated_MultiPlant' : String(groups[0].plant || 'PGTL').replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = 'PG_Group_AC_Leakage_Report_' + cleanTag + '_' + cleanMonth + '.csv';

  const headers = [
    'Timestamp',
    'Location',
    'Plant',
    'Unit Type',
    'Production Line',
    'Defect Type',
    'Joint / Location',
    'Severity',
    'Shift',
    'Action Taken',
    'Quantity',
    'Operator Name',
    'Reported By'
  ];

  const escapeCsv = function(val) {
    const s = String(val == null ? '' : val).replace(/"/g, '""');
    return s.search(/("|,|\n|\r)/g) >= 0 ? '"' + s + '"' : s;
  };

  const csvRows = [headers.map(escapeCsv).join(',')];

  groups.forEach(function(grp) {
    const pName = grp.plant || 'PGTL';
    const lName = grp.location || 'Pune';
    const recs = grp.records || [];

    if (recs.length === 0) {
      csvRows.push([
        escapeCsv('N/A'),
        escapeCsv(lName),
        escapeCsv(pName),
        escapeCsv('-'),
        escapeCsv('-'),
        escapeCsv('No leakage entries recorded in AC Leakage Monitoring System for this month'),
        escapeCsv('-'),
        escapeCsv('Normal'),
        escapeCsv('-'),
        escapeCsv('-'),
        escapeCsv(0),
        escapeCsv('-'),
        escapeCsv('System')
      ].join(','));
      return;
    }

    recs.forEach(function(r) {
      let formattedDate = '';
      const dt = parseRecordDate_(r.timestamp);
      if (dt) {
        try {
          formattedDate = Utilities.formatDate(dt, 'Asia/Kolkata', 'yyyy-MM-dd HH:mm:ss');
        } catch (_) {
          formattedDate = String(r.timestamp);
        }
      } else {
        formattedDate = String(r.timestamp || '');
      }

      csvRows.push([
        escapeCsv(formattedDate),
        escapeCsv(r.location || lName),
        escapeCsv(r.plant || pName),
        escapeCsv(r.type || '-'),
        escapeCsv(r.productionLine || '-'),
        escapeCsv(r.defectType || '-'),
        escapeCsv(r.joint || '-'),
        escapeCsv(r.severity || '-'),
        escapeCsv(r.shift || '-'),
        escapeCsv(r.action || '-'),
        escapeCsv(Number(r.quantity) > 0 ? Number(r.quantity) : 1),
        escapeCsv(r.operatorName || '-'),
        escapeCsv(r.reportedBy || '-')
      ].join(','));
    });
  });

  return Utilities.newBlob(csvRows.join('\r\n'), 'text/csv', fileName);
}

function getPlantsForLocation_(config, targetLocation, records) {
  const normLoc = canonicalLocationName_(targetLocation);
  const plantsFound = {};
  const seenCanon = {};

  function addPlant(rawPlant, rawLoc) {
    const canonP = canonicalPlantName_(rawPlant);
    if (!canonP) return;
    const locClean = String(rawLoc || '').trim() || 'Pune';
    if (!seenCanon[canonP]) {
      seenCanon[canonP] = locClean;
      plantsFound[canonP] = locClean;
    }
  }

  // 1. From config.locations
  const cfgLocs = config.locations || {};
  Object.keys(cfgLocs).forEach(function(l) {
    if (!normLoc || canonicalLocationName_(l) === normLoc) {
      const pMap = (cfgLocs[l] && cfgLocs[l].plants) || {};
      Object.keys(pMap).forEach(function(p) {
        addPlant(p, l);
      });
    }
  });

  // 2. From config.plants
  const cfgPlants = config.plants || {};
  Object.keys(cfgPlants).forEach(function(p) {
    const locs = (cfgPlants[p] && cfgPlants[p].locations) || [];
    locs.forEach(function(l) {
      if (!normLoc || canonicalLocationName_(l) === normLoc) {
        addPlant(p, l);
      }
    });
  });

  // 3. From actual defect records logged for this location
  (records || []).forEach(function(r) {
    const rLoc = String(r.location || '').trim();
    const rPlant = String(r.plant || '').trim();
    if (rPlant && (!normLoc || canonicalLocationName_(rLoc) === normLoc)) {
      addPlant(rPlant, rLoc || targetLocation || 'Pune');
    }
  });

  return plantsFound;
}

function findRouteEntry_(routesMap, key, usePlantCanon) {
  if (!routesMap || !key) return null;
  if (routesMap[key]) return routesMap[key];
  const target = usePlantCanon ? canonicalPlantName_(key).toLowerCase() : canonicalLocationName_(key);
  const keys = Object.keys(routesMap);
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const norm = usePlantCanon ? canonicalPlantName_(k).toLowerCase() : canonicalLocationName_(k);
    if (norm && norm === target) return routesMap[k];
  }
  return null;
}

function collectLocationsToProcess_(config, monthRecords, targetLocationFilter) {
  if (targetLocationFilter && targetLocationFilter !== '*') {
    return [targetLocationFilter];
  }
  const seen = {};
  const out = [];
  function addLoc(loc) {
    const clean = String(loc || '').trim();
    const norm = canonicalLocationName_(clean);
    if (!norm || seen[norm]) return;
    seen[norm] = true;
    out.push(clean);
  }

  Object.keys(config.locations || {}).forEach(addLoc);
  Object.keys(config.plants || {}).forEach(function(p) {
    const locs = (config.plants[p] && config.plants[p].locations) || [];
    locs.forEach(addLoc);
  });
  (monthRecords || []).forEach(function(r) { addLoc(r.location); });

  if (out.length === 0) out.push('Pune');
  return out;
}

function prepareMonthlyReportDataset_(options) {
  options = options || {};
  const resolved = resolveTargetMonthYearIst_(options.month, options.year);
  const targetMonth = resolved.month;
  const targetYear = resolved.year;
  const bounds = getIstMonthBounds_(targetYear, targetMonth);
  const sixMonthBuckets = buildSixMonthBucketsIst_(targetYear, targetMonth);
  const sixMonthStart = sixMonthBuckets[0].startDate;
  const sixMonthEnd = sixMonthBuckets[sixMonthBuckets.length - 1].endDate;
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const monthLabel = monthNames[targetMonth - 1] + ' ' + targetYear;

  const rawReports = getAllDefectReportsForReport_();
  const monthRecords = [];
  const sixMonthRecords = [];
  rawReports.forEach(function(r) {
    const dt = parseRecordDate_(r.timestamp);
    if (!dt) return;
    if (dt >= bounds.startDate && dt <= bounds.endDate) monthRecords.push(r);
    if (dt >= sixMonthStart && dt <= sixMonthEnd) sixMonthRecords.push(r);
  });

  const config = getConfig_({ skipReportScan: true }).config || {};
  return {
    targetMonth: targetMonth,
    targetYear: targetYear,
    monthLabel: monthLabel,
    monthRecords: monthRecords,
    sixMonthBuckets: sixMonthBuckets,
    sixMonthRecords: sixMonthRecords,
    config: config
  };
}

function sendMonthlyPlantLeakageReports(options) {
  options = options || {};
  // Apps Script time-based triggers pass a ClockEvent object containing current month/year/day-of-month.
  // Strip trigger event fields so scheduled runs always report the PREVIOUS month.
  const isTriggerEvent = (
    options.isScheduledTrigger === true ||
    options.triggerUid !== undefined ||
    options['day-of-month'] !== undefined ||
    options.authMode !== undefined
  );
  if (isTriggerEvent) {
    options = { isScheduledTrigger: true };
  }

  const cfgRes = getMonthlyReportSettings_();
  const settings = cfgRes.settings || {};

  if (settings.enabled === false && !options.force && !options.testEmail) {
    return { ok: false, message: 'Monthly report auto-email is currently disabled in settings.' };
  }

  const dataset = prepareMonthlyReportDataset_(options);
  const monthLabel = dataset.monthLabel;
  const monthRecords = dataset.monthRecords;
  const sixMonthBuckets = dataset.sixMonthBuckets;
  const sixMonthRecords = dataset.sixMonthRecords;
  const config = dataset.config;

  const targetLocationFilter = options.location ? String(options.location).trim() : '';
  const targetPlantFilter = options.plant ? String(options.plant).trim() : '';

  const plantRoutes = settings.plantRoutes || {};
  const locationRoutes = settings.locationRoutes || {};
  const locationsToProcess = collectLocationsToProcess_(config, monthRecords, targetLocationFilter);

  const recipientBatches = {};
  const emailResults = [];

  locationsToProcess.forEach(function(locName) {
    const plantMap = getPlantsForLocation_(config, locName, monthRecords);
    let plantList = Object.keys(plantMap);

    if (targetPlantFilter && targetPlantFilter !== '*') {
      const canonTargetPlant = canonicalPlantName_(targetPlantFilter);
      plantList = plantList.filter(function(p) {
        return canonicalPlantName_(p).toLowerCase() === canonTargetPlant.toLowerCase();
      });
      if (plantList.length === 0) {
        plantList = [canonTargetPlant];
        plantMap[canonTargetPlant] = locName;
      }
    }

    if (plantList.length === 0) {
      return;
    }

    plantList.forEach(function(plant) {
      const actualLoc = plantMap[plant] || locName;
      const canonActualLoc = canonicalLocationName_(actualLoc);
      const canonPlant = canonicalPlantName_(plant);

      const plantRecs = monthRecords.filter(function(r) {
        const rLoc = canonicalLocationName_(r.location || '');
        const rPlant = canonicalPlantName_(r.plant || '');
        return rLoc === canonActualLoc && rPlant.toLowerCase() === canonPlant.toLowerCase();
      });

      const trend = computeSixMonthCountsForGroup_(sixMonthRecords, canonActualLoc, canonPlant, sixMonthBuckets);
      const grp = {
        plant: canonPlant,
        location: actualLoc,
        records: plantRecs,
        sixMonthCounts: trend.counts,
        sixMonthTotal: trend.total
      };
      const pRoute = findRouteEntry_(plantRoutes, canonPlant, true);
      const lRoute = findRouteEntry_(locationRoutes, actualLoc, false);

      let toEmails = options.testEmail ||
        (pRoute && pRoute.to) ||
        (lRoute && lRoute.to) ||
        settings.defaultTo ||
        DEFAULT_OTP_SENDER_EMAIL;

      let ccEmails = options.testEmail
        ? (options.testCc || '')
        : ((pRoute && pRoute.cc) || (lRoute && lRoute.cc) || settings.defaultCc || '');

      const toList = normalizeEmailList_(toEmails);
      const ccList = normalizeEmailList_(ccEmails);

      if (!toList.length) {
        emailResults.push({ plant: canonPlant, plants: canonPlant, location: actualLoc, status: 'skipped', reason: 'No recipient email configured' });
        return;
      }

      // Preserve exact To/CC sequence without sorting so order is never changed.
      const batchKey = canonActualLoc + '___' + toList.join(',') + '___' + ccList.join(',');
      if (!recipientBatches[batchKey]) {
        recipientBatches[batchKey] = {
          location: actualLoc,
          toList: toList,
          ccList: ccList,
          groups: []
        };
      }
      recipientBatches[batchKey].groups.push(grp);
    });
  });

  // Dispatch emails for each recipient batch
  Object.keys(recipientBatches).forEach(function(batchKey) {
    const batch = recipientBatches[batchKey];
    const toList = batch.toList;
    const ccList = batch.ccList;
    const grps = batch.groups;

    if (!grps.length) return;

    let totalLeaks = 0;
    grps.forEach(function(g) {
      (g.records || []).forEach(function(r) {
        totalLeaks += Number(r.quantity) > 0 ? Number(r.quantity) : 1;
      });
    });

    const isMulti = grps.length > 1;
    let subject = '';
    let plantAuditLabel = '';

    if (isMulti) {
      const plantNames = grps.map(function(g) { return g.plant; });
      subject = 'PG Group AC Leakage Performance Report - Consolidated (' + plantNames.join(' & ') + ') [' + monthLabel + ']';
      plantAuditLabel = 'Consolidated: ' + plantNames.join(', ');
    } else {
      subject = 'PG Group AC Leakage Performance Report - ' + grps[0].plant + ' (' + grps[0].location + ') [' + monthLabel + ']';
      plantAuditLabel = grps[0].plant + ' (' + grps[0].location + ')';
    }

    const htmlBody = buildMonthlyReportHtml_(grps, '', monthLabel, null, null, sixMonthBuckets);

    // Generate Excel attachment (.xls / .csv)
    let excelAttachment = null;
    try {
      excelAttachment = createMonthlyReportExcelAttachment_(grps, '', monthLabel);
    } catch (attErr) {
      Logger.log('Excel generation fallback: ' + attErr);
      excelAttachment = createMonthlyReportCsvBlob_(grps, '', monthLabel);
    }
    const attachments = excelAttachment ? [excelAttachment] : [];
    const plantsSummary = grps.map(function(g) { return g.plant + ' (' + g.location + ')'; }).join(', ');

    try {
      sendSystemEmail_(toList, ccList, subject, htmlBody, '', attachments);
      emailResults.push({
        plant: plantsSummary,
        plants: plantsSummary,
        location: batch.location,
        to: toList.join(', '),
        cc: ccList.join(', '),
        totalLeaks: totalLeaks,
        status: 'sent',
        attachment: excelAttachment ? excelAttachment.getName() : 'none'
      });
      logEmailActivity_({
        type: options.testEmail ? 'test_report' : (options.isScheduledTrigger ? 'auto_monthly_report' : 'monthly_report'),
        plant: plantAuditLabel,
        month: monthLabel,
        to: toList.join(', '),
        cc: ccList.join(', '),
        subject: subject,
        totalLeaks: totalLeaks,
        status: 'SUCCESS',
        error: '',
        actor: options.actorEmail || (options.isScheduledTrigger ? 'auto_scheduler' : 'system')
      });
    } catch (sendErr) {
      const errMsg = sendErr.message || String(sendErr);
      emailResults.push({
        plant: plantsSummary,
        plants: plantsSummary,
        location: batch.location,
        to: toList.join(', '),
        cc: ccList.join(', '),
        status: 'error',
        error: errMsg
      });
      logEmailActivity_({
        type: options.testEmail ? 'test_report' : (options.isScheduledTrigger ? 'auto_monthly_report' : 'monthly_report'),
        plant: plantAuditLabel,
        month: monthLabel,
        to: toList.join(', '),
        cc: ccList.join(', '),
        subject: subject,
        totalLeaks: totalLeaks,
        status: 'ERROR',
        error: errMsg,
        actor: options.actorEmail || (options.isScheduledTrigger ? 'auto_scheduler' : 'system')
      });
    }
  });

  return {
    ok: true,
    month: monthLabel,
    sentCount: emailResults.filter(function(x) { return x.status === 'sent'; }).length,
    results: emailResults
  };
}

function previewMonthlyReport_(payload) {
  payload = payload || {};
  const dataset = prepareMonthlyReportDataset_(payload);
  const monthLabel = dataset.monthLabel;
  const monthRecords = dataset.monthRecords;
  const sixMonthBuckets = dataset.sixMonthBuckets;
  const sixMonthRecords = dataset.sixMonthRecords;
  const config = dataset.config;

  const locationName = String(payload.location || '').trim();
  const plantName = String(payload.plant || '*').trim();
  const targetLoc = (locationName && locationName !== '*') ? locationName : '';
  const targetPlant = (plantName && plantName !== '*') ? canonicalPlantName_(plantName) : '';

  const plantMap = getPlantsForLocation_(config, targetLoc, monthRecords);
  const matchingGroups = [];

  Object.keys(plantMap).forEach(function(p) {
    if (targetPlant && canonicalPlantName_(p).toLowerCase() !== targetPlant.toLowerCase()) return;
    const pLoc = plantMap[p] || targetLoc || 'Pune';
    const canonP = canonicalPlantName_(p);
    const canonLoc = canonicalLocationName_(pLoc);
    const plantRecs = monthRecords.filter(function(r) {
      const locMatch = !targetLoc || canonicalLocationName_(r.location || '') === canonicalLocationName_(targetLoc);
      const plantMatch = canonicalPlantName_(r.plant || '').toLowerCase() === canonP.toLowerCase();
      return locMatch && plantMatch;
    });
    const trend = computeSixMonthCountsForGroup_(sixMonthRecords, canonLoc, canonP, sixMonthBuckets);
    matchingGroups.push({
      plant: canonP,
      location: pLoc,
      records: plantRecs,
      sixMonthCounts: trend.counts,
      sixMonthTotal: trend.total
    });
  });

  if (matchingGroups.length === 0) {
    const fallbackPlant = targetPlant || 'PGTL';
    const fallbackLoc = targetLoc || 'Pune';
    const trend = computeSixMonthCountsForGroup_(sixMonthRecords, canonicalLocationName_(fallbackLoc), fallbackPlant, sixMonthBuckets);
    matchingGroups.push({
      plant: fallbackPlant,
      location: fallbackLoc,
      records: [],
      sixMonthCounts: trend.counts,
      sixMonthTotal: trend.total
    });
  }

  let grandTotalLeaks = 0;
  matchingGroups.forEach(function(g) {
    (g.records || []).forEach(function(r) {
      grandTotalLeaks += Number(r.quantity) > 0 ? Number(r.quantity) : 1;
    });
  });

  const html = buildMonthlyReportHtml_(matchingGroups, '', monthLabel, null, null, sixMonthBuckets);

  return {
    ok: true,
    html: html,
    plant: plantName === '*' ? 'All Plants' : plantName,
    location: locationName === '*' ? 'All Locations' : (locationName || 'Pune'),
    month: monthLabel,
    totalLeaks: grandTotalLeaks,
    recordsCount: matchingGroups.reduce(function(acc, g) { return acc + (g.records || []).length; }, 0)
  };
}

function logEmailActivity_(entry) {
  const headers = ['timestamp', 'type', 'plant', 'month', 'to', 'cc', 'subject', 'totalLeaks', 'status', 'error', 'actor'];
  appendRow_(TAB.emailLogs, headers, [
    new Date(),
    String(entry.type || ''),
    String(entry.plant || ''),
    String(entry.month || ''),
    String(entry.to || ''),
    String(entry.cc || ''),
    String(entry.subject || ''),
    Number(entry.totalLeaks || 0),
    String(entry.status || 'SUCCESS'),
    String(entry.error || ''),
    String(entry.actor || '')
  ]);
}

function getEmailLogs_(payload) {
  const limit = Math.max(1, Math.min(200, Number((payload && payload.limit) || 50)));
  const sh = ensureTab_(TAB.emailLogs, ['timestamp', 'type', 'plant', 'month', 'to', 'cc', 'subject', 'totalLeaks', 'status', 'error', 'actor']);
  const values = sh.getDataRange().getValues();
  const logs = [];

  for (let i = values.length - 1; i >= 1 && logs.length < limit; i--) {
    const dt = parseRecordDate_(values[i][0]);
    logs.push({
      timestamp: dt ? dt.toISOString() : '',
      type: String(values[i][1] || ''),
      plant: String(values[i][2] || ''),
      month: String(values[i][3] || ''),
      to: String(values[i][4] || ''),
      cc: String(values[i][5] || ''),
      subject: String(values[i][6] || ''),
      totalLeaks: Number(values[i][7] || 0),
      status: String(values[i][8] || 'SUCCESS'),
      error: String(values[i][9] || ''),
      actor: String(values[i][10] || '')
    });
  }
  return { logs: logs };
}

function formatHourLabel12_(hour) {
  const h = parseScheduleHour_(hour, 0);
  if (h === 0) return '12:00 AM (Midnight IST)';
  if (h === 12) return '12:00 PM (Noon IST)';
  if (h < 12) return h + ':00 AM IST';
  return (h - 12) + ':00 PM IST';
}

function removeMonthlyReportTriggers_() {
  const triggers = ScriptApp.getProjectTriggers();
  let deleted = 0;
  triggers.forEach(function(trig) {
    const fn = trig.getHandlerFunction();
    if (fn === 'sendMonthlyPlantLeakageReports' || fn === 'runScheduledMonthlyReports') {
      ScriptApp.deleteTrigger(trig);
      deleted++;
    }
  });
  return { ok: true, deleted: deleted, message: 'Monthly auto-report triggers removed.' };
}

function setupMonthlyReportTrigger_(payload) {
  payload = payload || {};
  const settings = getMonthlyReportSettings_().settings || {};
  const sendDay = Math.max(1, Math.min(28, Number(payload.sendDayOfMonth || settings.sendDayOfMonth) || 1));
  const sendHour = parseScheduleHour_(
    payload.sendHour !== undefined ? payload.sendHour : settings.sendHour,
    0
  );

  removeMonthlyReportTriggers_();

  const builder = ScriptApp.newTrigger('runScheduledMonthlyReports')
    .timeBased()
    .onMonthDay(sendDay)
    .atHour(sendHour);

  try {
    builder.inTimezone('Asia/Kolkata').create();
  } catch (_) {
    builder.create();
  }

  return {
    ok: true,
    sendDayOfMonth: sendDay,
    sendHour: sendHour,
    message: 'Automated Monthly Report trigger scheduled for day ' + sendDay + ' of every month at ' + formatHourLabel12_(sendHour) + ' (runs in the 12:00-1:00 AM window).'
  };
}

// Public trigger handler & manual helpers (visible in Apps Script function dropdown)
function runScheduledMonthlyReports() {
  return sendMonthlyPlantLeakageReports({ isScheduledTrigger: true });
}

function setupMonthlyReportTrigger() {
  return setupMonthlyReportTrigger_({});
}

// Manual runner for Monthly Reports
function sendMonthlyReportsManually() {
  return sendMonthlyPlantLeakageReports({ force: true });
}

// Lists all normalized operator names grouped by Plant across Firebase + Google Sheet
function listAllPlantOperators() {
  const reports = getAllDefectReportsForReport_();
  const byPlant = {};
  reports.forEach(function(r) {
    const plant = canonicalPlantName_(r.plant || 'Unknown') || 'Unknown';
    const loc = String(r.location || '').trim() || 'Unknown';
    const key = plant + ' (' + loc + ')';
    const op = normalizeOperatorName_(r.operatorName || '', r.plant, r.location) || 'Unknown';
    const qty = Number(r.quantity) > 0 ? Number(r.quantity) : 1;
    if (!byPlant[key]) byPlant[key] = {};
    byPlant[key][op] = (byPlant[key][op] || 0) + qty;
  });
  Logger.log(JSON.stringify(byPlant, null, 2));
  return { ok: true, operatorsByPlant: byPlant };
}

// One-time migration: permanently replaces operator names matching configured rules in `operator_aliases`
// (or payload.rules passed from dashboard Settings) across Google Sheet tabs and Firebase RTDB.
function migrateLegacyOperatorNames(payload) {
  let aliases = [];
  if (payload && Array.isArray(payload.rules) && payload.rules.length) {
    aliases = payload.rules.map(function(r) {
      return {
        location: String((r && r.location) || '*').trim() || '*',
        plant: String((r && r.plant) || '*').trim() || '*',
        fromName: String((r && r.fromName) || '').replace(/\s+/g, ' ').trim(),
        toName: String((r && r.toName) || '').replace(/\s+/g, ' ').trim()
      };
    }).filter(function(r) { return r.fromName && r.toName; });
  }
  if (!aliases.length) {
    aliases = getOperatorAliasesCached_(true);
  }
  if (!aliases.length) {
    return { ok: true, sheetUpdated: 0, firebaseUpdated: 0, rulesUsed: 0, message: 'No rules configured in operator_aliases tab or Settings.' };
  }
  const ss = getSheet_();
  let sheetUpdated = 0;
  ss.getSheets().forEach(function(sh) {
    const name = sh.getName();
    if (name !== TAB.reports && name.indexOf('reports_') !== 0) return;
    const values = sh.getDataRange().getValues();
    if (values.length < 2) return;
    for (let i = 1; i < values.length; i++) {
      const rowPlant = String(values[i][1] || '').trim();
      const rowLoc = String(values[i][2] || '').trim();
      const oldOp = String(values[i][10] || '').trim();
      const newOp = normalizeOperatorName_(oldOp, rowPlant, rowLoc, aliases);
      if (newOp && newOp !== oldOp) {
        sh.getRange(i + 1, 11).setValue(newOp);
        try {
          const rawStr = String(values[i][13] || '').trim();
          if (rawStr) {
            const rawObj = JSON.parse(rawStr);
            if (rawObj && typeof rawObj === 'object') {
              rawObj.operatorName = newOp;
              sh.getRange(i + 1, 14).setValue(JSON.stringify(rawObj));
            }
          }
        } catch (_) {}
        sheetUpdated++;
      }
    }
  });

  let firebaseUpdated = 0;
  let firebaseError = '';
  const baseUrl = getFirebaseRtdbBaseUrl_();
  if (baseUrl) {
    try {
      const patchNode = function(nodePath, recMap, fallbackPlant) {
        if (!recMap || typeof recMap !== 'object') return;
        Object.keys(recMap).forEach(function(k) {
          const entry = recMap[k];
          if (!entry || typeof entry !== 'object') return;
          const pName = entry.plant || fallbackPlant || 'PGTL';
          const oldOp = String(entry.operatorName || '').trim();
          const newOp = normalizeOperatorName_(oldOp, pName, 'Pune', aliases);
          if (newOp && newOp !== oldOp) {
            const res = UrlFetchApp.fetch(baseUrl + '/' + nodePath + '/' + encodeURIComponent(k) + '.json', {
              method: 'patch',
              contentType: 'application/json',
              payload: JSON.stringify({ operatorName: newOp }),
              muteHttpExceptions: true
            });
            if (res.getResponseCode() >= 200 && res.getResponseCode() < 300) {
              firebaseUpdated++;
            }
          }
        });
      };
      const legacy = fetchFirebaseJsonNode_(baseUrl, 'leakageReports');
      patchNode('leakageReports', legacy, 'PGTL');
      const segregated = fetchFirebaseJsonNode_(baseUrl, 'leakageReportsByPlant');
      if (segregated && typeof segregated === 'object') {
        Object.keys(segregated).forEach(function(plantKey) {
          patchNode('leakageReportsByPlant/' + encodeURIComponent(plantKey), segregated[plantKey], plantKey);
        });
      }
    } catch (e) {
      firebaseError = e && e.message ? e.message : String(e);
    }
  }

  return { ok: true, sheetUpdated: sheetUpdated, firebaseUpdated: firebaseUpdated, firebaseError: firebaseError, rulesUsed: aliases.length };
}