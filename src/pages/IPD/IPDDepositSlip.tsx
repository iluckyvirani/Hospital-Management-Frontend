import { useRef, useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Button } from '../../components/ui'
import { ipdAPI, settingsAPI } from '../../api/endpoints'

const LOGO_SIZE = 48
const DEFAULT_LOGO = '/dr-help-logo.svg'
const logoPrintStyle = {
  width: LOGO_SIZE,
  height: LOGO_SIZE,
  maxWidth: LOGO_SIZE,
  maxHeight: LOGO_SIZE,
  objectFit: 'contain' as const,
  flexShrink: 0,
}

const IPDDepositSlip = () => {
  const { depositId } = useParams<{ depositId: string }>()
  const navigate = useNavigate()
  const printRef = useRef<HTMLDivElement>(null)

  const [slipData, setSlipData] = useState<any>(null)
  const [hospitalSettings, setHospitalSettings] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchSlip = async () => {
      if (!depositId) { setError('No deposit ID provided'); setLoading(false); return }
      try {
        setLoading(true)
        const res = await ipdAPI.getDepositSlip(depositId)
        setSlipData(res.data.data)
        try {
          const settingsRes = await settingsAPI.getHospital()
          setHospitalSettings(settingsRes.data.data)
        } catch {
          /* use defaults */
        }
      } catch (err: any) {
        console.error('Failed to fetch IPD deposit slip:', err)
        setError(err?.response?.data?.message || 'Failed to load slip data')
      } finally {
        setLoading(false)
      }
    }
    fetchSlip()
  }, [depositId])

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-100 gap-4">
        <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-slate-500">Loading slip data...</p>
      </div>
    )
  }

  if (error || !slipData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-100 gap-4">
        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center">
          <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        <p className="text-slate-500">{error || 'No deposit data found'}</p>
        <Button onClick={() => navigate('/ipd')}>
          Go to IPD
        </Button>
      </div>
    )
  }

  const handlePrint = () => {
    const printContent = printRef.current
    if (!printContent) return

    const printWindow = window.open('', '_blank')
    if (!printWindow) return

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Deposit Slip</title>
          <base href="${window.location.origin}" />
          <style>
            * {
              margin: 0;
              padding: 0;
              box-sizing: border-box;
            }
            body {
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
              padding: 0;
              margin: 0;
            }
            .slip {
              height: 350mm;
              border: 2px solid #000;
              padding: 10px 10px;
            }
            .header {
              text-align: center;
              border-bottom: 2px dashed #000;
              padding-bottom: 6px;
              margin-bottom: 6px;
            }
            .header-brand {
              display: flex;
              align-items: center;
              justify-content: center;
              gap: 10px;
              margin-bottom: 4px;
            }
            .hospital-name {
              font-size: 22px;
              font-weight: bold;
              color: #1e40af;
              margin: 0;
            }
            .hospital-address {
              font-size: 12px;
              color: #666;
              font-weight: 800;
              margin-top: 3px;
            }
            .header img,
            img.hospital-logo,
            .hospital-logo {
              width: 48px !important;
              height: 48px !important;
              max-width: 48px !important;
              max-height: 48px !important;
              min-width: 0 !important;
              object-fit: contain !important;
              display: block !important;
              flex-shrink: 0 !important;
            }
            .receipt-section {
              display: flex;
              justify-content: space-between;
              align-items: center;
              padding: 6px 12px;
              background: #f0f9ff;
              border-radius: 6px;
              margin-bottom: 6px;
            }
            .receipt-number {
              font-size: 16px;
              font-weight: bold;
              color: #1e40af;
            }
            .info-row {
              display: flex;
              justify-content: space-between;
              align-items: center;
              padding: 10px 12px;
              border-bottom: 1px solid #e2e8f0;
            }
            .info-row:last-child {
              border-bottom: none;
            }
            .info-label {
              color: #334155;
              font-size: 13px;
              font-weight: 700;
            }
            .info-value {
              font-weight: 800;
              font-size: 13px;
              color: #1e293b;
            }
            .admission-section {
              background: #eff6ff;
              padding: 6px 12px;
              border-radius: 6px;
              margin: 15px 0;
              border-left: 4px solid #2563eb;
            }
            .admission-section > span:first-child {
              font-size: 10px;
              font-weight: 700;
              color: #1e40af;
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }
            .admission-id {
              font-weight: 900;
              color: #0369a1;
              font-size: 14px;
              margin-top: 2px;
            }
            .deposit-section {
              background: #fef3c7;
              border-left: 4px solid #d97706;
              border-radius: 6px;
              padding: 6px 12px;
              margin-bottom: 15px;
              display: flex;
              align-items: center;
              justify-content: space-between;
            }
            .deposit-label {
              font-size: 10px;
              font-weight: 700;
              color: #92400e;
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }
            .deposit-amount {
              font-size: 18px;
              font-weight: 900;
              color: #78350f;
            }
            .patient-section {
              background: #ecfdf5;
              padding: 6px 12px;
              border-radius: 6px;
              margin: 15px 0;
              border-left: 4px solid #059669;
            }
            .patient-section > span:first-child {
              font-size: 10px;
              font-weight: 700;
              color: #065f46;
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }
            .patient-name {
              font-weight: 900;
              color: #047857;
              font-size: 14px;
              margin-top: 2px;
            }
            .patient-section > p:last-child {
              font-size: 11px;
              color: #475569;
              margin-top: 1px;
            }
            .payment-badge {
              display: inline-block;
              padding: 3px 10px;
              background: #dcfce7;
              color: #166534;
              font-weight: 900;
              border-radius: 20px;
              font-size: 11px;
            }
            .footer {
              text-align: center;
              margin-top: 4px;
              font-size: 10px;
              font-weight: 700;
              color: #666;
              padding-bottom: 4px;
              border-bottom: 2px dashed #000;
            }
            @page {
              size: A4 portrait;
              margin: 0;
            }
            @media print {
              html, body {
                width: 300mm;
                height: 350mm;
                padding: 5mm 8mm;
                margin: 0;
              }
              .slip {
                border: 2px solid #000;
                padding: 20px 20px;
                page-break-inside: avoid;
              }
              .slip * { page-break-inside: avoid !important; }
              .header img,
              img.hospital-logo,
              .hospital-logo {
                width: 48px !important;
                height: 48px !important;
                max-width: 48px !important;
                max-height: 48px !important;
                object-fit: contain !important;
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
              }
            }
          </style>
        </head>
        <body>
          ${printContent.innerHTML}
        </body>
      </html>
    `)

    printWindow.document.close()
    printWindow.focus()
    setTimeout(() => {
      printWindow.print()
      printWindow.close()
    }, 250)
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })
  }

  const formatTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    })
  }

  const genderLabel = (g: string) => {
    if (g === 'MALE' || g === 'male') return 'Male'
    if (g === 'FEMALE' || g === 'female') return 'Female'
    return 'Other'
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">IPD Deposit Slip</h1>
          <p className="text-slate-500 mt-1">Print deposit receipt</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => navigate(-1)} className='cursor-pointer'>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back
          </Button>
          <Button onClick={handlePrint} className='cursor-pointer'>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
            Print Slip
          </Button>
        </div>
      </div>

      {/* Slip Preview */}
      <div className="flex justify-center">
        <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-md">
          {/* Printable Content */}
          <div ref={printRef} className="slip">
            {/* Hospital Header */}
            <div className="header text-center border-b-2 border-dashed border-slate-300 pb-4 mb-4">
              <div className="header-brand flex items-center justify-center gap-3 mb-2">
                <img
                  src={hospitalSettings?.logo || DEFAULT_LOGO}
                  alt="Hospital Logo"
                  className="hospital-logo"
                  width={LOGO_SIZE}
                  height={LOGO_SIZE}
                  style={logoPrintStyle}
                />
                <h1 className="hospital-name text-xl font-bold text-blue-700">
                  {hospitalSettings?.name || 'Dr. Help'}
                </h1>
              </div>
              <p className="hospital-address text-xs text-slate-500 mt-1">
                {hospitalSettings?.address || 'Demo Hospital Address'}<br />
                Mobile: {hospitalSettings?.phone || '9999999999'}
              </p>
            </div>

            {/* Receipt Number & Date */}
            <div className="receipt-section flex items-center justify-between p-3 bg-blue-50 rounded-xl mb-4">
              <div>
                <span className="text-xs text-slate-500">Receipt Number</span>
                <p className="receipt-number text-lg font-bold text-blue-600">
                  {slipData.receiptNumber || 'N/A'}
                </p>
              </div>
              <div className="text-right">
                <span className="text-xs text-slate-500">Date & Time</span>
                <p className="font-semibold text-slate-700">{formatDate(slipData.paymentDate || slipData.createdAt)}</p>
                <p className="font-semibold text-slate-600 text-xs">{formatTime(slipData.paymentDate || slipData.createdAt)}</p>
              </div>
            </div>

            {/* Admission Information */}
            <div className="admission-section p-3 bg-blue-50 rounded-xl mb-4">
              <span className="text-xs text-blue-600">Admission ID</span>
              <p className="admission-id font-bold text-blue-700">{slipData.admission?.admitId}</p>
              <p className="text-sm text-slate-600 mt-1">
                Admitted: {formatDate(slipData.admission?.admissionDate)}
              </p>
            </div>

            {/* Patient Information */}
            <div className="patient-section p-3 bg-emerald-50 rounded-xl mb-4">
              <span className="text-xs text-emerald-600">Patient Details</span>
              <p className="patient-name font-bold text-emerald-700">{slipData.admission?.patient?.name}</p>
              <p className="text-sm text-slate-600 mt-1">
                Age: {slipData.admission?.patient?.age} years | Gender: {genderLabel(slipData.admission?.patient?.gender)}
              </p>
              <p className="text-sm text-slate-600 mt-1">
                Phone: {slipData.admission?.patient?.phone}
              </p>
            </div>

            {/* Room & Bed */}
            <div className="space-y-2 mb-4">
              <div className="info-row flex justify-between py-2 border-b border-dashed border-slate-200">
                <span className="info-label text-xs text-slate-500">Room</span>
                <span className="info-value font-medium text-slate-700">
                  {slipData.admission?.room?.roomNumber} - {slipData.admission?.room?.roomType?.type}
                </span>
              </div>
              <div className="info-row flex justify-between py-2 border-b border-dashed border-slate-200">
                <span className="info-label text-xs text-slate-500">Bed</span>
                <span className="info-value font-medium text-slate-700">
                  {slipData.admission?.bed?.bedNumber}
                </span>
              </div>
              <div className="info-row flex justify-between py-2 border-b border-dashed border-slate-200">
                <span className="info-label text-xs text-slate-500">Doctor</span>
                <span className="info-value font-medium text-slate-700">
                  {slipData.admission?.doctor?.name}
                </span>
              </div>
            </div>

            {/* Deposit Amount */}
            <div className="deposit-section flex items-center justify-between p-3 bg-amber-50 rounded-xl mb-4">
              <div>
                <span className="deposit-label text-xs text-slate-500">Deposit Amount</span>
                <p className="deposit-amount text-2xl font-bold text-slate-800">₹{Number(slipData.amount).toLocaleString()}</p>
              </div>
              <span className={`payment-badge px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700`}>
                PAID
              </span>
            </div>

            {/* Payment Mode */}
            <div className="info-row flex justify-between py-2 border-b border-dashed border-slate-200">
              <span className="info-label text-xs text-slate-500">Payment Mode</span>
              <span className="info-value font-medium text-slate-700">
                {slipData.paymentMode}
              </span>
            </div>

            {/* Notes if any */}
            {slipData.notes && (
              <div className="mt-4 p-2 bg-slate-50 rounded-lg">
                <span className="text-xs text-slate-500">Notes</span>
                <p className="text-sm text-slate-700 mt-1">{slipData.notes}</p>
              </div>
            )}

            {/* Footer */}
            <div className="footer text-center mt-4 pt-4 border-t border-slate-200">
              <p className="text-xs text-slate-400">
                Thank you for choosing Dimag Hospital<br />
                Please retain this slip for your records
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="flex justify-center gap-4">
        <Button variant="outline" onClick={() => navigate('/ipd')} className='cursor-pointer'>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
          </svg>
          View All IPD
        </Button>
      </div>
    </div>
  )
}

export default IPDDepositSlip
