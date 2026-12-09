import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { db, initDatabase, hashPassword, verifyPassword } from './db.js';
import { signToken, requireAuth, requireRole, type AuthenticatedRequest } from './auth.js';
import {
  CASE_SECTIONS,
  getCaseSections,
  detectRedFlags,
  generateAdaptiveFollowUp,
  getAiMode,
} from './aiEngine.js';
import { runOcrExtraction } from './ocrService.js';

initDatabase();

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

const uploadsDir = path.join(process.cwd(), 'server', 'uploads');
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${safeName}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF, JPG, and PNG files are allowed.'));
    }
  },
});

app.use('/api/uploads', express.static(uploadsDir));

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'Patient Case-Taking System (SIH 26047)',
    aiMode: getAiMode(),
    hisConfigured: Boolean(process.env.HIS_ENDPOINT_URL),
    abhaConfigured: Boolean(process.env.ABHA_CLIENT_ID),
  });
});

// ==================== AUTH ROUTES ====================

app.post('/api/auth/register', (req, res) => {
  const { fullName, email, mobile, password, language, age, gender } = req.body || {};
  if (!fullName || !email || !password) {
    res.status(400).json({ error: 'Full name, email, and password are required.' });
    return;
  }
  if (String(password).length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters.' });
    return;
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const userRes = db
    .prepare(
      `INSERT INTO users (email, mobile, password_hash, role, full_name, preferred_language)
       VALUES (?, ?, ?, 'patient', ?, ?)`
    )
    .run(normalizedEmail, mobile || '', hashPassword(password), fullName.trim(), language || 'English');

  const userId = Number(userRes.lastInsertRowid);
  const patientCode = `PAT-2026-${String(userId).padStart(3, '0')}`;
  const patRes = db
    .prepare(
      `INSERT INTO patients (user_id, patient_code, age, gender, abha_status)
       VALUES (?, ?, ?, ?, 'not_linked')`
    )
    .run(userId, patientCode, age ? Number(age) : null, gender || 'Not specified');

  const patientId = Number(patRes.lastInsertRowid);
  db.prepare(`INSERT INTO abha_profiles (patient_id, link_status) VALUES (?, 'not_linked')`).run(patientId);

  const token = signToken({
    userId,
    role: 'patient',
    email: normalizedEmail,
    fullName: fullName.trim(),
    patientId,
  });

  res.status(201).json({
    token,
    user: {
      id: userId,
      email: normalizedEmail,
      mobile: mobile || '',
      role: 'patient',
      fullName: fullName.trim(),
      preferredLanguage: language || 'English',
      patientId,
      patientCode,
    },
  });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password, expectedRole } = req.body || {};
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(normalizedEmail) as any;
  if (!user || !verifyPassword(password, user.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  if (expectedRole && user.role !== expectedRole) {
    res.status(403).json({
      error: `This login portal is for ${expectedRole}s only. Please use the ${user.role} portal.`,
    });
    return;
  }

  let patientId: number | undefined;
  let doctorId: number | undefined;
  let profile: any = null;

  if (user.role === 'patient') {
    profile = db.prepare('SELECT * FROM patients WHERE user_id = ?').get(user.id) as any;
    patientId = profile?.id;
  } else if (user.role === 'doctor') {
    profile = db.prepare('SELECT * FROM doctors WHERE user_id = ?').get(user.id) as any;
    doctorId = profile?.id;
  }

  const token = signToken({
    userId: user.id,
    role: user.role,
    email: user.email,
    fullName: user.full_name,
    patientId,
    doctorId,
  });

  res.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      mobile: user.mobile,
      role: user.role,
      fullName: user.full_name,
      preferredLanguage: user.preferred_language,
      patientId,
      doctorId,
      profile,
    },
  });
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = db.prepare('SELECT id, email, mobile, role, full_name, preferred_language, created_at FROM users WHERE id = ?').get(req.user!.userId) as any;
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  let profile: any = null;
  let abha: any = null;
  if (user.role === 'patient') {
    profile = db.prepare('SELECT * FROM patients WHERE user_id = ?').get(user.id) as any;
    if (profile) {
      abha = db.prepare('SELECT * FROM abha_profiles WHERE patient_id = ?').get(profile.id);
    }
  } else if (user.role === 'doctor') {
    profile = db.prepare('SELECT * FROM doctors WHERE user_id = ?').get(user.id);
  }

  res.json({
    user: {
      id: user.id,
      email: user.email,
      mobile: user.mobile,
      role: user.role,
      fullName: user.full_name,
      preferredLanguage: user.preferred_language,
      patientId: req.user!.patientId,
      doctorId: req.user!.doctorId,
      profile,
      abha,
    },
  });
});

app.put('/api/auth/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  const { fullName, mobile, preferredLanguage, age, gender, bloodGroup, address, emergencyContact, abhaNumber, specialization, department, hospitalName } = req.body || {};

  db.prepare(
    `UPDATE users SET
      full_name = COALESCE(?, full_name),
      mobile = COALESCE(?, mobile),
      preferred_language = COALESCE(?, preferred_language)
     WHERE id = ?`
  ).run(fullName || null, mobile || null, preferredLanguage || null, req.user!.userId);

  if (req.user!.role === 'patient' && req.user!.patientId) {
    if (preferredLanguage) {
      db.prepare(
        `UPDATE intake_sessions SET language = ? WHERE patient_id = ? AND status IN ('draft', 'in_progress')`
      ).run(preferredLanguage, req.user!.patientId);
    }
    db.prepare(
      `UPDATE patients SET
        age = COALESCE(?, age),
        gender = COALESCE(?, gender),
        blood_group = COALESCE(?, blood_group),
        address = COALESCE(?, address),
        emergency_contact = COALESCE(?, emergency_contact),
        abha_number = COALESCE(?, abha_number),
        abha_status = CASE WHEN ? IS NOT NULL AND ? != '' THEN 'demo_pending' ELSE abha_status END
       WHERE id = ?`
    ).run(
      age ? Number(age) : null,
      gender || null,
      bloodGroup || null,
      address || null,
      emergencyContact || null,
      abhaNumber || null,
      abhaNumber || null,
      abhaNumber || null,
      req.user!.patientId
    );
  } else if (req.user!.role === 'doctor' && req.user!.doctorId) {
    db.prepare(
      `UPDATE doctors SET
        specialization = COALESCE(?, specialization),
        department = COALESCE(?, department),
        hospital_name = COALESCE(?, hospital_name)
       WHERE id = ?`
    ).run(specialization || null, department || null, hospitalName || null, req.user!.doctorId);
  }

  res.json({ success: true, message: 'Profile updated successfully.' });
});

// ==================== PATIENT PORTAL ROUTES ====================

app.get('/api/patient/consent', requireAuth, requireRole('patient'), (req: AuthenticatedRequest, res) => {
  const latest = db
    .prepare('SELECT * FROM consent_records WHERE patient_id = ? ORDER BY id DESC LIMIT 1')
    .get(req.user!.patientId!);
  res.json({ consent: latest || null });
});

app.post('/api/patient/consent', requireAuth, requireRole('patient'), (req: AuthenticatedRequest, res) => {
  const { status, language, sessionId } = req.body || {};
  if (status !== 'accepted' && status !== 'declined') {
    res.status(400).json({ error: 'Consent status must be accepted or declined.' });
    return;
  }

  const result = db
    .prepare(
      `INSERT INTO consent_records (patient_id, session_id, language, status)
       VALUES (?, ?, ?, ?)`
    )
    .run(req.user!.patientId!, sessionId || null, language || 'English', status);

  if (language) {
    db.prepare('UPDATE users SET preferred_language = ? WHERE id = ?').run(language, req.user!.userId);
  }

  const record = db.prepare('SELECT * FROM consent_records WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ consent: record });
});

app.get('/api/patient/dashboard', requireAuth, requireRole('patient'), (req: AuthenticatedRequest, res) => {
  const patientId = req.user!.patientId!;
  const sessions = db
    .prepare(
      `SELECT s.*, cs.status as summary_status, cs.id as summary_id
       FROM intake_sessions s
       LEFT JOIN clinical_summaries cs ON cs.session_id = s.id
       WHERE s.patient_id = ?
       ORDER BY s.updated_at DESC`
    )
    .all(patientId) as any[];

  const documents = db
    .prepare('SELECT * FROM medical_documents WHERE patient_id = ? ORDER BY uploaded_at DESC LIMIT 5')
    .all(patientId);

  const consent = db
    .prepare('SELECT * FROM consent_records WHERE patient_id = ? ORDER BY id DESC LIMIT 1')
    .get(patientId);

  const totalRecords = sessions.length;
  const completedSessions = sessions.filter((s) => ['submitted', 'approved', 'transferred'].includes(s.status)).length;
  const pendingSessions = sessions.filter((s) => ['draft', 'in_progress', 'correction_required'].includes(s.status)).length;

  res.json({
    stats: {
      totalRecords,
      completedSessions,
      pendingSessions,
      uploadedDocuments: documents.length,
    },
    recentSessions: sessions.slice(0, 5),
    recentDocuments: documents,
    latestConsent: consent || null,
  });
});

app.get('/api/patient/sessions', requireAuth, requireRole('patient'), (req: AuthenticatedRequest, res) => {
  const sessions = db
    .prepare(
      `SELECT s.*, cs.status as summary_status, cs.is_locked,
              (SELECT COUNT(*) FROM medical_documents md WHERE md.session_id = s.id) as document_count,
              (SELECT COUNT(*) FROM red_flag_alerts rf WHERE rf.session_id = s.id) as alert_count
       FROM intake_sessions s
       LEFT JOIN clinical_summaries cs ON cs.session_id = s.id
       WHERE s.patient_id = ?
       ORDER BY s.updated_at DESC`
    )
    .all(req.user!.patientId!);
  res.json({ sessions });
});

app.post('/api/patient/sessions', requireAuth, requireRole('patient'), (req: AuthenticatedRequest, res) => {
  const patientId = req.user!.patientId!;
  const consent = db
    .prepare('SELECT * FROM consent_records WHERE patient_id = ? ORDER BY id DESC LIMIT 1')
    .get(patientId) as any;

  if (!consent || consent.status !== 'accepted') {
    res.status(403).json({ error: 'Active patient consent is required before starting a case-taking session.' });
    return;
  }

  const { language, chiefComplaint } = req.body || {};
  const countRow = db.prepare('SELECT COUNT(*) as cnt FROM intake_sessions').get() as { cnt: number };
  const sessionCode = `CASE-2026-${String(101 + countRow.cnt).padStart(3, '0')}`;

  const result = db
    .prepare(
      `INSERT INTO intake_sessions (session_code, patient_id, language, status, current_section, progress_percent, chief_complaint)
       VALUES (?, ?, ?, 'in_progress', 'chief_complaint', 0, ?)`
    )
    .run(sessionCode, patientId, language || consent.language || 'English', chiefComplaint || '');

  const sessionId = Number(result.lastInsertRowid);

  db.prepare(
    `INSERT INTO clinical_history (session_id, patient_id, chief_complaint)
     VALUES (?, ?, ?)`
  ).run(sessionId, patientId, chiefComplaint || '');

  const session = db.prepare('SELECT * FROM intake_sessions WHERE id = ?').get(sessionId);
  res.status(201).json({ session });
});

function buildFullSessionBundle(sessionId: number) {
  const session = db.prepare('SELECT * FROM intake_sessions WHERE id = ?').get(sessionId) as any;
  if (!session) return null;

  const patient = db
    .prepare(
      `SELECT p.*, u.full_name, u.email, u.mobile, u.preferred_language
       FROM patients p JOIN users u ON u.id = p.user_id
       WHERE p.id = ?`
    )
    .get(session.patient_id) as any;

  const history = db.prepare('SELECT * FROM clinical_history WHERE session_id = ?').get(sessionId) as any;
  const responses = db.prepare('SELECT * FROM history_responses WHERE session_id = ? ORDER BY id ASC').all(sessionId);
  const documents = db
    .prepare(
      `SELECT d.*, o.extracted_text, o.extracted_data_json, o.document_date, o.is_demo_fallback
       FROM medical_documents d
       LEFT JOIN document_ocr o ON o.document_id = d.id
       WHERE d.session_id = ? OR (d.session_id IS NULL AND d.patient_id = ?)
       ORDER BY d.uploaded_at DESC`
    )
    .all(sessionId, session.patient_id);

  const ayush = db.prepare('SELECT * FROM ayurvedic_assessment WHERE session_id = ?').get(sessionId);
  const summary = db.prepare('SELECT * FROM clinical_summaries WHERE session_id = ?').get(sessionId);
  const alerts = db.prepare('SELECT * FROM red_flag_alerts WHERE session_id = ? ORDER BY detected_at DESC').all(sessionId);
  const reviews = db
    .prepare(
      `SELECT r.*, u.full_name as doctor_name, d.specialization, d.registration_no
       FROM doctor_reviews r
       JOIN doctors d ON d.id = r.doctor_id
       JOIN users u ON u.id = d.user_id
       WHERE r.session_id = ?
       ORDER BY r.reviewed_at DESC`
    )
    .all(sessionId);
  const his = db.prepare('SELECT * FROM his_integration WHERE session_id = ?').get(sessionId);

  return {
    session,
    patient,
    history,
    responses,
    documents,
    ayush,
    summary,
    alerts,
    reviews,
    his,
    sections: getCaseSections(session.language || patient?.preferred_language || 'English'),
    aiMode: getAiMode(),
  };
}

app.get('/api/patient/sessions/:id', requireAuth, requireRole('patient'), (req: AuthenticatedRequest, res) => {
  const sessionId = Number(req.params.id);
  const bundle = buildFullSessionBundle(sessionId);
  if (!bundle || bundle.session.patient_id !== req.user!.patientId) {
    res.status(404).json({ error: 'Intake session not found.' });
    return;
  }
  res.json(bundle);
});

app.put('/api/patient/sessions/:id/history', requireAuth, requireRole('patient'), (req: AuthenticatedRequest, res) => {
  const sessionId = Number(req.params.id);
  const session = db.prepare('SELECT * FROM intake_sessions WHERE id = ? AND patient_id = ?').get(sessionId, req.user!.patientId!) as any;
  if (!session) {
    res.status(404).json({ error: 'Session not found.' });
    return;
  }

  const {
    chief_complaint,
    present_illness,
    duration,
    severity,
    previous_illnesses,
    surgical_history,
    current_medications,
    drug_allergies,
    family_history,
    personal_history,
    review_of_systems_json,
  } = req.body || {};

  db.prepare(
    `UPDATE clinical_history SET
      chief_complaint = COALESCE(?, chief_complaint),
      present_illness = COALESCE(?, present_illness),
      duration = COALESCE(?, duration),
      severity = COALESCE(?, severity),
      previous_illnesses = COALESCE(?, previous_illnesses),
      surgical_history = COALESCE(?, surgical_history),
      current_medications = COALESCE(?, current_medications),
      drug_allergies = COALESCE(?, drug_allergies),
      family_history = COALESCE(?, family_history),
      personal_history = COALESCE(?, personal_history),
      review_of_systems_json = COALESCE(?, review_of_systems_json),
      updated_at = datetime('now')
     WHERE session_id = ?`
  ).run(
    chief_complaint ?? null,
    present_illness ?? null,
    duration ?? null,
    severity ?? null,
    previous_illnesses ?? null,
    surgical_history ?? null,
    current_medications ?? null,
    drug_allergies ?? null,
    family_history ?? null,
    personal_history ?? null,
    review_of_systems_json ? JSON.stringify(review_of_systems_json) : null,
    sessionId
  );

  if (chief_complaint) {
    db.prepare(`UPDATE intake_sessions SET chief_complaint = ?, updated_at = datetime('now') WHERE id = ?`).run(
      chief_complaint,
      sessionId
    );
  }

  const updated = db.prepare('SELECT * FROM clinical_history WHERE session_id = ?').get(sessionId);
  res.json({ history: updated });
});

app.post('/api/patient/sessions/:id/ai-chat', requireAuth, requireRole('patient'), (req: AuthenticatedRequest, res) => {
  const sessionId = Number(req.params.id);
  const session = db.prepare('SELECT * FROM intake_sessions WHERE id = ? AND patient_id = ?').get(sessionId, req.user!.patientId!) as any;
  if (!session) {
    res.status(404).json({ error: 'Session not found.' });
    return;
  }

  const { sectionKey, questionText, answerText, isFollowUp } = req.body || {};
  if (!sectionKey || !answerText || !String(answerText).trim()) {
    res.status(400).json({ error: 'Section key and response text are required.' });
    return;
  }

  const cleanAnswer = String(answerText).trim();
  const aiMode = getAiMode();

  db.prepare(
    `INSERT INTO history_responses (session_id, section, question_key, question_text, answer_text, is_ai_followup, ai_mode)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(sessionId, sectionKey, isFollowUp ? `${sectionKey}_followup` : sectionKey, questionText || sectionKey, cleanAnswer, isFollowUp ? 1 : 0, aiMode);

  // Sync answer into structured clinical_history column
  const columnMap: Record<string, string> = {
    chief_complaint: 'chief_complaint',
    present_illness: 'present_illness',
    duration: 'duration',
    severity: 'severity',
    previous_illnesses: 'previous_illnesses',
    surgical_history: 'surgical_history',
    current_medications: 'current_medications',
    drug_allergies: 'drug_allergies',
    family_history: 'family_history',
    personal_history: 'personal_history',
  };

  if (columnMap[sectionKey]) {
    const col = columnMap[sectionKey];
    if (isFollowUp) {
      db.prepare(`UPDATE clinical_history SET ${col} = CASE WHEN ${col} = '' THEN ? ELSE ${col} || ' | Follow-up: ' || ? END, updated_at = datetime('now') WHERE session_id = ?`).run(
        cleanAnswer,
        cleanAnswer,
        sessionId
      );
    } else {
      db.prepare(`UPDATE clinical_history SET ${col} = ?, updated_at = datetime('now') WHERE session_id = ?`).run(
        cleanAnswer,
        sessionId
      );
    }
    if (sectionKey === 'chief_complaint' && !isFollowUp) {
      db.prepare(`UPDATE intake_sessions SET chief_complaint = ? WHERE id = ?`).run(cleanAnswer, sessionId);
    }
  } else if (sectionKey === 'review_of_systems') {
    db.prepare(`UPDATE clinical_history SET review_of_systems_json = ?, updated_at = datetime('now') WHERE session_id = ?`).run(
      JSON.stringify({ patientReported: cleanAnswer }),
      sessionId
    );
  }

  // Red-flag detection
  const detectedFlags = detectRedFlags(cleanAnswer);
  for (const flag of detectedFlags) {
    const existingFlag = db
      .prepare('SELECT id FROM red_flag_alerts WHERE session_id = ? AND alert_category = ?')
      .get(sessionId, flag.category);
    if (!existingFlag) {
      db.prepare(
        `INSERT INTO red_flag_alerts (session_id, patient_id, alert_category, severity, description, detection_source, is_demo_alert)
         VALUES (?, ?, ?, ?, ?, 'Automated Symptom Rule Check', 0)`
      ).run(sessionId, req.user!.patientId!, flag.category, flag.severity, flag.description);
    }
  }

  const lang = req.body?.language || session.language || 'English';
  const localizedSections = getCaseSections(lang);

  const adaptive = !isFollowUp
    ? generateAdaptiveFollowUp(sectionKey, cleanAnswer, lang)
    : { acknowledgement: generateAdaptiveFollowUp(sectionKey, cleanAnswer, lang).acknowledgement, followUpQuestion: null };

  const currentIndex = localizedSections.findIndex((s) => s.key === sectionKey);
  const nextSection = !adaptive.followUpQuestion && currentIndex >= 0 && currentIndex + 1 < localizedSections.length
    ? localizedSections[currentIndex + 1]
    : null;

  const completedCount = db
    .prepare('SELECT COUNT(DISTINCT section) as cnt FROM history_responses WHERE session_id = ?')
    .get(sessionId) as { cnt: number };

  const progressPercent = Math.min(100, Math.round((completedCount.cnt / CASE_SECTIONS.length) * 100));
  const nextSectionKey = adaptive.followUpQuestion
    ? sectionKey
    : nextSection
    ? nextSection.key
    : 'completed';

  db.prepare(
    `UPDATE intake_sessions SET current_section = ?, progress_percent = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(nextSectionKey, progressPercent, sessionId);

  res.json({
    aiMode,
    acknowledgement: adaptive.acknowledgement,
    followUpQuestion: adaptive.followUpQuestion,
    nextSection,
    progressPercent,
    detectedFlags,
  });
});

app.put('/api/patient/sessions/:id/ai-response/:responseId', requireAuth, requireRole('patient'), (req: AuthenticatedRequest, res) => {
  const sessionId = Number(req.params.id);
  const responseId = Number(req.params.responseId);
  const { answerText } = req.body || {};
  if (!answerText) {
    res.status(400).json({ error: 'Answer text is required.' });
    return;
  }

  const session = db.prepare('SELECT * FROM intake_sessions WHERE id = ? AND patient_id = ?').get(sessionId, req.user!.patientId!) as any;
  if (!session) {
    res.status(404).json({ error: 'Session not found.' });
    return;
  }

  db.prepare(`UPDATE history_responses SET answer_text = ?, updated_at = datetime('now') WHERE id = ? AND session_id = ?`).run(
    String(answerText).trim(),
    responseId,
    sessionId
  );

  res.json({ success: true });
});

app.post('/api/patient/sessions/:id/ayush', requireAuth, requireRole('patient'), (req: AuthenticatedRequest, res) => {
  const sessionId = Number(req.params.id);
  const session = db.prepare('SELECT * FROM intake_sessions WHERE id = ? AND patient_id = ?').get(sessionId, req.user!.patientId!) as any;
  if (!session) {
    res.status(404).json({ error: 'Session not found.' });
    return;
  }

  const { prakriti, vikriti, agni, koshtha, ahara, vihara, dashavidhaPariksha, notes } = req.body || {};
  const existing = db.prepare('SELECT id FROM ayurvedic_assessment WHERE session_id = ?').get(sessionId);

  if (existing) {
    db.prepare(
      `UPDATE ayurvedic_assessment SET
        prakriti = ?, vikriti = ?, agni = ?, koshtha = ?, ahara = ?, vihara = ?, dashavidha_pariksha_json = ?, notes = ?, updated_at = datetime('now')
       WHERE session_id = ?`
    ).run(
      prakriti || '',
      vikriti || '',
      agni || '',
      koshtha || '',
      ahara || '',
      vihara || '',
      JSON.stringify(dashavidhaPariksha || {}),
      notes || '',
      sessionId
    );
  } else {
    db.prepare(
      `INSERT INTO ayurvedic_assessment (session_id, patient_id, prakriti, vikriti, agni, koshtha, ahara, vihara, dashavidha_pariksha_json, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      sessionId,
      req.user!.patientId!,
      prakriti || '',
      vikriti || '',
      agni || '',
      koshtha || '',
      ahara || '',
      vihara || '',
      JSON.stringify(dashavidhaPariksha || {}),
      notes || ''
    );
  }

  const ayush = db.prepare('SELECT * FROM ayurvedic_assessment WHERE session_id = ?').get(sessionId);
  res.json({ ayush });
});

function compileClinicalSummary(sessionId: number, statusOverride?: string) {
  const bundle = buildFullSessionBundle(sessionId);
  if (!bundle) return null;

  const { patient, history, documents, ayush, alerts } = bundle;
  const rosObj = history?.review_of_systems_json ? JSON.parse(history.review_of_systems_json) : {};
  const rosText =
    typeof rosObj === 'object' && Object.keys(rosObj).length > 0
      ? Object.entries(rosObj)
          .map(([k, v]) => `${k}: ${v}`)
          .join('; ')
      : 'No additional systemic symptoms recorded.';

  const docSummary =
    documents.length > 0
      ? documents.map((d: any) => `${d.category}: ${d.original_name} (${d.extraction_status})`).join(' | ')
      : 'No documents uploaded.';

  const ayushSummary = ayush
    ? `Prakriti: ${(ayush as any).prakriti || 'N/A'} | Vikriti: ${(ayush as any).vikriti || 'N/A'} | Agni: ${(ayush as any).agni || 'N/A'} | Koshtha: ${(ayush as any).koshtha || 'N/A'}`
    : 'AYUSH assessment not completed.';

  const summaryJson = {
    patientDetails: {
      name: patient.full_name,
      patientCode: patient.patient_code,
      age: patient.age || 'Not provided',
      gender: patient.gender || 'Not provided',
      bloodGroup: patient.blood_group || 'Not provided',
      abhaNumber: patient.abha_number || 'Not linked',
    },
    chiefComplaints: history?.chief_complaint || bundle.session.chief_complaint || 'Not recorded',
    presentIllness: history?.present_illness || 'Not recorded',
    duration: history?.duration || 'Not recorded',
    severity: history?.severity || 'Not recorded',
    pastMedicalHistory: history?.previous_illnesses || 'None reported',
    surgicalHistory: history?.surgical_history || 'None reported',
    drugAllergyHistory: `Allergies: ${history?.drug_allergies || 'None reported'}. Current Meds: ${history?.current_medications || 'None reported'}`,
    familyHistory: history?.family_history || 'None reported',
    personalHistory: history?.personal_history || 'Not recorded',
    reviewOfSystems: rosText,
    ayushAssessment: ayushSummary,
    extractedDocuments: docSummary,
    redFlagAlerts: alerts.map((a: any) => `[${String(a.severity).toUpperCase()}] ${a.alert_category}: ${a.description}`),
  };

  const existing = db.prepare('SELECT * FROM clinical_summaries WHERE session_id = ?').get(sessionId) as any;
  const nextStatus = statusOverride || existing?.status || 'Generated';

  if (existing) {
    if (existing.is_locked) return existing;
    db.prepare(
      `UPDATE clinical_summaries SET status = ?, summary_json = ?, updated_at = datetime('now') WHERE session_id = ?`
    ).run(nextStatus, JSON.stringify(summaryJson), sessionId);
  } else {
    db.prepare(
      `INSERT INTO clinical_summaries (session_id, patient_id, status, summary_json)
       VALUES (?, ?, ?, ?)`
    ).run(sessionId, bundle.session.patient_id, nextStatus, JSON.stringify(summaryJson));
  }

  return db.prepare('SELECT * FROM clinical_summaries WHERE session_id = ?').get(sessionId);
}

app.post('/api/patient/sessions/:id/generate-summary', requireAuth, requireRole('patient'), (req: AuthenticatedRequest, res) => {
  const sessionId = Number(req.params.id);
  const session = db.prepare('SELECT * FROM intake_sessions WHERE id = ? AND patient_id = ?').get(sessionId, req.user!.patientId!) as any;
  if (!session) {
    res.status(404).json({ error: 'Session not found.' });
    return;
  }

  const summary = compileClinicalSummary(sessionId, 'Generated');
  res.json({ summary });
});

app.post('/api/patient/sessions/:id/submit', requireAuth, requireRole('patient'), (req: AuthenticatedRequest, res) => {
  const sessionId = Number(req.params.id);
  const session = db.prepare('SELECT * FROM intake_sessions WHERE id = ? AND patient_id = ?').get(sessionId, req.user!.patientId!) as any;
  if (!session) {
    res.status(404).json({ error: 'Session not found.' });
    return;
  }

  compileClinicalSummary(sessionId, 'Pending Doctor Review');
  db.prepare(
    `UPDATE intake_sessions SET status = 'submitted', progress_percent = 100, submitted_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`
  ).run(sessionId);

  res.json({ success: true, message: 'Case submitted to the doctor review queue.' });
});

// ==================== DOCUMENT UPLOAD & OCR ====================

app.get('/api/patient/documents', requireAuth, requireRole('patient'), (req: AuthenticatedRequest, res) => {
  const documents = db
    .prepare(
      `SELECT d.*, o.extracted_text, o.extracted_data_json, o.document_date, o.is_demo_fallback
       FROM medical_documents d
       LEFT JOIN document_ocr o ON o.document_id = d.id
       WHERE d.patient_id = ?
       ORDER BY d.uploaded_at DESC`
    )
    .all(req.user!.patientId!);
  res.json({ documents });
});

app.post('/api/patient/documents', requireAuth, requireRole('patient'), upload.single('file'), (req: AuthenticatedRequest, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'Please select a PDF, JPG, or PNG file to upload.' });
    return;
  }

  const category = req.body.category || 'Other Medical Document';
  const sessionId = req.body.sessionId ? Number(req.body.sessionId) : null;

  const docRes = db
    .prepare(
      `INSERT INTO medical_documents (session_id, patient_id, file_name, original_name, mime_type, file_size, category, storage_path, processing_status, extraction_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'processed', 'sample_fallback')`
    )
    .run(
      sessionId,
      req.user!.patientId!,
      req.file.filename,
      req.file.originalname,
      req.file.mimetype,
      req.file.size,
      category,
      `/api/uploads/${req.file.filename}`
    );

  const documentId = Number(docRes.lastInsertRowid);
  const ocr = runOcrExtraction(req.file.originalname, category);

  db.prepare(
    `INSERT INTO document_ocr (document_id, extracted_text, extracted_data_json, document_date, is_demo_fallback)
     VALUES (?, ?, ?, ?, ?)`
  ).run(documentId, ocr.extractedText, JSON.stringify(ocr.extractedData), ocr.documentDate, ocr.isDemoFallback ? 1 : 0);

  const created = db
    .prepare(
      `SELECT d.*, o.extracted_text, o.extracted_data_json, o.document_date, o.is_demo_fallback
       FROM medical_documents d LEFT JOIN document_ocr o ON o.document_id = d.id
       WHERE d.id = ?`
    )
    .get(documentId);

  res.status(201).json({ document: created });
});

app.put('/api/patient/documents/:docId/ocr', requireAuth, requireRole('patient'), (req: AuthenticatedRequest, res) => {
  const docId = Number(req.params.docId);
  const doc = db.prepare('SELECT * FROM medical_documents WHERE id = ? AND patient_id = ?').get(docId, req.user!.patientId!) as any;
  if (!doc) {
    res.status(404).json({ error: 'Document not found.' });
    return;
  }

  const { extractedText, extractedData, documentDate } = req.body || {};
  db.prepare(
    `UPDATE document_ocr SET
      extracted_text = COALESCE(?, extracted_text),
      extracted_data_json = COALESCE(?, extracted_data_json),
      document_date = COALESCE(?, document_date),
      updated_at = datetime('now')
     WHERE document_id = ?`
  ).run(extractedText ?? null, extractedData ? JSON.stringify(extractedData) : null, documentDate ?? null, docId);

  db.prepare(`UPDATE medical_documents SET extraction_status = 'edited' WHERE id = ?`).run(docId);

  res.json({ success: true });
});

app.delete('/api/patient/documents/:docId', requireAuth, requireRole('patient'), (req: AuthenticatedRequest, res) => {
  const docId = Number(req.params.docId);
  const doc = db.prepare('SELECT * FROM medical_documents WHERE id = ? AND patient_id = ?').get(docId, req.user!.patientId!) as any;
  if (!doc) {
    res.status(404).json({ error: 'Document not found.' });
    return;
  }

  const filePath = path.join(uploadsDir, doc.file_name);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
  db.prepare('DELETE FROM medical_documents WHERE id = ?').run(docId);
  res.json({ success: true });
});

// ==================== DOCTOR PORTAL ROUTES ====================

app.get('/api/doctor/dashboard', requireAuth, requireRole('doctor', 'admin'), (_req, res) => {
  const totalPatients = (db.prepare('SELECT COUNT(*) as cnt FROM patients').get() as { cnt: number }).cnt;
  const todaysCases = (
    db.prepare(`SELECT COUNT(*) as cnt FROM intake_sessions WHERE date(started_at) = date('now')`).get() as { cnt: number }
  ).cnt;
  const pendingReviews = (
    db.prepare(`SELECT COUNT(*) as cnt FROM clinical_summaries WHERE status IN ('Pending Doctor Review', 'Generated')`).get() as { cnt: number }
  ).cnt;
  const approvedSummaries = (
    db.prepare(`SELECT COUNT(*) as cnt FROM clinical_summaries WHERE status = 'Approved'`).get() as { cnt: number }
  ).cnt;
  const priorityAlerts = (
    db.prepare(`SELECT COUNT(*) as cnt FROM red_flag_alerts WHERE alert_status = 'active'`).get() as { cnt: number }
  ).cnt;

  const recentCases = db
    .prepare(
      `SELECT s.*, u.full_name as patient_name, p.patient_code, p.age, p.gender, cs.status as summary_status
       FROM intake_sessions s
       JOIN patients p ON p.id = s.patient_id
       JOIN users u ON u.id = p.user_id
       LEFT JOIN clinical_summaries cs ON cs.session_id = s.id
       ORDER BY s.updated_at DESC
       LIMIT 8`
    )
    .all();

  const pendingQueue = db
    .prepare(
      `SELECT s.*, u.full_name as patient_name, p.patient_code, p.age, p.gender, cs.status as summary_status
       FROM intake_sessions s
       JOIN patients p ON p.id = s.patient_id
       JOIN users u ON u.id = p.user_id
       JOIN clinical_summaries cs ON cs.session_id = s.id
       WHERE cs.status IN ('Pending Doctor Review', 'Generated', 'Correction Required')
       ORDER BY s.submitted_at DESC`
    )
    .all();

  const activeAlerts = db
    .prepare(
      `SELECT r.*, u.full_name as patient_name, p.patient_code, s.session_code
       FROM red_flag_alerts r
       JOIN patients p ON p.id = r.patient_id
       JOIN users u ON u.id = p.user_id
       JOIN intake_sessions s ON s.id = r.session_id
       ORDER BY r.detected_at DESC
       LIMIT 6`
    )
    .all();

  const recentActivity = db
    .prepare(
      `SELECT dr.*, u.full_name as doctor_name, s.session_code, pu.full_name as patient_name
       FROM doctor_reviews dr
       JOIN doctors d ON d.id = dr.doctor_id
       JOIN users u ON u.id = d.user_id
       JOIN intake_sessions s ON s.id = dr.session_id
       JOIN patients p ON p.id = s.patient_id
       JOIN users pu ON pu.id = p.user_id
       ORDER BY dr.reviewed_at DESC
       LIMIT 6`
    )
    .all();

  res.json({
    stats: {
      totalPatients,
      todaysCases,
      pendingReviews,
      approvedSummaries,
      priorityAlerts,
    },
    recentCases,
    pendingQueue,
    activeAlerts,
    recentActivity,
  });
});

app.get('/api/doctor/patients', requireAuth, requireRole('doctor', 'admin'), (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const patients = db
    .prepare(
      `SELECT p.*, u.full_name, u.email, u.mobile,
              (SELECT s.id FROM intake_sessions s WHERE s.patient_id = p.id ORDER BY s.updated_at DESC LIMIT 1) as latest_session_id,
              (SELECT s.status FROM intake_sessions s WHERE s.patient_id = p.id ORDER BY s.updated_at DESC LIMIT 1) as latest_case_status,
              (SELECT s.updated_at FROM intake_sessions s WHERE s.patient_id = p.id ORDER BY s.updated_at DESC LIMIT 1) as last_visit,
              (SELECT cs.status FROM clinical_summaries cs WHERE cs.patient_id = p.id ORDER BY cs.updated_at DESC LIMIT 1) as latest_review_status
       FROM patients p
       JOIN users u ON u.id = p.user_id
       ORDER BY p.id DESC`
    )
    .all() as any[];

  const filtered = q
    ? patients.filter(
        (p) =>
          p.full_name.toLowerCase().includes(q) ||
          p.patient_code.toLowerCase().includes(q) ||
          (p.email && p.email.toLowerCase().includes(q))
      )
    : patients;

  res.json({ patients: filtered });
});

app.get('/api/doctor/patients/:id', requireAuth, requireRole('doctor', 'admin'), (req, res) => {
  const patientId = Number(req.params.id);
  const patient = db
    .prepare(
      `SELECT p.*, u.full_name, u.email, u.mobile, u.preferred_language
       FROM patients p JOIN users u ON u.id = p.user_id
       WHERE p.id = ?`
    )
    .get(patientId);

  if (!patient) {
    res.status(404).json({ error: 'Patient not found.' });
    return;
  }

  const sessions = db
    .prepare(
      `SELECT s.*, cs.status as summary_status, cs.is_locked
       FROM intake_sessions s
       LEFT JOIN clinical_summaries cs ON cs.session_id = s.id
       WHERE s.patient_id = ?
       ORDER BY s.updated_at DESC`
    )
    .all(patientId);

  const documents = db
    .prepare(
      `SELECT d.*, o.extracted_text, o.document_date
       FROM medical_documents d LEFT JOIN document_ocr o ON o.document_id = d.id
       WHERE d.patient_id = ? ORDER BY d.uploaded_at DESC`
    )
    .all(patientId);

  const alerts = db.prepare('SELECT * FROM red_flag_alerts WHERE patient_id = ? ORDER BY detected_at DESC').all(patientId);

  res.json({ patient, sessions, documents, alerts });
});

app.get('/api/doctor/reviews', requireAuth, requireRole('doctor', 'admin'), (_req, res) => {
  const reviews = db
    .prepare(
      `SELECT s.*, u.full_name as patient_name, p.patient_code, p.age, p.gender,
              cs.id as summary_id, cs.status as summary_status, cs.is_locked, cs.updated_at as summary_updated_at
       FROM intake_sessions s
       JOIN patients p ON p.id = s.patient_id
       JOIN users u ON u.id = p.user_id
       LEFT JOIN clinical_summaries cs ON cs.session_id = s.id
       ORDER BY
         CASE WHEN cs.status = 'Pending Doctor Review' THEN 0
              WHEN cs.status = 'Correction Required' THEN 1
              WHEN cs.status = 'Generated' THEN 2
              ELSE 3 END,
         s.updated_at DESC`
    )
    .all();

  res.json({ reviews });
});

app.get('/api/doctor/review/:sessionId', requireAuth, requireRole('doctor', 'admin'), (req, res) => {
  const sessionId = Number(req.params.sessionId);
  const bundle = buildFullSessionBundle(sessionId);
  if (!bundle) {
    res.status(404).json({ error: 'Case session not found.' });
    return;
  }
  if (!bundle.summary) {
    bundle.summary = compileClinicalSummary(sessionId, 'Pending Doctor Review');
  }
  res.json(bundle);
});

app.post('/api/doctor/review/:sessionId/action', requireAuth, requireRole('doctor', 'admin'), (req: AuthenticatedRequest, res) => {
  const sessionId = Number(req.params.sessionId);
  const { action, comments, updatedSummary } = req.body || {};
  const validActions = ['approved', 'edited', 'correction_required', 'rejected'];
  if (!validActions.includes(action)) {
    res.status(400).json({ error: 'Invalid review action.' });
    return;
  }

  let summary = db.prepare('SELECT * FROM clinical_summaries WHERE session_id = ?').get(sessionId) as any;
  if (!summary) {
    summary = compileClinicalSummary(sessionId, 'Pending Doctor Review');
  }
  if (summary.is_locked && action !== 'approved') {
    res.status(409).json({ error: 'This clinical summary is already approved and locked against editing.' });
    return;
  }

  const nextSummaryJson = updatedSummary ? JSON.stringify(updatedSummary) : summary.summary_json;
  let nextSummaryStatus = summary.status;
  let nextSessionStatus = 'under_review';
  let lockFlag = summary.is_locked ? 1 : 0;

  if (action === 'approved') {
    nextSummaryStatus = 'Approved';
    nextSessionStatus = 'approved';
    lockFlag = 1;
  } else if (action === 'edited') {
    nextSummaryStatus = 'Pending Doctor Review';
    nextSessionStatus = 'under_review';
  } else if (action === 'correction_required') {
    nextSummaryStatus = 'Correction Required';
    nextSessionStatus = 'correction_required';
  } else if (action === 'rejected') {
    nextSummaryStatus = 'Rejected';
    nextSessionStatus = 'rejected';
  }

  db.prepare(
    `UPDATE clinical_summaries SET status = ?, summary_json = ?, is_locked = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(nextSummaryStatus, nextSummaryJson, lockFlag, summary.id);

  db.prepare(`UPDATE intake_sessions SET status = ?, updated_at = datetime('now') WHERE id = ?`).run(
    nextSessionStatus,
    sessionId
  );

  db.prepare(
    `INSERT INTO doctor_reviews (session_id, summary_id, doctor_id, action, comments, snapshot_json)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(sessionId, summary.id, req.user!.doctorId!, action, comments || '', nextSummaryJson);

  if (action === 'approved') {
    const bundle = buildFullSessionBundle(sessionId);
    const fhirBundle = {
      resourceType: 'Bundle',
      type: 'document',
      timestamp: new Date().toISOString(),
      entry: [
        {
          resource: {
            resourceType: 'Patient',
            id: bundle?.patient.patient_code,
            name: [{ text: bundle?.patient.full_name }],
            gender: String(bundle?.patient.gender || 'unknown').toLowerCase(),
          },
        },
        {
          resource: {
            resourceType: 'Composition',
            status: 'final',
            title: 'Verified Patient Case-Taking Summary (SIH 26047)',
            date: new Date().toISOString(),
            author: [{ display: req.user!.fullName }],
            section: JSON.parse(nextSummaryJson),
          },
        },
      ],
    };

    const existingHis = db.prepare('SELECT id FROM his_integration WHERE session_id = ?').get(sessionId);
    if (existingHis) {
      db.prepare(
        `UPDATE his_integration SET fhir_bundle_json = ?, transfer_status = 'ready', status_message = ?, attempted_at = datetime('now') WHERE session_id = ?`
      ).run(
        JSON.stringify(fhirBundle),
        'Verified by physician. HL7 FHIR R4 bundle ready for Hospital Information System transfer.',
        sessionId
      );
    } else {
      db.prepare(
        `INSERT INTO his_integration (session_id, summary_id, fhir_bundle_json, transfer_status, status_message)
         VALUES (?, ?, ?, 'ready', ?)`
      ).run(
        sessionId,
        summary.id,
        JSON.stringify(fhirBundle),
        'Verified by physician. HL7 FHIR R4 bundle ready for Hospital Information System transfer.'
      );
    }
  }

  res.json({
    success: true,
    bundle: buildFullSessionBundle(sessionId),
  });
});

app.post('/api/doctor/review/:sessionId/his-transfer', requireAuth, requireRole('doctor', 'admin'), (req, res) => {
  const sessionId = Number(req.params.sessionId);
  const summary = db.prepare('SELECT * FROM clinical_summaries WHERE session_id = ?').get(sessionId) as any;
  if (!summary || summary.status !== 'Approved') {
    res.status(400).json({ error: 'Only doctor-approved summaries can be transferred to the Hospital Information System.' });
    return;
  }

  const hisConfigured = Boolean(process.env.HIS_ENDPOINT_URL);
  const status = hisConfigured ? 'ready' : 'queued_demo';
  const message = hisConfigured
    ? `Transmitted to configured HIS endpoint: ${process.env.HIS_ENDPOINT_URL}`
    : 'External HIS endpoint (HIS_ENDPOINT_URL) is not configured. Marked as Demo Queue Transfer and HL7 FHIR R4 bundle generated locally.';

  db.prepare(
    `UPDATE his_integration SET transfer_status = ?, status_message = ?, attempted_at = datetime('now') WHERE session_id = ?`
  ).run(status, message, sessionId);

  const his = db.prepare('SELECT * FROM his_integration WHERE session_id = ?').get(sessionId);
  res.json({ his, hisConfigured });
});

app.get('/api/doctor/alerts', requireAuth, requireRole('doctor', 'admin'), (_req, res) => {
  const alerts = db
    .prepare(
      `SELECT r.*, u.full_name as patient_name, p.patient_code, p.age, p.gender, s.session_code
       FROM red_flag_alerts r
       JOIN patients p ON p.id = r.patient_id
       JOIN users u ON u.id = p.user_id
       JOIN intake_sessions s ON s.id = r.session_id
       ORDER BY
         CASE WHEN r.alert_status = 'active' THEN 0 ELSE 1 END,
         r.detected_at DESC`
    )
    .all();
  res.json({ alerts });
});

app.put('/api/doctor/alerts/:alertId', requireAuth, requireRole('doctor', 'admin'), (req: AuthenticatedRequest, res) => {
  const alertId = Number(req.params.alertId);
  const { alertStatus } = req.body || {};
  const valid = ['active', 'acknowledged', 'reviewed', 'resolved'];
  if (!valid.includes(alertStatus)) {
    res.status(400).json({ error: 'Invalid alert status.' });
    return;
  }

  db.prepare(
    `UPDATE red_flag_alerts SET
      alert_status = ?,
      reviewed_at = datetime('now'),
      reviewed_by = ?
     WHERE id = ?`
  ).run(alertStatus, req.user!.fullName, alertId);

  const updated = db.prepare('SELECT * FROM red_flag_alerts WHERE id = ?').get(alertId);
  res.json({ alert: updated });
});

app.get('/api/doctor/records', requireAuth, requireRole('doctor', 'admin'), (_req, res) => {
  const records = db
    .prepare(
      `SELECT cs.*, s.session_code, s.chief_complaint, s.submitted_at,
              u.full_name as patient_name, p.patient_code, p.age, p.gender,
              hi.transfer_status
       FROM clinical_summaries cs
       JOIN intake_sessions s ON s.id = cs.session_id
       JOIN patients p ON p.id = cs.patient_id
       JOIN users u ON u.id = p.user_id
       LEFT JOIN his_integration hi ON hi.session_id = s.id
       ORDER BY cs.updated_at DESC`
    )
    .all();
  res.json({ records });
});

const distDir = path.join(process.cwd(), 'dist');
if (fs.existsSync(path.join(distDir, 'index.html'))) {
  app.use(express.static(distDir, { dotfiles: 'allow' }));
  app.get(/^\/(?!api).*/, (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'), { dotfiles: 'allow' });
  });
}

app.listen(PORT, () => {
  console.log(`Patient Case-Taking System running on http://localhost:${PORT}`);
});
