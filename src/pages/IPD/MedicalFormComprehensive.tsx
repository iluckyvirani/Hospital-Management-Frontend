import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button } from '../../components/ui'
import { ipdAPI, settingsAPI } from '../../api/endpoints'

const MedicalFormComprehensive = () => {
    const navigate = useNavigate()
    const { admissionId } = useParams()

    const [admission, setAdmission] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [formData, setFormData] = useState<Record<string, any>>({})
    const [hospitalSettings, setHospitalSettings] = useState<any>(null)
    const [previewMode, setPreviewMode] = useState(false)

    const fetchData = async () => {
        if (!admissionId) return
        try {
            const res = await ipdAPI.getAdmissionById(admissionId)
            const admissionData = res.data.data
            setAdmission(admissionData)

            // Fetch hospital settings if available
            try {
                const settingsRes = await settingsAPI.getHospital()
                if (settingsRes?.data?.data) setHospitalSettings(settingsRes.data.data)
            } catch {
                // Hospital settings optional
            }

            // Pre-fill with existing data if available
            try {
                const formsRes = await ipdAPI.getMedicalForms(admissionId)
                const medicalForm = formsRes.data.data

                if (medicalForm && medicalForm.sections) {
                    // Flatten sections into formData
                    const flattened: Record<string, any> = {}
                    Object.values(medicalForm.sections).forEach((section: any) => {
                        if (typeof section === 'object') {
                            Object.assign(flattened, section)
                        }
                    })
                    setFormData(flattened)
                } else {
                    setFormData({})
                }
            } catch {
                // Forms don't exist yet
                setFormData({})
            }
        } catch (err) {
            console.error('Failed to fetch data:', err)
            alert('Failed to load admission details')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchData()
    }, [admissionId])

    const handleInputChange = (field: string, value: any) => {
        setFormData(prev => ({ ...prev, [field]: value }))
    }

    const handleSaveAllForms = async () => {
        if (!admissionId) return
        setSaving(true)
        try {
            const sections = {
                admission_form: {
                    registrationNo: admission.patient?.id?.substring(0, 8),
                    roomBedNo: `${admission.room?.roomNumber} / ${admission.bed?.bedNumber}`,
                    diagnosis: formData.diagnosis,
                    admissionDate: new Date(admission.admissionDate).toLocaleDateString('en-IN'),
                    dateOfDischarge: formData.dateOfDischarge || 'N/A',
                    markOfIdentification: formData.markOfIdentification,
                    thumbImpression: formData.thumbImpression,
                },
                history_sheet: {
                    patientMaritalStatus: formData.patientMaritalStatus,
                    patientEducation: formData.patientEducation,
                    patientOccupation: formData.patientOccupation,
                    informantName: formData.informantName,
                    informantRelation: formData.informantRelation,
                    informantAddress: formData.informantAddress,
                    informantSourceOfReferral: formData.informantSourceOfReferral,
                    durationTD: formData.durationTD,
                    durationPD: formData.durationPD,
                    precipitantFactor: formData.precipitantFactor,
                    chiefComplaint1: formData.chiefComplaint1,
                    chiefComplaint2: formData.chiefComplaint2,
                    chiefComplaint3: formData.chiefComplaint3,
                    chiefComplaint4: formData.chiefComplaint4,
                    chiefComplaint5: formData.chiefComplaint5,
                    historyPresent: formData.historyPresent,
                    pastPsychHistory: formData.pastPsychHistory,
                    mixingWithPeople: formData.mixingWithPeople,
                    interestInWork: formData.interestInWork,
                    confidenceLevel: formData.confidenceLevel,
                    appetite: formData.appetite,
                    libido: formData.libido,
                    sexualFunction: formData.sexualFunction,
                    sleep: formData.sleep,
                    medicalTreatmentHistory: formData.medicalTreatmentHistory,
                    maritalStatus: formData.maritalStatus,
                    marriageType: formData.marriageType,
                    maritalStatusDetail: formData.maritalStatusDetail,
                    spouseRelationship: formData.spouseRelationship,
                    children: formData.children,
                    fatherName: formData.fatherName,
                    motherName: formData.motherName,
                    siblings: formData.siblings,
                    patientChildNumber: formData.patientChildNumber,
                    familyMentalHistory: formData.familyMentalHistory,
                    birthType: formData.birthType,
                    milestones: formData.milestones,
                    childhoodDisorder: formData.childhoodDisorder,
                    homeSituation: formData.homeSituation,
                    parentalLack: formData.parentalLack,
                    menstrualStatus: formData.menstrualStatus,
                    toxicSubstances: formData.toxicSubstances,
                    durationToxic: formData.durationToxic,
                    toxicBehaviour: formData.toxicBehaviour,
                    premorbidPersonality: formData.premorbidPersonality,
                },
                mental_status_exam: {
                    mseGeneralAppearance: formData.mseGeneralAppearance,
                    mseTouchSurrounding: formData.mseTouchSurrounding,
                    mseEyeContact: formData.mseEyeContact,
                    mseDress: formData.mseDress,
                    mseHair: formData.mseHair,
                    mseNails: formData.mseNails,
                    mseReport: formData.mseReport,
                    mseAttitude: formData.mseAttitude,
                    msePsychomotor: formData.msePsychomotor,
                    mseIntensity: formData.mseIntensity,
                    mseReactionTime: formData.mseReactionTime,
                    mseSpeed: formData.mseSpeed,
                    mseEaseOfSpeech: formData.mseEaseOfSpeech,
                    mseRelevance: formData.mseRelevance,
                    mseCoherence: formData.mseCoherence,
                    mseGoalDirection: formData.mseGoalDirection,
                    mseManner: formData.mseManner,
                    mseDeviation: formData.mseDeviation,
                    mseProductivity: formData.mseProductivity,
                    mseMood: formData.mseMood,
                    mseThoughtStream: formData.mseThoughtStream,
                    mseThoughtPossession: formData.mseThoughtPossession,
                    mseObsessions: formData.mseObsessions,
                    mseSuicidal: formData.mseSuicidal,
                    mseDepersonalization: formData.mseDepersonalization,
                    mseIdeasOfReference: formData.mseIdeasOfReference,
                    mseDelusions: formData.mseDelusions,
                    mseAbstractThinking: formData.mseAbstractThinking,
                    mseConcreteThinking: formData.mseConcreteThinking,
                    mseHallucinations: formData.mseHallucinations,
                    mseOtherPerception: formData.mseOtherPerception,
                    mseAttentionAndConcentrations: formData.mseAttentionAndConcentrations,
                    mseMemoryImmediate: formData.mseMemoryImmediate,
                    mseMemoryPast: formData.mseMemoryPast,
                    mseMemoryRecent: formData.mseMemoryRecent,
                    mseMemoryRemote: formData.mseMemoryRemote,
                    mseIntelligence: formData.mseIntelligence,
                    mseOrientationDay: formData.mseOrientationDay,
                    mseOrientationMonth: formData.mseOrientationMonth,
                    mseOrientationYear: formData.mseOrientationYear,
                    mseOrientationPlace: formData.mseOrientationPlace,
                    mseOrientationTime: formData.mseOrientationTime,
                    mseOrientationPerson: formData.mseOrientationPerson,
                    mseOrientationDate: formData.mseOrientationDate,
                    mseJudgement: formData.mseJudgement,
                    mseInsight: formData.mseInsight,
                    mseDiagnosisTextarea: formData.mseDiagnosisTextarea,
                },
                assessment_and_treatment_sheet: {
                    entries: formData.entries || [],
                },
                consent_declaration: {
                    applicantName: formData.applicantName,
                    applicantFatherName: formData.applicantFatherName,
                    applicantDistrict: formData.applicantDistrict,
                    applicantState: formData.applicantState,
                    patientName: formData.consentPatientName,
                    patientRelation: formData.consentPatientRelation,
                    consentDate: formData.consentDate,
                    applicantFullName: formData.applicantFullName,
                    applicantRelationToPatient: formData.applicantRelationToPatient,
                },
            }

            await ipdAPI.saveMedicalForm(admissionId, { sections })

            await fetchData()
            setPreviewMode(true)
        } catch (err: any) {
            alert(err.response?.data?.message || 'Failed to save medical forms')
        } finally {
            setSaving(false)
        }
    }

    // ─── PRINT HTML GENERATOR ─────────────────────────────────────────────────
    const generatePrintHtml = (autoPrint = false): string => {
        const hospitalName = hospitalSettings?.name || 'Hospital'
        const hospitalAddress = hospitalSettings?.address || ''
        const hospitalPhone = hospitalSettings?.phone || ''
        const logoUrl = hospitalSettings?.logo || `${window.location.origin}/dr-help-logo.svg`

        const pt = admission?.patient
        const patientName = pt?.name || '-'
        const patientAge = pt?.age || '-'
        const patientGender = pt?.gender || '-'
        const patientPhone = pt?.phone || '-'
        const patientAddress = pt?.address || '-'
        const roomBed = `${admission?.room?.roomNumber || '-'} / ${admission?.bed?.bedNumber || '-'}`
        const admitDate = admission?.admissionDate ? new Date(admission.admissionDate).toLocaleDateString('en-IN') : '-'
        const regNo = pt?.id?.substring(0, 8) || '-'

        // const row = (label: string, value: string) =>
        //     value && value !== '-' && value !== 'undefined' && value !== 'null'
        //         ? `<tr><td class="lbl">${label}</td><td class="val">${value}</td></tr>`
        //         : ''

        const field = (label: string, value: string) =>
            value && value !== '-'
                ? `<div class="field"><span class="flbl">${label}</span><span class="fval">${value}</span></div>`
                : ''

        const sec = (title: string, content: string) =>
            content.trim()
                ? `<div class="section"><div class="sec-title">${title}</div><div class="sec-body">${content}</div></div>`
                : ''

        const entries: any[] = formData.entries || []
        const entriesHtml = entries.length
            ? `<table class="entry-table"><thead><tr><th>Date</th><th>Assessment & Treatment</th></tr></thead><tbody>
               ${entries.map((e: any) => `<tr><td style="width:90px;white-space:nowrap">${e.date || ''}</td><td style="white-space:pre-wrap">${e.assessment || ''}</td></tr>`).join('')}
               </tbody></table>`
            : '<p style="color:#94a3b8;font-size:10px">No entries recorded.</p>'

        const html = `<!DOCTYPE html>
<html>
<head>
  <title>Medical Record – ${patientName}</title>
  <style>
    @page { size: A4; margin: 0; }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; font-size: 10.5px; line-height: 1.45; padding: 5mm 7mm; }

    /* ── Header ── */
    .header { text-align: center; border-bottom: 2.5px solid #1e40af; padding-bottom: 8px; margin-bottom: 10px; }
    .header img { width: 48px; height: 48px; max-width: 48px; max-height: 48px; object-fit: contain; margin-bottom: 3px; display: block; margin-left: auto; margin-right: auto; }
    .header h1 { font-size: 18px; color: #1e40af; font-weight: 800; }
    .header p { font-size: 9.5px; color: #64748b; }
    .badge { display: inline-block; background: #dbeafe; color: #1e40af; padding: 2px 14px; border-radius: 5px; font-weight: 700; font-size: 11px; margin-top: 5px; letter-spacing: 0.8px; }

    /* ── Patient Summary Grid ── */
    .pt-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px 12px; margin-bottom: 12px; }
    .pt-grid .g-lbl { font-size: 8.5px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.4px; }
    .pt-grid .g-val { font-size: 10.5px; font-weight: 700; color: #0f172a; }
    .pt-grid .span4 { grid-column: span 4; }

    /* ── Sections ── */
    .section { margin-bottom: 8px; page-break-inside: avoid; }
    .sec-title { font-size: 11.5px; font-weight: 700; color: #fff; background: #1e40af; padding: 3px 10px; border-radius: 4px 4px 0 0; }
    .sec-body { border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 4px 4px; padding: 8px 10px; background: #fff; }

    /* ── Key-value fields ── */
    .field { display: flex; gap: 6px; padding: 2px 0; border-bottom: 1px dotted #f1f5f9; }
    .field:last-child { border-bottom: none; }
    .flbl { min-width: 160px; font-weight: 600; color: #475569; font-size: 10px; flex-shrink: 0; }
    .fval { color: #1e293b; font-size: 10px; white-space: pre-wrap; word-break: break-word; }

    /* ── Two-col layout inside sections ── */
    .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 0 20px; }

    /* ── Tables (inline info, assessment entries) ── */
    table { width: 100%; border-collapse: collapse; font-size: 10px; margin-top: 4px; }
    table th { background: #f1f5f9; font-weight: 700; color: #475569; padding: 4px 8px; border: 1px solid #e2e8f0; text-align: left; }
    table td { padding: 4px 8px; border: 1px solid #e2e8f0; color: #334155; vertical-align: top; }
    .lbl { font-weight: 600; color: #475569; width: 170px; }
    .val { color: #1e293b; white-space: pre-wrap; }
    .entry-table td:first-child { font-weight: 600; color: #1e40af; }

    /* ── Consent box ── */
    .consent-note { background: #fffbeb; border: 1px solid #fde68a; border-radius: 4px; padding: 6px 10px; font-size: 10px; color: #92400e; margin-bottom: 8px; line-height: 1.6; }

    /* ── MSE badge chips ── */
    .chip { display: inline-block; background: #eff6ff; border: 1px solid #bfdbfe; color: #1d4ed8; border-radius: 3px; padding: 1px 6px; font-size: 9.5px; font-weight: 600; margin: 1px; }

    /* ── Orientation grid ── */
    .orient-grid { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; }
    .orient-item { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 3px; padding: 2px 7px; font-size: 9.5px; color: #166534; }
    .orient-item.no { background: #fef2f2; border-color: #fecaca; color: #991b1b; }

    /* ── Footer ── */
    .footer { margin-top: 16px; padding-top: 8px; border-top: 2px solid #e2e8f0; display: flex; justify-content: space-between; align-items: flex-end; }
    .sig .line { width: 140px; border-top: 1px solid #94a3b8; margin-top: 28px; padding-top: 4px; font-size: 10px; color: #475569; font-weight: 600; }
    .footer-note { text-align: center; margin-top: 10px; font-size: 9px; color: #94a3b8; }
  </style>
</head>
<body>

<!-- HEADER -->
<div class="header">
  <img src="${logoUrl}" alt="Logo" width="48" height="48" style="width:48px;height:48px;max-width:48px;max-height:48px;object-fit:contain;" />
  <h1>${hospitalName}</h1>
  ${hospitalAddress ? `<p>${hospitalAddress}</p>` : ''}
  ${hospitalPhone ? `<p>Phone: ${hospitalPhone}</p>` : ''}
  <div class="badge">COMPREHENSIVE MEDICAL RECORD</div>
</div>

<!-- PATIENT SUMMARY -->
<div class="pt-grid">
  <div><div class="g-lbl">Reg. No.</div><div class="g-val">${regNo}</div></div>
  <div><div class="g-lbl">Patient Name</div><div class="g-val">${patientName}</div></div>
  <div><div class="g-lbl">Age / Gender</div><div class="g-val">${patientAge} yrs / ${patientGender}</div></div>
  <div><div class="g-lbl">Contact</div><div class="g-val">${patientPhone}</div></div>
  <div><div class="g-lbl">Admit ID</div><div class="g-val">${admission?.admitId || '-'}</div></div>
  <div><div class="g-lbl">Admission Date</div><div class="g-val">${admitDate}</div></div>
  <div><div class="g-lbl">Room / Bed</div><div class="g-val">${roomBed}</div></div>
  <div><div class="g-lbl">Discharge Date</div><div class="g-val">${formData.dateOfDischarge || 'N/A'}</div></div>
  ${patientAddress !== '-' ? `<div class="span4"><div class="g-lbl">Address</div><div class="g-val">${patientAddress}</div></div>` : ''}
</div>

<!-- 1. ADMISSION FORM -->
${sec('1. ADMISSION FORM', `
  ${field('Diagnosis', formData.diagnosis || '')}
  ${field('Mark of Identification', formData.markOfIdentification || '')}
  ${field('Thumb Impression Notes', formData.thumbImpression || '')}
`)}

<!-- 2. CONSENT & DECLARATION -->
${sec('2. CONSENT &amp; DECLARATION (हिंदी)', `
  <div class="consent-note">
    सेवा में, उपचार अधीक्षक, दिमाग हॉस्पिटल, आगरा<br/>
    महोदय, मैं यह घोषणा करता/करती हूँ कि मेरा संबंधित रोगी दिमाग हॉस्पिटल में भर्ती कराना चाहता/चाहती हूँ।
    मैं सभी नियमों के अनुसार अपना उत्तरदायित्व स्वीकार करता/करती हूँ।
  </div>
  <div class="two-col">
    <div>
      ${field('Applicant Name (आवेदनकर्ता)', formData.applicantName || '')}
      ${field("Father's Name (पिता)", formData.applicantFatherName || '')}
      ${field('District (जिला)', formData.applicantDistrict || '')}
      ${field('State (प्रदेश)', formData.applicantState || '')}
    </div>
    <div>
      ${field('Patient Name (रोगी)', formData.consentPatientName || '')}
      ${field('Relation (संबंध)', formData.consentPatientRelation || '')}
      ${field('Date (तारीख)', formData.consentDate || '')}
      ${field('Applicant Relation (नाता)', formData.applicantRelationToPatient || '')}
    </div>
  </div>
  ${formData.applicantFullName ? `<div style="margin-top:6px;font-size:10px"><strong>Signature of:</strong> ${formData.applicantFullName}</div>` : ''}
`)}

<!-- 3. HISTORY SHEET -->
${sec('3. HISTORY SHEET', `
  <div style="font-weight:700;font-size:10.5px;margin-bottom:4px;color:#1e40af">1. Particulars of Patient</div>
  <div class="two-col">
    <div>
      ${field('Marital Status', formData.patientMaritalStatus || '')}
      ${field('Education', formData.patientEducation || '')}
    </div>
    <div>
      ${field('Occupation', formData.patientOccupation || '')}
    </div>
  </div>

  <div style="font-weight:700;font-size:10.5px;margin:8px 0 4px;color:#1e40af">2. Informant</div>
  <div class="two-col">
    <div>
      ${field('Name', formData.informantName || '')}
      ${field('Relation', formData.informantRelation || '')}
    </div>
    <div>
      ${field('Address', formData.informantAddress || '')}
      ${field('Source of Referral', formData.informantSourceOfReferral || '')}
    </div>
  </div>

  <div style="font-weight:700;font-size:10.5px;margin:8px 0 4px;color:#1e40af">3. Duration</div>
  <div class="two-col">
    <div>
      ${field('T/D', formData.durationTD || '')}
      ${field('P/D', formData.durationPD || '')}
    </div>
    <div>
      ${field('Precipitant Factor', formData.precipitantFactor || '')}
    </div>
  </div>

  <div style="font-weight:700;font-size:10.5px;margin:8px 0 4px;color:#1e40af">4. Chief Complaints (Chronological)</div>
  <table>
    <thead><tr><th>#</th><th>Complaint</th></tr></thead>
    <tbody>
      ${[1, 2, 3, 4, 5].filter(i => formData[`chiefComplaint${i}`]).map(i =>
            `<tr><td style="width:30px;font-weight:700">${i}</td><td>${formData[`chiefComplaint${i}`]}</td></tr>`
        ).join('') || '<tr><td colspan="2" style="color:#94a3b8">None recorded</td></tr>'}
    </tbody>
  </table>

  ${formData.historyPresent ? `
  <div style="font-weight:700;font-size:10.5px;margin:8px 0 4px;color:#1e40af">5. History of Present Illness</div>
  <div style="white-space:pre-wrap;font-size:10px;color:#334155;border:1px solid #e2e8f0;padding:6px;border-radius:4px">${formData.historyPresent}</div>` : ''}

  ${formData.pastPsychHistory ? `
  <div style="font-weight:700;font-size:10.5px;margin:8px 0 4px;color:#1e40af">6. Past Psychiatric History</div>
  <div style="white-space:pre-wrap;font-size:10px;color:#334155;border:1px solid #e2e8f0;padding:6px;border-radius:4px">${formData.pastPsychHistory}</div>` : ''}

  <div style="font-weight:700;font-size:10.5px;margin:8px 0 4px;color:#1e40af">7. Concomitant Changes</div>
  <div class="two-col">
    <div>
      ${field('Mixing with People', formData.mixingWithPeople || '')}
      ${field('Interest in Work', formData.interestInWork || '')}
      ${field('Confidence Level', formData.confidenceLevel || '')}
    </div>
    <div>
      ${field('Appetite', formData.appetite || '')}
      ${field('Libido', formData.libido || '')}
      ${field('Sexual Function', formData.sexualFunction || '')}
      ${field('Sleep', formData.sleep || '')}
    </div>
  </div>

  ${formData.medicalTreatmentHistory ? `
  <div style="font-weight:700;font-size:10.5px;margin:8px 0 4px;color:#1e40af">8. Medical Treatment History</div>
  <div style="white-space:pre-wrap;font-size:10px;color:#334155;border:1px solid #e2e8f0;padding:6px;border-radius:4px">${formData.medicalTreatmentHistory}</div>` : ''}

  <div style="font-weight:700;font-size:10.5px;margin:8px 0 4px;color:#1e40af">9. Marital History</div>
  <div class="two-col">
    <div>
      ${field('Status', formData.maritalStatus || '')}
      ${field('Marriage Type', formData.marriageType || '')}
      ${field('Status Detail', formData.maritalStatusDetail || '')}
    </div>
    <div>
      ${field('Spouse Relationship', formData.spouseRelationship || '')}
      ${field('Children', formData.children || '')}
    </div>
  </div>

  <div style="font-weight:700;font-size:10.5px;margin:8px 0 4px;color:#1e40af">10. Family History</div>
  <div class="two-col">
    <div>
      ${field("Father's Name", formData.fatherName || '')}
      ${field("Mother's Name", formData.motherName || '')}
    </div>
    <div>
      ${field('Siblings', formData.siblings || '')}
      ${field('Patient is Child No.', formData.patientChildNumber || '')}
    </div>
  </div>
  ${formData.familyMentalHistory ? field('Family Mental Illness History', formData.familyMentalHistory) : ''}

  <div style="font-weight:700;font-size:10.5px;margin:8px 0 4px;color:#1e40af">11. Personal History</div>
  <div class="two-col">
    <div>
      ${field('Birth', formData.birthType || '')}
      ${field('Milestones', formData.milestones || '')}
      ${field('Childhood Disorder', formData.childhoodDisorder || '')}
    </div>
    <div>
      ${field('Home Situation (Childhood)', formData.homeSituation || '')}
      ${field('Parental Lack (<18yrs)', formData.parentalLack || '')}
      ${field('Menstrual Status', formData.menstrualStatus || '')}
    </div>
  </div>

  <div style="font-weight:700;font-size:10.5px;margin:8px 0 4px;color:#1e40af">12. Toxic History</div>
  <div class="two-col">
    <div>
      ${field('Substances', formData.toxicSubstances || '')}
      ${field('Duration', formData.durationToxic || '')}
    </div>
    <div>
      ${field('Behaviour After Consumption', formData.toxicBehaviour || '')}
    </div>
  </div>

  ${formData.premorbidPersonality ? `
  <div style="font-weight:700;font-size:10.5px;margin:8px 0 4px;color:#1e40af">13. Premorbid Personality</div>
  <div style="white-space:pre-wrap;font-size:10px;color:#334155;border:1px solid #e2e8f0;padding:6px;border-radius:4px">${formData.premorbidPersonality}</div>` : ''}
`)}

<!-- 4. MENTAL STATUS EXAMINATION -->
${sec('4. MENTAL STATUS EXAMINATION (MSE)', `
  <div style="font-weight:700;font-size:10.5px;margin-bottom:4px;color:#1e40af">A. Appearance &amp; Behaviour</div>
  <div class="two-col">
    <div>
      ${field('1. General Appearance', formData.mseGeneralAppearance || '')}
      ${field('2. Touch with Surrounding', formData.mseTouchSurrounding || '')}
      ${field('3. Eye Contact', formData.mseEyeContact || '')}
      ${field('4. Dress', formData.mseDress || '')}
    </div>
    <div>
      ${field('5. Hair', formData.mseHair || '')}
      ${field('6. Nails & Finger', formData.mseNails || '')}
      ${field('7. Report', formData.mseReport || '')}
      ${field('8. Attitude Towards Examiner', formData.mseAttitude || '')}
    </div>
  </div>
  ${field('9. Psychomotor Activities', formData.msePsychomotor || '')}

  <div style="font-weight:700;font-size:10.5px;margin:8px 0 4px;color:#1e40af">B. Voice, Speech &amp; Language (10)</div>
  <div class="two-col">
    <div>
      ${field('10.1 Intensity', formData.mseIntensity || '')}
      ${field('10.2 Reaction Time', formData.mseReactionTime || '')}
      ${field('10.3 Speed', formData.mseSpeed || '')}
      ${field('10.4 Ease of Speech', formData.mseEaseOfSpeech || '')}
      ${field('10.5 Relevance', formData.mseRelevance || '')}
    </div>
    <div>
      ${field('10.6 Coherence', formData.mseCoherence || '')}
      ${field('10.7 Goal Direction', formData.mseGoalDirection || '')}
      ${field('10.8 Manner', formData.mseManner || '')}
      ${field('10.9 Deviation', formData.mseDeviation || '')}
      ${field('10.10 Productivity', formData.mseProductivity || '')}
    </div>
  </div>

  <div style="font-weight:700;font-size:10.5px;margin:8px 0 4px;color:#1e40af">C. Mood &amp; Thought Process</div>
  ${formData.mseMood ? `<div style="margin-bottom:4px">${field('11. Mood', formData.mseMood)}</div>` : ''}
  <div class="two-col">
    <div>${field('12. Thought Stream', formData.mseThoughtStream || '')}</div>
    <div>${field('13. Thought Possession', formData.mseThoughtPossession || '')}</div>
  </div>

  <div style="font-weight:700;font-size:10.5px;margin:8px 0 4px;color:#1e40af">D. Thought Content</div>
  ${field('(i) Obsessions / Compulsion / Phobia', formData.mseObsessions || '')}
  ${field('(ii) Hopelessness / Suicidal Ideas', formData.mseSuicidal || '')}
  ${field('(iii) Depersonalisation / Derealization', formData.mseDepersonalization || '')}
  ${field('(iv) Ideas of Reference / Persecution', formData.mseIdeasOfReference || '')}

  <div style="font-weight:700;font-size:10.5px;margin:8px 0 4px;color:#1e40af">E. Delusions &amp; Perceptions</div>
  ${field('Delusions', formData.mseDelusions || '')}
  <div class="two-col">
    <div>
      ${field('14. Abstract Thinking', formData.mseAbstractThinking || '')}
      ${field('15. Concrete Thinking', formData.mseConcreteThinking || '')}
    </div>
    <div>
      ${field('16. Hallucinations', formData.mseHallucinations || '')}
      ${field('17. Other Perception Disturbances', formData.mseOtherPerception || '')}
    </div>
  </div>

  <div style="font-weight:700;font-size:10.5px;margin:8px 0 4px;color:#1e40af">F. Cognitive Functions</div>
  ${field('18. Attention & Concentration', formData.mseAttentionAndConcentrations || '')}

  <div class="field"><span class="flbl">19. Memory</span>
    <span class="fval">
      ${formData.mseMemoryImmediate ? `<span class="chip">Immediate: ${formData.mseMemoryImmediate}</span>` : ''}
      ${formData.mseMemoryPast ? `<span class="chip">Past: ${formData.mseMemoryPast}</span>` : ''}
      ${formData.mseMemoryRecent ? `<span class="chip">Recent: ${formData.mseMemoryRecent}</span>` : ''}
      ${formData.mseMemoryRemote ? `<span class="chip">Remote: ${formData.mseMemoryRemote}</span>` : ''}
    </span>
  </div>

  ${field('20. Intelligence', formData.mseIntelligence || '')}

  <div class="field"><span class="flbl">21. Orientation</span>
    <span class="fval">
      <div class="orient-grid">
        ${['Day', 'Month', 'Year', 'Place', 'Time', 'Person', 'Date'].map(k => {
            const val = formData[`mseOrientation${k}`]
            if (!val) return ''
            return `<span class="orient-item ${val === 'No' ? 'no' : ''}">${k}: ${val}</span>`
        }).join('')}
      </div>
    </span>
  </div>

  ${field('22. Judgement', formData.mseJudgement || '')}
  ${field('23. Insight', formData.mseInsight || '')}

  ${formData.mseDiagnosisTextarea ? `
  <div style="font-weight:700;font-size:10.5px;margin:8px 0 4px;color:#1e40af">Provisional Diagnosis</div>
  <div style="white-space:pre-wrap;font-size:10px;color:#334155;background:#eff6ff;border:1px solid #bfdbfe;padding:6px;border-radius:4px">${formData.mseDiagnosisTextarea}</div>` : ''}
`)}

<!-- 5. ASSESSMENT & TREATMENT SHEET -->
${sec('5. ASSESSMENT &amp; TREATMENT SHEET', entriesHtml)}

<!-- FOOTER -->
<div class="footer">
  <div class="sig"><div class="line">Prepared By</div></div>
  <div class="sig" style="text-align:right"><div class="line">Treating Doctor</div></div>
</div>
<div class="footer-note">
  <p style="font-size:11px;color:#1e40af;font-weight:700;">Thank you for choosing ${hospitalName}</p>
  <p>Please retain this record for future reference${hospitalPhone ? ` | Contact: ${hospitalPhone}` : ''}</p>
</div>

${autoPrint ? `<script>window.onload = function() { window.print(); }</script>` : ''}
</body>
</html>`

        return html
    }

    // ─── PRINT HANDLER ────────────────────────────────────────────────────────
    const handlePrint = () => {
        const html = generatePrintHtml(true)
        const printWindow = window.open('', '_blank')
        if (!printWindow) return
        printWindow.document.write(html)
        printWindow.document.close()
    }

    if (loading) {
        return <div className="flex justify-center py-20"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div></div>
    }

    if (!admission) {
        return <div className="text-center py-20 text-slate-500">Admission not found</div>
    }

    // ─── PREVIEW MODE ────────────────────────────────────────────────────────
    if (previewMode) {
        return (
            <div className="max-w-7xl mx-auto space-y-4">
                <div className="flex items-center justify-between bg-white rounded-xl border border-slate-200 p-4 sticky top-0 z-10 shadow-sm">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-green-100 rounded-lg">
                            <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-slate-800">Medical Forms Saved</h1>
                            <p className="text-sm text-slate-500">Admission {admission.admitId} — Preview & Print</p>
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            onClick={() => setPreviewMode(false)}
                            className="flex items-center gap-2"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                            </svg>
                            Back to Edit
                        </Button>
                        <Button
                            onClick={handlePrint}
                            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                            </svg>
                            Print Document
                        </Button>
                        <button onClick={() => navigate(`/patients/${admission.patientId}`)} className="p-2 hover:bg-slate-100 rounded-lg">
                            <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                </div>
                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
                    <iframe
                        srcDoc={generatePrintHtml(false)}
                        className="w-full border-0"
                        style={{ height: 'calc(100vh - 160px)', minHeight: '600px' }}
                        title="Medical Form Preview"
                    />
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-6 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between print:hidden">
                <div>
                    <h1 className="text-3xl font-bold text-slate-800">Medical Documentation</h1>
                    <p className="text-slate-500 mt-1">Admission {admission.admitId} - Complete Medical Record</p>
                </div>
                <div className="flex gap-2">
                    {/* ── Preview & Print Button ── */}
                    <Button
                        variant="outline"
                        onClick={handlePrint}
                        className="flex items-center gap-2 border-blue-300 text-blue-700 hover:bg-blue-50"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                        </svg>
                        Preview & Print
                    </Button>
                    <Button onClick={handleSaveAllForms} disabled={saving}>
                        {saving ? 'Saving...' : 'Save All Forms'}
                    </Button>
                    <button onClick={() => navigate(`/patients/${admission.patientId}`)} className="p-2 hover:bg-slate-100 rounded-lg">
                        <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
            </div>

            {/* Patient & Admission Info */}
            <div className="bg-linear-to-r from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200">
                <h3 className="font-bold text-blue-900 mb-6 text-lg">📋 Patient & Admission Details</h3>
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-6">
                        <ReadOnlyField label="Registration Number" value={admission.patient?.id?.substring(0, 8)} />
                        <ReadOnlyField label="Room / Bed No." value={`${admission.room?.roomNumber} / ${admission.bed?.bedNumber}`} />
                    </div>
                    <div className="grid grid-cols-2 gap-6">
                        <ReadOnlyField label="Name of the Patient" value={admission.patient?.name} />
                        <ReadOnlyField label="Age & Sex" value={`${admission.patient?.age}Y / ${admission.patient?.gender}`} />
                    </div>
                    <div>
                        <ReadOnlyField label="Address of the Patient" value={admission.patient?.address || '-'} />
                    </div>
                    <div className="grid grid-cols-2 gap-6">
                        <ReadOnlyField label="Mobile No." value={admission.patient?.phone} />
                        <ReadOnlyField label="Date of Admission" value={new Date(admission.admissionDate).toLocaleDateString('en-IN')} />
                    </div>
                    <div>
                        <EditableField
                            label="📌 Diagnosis *"
                            value={formData.diagnosis}
                            onChange={(v: string) => handleInputChange('diagnosis', v)}
                            placeholder="Chief diagnosis for admission"
                            isTextarea
                            rows={2}
                        />
                    </div>
                    <div>
                        <EditableField
                            label="Date of Discharge"
                            type="date"
                            value={formData.dateOfDischarge}
                            onChange={(v: string) => handleInputChange('dateOfDischarge', v)}
                            placeholder="N/A if patient not discharged yet"
                        />
                    </div>
                </div>
            </div>

            {/* All Form Sections */}
            <div className="space-y-6">
                {/* 1. ADMISSION FORM */}
                <FormSection title="1. 📝 ADMISSION FORM" defaultExpanded={true}>
                    <div className="space-y-4">
                        <EditableField
                            label="📌 Mark of Identification of Patient"
                            value={formData.markOfIdentification}
                            onChange={(v: string) => handleInputChange('markOfIdentification', v)}
                            placeholder="Describe any identifying marks, scars, birthmarks, tattoos, etc."
                            isTextarea
                            rows={3}
                        />
                        <EditableField
                            label="👆 Thumb Impression"
                            value={formData.thumbImpression}
                            onChange={(v: string) => handleInputChange('thumbImpression', v)}
                            placeholder="Notes regarding thumb impression (actual print should be attached/scanned)"
                            isTextarea
                            rows={2}
                        />
                    </div>
                </FormSection>

                {/* 2. CONSENT & DECLARATION */}
                <FormSection title="2. 📋 CONSENT & DECLARATION (हिंदी)" defaultExpanded={true}>
                    <div className="bg-amber-50 border-l-4 border-amber-400 p-4 mb-6 rounded">
                        <p className="text-sm text-amber-800 font-medium mb-4">सेवा में, उपचार अधीक्षक, दिमाग हॉस्पिटल, आगरा</p>
                        <p className="text-sm text-amber-800">महोदय, मैं यह घोषणा करता/करती हूँ कि मेरा संबंधित रोगी दिमाग हॉस्पिटल में भर्ती कराना चाहता/चाहती हूँ। मैं सभी नियमों के अनुसार अपना उत्तरदायित्व स्वीकार करता/करती हूँ।</p>
                    </div>
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <EditableField label="आवेदनकर्ता का नाम (Applicant Name)" value={formData.applicantName} onChange={(v: string) => handleInputChange('applicantName', v)} placeholder="आवेदनकर्ता का पूरा नाम" />
                            <EditableField label="पिता का नाम (Father Name)" value={formData.applicantFatherName} onChange={(v: string) => handleInputChange('applicantFatherName', v)} placeholder="पिता श्री का नाम" />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <EditableField label="जिला (District)" value={formData.applicantDistrict} onChange={(v: string) => handleInputChange('applicantDistrict', v)} placeholder="जिले का नाम" />
                            <EditableField label="प्रदेश (State)" value={formData.applicantState} onChange={(v: string) => handleInputChange('applicantState', v)} placeholder="राज्य का नाम" />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <EditableField label="रोगी का नाम (Patient Name)" value={formData.consentPatientName} onChange={(v: string) => handleInputChange('consentPatientName', v)} placeholder="भर्ती किए जाने वाले रोगी का नाम" />
                            <EditableField label="संबंध (Relation)" value={formData.consentPatientRelation} onChange={(v: string) => handleInputChange('consentPatientRelation', v)} placeholder="पुत्र/पत्नी/अन्य" />
                        </div>
                        <div className="bg-slate-50 p-4 rounded border border-slate-200">
                            <p className="text-sm text-slate-700 leading-relaxed">
                                <strong>घोषणा (Declaration):</strong><br />
                                जो मानसिक रोग से पीड़ित हैं, का उपचार आपके विशिष्ठ संस्थान में भर्ती कराना चाहता/चाहती हूँ। मैं यहाँ पर रोग की जिम्मेदारी स्वयं लेता/लेती हूँ अत: श्रीमान जी से निवेदन है कि मेरे रोगी को भर्ती करने की कृपा करें।
                            </p>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <EditableField label="आवेदनकर्ता का नाम (Signature Name)" value={formData.applicantFullName} onChange={(v: string) => handleInputChange('applicantFullName', v)} placeholder="आवेदनकर्ता का नाम" />
                            <EditableField label="तारीख (Date)" type="date" value={formData.consentDate} onChange={(v: string) => handleInputChange('consentDate', v)} />
                        </div>
                        <EditableField label="नाता (Relation)" value={formData.applicantRelationToPatient} onChange={(v: string) => handleInputChange('applicantRelationToPatient', v)} placeholder="जिस प्रकार प्रार्थी रोगी से संबंधित है" />
                    </div>
                </FormSection>

                {/* 3. HISTORY SHEET */}
                <FormSection title="3. 📖 HISTORY SHEET">
                    <div className="mb-6">
                        <h4 className="font-bold text-slate-800 mb-4 text-base border-b pb-2">1. 📋 PARTICULARS OF THE PATIENT</h4>
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <ReadOnlyField label="Name" value={admission.patient?.name} />
                                <EditableField label="Marital Status" value={formData.patientMaritalStatus} onChange={(v: string) => handleInputChange('patientMaritalStatus', v)} placeholder="Single / Married / Divorced / Widowed" />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <div className="grid grid-cols-3 gap-2">
                                        <EditableField label="Age" value={formData.patientAge} onChange={(v: string) => handleInputChange('patientAge', v)} placeholder={admission.patient?.age?.toString()} />
                                        <EditableField label="Sex" value={formData.patientSex} onChange={(v: string) => handleInputChange('patientSex', v)} placeholder={admission.patient?.gender} />
                                    </div>
                                </div>
                                <EditableField label="Education" value={formData.patientEducation} onChange={(v: string) => handleInputChange('patientEducation', v)} placeholder="Primary / Secondary / Graduate" />
                            </div>
                            <EditableField label="Occupation" value={formData.patientOccupation} onChange={(v: string) => handleInputChange('patientOccupation', v)} placeholder="Job description" />
                            <EditableField label="Residential Address" value={formData.patientResidentialAddress} onChange={(v: string) => handleInputChange('patientResidentialAddress', v)} placeholder="Full address" isTextarea rows={2} />
                        </div>
                    </div>

                    <div className="mb-6 pb-6 border-b">
                        <h4 className="font-bold text-slate-800 mb-4 text-base border-b pb-2">2. 👤 INFORMANT</h4>
                        <div className="space-y-4">
                            <EditableField label="i) Name" value={formData.informantName} onChange={(v: string) => handleInputChange('informantName', v)} placeholder="Name of informant" />
                            <EditableField label="ii) Relation" value={formData.informantRelation} onChange={(v: string) => handleInputChange('informantRelation', v)} placeholder="Relation to patient" />
                            <EditableField label="iii) Address" value={formData.informantAddress} onChange={(v: string) => handleInputChange('informantAddress', v)} placeholder="Address of informant" isTextarea rows={2} />
                            <EditableField label="iv) Source of Referral" value={formData.informantSourceOfReferral} onChange={(v: string) => handleInputChange('informantSourceOfReferral', v)} placeholder="How patient came to know about hospital" />
                        </div>
                    </div>

                    <div className="mb-6 pb-6 border-b">
                        <h4 className="font-bold text-slate-800 mb-4 text-base border-b pb-2">3. ⏱️ DURATION</h4>
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <EditableField label="T/D (Time/Day)" value={formData.durationTD} onChange={(v: string) => handleInputChange('durationTD', v)} placeholder="e.g., 5 days" />
                                <EditableField label="P/D (Past/Days)" value={formData.durationPD} onChange={(v: string) => handleInputChange('durationPD', v)} placeholder="e.g., 2 months" />
                            </div>
                            <EditableField label="Precipitant Factor" value={formData.precipitantFactor} onChange={(v: string) => handleInputChange('precipitantFactor', v)} placeholder="What triggered the illness?" isTextarea rows={2} />
                        </div>
                    </div>

                    <div className="mb-6">
                        <h4 className="font-bold text-slate-800 mb-4 text-base border-b pb-2">4. 🔴 PRESENTING CHIEF COMPLAINTS OR PRESENT PROBLEMS</h4>
                        <p className="text-sm text-slate-600 mb-4 italic">In Chronological Order (Given by the patient himself and given by informant)</p>
                        <div className="space-y-3">
                            <EditableField label="i)" value={formData.chiefComplaint1} onChange={(v: string) => handleInputChange('chiefComplaint1', v)} placeholder="First chief complaint" />
                            <EditableField label="ii)" value={formData.chiefComplaint2} onChange={(v: string) => handleInputChange('chiefComplaint2', v)} placeholder="Second chief complaint" />
                            <EditableField label="iii)" value={formData.chiefComplaint3} onChange={(v: string) => handleInputChange('chiefComplaint3', v)} placeholder="Third chief complaint" />
                            <EditableField label="iv)" value={formData.chiefComplaint4} onChange={(v: string) => handleInputChange('chiefComplaint4', v)} placeholder="Fourth chief complaint" />
                            <EditableField label="v)" value={formData.chiefComplaint5} onChange={(v: string) => handleInputChange('chiefComplaint5', v)} placeholder="Fifth chief complaint" />
                        </div>
                    </div>

                    <div className="space-y-6 pt-4 border-t">
                        <div>
                            <h4 className="font-bold text-slate-800 mb-3 text-base border-b pb-2">📝 HISTORY OF PRESENT ILLNESS</h4>
                            <EditableField value={formData.historyPresent} onChange={(v: string) => handleInputChange('historyPresent', v)} placeholder="Detailed history of current illness..." isTextarea rows={4} />
                        </div>
                        <div>
                            <h4 className="font-bold text-slate-800 mb-3 text-base border-b pb-2">📋 PAST HISTORY AND PSYCHIATRIC TREATMENT HISTORY</h4>
                            <EditableField value={formData.pastPsychHistory} onChange={(v: string) => handleInputChange('pastPsychHistory', v)} placeholder="Any previous psychiatric episodes or treatment..." isTextarea rows={4} />
                        </div>
                        <div className="bg-slate-50 p-4 rounded">
                            <h4 className="font-bold text-slate-800 mb-4 text-base">⚠️ PRESENT PROBLEM: CONCOMITANT CHANGES IN ATTITUDE</h4>
                            <div className="space-y-4">
                                <SelectField label="MIXING WITH PEOPLE" value={formData.mixingWithPeople} onChange={(v: string) => handleInputChange('mixingWithPeople', v)} options={['Decreased', 'Increased', 'Normal']} />
                                <SelectField label="INTEREST IN WORK" value={formData.interestInWork} onChange={(v: string) => handleInputChange('interestInWork', v)} options={['Decreased', 'Increased', 'Normal']} />
                                <SelectField label="CONFIDENCE LEVEL" value={formData.confidenceLevel} onChange={(v: string) => handleInputChange('confidenceLevel', v)} options={['Low', 'High', 'Normal', 'NIL']} />
                            </div>
                        </div>
                        <div className="bg-amber-50 p-4 rounded">
                            <h4 className="font-bold text-slate-800 mb-4 text-base">🧬 PRESENT PROBLEM: CONCOMITANT CHANGES IN BIOLOGICAL NEEDS / FUNCTION</h4>
                            <div className="space-y-4">
                                <SelectField label="APPETITE" value={formData.appetite} onChange={(v: string) => handleInputChange('appetite', v)} options={['Decreased', 'Increased', 'Normal', 'Irregular']} />
                                <SelectField label="LIBIDO" value={formData.libido} onChange={(v: string) => handleInputChange('libido', v)} options={['Decreased', 'Increased', 'Normal', 'No Information']} />
                                <SelectField label="SEXUAL FUNCTION" value={formData.sexualFunction} onChange={(v: string) => handleInputChange('sexualFunction', v)} options={['Dysfunction', 'Normal', 'No Information']} />
                                <SelectField label="SLEEP" value={formData.sleep} onChange={(v: string) => handleInputChange('sleep', v)} options={['Insomnia', 'Hypersomnia', 'Normal', 'Sleep Disturbance']} />
                            </div>
                        </div>
                        <div className="space-y-6">
                            <div>
                                <h4 className="font-bold text-slate-800 mb-3 text-base border-b pb-2">💊 MEDICAL TREATMENT HISTORY / CONCURRENT OF PRESENT HISTORY (PHYSICAL ILLNESS)</h4>
                                <EditableField value={formData.medicalTreatmentHistory} onChange={(v: string) => handleInputChange('medicalTreatmentHistory', v)} placeholder="Any physical illness or medical treatment history..." isTextarea rows={3} />
                            </div>
                            <div className="bg-blue-50 p-4 rounded">
                                <h4 className="font-bold text-slate-800 mb-4 text-base">💍 MARITAL HISTORY</h4>
                                <div className="space-y-4">
                                    <SelectField label="Status" value={formData.maritalStatus} onChange={(v: string) => handleInputChange('maritalStatus', v)} options={['Married', 'Unmarried']} />
                                    <SelectField label="Marriage Type" value={formData.marriageType} onChange={(v: string) => handleInputChange('marriageType', v)} options={['Arranged Marriage', 'Love Marriage']} />
                                    <SelectField label="Marital Status Detail" value={formData.maritalStatusDetail} onChange={(v: string) => handleInputChange('maritalStatusDetail', v)} options={['Widow', 'Widower', 'Separated', 'Divorced', 'Engaged', 'Live in Relationship', 'Affair']} />
                                    <SelectField label="Spouse Relationship" value={formData.spouseRelationship} onChange={(v: string) => handleInputChange('spouseRelationship', v)} options={['Healthy', 'Unhealthy']} />
                                    <EditableField label="Children" value={formData.children} onChange={(v: string) => handleInputChange('children', v)} placeholder="Number and details of children" />
                                </div>
                            </div>
                            <div className="bg-green-50 p-4 rounded">
                                <h4 className="font-bold text-slate-800 mb-4 text-base">👨‍👩‍👧‍👦 FAMILY HISTORY</h4>
                                <div className="space-y-4">
                                    <EditableField label="Father's Name" value={formData.fatherName} onChange={(v: string) => handleInputChange('fatherName', v)} placeholder="Father's full name and any mental illness" />
                                    <EditableField label="Mother's Name" value={formData.motherName} onChange={(v: string) => handleInputChange('motherName', v)} placeholder="Mother's full name and any mental illness" />
                                    <EditableField label="Siblings (Brothers/Sisters)" value={formData.siblings} onChange={(v: string) => handleInputChange('siblings', v)} placeholder="Number of brothers and sisters" />
                                    <EditableField label="Patient is..." value={formData.patientChildNumber} onChange={(v: string) => handleInputChange('patientChildNumber', v)} placeholder="Which number child (e.g., 1st, 2nd, 3rd)" />
                                    <EditableField label="History of Mental Illness in Family" value={formData.familyMentalHistory} onChange={(v: string) => handleInputChange('familyMentalHistory', v)} placeholder="Details of mental illness in family members" isTextarea rows={2} />
                                </div>
                            </div>
                            <div className="bg-purple-50 p-4 rounded">
                                <h4 className="font-bold text-slate-800 mb-4 text-base">👶 PERSONAL HISTORY</h4>
                                <div className="space-y-4">
                                    <SelectField label="BIRTH" value={formData.birthType} onChange={(v: string) => handleInputChange('birthType', v)} options={['Home', 'Hospital', 'Normal Delivery', 'Caesarean Delivery', 'Premature']} />
                                    <SelectField label="MILESTONES" value={formData.milestones} onChange={(v: string) => handleInputChange('milestones', v)} options={['Normal', 'Delayed']} />
                                    <SelectField label="CHILDHOOD DISORDER" value={formData.childhoodDisorder} onChange={(v: string) => handleInputChange('childhoodDisorder', v)} options={['Illness', 'Injuries', 'None']} />
                                    <SelectField label="HOME SITUATION IN CHILDHOOD AND ADOLESCENCE" value={formData.homeSituation} onChange={(v: string) => handleInputChange('homeSituation', v)} options={['Good', 'Strained']} />
                                    <SelectField label="ANY PARENTAL LACK BEFORE 18 YRS" value={formData.parentalLack} onChange={(v: string) => handleInputChange('parentalLack', v)} options={['Dead', 'Separated', 'No']} />
                                </div>
                            </div>
                            <div className="bg-pink-50 p-4 rounded">
                                <h4 className="font-bold text-slate-800 mb-4 text-base">🩸 MENSTRUAL HISTORY</h4>
                                <SelectField value={formData.menstrualStatus} onChange={(v: string) => handleInputChange('menstrualStatus', v)} options={['Normal', 'Irregular', 'Menopause', 'Delayed', 'Skipped']} />
                            </div>
                            <div className="bg-red-50 p-4 rounded">
                                <h4 className="font-bold text-slate-800 mb-4 text-base">☠️ TOXIC HISTORY</h4>
                                <div className="space-y-4">
                                    <EditableField label="Types of Toxic Substances" value={formData.toxicSubstances} onChange={(v: string) => handleInputChange('toxicSubstances', v)} placeholder="Smoking / Drug Abuse / Tobacco / Alcohol / Sniffing / Pan / Arecanut / Cigarette / Bidi / Marijuana / Ganja / Bhang / Gutka / Others" isTextarea rows={2} />
                                    <EditableField label="Duration of Toxic Consumes" value={formData.durationToxic} onChange={(v: string) => handleInputChange('durationToxic', v)} placeholder="How long has this been going on?" />
                                    <SelectField label="After Consuming Toxic - His/Her Behaviour" value={formData.toxicBehaviour} onChange={(v: string) => handleInputChange('toxicBehaviour', v)} options={['Assaultive', 'Aggressive', 'Abnormal', 'Excited']} />
                                </div>
                            </div>
                            <div>
                                <h4 className="font-bold text-slate-800 mb-3 text-base border-b pb-2">⭐ PREMORBID PERSONALITY</h4>
                                <EditableField value={formData.premorbidPersonality} onChange={(v: string) => handleInputChange('premorbidPersonality', v)} placeholder="Describe patient's personality before onset of illness..." isTextarea rows={4} />
                            </div>
                        </div>
                    </div>
                </FormSection>

                {/* 4. MENTAL STATUS EXAMINATION */}
                <FormSection title="4. 🧠 MENTAL STATUS EXAMINATION">
                    <div className="space-y-6">
                        <div className="bg-blue-50 p-4 rounded">
                            <h5 className="font-bold text-slate-800 mb-4">APPEARANCE AND BEHAVIOR</h5>
                            <div className="grid grid-cols-2 gap-4 mb-4">
                                <SelectField label="1. GENERAL APPEARANCE" value={formData.mseGeneralAppearance} onChange={(v: string) => handleInputChange('mseGeneralAppearance', v)} options={['Kempt and Tidy', 'Over Make-up', 'Unkempt and Untidy', 'Sickly', 'Perplexed']} />
                                <SelectField label="2. TOUCH WITH SURROUNDING" value={formData.mseTouchSurrounding} onChange={(v: string) => handleInputChange('mseTouchSurrounding', v)} options={['Present', 'Partial', 'Absent']} />
                            </div>
                            <div className="grid grid-cols-2 gap-4 mb-4">
                                <SelectField label="3. EYE CONTACT WITH EXAMINER" value={formData.mseEyeContact} onChange={(v: string) => handleInputChange('mseEyeContact', v)} options={['Present', 'Partial', 'Absent']} />
                                <SelectField label="4. DRESS" value={formData.mseDress} onChange={(v: string) => handleInputChange('mseDress', v)} options={['Appropriate', 'Shabby', 'Inappropriate']} />
                            </div>
                            <div className="grid grid-cols-2 gap-4 mb-4">
                                <SelectField label="5. HAIR" value={formData.mseHair} onChange={(v: string) => handleInputChange('mseHair', v)} options={['Well Groomed', 'Negligent', 'Disvalued']} />
                                <SelectField label="6. NAILS AND FINGER" value={formData.mseNails} onChange={(v: string) => handleInputChange('mseNails', v)} options={['Appropriate', 'Excessively Cared For', 'Negligent But Not Dirty', 'Negligent and Dirty']} />
                            </div>
                            <div className="grid grid-cols-2 gap-4 mb-4">
                                <SelectField label="7. REPORT" value={formData.mseReport} onChange={(v: string) => handleInputChange('mseReport', v)} options={['Established', 'Established with Difficulty', 'Not Possible']} />
                                <SelectField label="8. ATTITUDE TOWARDS EXAMINER" value={formData.mseAttitude} onChange={(v: string) => handleInputChange('mseAttitude', v)} options={['Cooperative', 'Attentive', 'Frank', 'Defensive', 'Exhibition', 'Seductive', 'Hostile', 'Playful', 'Evasive', 'Guarded', 'Ingratiating', 'Attention Seeking', 'Suspicious', 'Uncooperative', 'Distractible', 'Aggressive']} />
                            </div>
                            <SelectField label="9. PSYCHO MOTOR ACTIVITIES AND BEHAVIOR" value={formData.msePsychomotor} onChange={(v: string) => handleInputChange('msePsychomotor', v)} options={['Appropriate', 'Inappropriate', 'Awkward', 'Destructive', 'Self-injuries', 'Aggressive', 'Smiling', 'Hyperactive', 'Aimless', 'Preoccupied Retarded', 'Waxy Flexibility', 'Odd Postures', 'Ties/Mannerisms', 'Rigid Touching', 'Perseveration', 'Stereotypes', 'Gestures/Grimaces', 'Restless', 'Hallucinatory', 'Hysterical', 'Withdrawn', 'Perplexed', 'Stupor', 'Excited']} />
                        </div>

                        <div className="bg-green-50 p-4 rounded">
                            <h5 className="font-bold text-slate-800 mb-4">10. VOICE, SPEECH AND LANGUAGE</h5>
                            <div className="grid grid-cols-2 gap-4 mb-4">
                                <SelectField label="1. INTENSITY" value={formData.mseIntensity} onChange={(v: string) => handleInputChange('mseIntensity', v)} options={['Audible', 'Excessively Loud', 'Abnormally Soft', 'Voluble']} />
                                <SelectField label="2. REACTION TIME" value={formData.mseReactionTime} onChange={(v: string) => handleInputChange('mseReactionTime', v)} options={['Normal', 'Delayed', 'Shortened']} />
                            </div>
                            <div className="grid grid-cols-2 gap-4 mb-4">
                                <SelectField label="3. SPEED" value={formData.mseSpeed} onChange={(v: string) => handleInputChange('mseSpeed', v)} options={['Normal', 'Very Slow', 'Rapid', 'Pressure of Speech']} />
                                <SelectField label="4. EASE OF SPEECH" value={formData.mseEaseOfSpeech} onChange={(v: string) => handleInputChange('mseEaseOfSpeech', v)} options={['Spontaneous', 'Hesitant', 'Hesitant Mute', 'Slurring', 'Whispering', 'Muttering', 'Speaks When Question']} />
                            </div>
                            <div className="grid grid-cols-2 gap-4 mb-4">
                                <SelectField label="5. RELEVANCE" value={formData.mseRelevance} onChange={(v: string) => handleInputChange('mseRelevance', v)} options={['Relevant', 'Irrelevant']} />
                                <SelectField label="6. COHERENCE" value={formData.mseCoherence} onChange={(v: string) => handleInputChange('mseCoherence', v)} options={['Coherent', 'Incoherent']} />
                            </div>
                            <div className="grid grid-cols-2 gap-4 mb-4">
                                <SelectField label="7. GOAL DIRECTION" value={formData.mseGoalDirection} onChange={(v: string) => handleInputChange('mseGoalDirection', v)} options={['Goal Directed', 'Non Goal Directed', 'Circumstantial', 'Tangential']} />
                                <SelectField label="8. MANNER" value={formData.mseManner} onChange={(v: string) => handleInputChange('mseManner', v)} options={['Relaxed', 'Excessively Formal', 'Tensed Up', 'Inappropriate Familiar', 'Disinterested']} />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <SelectField label="9. DEVIATION" value={formData.mseDeviation} onChange={(v: string) => handleInputChange('mseDeviation', v)} options={['Nil', 'Rhyming & Punning', 'Stereotype', 'Preservation']} />
                                <SelectField label="10. PRODUCTIVITY" value={formData.mseProductivity} onChange={(v: string) => handleInputChange('mseProductivity', v)} options={['Normal', 'Overabundant', 'Poverty of Speech', 'Poverty of Content']} />
                            </div>
                        </div>

                        <div className="bg-yellow-50 p-4 rounded">
                            <h5 className="font-bold text-slate-800 mb-4">MOOD & THOUGHT PROCESS</h5>
                            <div className="mb-4">
                                <label className="block text-sm font-medium text-slate-700 mb-2">11. MOOD</label>
                                <EditableField value={formData.mseMood} onChange={(v: string) => handleInputChange('mseMood', v)} placeholder="Describe patient's mood..." isTextarea rows={2} />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <SelectField label="12. THOUGHT STREAM" value={formData.mseThoughtStream} onChange={(v: string) => handleInputChange('mseThoughtStream', v)} options={['Normal', 'Retarded', 'Accelerated', 'Prolixity', 'Flight of Ideas']} />
                                <SelectField label="13. THOUGHT POSSESSION" value={formData.mseThoughtPossession} onChange={(v: string) => handleInputChange('mseThoughtPossession', v)} options={['Normal', 'Disturbed', 'Thought Blocking', 'Thought Insertion', 'Thought Broadcasting', 'Thought Withdrawal']} />
                            </div>
                        </div>

                        <div className="bg-orange-50 p-4 rounded">
                            <h5 className="font-bold text-slate-800 mb-4">THOUGHT CONTENT</h5>
                            <div className="grid grid-cols-2 gap-4">
                                <SelectField label="1." value={formData.mseObsessions} onChange={(v: string) => handleInputChange('mseObsessions', v)} options={['Obsessions', 'Compulsion', 'Phobia', 'Religious', 'Preoccupation']} />
                                <SelectField label="2." value={formData.mseSuicidal} onChange={(v: string) => handleInputChange('mseSuicidal', v)} options={['Ideas of Hopelessness', 'Helplessness', 'Worthlessness', 'Guilt', 'Death Wishes', 'Suicidal Ideas']} />
                                <SelectField label="3." value={formData.mseDepersonalization} onChange={(v: string) => handleInputChange('mseDepersonalization', v)} options={['Depersonalisation', 'Derealization', 'Excess Day Dreaming', 'Sex Preoccupation']} />
                                <SelectField label="4." value={formData.mseIdeasOfReference} onChange={(v: string) => handleInputChange('mseIdeasOfReference', v)} options={['Ideas of Reference', 'Persecution', 'Grandiosity', 'Infidelity']} />
                            </div>
                        </div>

                        <div className="bg-red-50 p-4 rounded">
                            <h5 className="font-bold text-slate-800 mb-4">DELUSIONS & PERCEPTIONS</h5>
                            <div className="space-y-4 mb-4">
                                <SelectField label="DELUSIONS" value={formData.mseDelusions}  onChange={(v: string) => handleInputChange('mseDelusions', v)} options={['Present', 'Absent', 'Persecutory', 'Grandeur', 'Reference', 'Control', 'Possession', 'Love','Infidelity', 'Sin & Guilt', 'Hypochondriacal', 'Bizarre', 'Nihilistic', 'Odd Delusion','Others']} />
                            </div>
                            <div className="grid grid-cols-2 gap-4 mb-4">
                                <SelectField label="14. ABSTRACT THINKING" value={formData.mseAbstractThinking} onChange={(v: string) => handleInputChange('mseAbstractThinking', v)} options={['Present', 'Absent', 'Good', 'Impaired', 'Intact']} />
                                <SelectField label="15. CONCRETE THINKING" value={formData.mseConcreteThinking} onChange={(v: string) => handleInputChange('mseConcreteThinking', v)} options={['Present', 'Absent', 'Good', 'Impaired', 'Intact']} />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <SelectField label="16. HALLUCINATIONS" value={formData.mseHallucinations} onChange={(v: string) => handleInputChange('mseHallucinations', v)} options={['Present', 'Absent', 'Auditory', 'Visual', 'Olfactory', 'Gustatory', 'Tactile', 'Kinesthetic', 'Hypnagogic']} />
                                <SelectField label="17. OTHER PERCEPTION DISTURBANCES" value={formData.mseOtherPerception} onChange={(v: string) => handleInputChange('mseOtherPerception', v)} options={['Present', 'Absent', 'Illusion', 'Micropsia', 'Autoscopy', 'Pseudo-Hallucination', 'Functional', 'Extracampine']} />
                            </div>
                        </div>

                        <div className="bg-indigo-50 p-4 rounded">
                            <h5 className="font-bold text-slate-800 mb-4">COGNITIVE FUNCTIONS</h5>
                            <div className="space-y-4">
                                <SelectField label="18. ATTENTION AND CONCENTRATIONS" value={formData.mseAttentionAndConcentrations} onChange={(v: string) => handleInputChange('mseAttentionAndConcentrations', v)} options={['Good', 'Average', 'Below Average', 'Poor', 'Well', 'Impaired', 'Intact']} />
                                <div className="border-l-4 border-indigo-300 pl-4">
                                    <p className="font-medium text-slate-700 mb-3">19. MEMORY</p>
                                    <div className="grid grid-cols-3 gap-3">
                                        <SelectField label="Immediate" value={formData.mseMemoryImmediate} onChange={(v: string) => handleInputChange('mseMemoryImmediate', v)} options={['Good', 'Weak', 'Impaired', 'Intact']} />
                                        <SelectField label="Past Memory" value={formData.mseMemoryPast} onChange={(v: string) => handleInputChange('mseMemoryPast', v)} options={['Good', 'Weak', 'Impaired', 'Intact']} />
                                        <SelectField label="Recent" value={formData.mseMemoryRecent} onChange={(v: string) => handleInputChange('mseMemoryRecent', v)} options={['Good', 'Weak', 'Impaired', 'Intact']} />
                                        <SelectField label="Remote/Distant" value={formData.mseMemoryRemote} onChange={(v: string) => handleInputChange('mseMemoryRemote', v)} options={['Good', 'Weak', 'Impaired', 'Intact']} />
                                    </div>
                                </div>
                                <SelectField label="20. INTELLIGENCE" value={formData.mseIntelligence} onChange={(v: string) => handleInputChange('mseIntelligence', v)} options={['Below Average', 'Average', 'Above Average']} />
                                <div className="border-l-4 border-indigo-300 pl-4">
                                    <p className="font-medium text-slate-700 mb-3">21. ORIENTATION</p>
                                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                        <SelectField label="Day" value={formData.mseOrientationDay} onChange={(v: string) => handleInputChange('mseOrientationDay', v)} options={['Yes', 'No']} />
                                        <SelectField label="Month" value={formData.mseOrientationMonth} onChange={(v: string) => handleInputChange('mseOrientationMonth', v)} options={['Yes', 'No']} />
                                        <SelectField label="Year" value={formData.mseOrientationYear} onChange={(v: string) => handleInputChange('mseOrientationYear', v)} options={['Yes', 'No']} />
                                        <SelectField label="Place" value={formData.mseOrientationPlace} onChange={(v: string) => handleInputChange('mseOrientationPlace', v)} options={['Yes', 'No']} />
                                        <SelectField label="Time" value={formData.mseOrientationTime} onChange={(v: string) => handleInputChange('mseOrientationTime', v)} options={['Yes', 'No']} />
                                        <SelectField label="Person" value={formData.mseOrientationPerson} onChange={(v: string) => handleInputChange('mseOrientationPerson', v)} options={['Yes', 'No']} />
                                        <SelectField label="Date" value={formData.mseOrientationDate} onChange={(v: string) => handleInputChange('mseOrientationDate', v)} options={['Yes', 'No']} />
                                    </div>
                                </div>
                                <SelectField label="22. JUDGEMENT" value={formData.mseJudgement} onChange={(v: string) => handleInputChange('mseJudgement', v)} options={['Good', 'Poor', 'Impaired', 'Faulty']} />
                                <div className='flex flex-col gap-4'>
                                    <SelectField label="23. INSIGHT" value={formData.mseInsight} onChange={(v: string) => handleInputChange('mseInsight', v)} options={['Present', 'Absent', 'Partial']} />
                                    <EditableField label="Provisional Diagnosis Details" value={formData.mseDiagnosisTextarea} onChange={(v: string) => handleInputChange('mseDiagnosisTextarea', v)} placeholder="Enter provisional diagnosis details..." isTextarea rows={3} />
                                </div>
                            </div>
                        </div>
                    </div>
                </FormSection>

                {/* 5. ASSESSMENT AND TREATMENT SHEET */}
                <FormSection title="5. 📋 ASSESSMENT AND TREATMENT SHEET">
                    <div className="space-y-4">
                        <Button
                            onClick={() => {
                                const entries = formData.entries || []
                                const newEntries = [...entries, { id: Date.now(), date: new Date().toISOString().split('T')[0], assessment: '' }]
                                handleInputChange('entries', newEntries)
                            }}
                            className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded"
                        >
                            ➕ Add New Entry
                        </Button>

                        {(formData.entries || []).map((entry: any, index: number) => (
                            <div key={entry.id} className="border-l-4 border-blue-300 pl-4 py-4 bg-blue-50 rounded">
                                <div className="flex justify-between items-start mb-3">
                                    <h5 className="font-bold text-slate-800">Entry {index + 1}</h5>
                                    <button
                                        onClick={() => {
                                            const entries = formData.entries || []
                                            const filtered = entries.filter((e: any) => e.id !== entry.id)
                                            handleInputChange('entries', filtered)
                                        }}
                                        className="text-red-500 hover:text-red-700 font-bold"
                                    >
                                        ✕ Delete
                                    </button>
                                </div>
                                <div className="mb-3">
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
                                    <input
                                        type="date"
                                        value={entry.date}
                                        onChange={(e) => {
                                            const entries = formData.entries || []
                                            const updated = entries.map((ent: any) =>
                                                ent.id === entry.id ? { ...ent, date: e.target.value } : ent
                                            )
                                            handleInputChange('entries', updated)
                                        }}
                                        className="w-full px-3 py-2 border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Assessment & Treatment</label>
                                    <textarea
                                        value={entry.assessment}
                                        onChange={(e) => {
                                            const entries = formData.entries || []
                                            const updated = entries.map((ent: any) =>
                                                ent.id === entry.id ? { ...ent, assessment: e.target.value } : ent
                                            )
                                            handleInputChange('entries', updated)
                                        }}
                                        placeholder="Enter assessment and treatment details..."
                                        rows={4}
                                        className="w-full px-3 py-2 border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                            </div>
                        ))}

                        {(!formData.entries || formData.entries.length === 0) && (
                            <div className="text-center py-8 text-slate-500 bg-slate-50 rounded">
                                No entries yet. Click "Add New Entry" to create one.
                            </div>
                        )}
                    </div>
                </FormSection>
            </div>

            {/* Save Button - Fixed at Bottom */}
            <div className="sticky bottom-0 bg-white border-t border-slate-200 p-4 flex gap-3 print:hidden">
                <Button variant="outline" className="flex-1" onClick={() => navigate(`/patients/${admission.patientId}`)}>
                    Cancel
                </Button>
                <Button
                    variant="outline"
                    className="flex-1 border-blue-300 text-blue-700 hover:bg-blue-50 flex items-center justify-center gap-2"
                    onClick={handlePrint}
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                    </svg>
                    Preview & Print
                </Button>
                <Button className="flex-1" onClick={handleSaveAllForms} disabled={saving} size="lg">
                    {saving ? 'Saving All Forms...' : '💾 Save All Medical Forms'}
                </Button>
            </div>
        </div>
    )
}

// ─── Sub-components (unchanged) ───────────────────────────────────────────────

const FormSection = ({ title, children, defaultExpanded = false }: any) => {
    const [expanded, setExpanded] = useState(defaultExpanded)
    return (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <button
                onClick={() => setExpanded(!expanded)}
                className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
            >
                <h2 className="text-lg font-semibold text-slate-800">{title}</h2>
                <svg className={`w-5 h-5 text-slate-600 transition-transform ${expanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7-7m0 0L5 14m7-7v12" />
                </svg>
            </button>
            {expanded && <div className="p-4 border-t border-slate-200 space-y-4">{children}</div>}
        </div>
    )
}

const EditableField = ({ label, value, onChange, type = 'text', placeholder = '', isTextarea = false, rows = 2 }: any) => (
    <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">{label}</label>
        {isTextarea ? (
            <textarea
                value={value || ''}
                onChange={(e: any) => onChange(e.target.value)}
                placeholder={placeholder}
                rows={rows}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
            />
        ) : (
            <input
                type={type}
                value={value || ''}
                onChange={(e: any) => onChange(e.target.value)}
                placeholder={placeholder}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
            />
        )}
    </div>
)

const ReadOnlyField = ({ label, value }: any) => (
    <div>
        <label className="block text-sm font-medium text-slate-600 mb-1">{label}</label>
        <div className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 font-medium">
            {value || '-'}
        </div>
    </div>
)

const SelectField = ({ label, value, onChange, options }: any) => (
    <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">{label}</label>
        <select
            value={value || ''}
            onChange={(e: any) => onChange(e.target.value)}
            className="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
        >
            <option value="">Select...</option>
            {options.map((opt: string) => (
                <option key={opt} value={opt}>{opt}</option>
            ))}
        </select>
    </div>
)

export default MedicalFormComprehensive