export interface OcrResult {
  extractedText: string;
  extractedData: {
    documentType: string;
    facilityOrLab: string;
    findingsOrMedications: string[];
    notes: string;
  };
  documentDate: string;
  isDemoFallback: boolean;
}

export function runOcrExtraction(originalName: string, category: string): OcrResult {
  const today = new Date().toISOString().slice(0, 10);

  if (category === 'Prescription') {
    return {
      extractedText: `[SAMPLE OCR FALLBACK — Not from a live hospital OCR engine]\nDocument: ${originalName}\nRx:\n1. Tab. Paracetamol 650mg — 1 tab SOS for fever\n2. Cap. Pantoprazole 40mg — 1 cap before breakfast x 7 days\nAdvice: Adequate hydration & physician follow-up.`,
      extractedData: {
        documentType: 'Prescription',
        facilityOrLab: 'Sample Outpatient Clinic (Demo OCR)',
        findingsOrMedications: [
          'Paracetamol 650mg SOS (Antipyretic)',
          'Pantoprazole 40mg OD (Gastroprotective)',
        ],
        notes: 'Sample extracted prescription details. Please verify and edit if needed.',
      },
      documentDate: today,
      isDemoFallback: true,
    };
  }

  if (category === 'Laboratory Report') {
    return {
      extractedText: `[SAMPLE OCR FALLBACK — Not from a live hospital OCR engine]\nDocument: ${originalName}\nComplete Blood Count (CBC):\n- Hemoglobin: 13.4 g/dL (Ref: 13.0–17.0)\n- Total WBC Count: 11,400 /µL (Mildly Elevated)\n- Platelets: 2,45,000 /µL\n- CRP: 18 mg/L`,
      extractedData: {
        documentType: 'Laboratory Report',
        facilityOrLab: 'Sample Diagnostic Lab (Demo OCR)',
        findingsOrMedications: [
          'Hemoglobin: 13.4 g/dL (Normal)',
          'WBC Count: 11,400 /µL (Mildly elevated)',
          'CRP: 18 mg/L',
        ],
        notes: 'Sample extracted lab values for prototype testing. Doctor verification required.',
      },
      documentDate: today,
      isDemoFallback: true,
    };
  }

  if (category === 'Discharge Summary') {
    return {
      extractedText: `[SAMPLE OCR FALLBACK — Not from a live hospital OCR engine]\nDocument: ${originalName}\nDischarge Diagnosis: Acute Viral Febrile Illness (Resolved)\nHospital Stay: 2 days\nDischarge Advice: Oral hydration, rest, follow-up after 5 days.`,
      extractedData: {
        documentType: 'Discharge Summary',
        facilityOrLab: 'Sample General Hospital (Demo OCR)',
        findingsOrMedications: [
          'Prior admission: Acute Viral Febrile Illness',
          'Follow-up advised in 5 days',
        ],
        notes: 'Sample extracted discharge summary. Editable by patient/doctor.',
      },
      documentDate: today,
      isDemoFallback: true,
    };
  }

  return {
    extractedText: `[SAMPLE OCR FALLBACK — Not from a live hospital OCR engine]\nDocument: ${originalName}\nGeneral medical record uploaded for clinician review.`,
    extractedData: {
      documentType: category,
      facilityOrLab: 'Patient Uploaded Record (Demo OCR)',
      findingsOrMedications: ['Uploaded medical document attached to case record'],
      notes: 'Sample OCR output — edit fields below to match your actual document.',
    },
    documentDate: today,
    isDemoFallback: true,
  };
}
