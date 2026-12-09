export interface CaseSection {
  key: string;
  label: string;
  prompt: string;
  helperTip: string;
}

export const CASE_SECTIONS: CaseSection[] = [
  {
    key: 'chief_complaint',
    label: 'Chief Complaint',
    prompt: 'What is the main health concern or symptom bringing you in today?',
    helperTip: 'Describe your primary symptom in your own words.',
  },
  {
    key: 'present_illness',
    label: 'Present Illness',
    prompt: 'Could you describe how this symptom started and how it has progressed?',
    helperTip: 'Mention what makes it better or worse, and any accompanying symptoms.',
  },
  {
    key: 'duration',
    label: 'Duration of Symptoms',
    prompt: 'When did these symptoms first begin, and are they constant or intermittent?',
    helperTip: 'e.g., 3 days ago, 2 weeks, comes and goes.',
  },
  {
    key: 'severity',
    label: 'Severity',
    prompt: 'On a scale of 1 to 10 (where 10 is the most severe), how intense are your symptoms right now?',
    helperTip: 'Include whether it affects your daily activities or sleep.',
  },
  {
    key: 'previous_illnesses',
    label: 'Previous Illnesses',
    prompt: 'Do you have any past medical conditions such as diabetes, hypertension, asthma, or thyroid issues?',
    helperTip: 'Type "None" if you have no prior chronic illnesses.',
  },
  {
    key: 'surgical_history',
    label: 'Surgical History',
    prompt: 'Have you ever had any surgeries, hospitalizations, or major procedures in the past?',
    helperTip: 'Include approximate year if applicable, or "None".',
  },
  {
    key: 'current_medications',
    label: 'Current Medications',
    prompt: 'What prescription medicines, over-the-counter drugs, or herbal/AYUSH supplements are you currently taking?',
    helperTip: 'Include dosages if you know them, or "None".',
  },
  {
    key: 'drug_allergies',
    label: 'Drug & Allergy History',
    prompt: 'Do you have any known allergies to medications, foods, or environmental triggers?',
    helperTip: 'Mention the reaction (e.g., rash, swelling) if any.',
  },
  {
    key: 'family_history',
    label: 'Family History',
    prompt: 'Are there any medical conditions that run in your immediate family (parents, siblings)?',
    helperTip: 'e.g., heart disease, diabetes, migraine, cancer.',
  },
  {
    key: 'personal_history',
    label: 'Personal History',
    prompt: 'Could you share brief details about your lifestyle — diet, sleep, occupation, and tobacco/alcohol use?',
    helperTip: 'Helps the doctor understand daily triggers and habits.',
  },
  {
    key: 'review_of_systems',
    label: 'Review of Systems',
    prompt: 'Finally, are you experiencing any other symptoms such as fever, fatigue, appetite changes, dizziness, or breathing difficulty?',
    helperTip: 'Mention anything else you noticed recently.',
  },
];

export interface RedFlagDetection {
  category: string;
  severity: 'moderate' | 'high' | 'critical';
  description: string;
}

export function detectRedFlags(text: string): RedFlagDetection[] {
  const lower = text.toLowerCase();
  const flags: RedFlagDetection[] = [];

  if (/chest pain|chest tightness|crushing|radiating to arm|jaw pain/.test(lower)) {
    flags.push({
      category: 'Cardiopulmonary Warning',
      severity: 'critical',
      description: 'Patient reported chest pain or chest tightness — requires urgent clinical triage.',
    });
  }
  if (/shortness of breath|difficulty breathing|can't breathe|dyspnea|breathless/.test(lower)) {
    flags.push({
      category: 'Respiratory Distress',
      severity: 'high',
      description: 'Patient reported shortness of breath or breathing difficulty.',
    });
  }
  if (/102|103|104|high fever|persistent fever/.test(lower)) {
    flags.push({
      category: 'High / Persistent Fever',
      severity: 'high',
      description: 'Patient reported high-grade or persistent fever requiring physician evaluation.',
    });
  }
  if (/fainting|unconscious|seizure|sudden weakness|slurred speech|vision loss/.test(lower)) {
    flags.push({
      category: 'Neurological Red Flag',
      severity: 'critical',
      description: 'Patient reported neurological warning symptoms (syncope, weakness, or sensory deficit).',
    });
  }
  if (/severe bleeding|blood in stool|vomiting blood|hemoptysis/.test(lower)) {
    flags.push({
      category: 'Hemorrhagic Warning',
      severity: 'critical',
      description: 'Patient reported acute bleeding symptoms.',
    });
  }

  return flags;
}

export function getAiMode(): 'live_api' | 'sample_fallback' {
  if (process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY) {
    return 'live_api';
  }
  return 'sample_fallback';
}

export function generateAdaptiveFollowUp(
  currentSectionKey: string,
  patientAnswer: string
): { followUpQuestion: string | null; acknowledgement: string } {
  const lower = patientAnswer.toLowerCase();

  if (currentSectionKey === 'chief_complaint') {
    if (/fever|temperature|chills/.test(lower)) {
      return {
        acknowledgement: 'Thank you for sharing that. I have noted your fever-related concern for the doctor.',
        followUpQuestion:
          'Did you measure your temperature with a thermometer, and are you having chills, body ache, or sweating?',
      };
    }
    if (/headache|migraine|head pain/.test(lower)) {
      return {
        acknowledgement: 'I have recorded your headache symptom.',
        followUpQuestion:
          'Is the headache on one side or both sides, and do light, sound, or nausea accompany it?',
      };
    }
    if (/chest|heart|palpitation|breath/.test(lower)) {
      return {
        acknowledgement: 'I have flagged this symptom carefully for physician review.',
        followUpQuestion:
          'Does the discomfort worsen with physical exertion or deep breathing, and does it spread to your arm, neck, or back?',
      };
    }
    if (/stomach|abdomen|nausea|vomit|diarrhea|acidity/.test(lower)) {
      return {
        acknowledgement: 'Thank you, I have noted your abdominal symptoms.',
        followUpQuestion:
          'Is the discomfort related to meals, and have you noticed any fever, vomiting, or change in bowel habits?',
      };
    }
  }

  if (currentSectionKey === 'current_medications' && !/none|no|nil/.test(lower)) {
    return {
      acknowledgement: 'Got it — I have listed your current medications.',
      followUpQuestion: null,
    };
  }

  return {
    acknowledgement: 'Thank you. I have organized your response into the clinical intake record.',
    followUpQuestion: null,
  };
}
