import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';

const dataDir = path.join(process.cwd(), 'server', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const uploadsDir = path.join(process.cwd(), 'server', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

export const dbPath = path.join(dataDir, 'pcts.db');
export const db = new DatabaseSync(dbPath);

db.exec('PRAGMA foreign_keys = ON;');

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(':');
  if (!salt || !key) return false;
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(key, 'hex'), Buffer.from(hash, 'hex'));
}

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      mobile TEXT,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('patient', 'doctor', 'admin')),
      full_name TEXT NOT NULL,
      preferred_language TEXT DEFAULT 'English',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS patients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE NOT NULL,
      patient_code TEXT UNIQUE NOT NULL,
      dob TEXT,
      age INTEGER,
      gender TEXT,
      blood_group TEXT,
      address TEXT,
      emergency_contact TEXT,
      abha_number TEXT,
      abha_status TEXT DEFAULT 'not_linked',
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS doctors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE NOT NULL,
      doctor_code TEXT UNIQUE NOT NULL,
      specialization TEXT,
      department TEXT,
      registration_no TEXT,
      hospital_name TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS intake_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_code TEXT UNIQUE NOT NULL,
      patient_id INTEGER NOT NULL,
      language TEXT DEFAULT 'English',
      status TEXT DEFAULT 'draft',
      current_section TEXT DEFAULT 'chief_complaint',
      progress_percent INTEGER DEFAULT 0,
      chief_complaint TEXT DEFAULT '',
      started_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      submitted_at TEXT,
      FOREIGN KEY(patient_id) REFERENCES patients(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS consent_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      patient_id INTEGER NOT NULL,
      session_id INTEGER,
      language TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('accepted', 'declined')),
      consent_version TEXT DEFAULT 'v1.0-SIH26047',
      consented_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY(patient_id) REFERENCES patients(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS clinical_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id INTEGER UNIQUE NOT NULL,
      patient_id INTEGER NOT NULL,
      chief_complaint TEXT DEFAULT '',
      present_illness TEXT DEFAULT '',
      duration TEXT DEFAULT '',
      severity TEXT DEFAULT '',
      previous_illnesses TEXT DEFAULT '',
      surgical_history TEXT DEFAULT '',
      current_medications TEXT DEFAULT '',
      drug_allergies TEXT DEFAULT '',
      family_history TEXT DEFAULT '',
      personal_history TEXT DEFAULT '',
      review_of_systems_json TEXT DEFAULT '{}',
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY(session_id) REFERENCES intake_sessions(id) ON DELETE CASCADE,
      FOREIGN KEY(patient_id) REFERENCES patients(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS history_responses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id INTEGER NOT NULL,
      section TEXT NOT NULL,
      question_key TEXT NOT NULL,
      question_text TEXT NOT NULL,
      answer_text TEXT NOT NULL,
      is_ai_followup INTEGER DEFAULT 0,
      ai_mode TEXT DEFAULT 'sample_fallback',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY(session_id) REFERENCES intake_sessions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS medical_documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id INTEGER,
      patient_id INTEGER NOT NULL,
      file_name TEXT NOT NULL,
      original_name TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      category TEXT NOT NULL,
      storage_path TEXT NOT NULL,
      processing_status TEXT DEFAULT 'processed',
      extraction_status TEXT DEFAULT 'sample_fallback',
      uploaded_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY(session_id) REFERENCES intake_sessions(id) ON DELETE SET NULL,
      FOREIGN KEY(patient_id) REFERENCES patients(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS document_ocr (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      document_id INTEGER UNIQUE NOT NULL,
      extracted_text TEXT DEFAULT '',
      extracted_data_json TEXT DEFAULT '{}',
      document_date TEXT DEFAULT '',
      is_demo_fallback INTEGER DEFAULT 1,
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY(document_id) REFERENCES medical_documents(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS ayurvedic_assessment (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id INTEGER UNIQUE NOT NULL,
      patient_id INTEGER NOT NULL,
      prakriti TEXT DEFAULT '',
      vikriti TEXT DEFAULT '',
      agni TEXT DEFAULT '',
      koshtha TEXT DEFAULT '',
      ahara TEXT DEFAULT '',
      vihara TEXT DEFAULT '',
      dashavidha_pariksha_json TEXT DEFAULT '{}',
      notes TEXT DEFAULT '',
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY(session_id) REFERENCES intake_sessions(id) ON DELETE CASCADE,
      FOREIGN KEY(patient_id) REFERENCES patients(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS clinical_summaries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id INTEGER UNIQUE NOT NULL,
      patient_id INTEGER NOT NULL,
      status TEXT DEFAULT 'Draft',
      summary_json TEXT DEFAULT '{}',
      ai_generated_notice TEXT DEFAULT 'AI-organized clinical summary — requires qualified doctor verification before clinical use.',
      is_locked INTEGER DEFAULT 0,
      generated_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY(session_id) REFERENCES intake_sessions(id) ON DELETE CASCADE,
      FOREIGN KEY(patient_id) REFERENCES patients(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS red_flag_alerts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id INTEGER NOT NULL,
      patient_id INTEGER NOT NULL,
      alert_category TEXT NOT NULL,
      severity TEXT NOT NULL,
      description TEXT NOT NULL,
      detection_source TEXT DEFAULT 'Automated Rule + AI Triage Check',
      is_demo_alert INTEGER DEFAULT 0,
      alert_status TEXT DEFAULT 'active',
      assigned_staff TEXT DEFAULT 'Dr. Rajesh Mehta (Triage Lead)',
      detected_at TEXT DEFAULT (datetime('now')),
      reviewed_at TEXT,
      reviewed_by TEXT,
      FOREIGN KEY(session_id) REFERENCES intake_sessions(id) ON DELETE CASCADE,
      FOREIGN KEY(patient_id) REFERENCES patients(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS doctor_reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id INTEGER NOT NULL,
      summary_id INTEGER NOT NULL,
      doctor_id INTEGER NOT NULL,
      action TEXT NOT NULL,
      comments TEXT DEFAULT '',
      snapshot_json TEXT DEFAULT '{}',
      reviewed_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY(session_id) REFERENCES intake_sessions(id) ON DELETE CASCADE,
      FOREIGN KEY(summary_id) REFERENCES clinical_summaries(id) ON DELETE CASCADE,
      FOREIGN KEY(doctor_id) REFERENCES doctors(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS his_integration (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id INTEGER UNIQUE NOT NULL,
      summary_id INTEGER NOT NULL,
      target_system TEXT DEFAULT 'Hospital Information System (HL7 FHIR R4)',
      fhir_bundle_json TEXT DEFAULT '{}',
      transfer_status TEXT DEFAULT 'not_configured',
      status_message TEXT DEFAULT 'External HIS endpoint not configured. Ready for local FHIR bundle export.',
      attempted_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY(session_id) REFERENCES intake_sessions(id) ON DELETE CASCADE,
      FOREIGN KEY(summary_id) REFERENCES clinical_summaries(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS abha_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      patient_id INTEGER UNIQUE NOT NULL,
      abha_address TEXT,
      abha_number TEXT,
      link_status TEXT DEFAULT 'not_linked',
      last_synced_at TEXT,
      FOREIGN KEY(patient_id) REFERENCES patients(id) ON DELETE CASCADE
    );
  `);

  seedInitialData();
}

function seedInitialData() {
  const existingUsers = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (existingUsers.count > 0) return;

  // Seed Doctor
  const docUser = db
    .prepare(
      `INSERT INTO users (email, mobile, password_hash, role, full_name, preferred_language)
       VALUES (?, ?, ?, 'doctor', ?, 'English')`
    )
    .run('doctor@pcts.demo', '+91 98765 00001', hashPassword('Doctor@123'), 'Dr. Rajesh Mehta');

  const docProfile = db
    .prepare(
      `INSERT INTO doctors (user_id, doctor_code, specialization, department, registration_no, hospital_name)
       VALUES (?, 'DOC-1001', 'Internal Medicine & Integrative Care', 'Outpatient Triage & General Medicine', 'MCI-2014-44821', 'National Institute of Digital Health')`
    )
    .run(docUser.lastInsertRowid);

  // Seed Patient 1 (Aarav Sharma)
  const pat1User = db
    .prepare(
      `INSERT INTO users (email, mobile, password_hash, role, full_name, preferred_language)
       VALUES (?, ?, ?, 'patient', ?, 'English')`
    )
    .run('patient@pcts.demo', '+91 98765 43210', hashPassword('Patient@123'), 'Aarav Sharma');

  const pat1 = db
    .prepare(
      `INSERT INTO patients (user_id, patient_code, dob, age, gender, blood_group, address, emergency_contact, abha_number, abha_status)
       VALUES (?, 'PAT-2026-001', '1991-05-14', 35, 'Male', 'B+', '42 Indiranagar, Bengaluru, Karnataka', '+91 98765 43211', '91-4421-8890-1122', 'demo_pending')`
    )
    .run(pat1User.lastInsertRowid);

  db.prepare(
    `INSERT INTO abha_profiles (patient_id, abha_address, abha_number, link_status, last_synced_at)
     VALUES (?, 'aarav.sharma@abdm', '91-4421-8890-1122', 'demo_pending', datetime('now'))`
  ).run(pat1.lastInsertRowid);

  // Seed Patient 2 (Priya Nair)
  const pat2User = db
    .prepare(
      `INSERT INTO users (email, mobile, password_hash, role, full_name, preferred_language)
       VALUES (?, ?, ?, 'patient', ?, 'English')`
    )
    .run('priya.nair@pcts.demo', '+91 98450 11223', hashPassword('Patient@123'), 'Priya Nair');

  const pat2 = db
    .prepare(
      `INSERT INTO patients (user_id, patient_code, dob, age, gender, blood_group, address, emergency_contact, abha_number, abha_status)
       VALUES (?, 'PAT-2026-002', '1984-11-22', 42, 'Female', 'O+', '18 Adyar, Chennai, Tamil Nadu', '+91 98450 11224', NULL, 'not_linked')`
    )
    .run(pat2User.lastInsertRowid);

  // Seed Consent for Patient 1
  db.prepare(
    `INSERT INTO consent_records (patient_id, language, status, consent_version)
     VALUES (?, 'English', 'accepted', 'v1.0-SIH26047')`
  ).run(pat1.lastInsertRowid);

  // Seed Session 1 (Pending Doctor Review - with Red Flag)
  const sess1 = db
    .prepare(
      `INSERT INTO intake_sessions (session_code, patient_id, language, status, current_section, progress_percent, chief_complaint, submitted_at)
       VALUES ('CASE-2026-101', ?, 'English', 'submitted', 'completed', 100, 'Persistent high fever with chest tightness and dry cough', datetime('now', '-2 hours'))`
    )
    .run(pat1.lastInsertRowid);

  db.prepare(
    `INSERT INTO clinical_history (session_id, patient_id, chief_complaint, present_illness, duration, severity, previous_illnesses, surgical_history, current_medications, drug_allergies, family_history, personal_history, review_of_systems_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    sess1.lastInsertRowid,
    pat1.lastInsertRowid,
    'Persistent high fever (102°F) with mild chest tightness and dry cough',
    'Gradual onset of fever 4 days ago, accompanied by dry cough and exertional chest tightness since yesterday evening.',
    '4 days',
    'Moderate to Severe (7/10)',
    'Mild seasonal allergic rhinitis (2022)',
    'None reported',
    'Paracetamol 650mg SOS',
    'Sulfa drugs (rash)',
    'Father: Type 2 Diabetes; Mother: Hypertension',
    'Non-smoker, occasional tea, vegetarian diet, IT desk job with irregular sleep',
    JSON.stringify({
      respiratory: 'Dry cough, mild exertional dyspnea',
      cardiovascular: 'Mild chest tightness on exertion, no palpitations',
      gastrointestinal: 'Reduced appetite, no nausea',
      neurological: 'Mild frontal headache, no dizziness',
      general: 'Fever 102°F, fatigue, body ache',
    })
  );

  db.prepare(
    `INSERT INTO ayurvedic_assessment (session_id, patient_id, prakriti, vikriti, agni, koshtha, ahara, vihara, dashavidha_pariksha_json, notes)
     VALUES (?, ?, 'Pitta-Kapha', 'Kapha-Vata Vriddhi', 'Mandagni (Weakened)', 'Madhyama', 'Warm light diet, reduced appetite', 'Sedentary work, late night screen exposure', ?, 'Sample AYUSH baseline recorded by patient')`
  ).run(
    sess1.lastInsertRowid,
    pat1.lastInsertRowid,
    JSON.stringify({
      bala: 'Madhyama',
      satva: 'Pravara',
      satmya: 'Madhyama',
      vaya: 'Madhyama (35 yrs)',
      desha: 'Sadharana',
    })
  );

  const summary1Json = {
    patientDetails: {
      name: 'Aarav Sharma',
      patientCode: 'PAT-2026-001',
      age: 35,
      gender: 'Male',
      bloodGroup: 'B+',
      abhaNumber: '91-4421-8890-1122',
    },
    chiefComplaints: 'Persistent high fever (102°F) with mild chest tightness and dry cough for 4 days.',
    presentIllness: 'Gradual onset fever 4 days ago with worsening dry cough and exertional chest tightness over last 24 hours.',
    pastMedicalHistory: 'Mild seasonal allergic rhinitis (2022).',
    surgicalHistory: 'None reported.',
    drugAllergyHistory: 'Allergic to Sulfa drugs (causes skin rash). Current: Paracetamol 650mg SOS.',
    familyHistory: 'Father: Type 2 Diabetes Mellitus; Mother: Essential Hypertension.',
    personalHistory: 'Non-smoker, vegetarian diet, sedentary IT schedule, irregular sleep.',
    reviewOfSystems: 'Positive for fever, fatigue, dry cough, mild exertional chest tightness, mild headache.',
    ayushAssessment: 'Prakriti: Pitta-Kapha | Vikriti: Kapha-Vata Vriddhi | Agni: Mandagni | Koshtha: Madhyama',
    extractedDocuments: 'CBC & Chest X-Ray referral note (Sample OCR fallback)',
    redFlagAlerts: ['Exertional chest tightness with persistent high fever (>101.5°F for >3 days) — requires prompt physician evaluation.'],
  };

  db.prepare(
    `INSERT INTO clinical_summaries (session_id, patient_id, status, summary_json)
     VALUES (?, ?, 'Pending Doctor Review', ?)`
  ).run(sess1.lastInsertRowid, pat1.lastInsertRowid, JSON.stringify(summary1Json));

  db.prepare(
    `INSERT INTO red_flag_alerts (session_id, patient_id, alert_category, severity, description, detection_source, is_demo_alert, alert_status, assigned_staff)
     VALUES (?, ?, 'Cardiopulmonary / Febrile Triage', 'high', 'Demo Triage Alert: Patient reports persistent high fever (102°F, 4 days) with exertional chest tightness.', 'Automated Rule Engine (Sample Seed)', 1, 'active', 'Dr. Rajesh Mehta')`
  ).run(sess1.lastInsertRowid, pat1.lastInsertRowid);

  // Seed Session 2 (Approved & Ready for HIS for Patient 2)
  const sess2 = db
    .prepare(
      `INSERT INTO intake_sessions (session_code, patient_id, language, status, current_section, progress_percent, chief_complaint, submitted_at)
       VALUES ('CASE-2026-098', ?, 'English', 'approved', 'completed', 100, 'Recurring migraine headaches and neck stiffness', datetime('now', '-2 days'))`
    )
    .run(pat2.lastInsertRowid);

  db.prepare(
    `INSERT INTO clinical_history (session_id, patient_id, chief_complaint, present_illness, duration, severity, previous_illnesses, surgical_history, current_medications, drug_allergies, family_history, personal_history, review_of_systems_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    sess2.lastInsertRowid,
    pat2.lastInsertRowid,
    'Recurring unilateral throbbing headache with photophobia',
    'Episodic headaches 2-3 times per week for the past 3 weeks, lasting 4-6 hours, relieved partially by rest.',
    '3 weeks',
    'Moderate (6/10)',
    'Hypothyroidism (controlled since 2020)',
    'Appendectomy (2015)',
    'Levothyroxine 50mcg OD',
    'No known drug allergies',
    'Mother: Migraine',
    'Non-smoker, balanced diet, 7 hrs sleep',
    JSON.stringify({
      neurological: 'Unilateral throbbing headache, photophobia, no focal deficit',
      musculoskeletal: 'Mild cervical stiffness',
      general: 'No fever, normal appetite',
    })
  );

  const summary2Json = {
    patientDetails: {
      name: 'Priya Nair',
      patientCode: 'PAT-2026-002',
      age: 42,
      gender: 'Female',
      bloodGroup: 'O+',
      abhaNumber: 'Not linked',
    },
    chiefComplaints: 'Recurring unilateral throbbing headache with photophobia for 3 weeks.',
    presentIllness: '2-3 episodes/week, 4-6 hours duration, associated with mild neck stiffness.',
    pastMedicalHistory: 'Hypothyroidism (since 2020).',
    surgicalHistory: 'Appendectomy (2015).',
    drugAllergyHistory: 'No known drug allergies. Current: Levothyroxine 50mcg OD.',
    familyHistory: 'Mother has history of migraine.',
    personalHistory: 'Non-smoker, balanced diet.',
    reviewOfSystems: 'Positive for headache, photophobia, mild neck stiffness.',
    ayushAssessment: 'Not completed in this session.',
    extractedDocuments: 'None uploaded.',
    redFlagAlerts: [],
  };

  const sum2 = db
    .prepare(
      `INSERT INTO clinical_summaries (session_id, patient_id, status, summary_json, is_locked)
       VALUES (?, ?, 'Approved', ?, 1)`
    )
    .run(sess2.lastInsertRowid, pat2.lastInsertRowid, JSON.stringify(summary2Json));

  db.prepare(
    `INSERT INTO doctor_reviews (session_id, summary_id, doctor_id, action, comments, snapshot_json)
     VALUES (?, ?, ?, 'approved', 'Clinical history consistent with episodic migraine without aura. Verified and approved for outpatient neurology follow-up.', ?)`
  ).run(sess2.lastInsertRowid, sum2.lastInsertRowid, docProfile.lastInsertRowid, JSON.stringify(summary2Json));

  db.prepare(
    `INSERT INTO his_integration (session_id, summary_id, transfer_status, status_message)
     VALUES (?, ?, 'ready', 'Approved summary packaged as HL7 FHIR R4 bundle. External HIS endpoint not configured; available for JSON/PDF export.')`
  ).run(sess2.lastInsertRowid, sum2.lastInsertRowid);
}
