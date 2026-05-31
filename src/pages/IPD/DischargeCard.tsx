import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button, Input, Textarea } from '../../components/ui'
import { ipdAPI, settingsAPI } from '../../api/endpoints'

const DischargeCard = () => {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()

  const [admission, setAdmission] = useState<any>(null)
  const [, setExistingCard] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [hospitalSettings, setHospitalSettings] = useState<any>(null)
  const [isViewMode, setIsViewMode] = useState(false)

  const [formData, setFormData] = useState({
    diagnosis: '',
    conditionOnAdmission: '',
    conditionOnDischarge: '',
    treatmentGiven: '',
    investigations: [] as { name: string; result: string }[],
    medicinesOnDischarge: [] as { name: string; dosage: string; duration: string }[],
    dietaryAdvice: '',
    followUpDate: '',
    followUpInstructions: '',
    emergencyInstructions: '',
    additionalNotes: '',
    dischargeDate: new Date().toISOString().slice(0, 10),
  })

  const [newInvestigation, setNewInvestigation] = useState({ name: '', result: '' })
  // const [newMedicine, setNewMedicine] = useState({ name: '', dosage: '', duration: '' })

  useEffect(() => {
    const fetchData = async () => {
      if (!id) return
      setLoading(true)
      try {
        const settingsRes = await settingsAPI.getHospital()
        setHospitalSettings(settingsRes.data.data)

        const admRes = await ipdAPI.getAdmissionById(id)
        const admData = admRes.data.data
        setAdmission(admData)

        setFormData(prev => ({ ...prev, diagnosis: admData.diagnosis || '' }))

        if (admData.status === 'DISCHARGED') {
          try {
            const cardRes = await ipdAPI.getDischargeCard(id)
            const card = cardRes.data.data
            setExistingCard(card)
            setIsViewMode(true)
            setFormData({
              diagnosis: card.diagnosis || '',
              conditionOnAdmission: card.conditionOnAdmission || '',
              conditionOnDischarge: card.conditionOnDischarge || '',
              treatmentGiven: card.treatmentGiven || '',
              investigations: card.investigations || [],
              medicinesOnDischarge: card.medicinesOnDischarge || [],
              dietaryAdvice: card.dietaryAdvice || '',
              followUpDate: card.followUpDate ? new Date(card.followUpDate).toISOString().slice(0, 10) : '',
              followUpInstructions: card.followUpInstructions || '',
              emergencyInstructions: card.emergencyInstructions || '',
              additionalNotes: card.additionalNotes || '',
              dischargeDate: admData.actualDischarge ? new Date(admData.actualDischarge).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
            })
          } catch {
            // No discharge card exists yet
          }
        }
      } catch (err) {
        console.error('Failed to load data:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [id])

  const getPatientName = () => admission?.patient?.name || 'Unknown'
  const getPatientAge = () => admission?.patient?.age || '-'
  const getPatientGender = () => admission?.patient?.gender || '-'
  const getPatientPhone = () => admission?.patient?.phone || '-'
  const getPatientAddress = () => admission?.patient?.address || '-'
  const getDoctorName = () => admission?.doctor?.name || '-'
  const getDoctorSpecialization = () => admission?.doctor?.specialization || '-'
  const getRoomNumber = () => admission?.room?.roomNumber || '-'
  const getRoomType = () => admission?.room?.roomType?.type || '-'
  const getBedNumber = () => admission?.bed?.bedNumber || '-'

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'N/A'
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric'
    })
  }

  const handleAddInvestigation = () => {
    if (!newInvestigation.name || !newInvestigation.result) return
    setFormData({ ...formData, investigations: [...formData.investigations, newInvestigation] })
    setNewInvestigation({ name: '', result: '' })
  }

  const handleRemoveInvestigation = (index: number) => {
    setFormData({ ...formData, investigations: formData.investigations.filter((_, i) => i !== index) })
  }

  // const handleAddMedicine = () => {
  //   if (!newMedicine.name || !newMedicine.dosage) return
  //   setFormData({ ...formData, medicinesOnDischarge: [...formData.medicinesOnDischarge, newMedicine] })
  //   setNewMedicine({ name: '', dosage: '', duration: '' })
  // }

  // const handleRemoveMedicine = (index: number) => {
  //   setFormData({ ...formData, medicinesOnDischarge: formData.medicinesOnDischarge.filter((_, i) => i !== index) })
  // }

  const handleDischarge = async () => {
    if (!id || !formData.diagnosis) {
      return alert('Diagnosis is required')
    }
    setSaving(true)
    try {
      const payload = {
        ...formData,
        followUpDate: formData.followUpDate || undefined,
        dischargeDate: formData.dischargeDate || undefined,
      }
      const res = await ipdAPI.dischargePatient(id, payload)
      const result = res.data.data
      setExistingCard(result.dischargeCard)
      setAdmission(result.admission)
      setIsViewMode(true)
      alert('Patient discharged successfully!')
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to discharge patient')
    } finally {
      setSaving(false)
    }
  }

  const handlePrint = () => {
    const hospitalName = hospitalSettings?.name || 'Hospital'
    const hospitalAddress = hospitalSettings?.address || ''
    const hospitalPhone = hospitalSettings?.phone || ''
    const logoUrl = hospitalSettings?.logo || `${window.location.origin}/dr-help-logo.svg`

    const printWindow = window.open('', '_blank')
    if (!printWindow) return

    const html = `
<!DOCTYPE html>
<html>
<head>
  <title> </title>
  <style>
    @page { size: A4; margin: 0; }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; font-size: 11px; line-height: 1.4; padding: 5mm 6mm; }
    .header { text-align: center; border-bottom: 2px solid #1e40af; padding-bottom: 8px; margin-bottom: 10px; }
    .header img { width: 48px; height: 48px; max-width: 48px; max-height: 48px; object-fit: contain; margin-bottom: 2px; display: block; margin-left: auto; margin-right: auto; }
    .header h1 { font-size: 18px; color: #1e40af; margin: 2px 0; }
    .header p { font-size: 10px; color: #64748b; }
    .header .badge { display: inline-block; background: #dbeafe; color: #1e40af; padding: 3px 14px; border-radius: 6px; font-weight: 700; font-size: 12px; margin-top: 6px; letter-spacing: 1px; }
    .patient-grid { display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 4px 14px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px 12px; margin-bottom: 10px; }
    .patient-grid .label { font-size: 12px; font-weight: 600; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.5px; }
    .patient-grid .value { font-size: 11px; font-weight: 600; color: #000; }
    .section { margin-bottom: 8px; page-break-inside: avoid; }
    .section-title { font-size: 12px; font-weight: 700; color: #1e293b; border-bottom: 1px solid #e2e8f0; padding-bottom: 3px; margin-bottom: 4px; display: flex; align-items: center; gap: 5px; }
    .section-title .dot { width: 6px; height: 6px; border-radius: 50%; display: inline-block; }
    .section-content { padding: 4px 8px; background: #f8fafc; border-radius: 4px; font-size: 11px; color: #334155; white-space: pre-wrap; }
    table { width: 100%; border-collapse: collapse; font-size: 10px; }
    table th { background: #f1f5f9; text-align: left; padding: 4px 8px; font-weight: 600; color: #475569; border-bottom: 1px solid #e2e8f0; }
    table td { padding: 3px 8px; border-bottom: 1px solid #f1f5f9; color: #334155; }
    .emergency { background: #fef2f2; border: 1px solid #fecaca; border-radius: 4px; padding: 4px 8px; color: #b91c1c; font-size: 11px; }
    .emergency-title { color: #dc2626; }
    .footer { margin-top: 16px; padding-top: 8px; border-top: 2px solid #e2e8f0; display: flex; justify-content: space-between; }
    .footer .sig .line { width: 150px; border-top: 1px solid #94a3b8; margin-top: 30px; padding-top: 4px; }
    .footer-note { text-align: center; margin-top: 10px; font-size: 9px; color: #94a3b8; }
  </style>
</head>
<body>
  <div class="header">
    <img src="${logoUrl}" alt="Logo" width="48" height="48" style="width:48px;height:48px;max-width:48px;max-height:48px;object-fit:contain;" />
    <h1>${hospitalName}</h1>
    <p>${hospitalAddress}</p>
    ${hospitalPhone ? `<p>Phone: ${hospitalPhone}</p>` : ''}
    <div class="badge">DISCHARGE CARD / SUMMARY</div>
  </div>
  <div class="patient-grid">
    <div><div class="label">Patient Name</div><div class="value">${getPatientName()}</div></div>
    <div><div class="label">Age / Gender</div><div class="value">${getPatientAge()} yrs / ${getPatientGender()}</div></div>
    <div><div class="label">IPD No</div><div class="value">${admission?.admitId || '-'}</div></div>
    <div><div class="label">Contact</div><div class="value">${getPatientPhone()}</div></div>
    <div><div class="label">Admission Date</div><div class="value">${formatDate(admission?.admissionDate)}</div></div>
    <div><div class="label">Discharge Date</div><div class="value">${formatDate(admission?.actualDischarge || new Date().toISOString())}</div></div>
    <div><div class="label">Room / Bed</div><div class="value">${getRoomNumber()} / ${getBedNumber()}</div></div>
    <div><div class="label">Doctor</div><div class="value">${getDoctorName()}</div></div>
    ${getPatientAddress() !== '-' ? `<div style="grid-column: span 4"><div class="label">Address</div><div class="value">${getPatientAddress()}</div></div>` : ''}
  </div>
  ${formData.diagnosis ? `<div class="section"><div class="section-title"><span class="dot" style="background:#3b82f6"></span> Diagnosis</div><div class="section-content">${formData.diagnosis}</div></div>` : ''}
  ${formData.conditionOnAdmission ? `<div class="section"><div class="section-title"><span class="dot" style="background:#f59e0b"></span> Chief Complaints on Admission</div><div class="section-content">${formData.conditionOnAdmission}</div></div>` : ''}
  ${formData.investigations.length > 0 ? `<div class="section"><div class="section-title"><span class="dot" style="background:#06b6d4"></span> Examination Finding</div><table><thead><tr><th>Investigation</th><th>Result</th></tr></thead><tbody>${formData.investigations.map(inv => `<tr><td>${inv.name}</td><td>${inv.result}</td></tr>`).join('')}</tbody></table></div>` : ''}
    ${formData.treatmentGiven ? `<div class="section"><div class="section-title"><span class="dot" style="background:#8b5cf6"></span> Treatment Given</div><div class="section-content">${formData.treatmentGiven}</div></div>` : ''}
  ${formData.conditionOnDischarge ? `<div class="section"><div class="section-title"><span class="dot" style="background:#10b981"></span> Condition on Discharge</div><div class="section-content">${formData.conditionOnDischarge}</div></div>` : ''}
  ${formData.dietaryAdvice ? `<div class="section"><div class="section-title"><span class="dot" style="background:#f97316"></span> Treatment Advised on Discharge</div><div class="section-content">${formData.dietaryAdvice}</div></div>` : ''}
  ${formData.followUpDate || formData.followUpInstructions ? `<div class="section"><div class="section-title"><span class="dot" style="background:#6366f1"></span> Follow-up</div><div class="section-content">${formData.followUpDate ? `<strong>Date:</strong> ${formatDate(formData.followUpDate)}<br/>` : ''}${formData.followUpInstructions || ''}</div></div>` : ''}
  ${formData.emergencyInstructions ? `<div class="section"><div class="section-title emergency-title"><span class="dot" style="background:#ef4444"></span> Emergency Instructions</div><div class="emergency">${formData.emergencyInstructions}</div></div>` : ''}
  ${formData.additionalNotes ? `<div class="section"><div class="section-title"><span class="dot" style="background:#64748b"></span> Additional Notes</div><div class="section-content">${formData.additionalNotes}</div></div>` : ''}
  <div class="footer">
    <div class="sig"><div class="line">Prepared By</div></div>
    <div class="sig" style="text-align:right"><div class="line">${getDoctorName()}<br/><span style="font-size:9px;color:#64748b">${getDoctorSpecialization()}</span></div></div>
  </div>
  <div class="footer-note">
    <p style="font-size:11px;color:#1e40af;font-weight:600;">Thank you for choosing ${hospitalName}</p>
    <p>Please retain this card for future reference${hospitalPhone ? ` | Contact: ${hospitalPhone}` : ''}</p>
  </div>
  <script>window.onload = function() { window.print(); }</script>
</body>
</html>`

    printWindow.document.write(html)
    printWindow.document.close()
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mb-4"></div>
        <p className="text-slate-500">Loading patient details...</p>
      </div>
    )
  }

  if (!admission) {
    return (
      <div className="text-center py-20">
        <p className="text-slate-500">Admission not found</p>
        <Button className="mt-4" onClick={() => navigate('/ipd')}>Back to IPD</Button>
      </div>
    )
  }

  const isDischarged = admission.status === 'DISCHARGED'

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
            <svg className="w-5 h-5 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              {isDischarged ? 'Discharge Card' : 'Discharge Patient'}
            </h1>
            <p className="text-slate-500">{getPatientName()} — {admission.admitId}</p>
          </div>
        </div>
        <div className="flex gap-3">
          {isDischarged && (
            <>
              <Button variant="outline" onClick={() => setIsViewMode(!isViewMode)}>
                {isViewMode ? 'Edit Mode' : 'Preview'}
              </Button>
              <Button variant="outline" onClick={handlePrint}>
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                </svg>
                Print
              </Button>
            </>
          )}
          {!isDischarged && (
            <Button onClick={handleDischarge} disabled={saving}>
              {saving ? (
                <><div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>Discharging...</>
              ) : (
                <>
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Discharge & Save
                </>
              )}
            </Button>
          )}
        </div>
      </div>

      {/* Patient Info Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl bg-blue-100 flex items-center justify-center">
                <span className="text-2xl font-bold text-blue-600">{getPatientName().charAt(0)}</span>
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-800">{getPatientName()}</h2>
                <p className="text-slate-500">{getPatientAge()} years • {getPatientGender()}</p>
                <p className="text-sm text-slate-500">{getPatientPhone()}</p>
              </div>
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-sm text-slate-500">Admission</p>
            <p className="font-medium text-slate-800">{formatDate(admission.admissionDate)}</p>
            <p className="text-sm text-blue-600 font-mono">{admission.admitId}</p>
          </div>
          <div className="space-y-1">
            <p className="text-sm text-slate-500">Room / Bed</p>
            <p className="font-medium text-slate-800">{getRoomNumber()} / {getBedNumber()}</p>
            <p className="text-sm text-slate-500">{getRoomType()}</p>
          </div>
        </div>
        <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <p className="text-sm text-slate-500">Attending Doctor</p>
            <p className="font-medium text-slate-800">{getDoctorName()}</p>
            <p className="text-xs text-slate-500">{getDoctorSpecialization()}</p>
          </div>
          <div>
            <p className="text-sm text-slate-500">Status</p>
            <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${isDischarged ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'
              }`}>
              {isDischarged ? 'Discharged' : admission.status}
            </span>
          </div>
          {isDischarged && (
            <div>
              <p className="text-sm text-slate-500">Discharge Date</p>
              <p className="font-medium text-slate-800">{formatDate(admission.actualDischarge)}</p>
            </div>
          )}
        </div>
      </div>

      {isViewMode ? (
        /* ──── Preview Mode ──── */
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8">
          {formData.diagnosis && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-slate-800 mb-2 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-500"></span> Diagnosis
              </h3>
              <p className="text-slate-700 bg-slate-50 rounded-xl p-4 whitespace-pre-wrap">{formData.diagnosis}</p>
            </div>
          )}

          {formData.conditionOnAdmission && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-slate-800 mb-2 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-500"></span> Chief Complaints on Admission
              </h3>
              <p className="text-slate-700 bg-slate-50 rounded-xl p-4 whitespace-pre-wrap">{formData.conditionOnAdmission}</p>
            </div>
          )}

          {formData.investigations.length > 0 && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-slate-800 mb-2 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-cyan-500"></span> Examination Finding
              </h3>
              <div className="bg-slate-50 rounded-xl overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-slate-100">
                    <tr>
                      <th className="px-4 py-2 text-left font-medium text-slate-600">Examination</th>
                      <th className="px-4 py-2 text-left font-medium text-slate-600">Result</th>
                    </tr>
                  </thead>
                  <tbody>
                    {formData.investigations.map((inv, idx) => (
                      <tr key={idx} className="border-t border-slate-200">
                        <td className="px-4 py-2 font-medium text-slate-700">{inv.name}</td>
                        <td className="px-4 py-2 text-slate-600">{inv.result}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {formData.treatmentGiven && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-slate-800 mb-2 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-purple-500"></span> Treatment Given
              </h3>
              <p className="text-slate-700 bg-slate-50 rounded-xl p-4 whitespace-pre-wrap">{formData.treatmentGiven}</p>
            </div>
          )}

          {formData.conditionOnDischarge && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-slate-800 mb-2 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Condition on Discharge
              </h3>
              <p className="text-slate-700 bg-slate-50 rounded-xl p-4 whitespace-pre-wrap">{formData.conditionOnDischarge}</p>
            </div>
          )}

          {/* {formData.medicinesOnDischarge.length > 0 && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-slate-800 mb-2 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-pink-500"></span> Medicines on Discharge
              </h3>
              <div className="bg-slate-50 rounded-xl overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-slate-100">
                    <tr>
                      <th className="px-4 py-2 text-left font-medium text-slate-600">#</th>
                      <th className="px-4 py-2 text-left font-medium text-slate-600">Medicine</th>
                      <th className="px-4 py-2 text-left font-medium text-slate-600">Dosage</th>
                      <th className="px-4 py-2 text-left font-medium text-slate-600">Duration</th>
                    </tr>
                  </thead>
                  <tbody>
                    {formData.medicinesOnDischarge.map((med, idx) => (
                      <tr key={idx} className="border-t border-slate-200">
                        <td className="px-4 py-2 text-slate-600">{idx + 1}</td>
                        <td className="px-4 py-2 font-medium text-slate-700">{med.name}</td>
                        <td className="px-4 py-2 text-slate-600">{med.dosage}</td>
                        <td className="px-4 py-2 text-slate-600">{med.duration}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )} */}

          {formData.dietaryAdvice && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-slate-800 mb-2 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-orange-500"></span> Treatment Advised on Discharge
              </h3>
              <p className="text-slate-700 bg-slate-50 rounded-xl p-4 whitespace-pre-wrap">{formData.dietaryAdvice}</p>
            </div>
          )}

          {(formData.followUpDate || formData.followUpInstructions) && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-slate-800 mb-2 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-indigo-500"></span> Follow-up
              </h3>
              <div className="bg-slate-50 rounded-xl p-4">
                {formData.followUpDate && <p className="text-slate-700"><strong>Date:</strong> {formatDate(formData.followUpDate)}</p>}
                {formData.followUpInstructions && <p className="text-slate-700 mt-2 whitespace-pre-wrap">{formData.followUpInstructions}</p>}
              </div>
            </div>
          )}

          {formData.emergencyInstructions && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-red-600 mb-2 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-red-500"></span> Emergency Instructions
              </h3>
              <div className="bg-red-50 rounded-xl p-4 border border-red-200">
                <p className="text-red-700 whitespace-pre-wrap">{formData.emergencyInstructions}</p>
              </div>
            </div>
          )}

          {formData.additionalNotes && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-slate-800 mb-2 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-slate-500"></span> Additional Notes
              </h3>
              <p className="text-slate-700 bg-slate-50 rounded-xl p-4 whitespace-pre-wrap">{formData.additionalNotes}</p>
            </div>
          )}
        </div>
      ) : (
        /* ──── Edit Mode ──── */
        <div className="space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
            <div className="flex flex-col sm:flex-row gap-6">
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-slate-800 mb-4">Diagnosis *</h3>
                <Textarea value={formData.diagnosis} onChange={(e) => setFormData({ ...formData, diagnosis: e.target.value })} rows={3} placeholder="Enter diagnosis..." />
              </div>
              <div className="sm:w-56">
                <h3 className="text-lg font-semibold text-slate-800 mb-4">Discharge Date *</h3>
                <Input
                  type="date"
                  value={formData.dischargeDate}
                  onChange={(e) => setFormData({ ...formData, dischargeDate: e.target.value })}
                  max={new Date().toISOString().slice(0, 10)}
                  min={admission?.admissionDate ? new Date(admission.admissionDate).toISOString().slice(0, 10) : undefined}
                />
                <p className="text-xs text-slate-400 mt-1">Date when the patient was actually discharged</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Chief Complaints on Admission</h3>
            <Textarea value={formData.conditionOnAdmission} onChange={(e) => setFormData({ ...formData, conditionOnAdmission: e.target.value })} rows={3} placeholder="Enter chief complaints on admission..." />
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Examination Findings</h3>
            <div className="space-y-4">
              {formData.investigations.map((inv, idx) => (
                <div key={idx} className="flex items-center gap-4 bg-slate-50 rounded-xl p-4">
                  <div className="flex-1">
                    <p className="font-medium text-slate-800">{inv.name}</p>
                    <p className="text-sm text-slate-500">{inv.result}</p>
                  </div>
                  <button onClick={() => handleRemoveInvestigation(idx)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                </div>
              ))}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Input placeholder="Examination name" value={newInvestigation.name} onChange={(e) => setNewInvestigation({ ...newInvestigation, name: e.target.value })} />
                <Input placeholder="Result" value={newInvestigation.result} onChange={(e) => setNewInvestigation({ ...newInvestigation, result: e.target.value })} />
                <Button variant="outline" onClick={handleAddInvestigation}>Add Examination</Button>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Treatment Given</h3>
            <Textarea value={formData.treatmentGiven} onChange={(e) => setFormData({ ...formData, treatmentGiven: e.target.value })} rows={3} placeholder="Describe treatments, procedures, medications given..." />
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Condition on Discharge</h3>
            <Textarea value={formData.conditionOnDischarge} onChange={(e) => setFormData({ ...formData, conditionOnDischarge: e.target.value })} rows={3} placeholder="Describe patient's condition on discharge..." />
          </div>

          {/* <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Medicines on Discharge</h3>
            <div className="space-y-4">
              {formData.medicinesOnDischarge.map((med, idx) => (
                <div key={idx} className="flex items-center gap-4 bg-slate-50 rounded-xl p-4">
                  <div className="flex-1 grid grid-cols-3 gap-4">
                    <div><p className="text-xs text-slate-500">Medicine</p><p className="font-medium text-slate-800">{med.name}</p></div>
                    <div><p className="text-xs text-slate-500">Dosage</p><p className="text-sm text-slate-600">{med.dosage}</p></div>
                    <div><p className="text-xs text-slate-500">Duration</p><p className="text-sm text-slate-600">{med.duration}</p></div>
                  </div>
                  <button onClick={() => handleRemoveMedicine(idx)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                </div>
              ))}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Input placeholder="Medicine name" value={newMedicine.name} onChange={(e) => setNewMedicine({ ...newMedicine, name: e.target.value })} />
                <Input placeholder="Dosage (e.g., 1 tablet twice daily)" value={newMedicine.dosage} onChange={(e) => setNewMedicine({ ...newMedicine, dosage: e.target.value })} />
                <Input placeholder="Duration (e.g., 15 days)" value={newMedicine.duration} onChange={(e) => setNewMedicine({ ...newMedicine, duration: e.target.value })} />
                <Button variant="outline" onClick={handleAddMedicine}>Add Medicine</Button>
              </div>
            </div>
          </div> */}

          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Treatment Advised on Discharge</h3>
            <Textarea value={formData.dietaryAdvice} onChange={(e) => setFormData({ ...formData, dietaryAdvice: e.target.value })} rows={3} placeholder="Diet recommendations..." />
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Follow-up</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Follow-up Date</label>
                <Input type="date" value={formData.followUpDate} onChange={(e) => setFormData({ ...formData, followUpDate: e.target.value })} />
              </div>
            </div>
            <Textarea value={formData.followUpInstructions} onChange={(e) => setFormData({ ...formData, followUpInstructions: e.target.value })} rows={3} placeholder="Follow-up instructions..." />
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-red-200 p-6">
            <h3 className="text-lg font-semibold text-red-600 mb-4">Emergency Instructions</h3>
            <Textarea value={formData.emergencyInstructions} onChange={(e) => setFormData({ ...formData, emergencyInstructions: e.target.value })} rows={3} placeholder="When to report to emergency..." />
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Additional Notes</h3>
            <Textarea value={formData.additionalNotes} onChange={(e) => setFormData({ ...formData, additionalNotes: e.target.value })} rows={3} placeholder="Any additional notes..." />
          </div>

          {!isDischarged && (
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => navigate('/ipd')}>Cancel</Button>
              <Button onClick={handleDischarge} disabled={saving}>
                {saving ? (
                  <><div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>Discharging...</>
                ) : (
                  <>
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Discharge & Save Card
                  </>
                )}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default DischargeCard
