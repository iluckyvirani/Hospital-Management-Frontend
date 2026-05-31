import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Button, Input, Select } from '../../components/ui'
import { ipdAPI, billingAPI } from '../../api/endpoints'
import { printBillDocument } from '../../utils/printBill'

const paymentModeOptions = [
  { value: 'CASH', label: 'Cash' },
  { value: 'CARD', label: 'Card' },
  { value: 'UPI', label: 'UPI' },
  { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
  { value: 'CHEQUE', label: 'Cheque' },
  { value: 'ONLINE', label: 'Online' },
]

const paymentModeLabel = (mode: string) =>
  paymentModeOptions.find(m => m.value === mode)?.label || mode

const GenerateBill = () => {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const initialSearch = searchParams.get('search') || ''

  const [admissions, setAdmissions] = useState<any[]>([])
  const [searchTerm, setSearchTerm] = useState(initialSearch)
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [selectedAdmission, setSelectedAdmission] = useState<any>(null)
  const [admissionDetails, setAdmissionDetails] = useState<any>(null)
  const [dischargeDate, setDischargeDate] = useState(new Date().toISOString().slice(0, 10))
  const [paymentMode, setPaymentMode] = useState('CASH')
  const [otherChargesAmount, setOtherChargesAmount] = useState('')
  const [discountAmount, setDiscountAmount] = useState('')
  const [notes, setNotes] = useState('')
  const [showPreview, setShowPreview] = useState(false)
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const [searching, setSearching] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)
  const [fetchingDetails, setFetchingDetails] = useState(false)
  const [showSuccessModal, setShowSuccessModal] = useState(false)
  const [generatedBill, setGeneratedBill] = useState<any>(null)

  useEffect(() => {
    const fetchAdmissions = async () => {
      setInitialLoading(true)
      try {
        const res = await ipdAPI.getAdmittedPatients({ limit: 500 })
        setAdmissions(res.data.data.admissions || res.data.data || [])
      } catch (err) {
        console.error('Failed to fetch admissions:', err)
      } finally {
        setInitialLoading(false)
      }
    }
    fetchAdmissions()
  }, [])

  useEffect(() => {
    if (initialSearch && admissions.length > 0) {
      handleSearch()
    }
  }, [admissions])

  const handleSearch = () => {
    if (!searchTerm.trim()) {
      setSearchResults([])
      return
    }
    setSearching(true)
    setSelectedAdmission(null)
    setAdmissionDetails(null)
    const q = searchTerm.toLowerCase()
    const results = admissions.filter(a =>
      a.admitId?.toLowerCase().includes(q) ||
      a.patient?.name?.toLowerCase().includes(q) ||
      a.patient?.phone?.includes(searchTerm) ||
      a.patient?.id?.toLowerCase().includes(q) ||
      a.patient?.patientId?.toLowerCase().includes(q) ||
      a.patient?.patientNumber?.toLowerCase().includes(q)
    )
    // Small delay so user sees the searching state
    setTimeout(() => {
      setSearchResults(results)
      setSearching(false)
      setHasSearched(true)
    }, 400)
  }

  const selectPatient = async (admission: any) => {
    setSelectedAdmission(admission)
    setSearchResults([])
    setFetchingDetails(true)
    try {
      const res = await ipdAPI.getAdmissionById(admission.id)
      const details = res.data.data
      setAdmissionDetails(details)
      // Use actual discharge date if patient is already discharged
      if (details.actualDischarge) {
        setDischargeDate(new Date(details.actualDischarge).toISOString().slice(0, 10))
      }
      // If bill already generated, prefill from existing bill
      if (details.finalBill) {
        setOtherChargesAmount(String(Number(details.finalBill.otherCharges || 0)))
        setDiscountAmount(String(Number(details.finalBill.discountAmount || details.finalBill.discount || 0)))
      } else {
        setOtherChargesAmount('')
        setDiscountAmount('')
      }
    } catch (err) {
      console.error('Failed to fetch admission details:', err)
      alert('Failed to load patient details')
    } finally {
      setFetchingDetails(false)
    }
  }

  const getPatientName = (a: any) => a?.patient?.name || 'Unknown'
  const getPatientId = (a: any) => a?.patient?.id || '-'
  const getPatientAge = (a: any) => a?.patient?.age || '-'
  const getPatientGender = (a: any) => a?.patient?.gender || '-'
  const getPatientPhone = (a: any) => a?.patient?.phone || '-'
  const getBillPatientAddress = (bill: any) => bill?.patient?.address || '-'
  const getDoctorName = (a: any) => a?.doctor?.name || '-'
  const getRoomNumber = (a: any) => a?.room?.roomNumber || '-'
  const getRoomType = (a: any) => a?.room?.roomType?.type || '-'
  const getRoomRate = (a: any) => Number(a?.room?.roomType?.rentPerDay || 0)
  const getBedNumber = (a: any) => a?.bed?.bedNumber || '-'

  const calculateBill = () => {
    if (!admissionDetails) return null
    const admitDate = new Date(admissionDetails.admissionDate)
    const discharge = new Date(dischargeDate)
    const days = Math.max(1, Math.ceil((discharge.getTime() - admitDate.getTime()) / (1000 * 60 * 60 * 24)) + 1)
    const roomRate = getRoomRate(admissionDetails)
    const roomCharges = days * roomRate
    const serviceTotal = (admissionDetails.patientServices || []).reduce((sum: number, s: any) => sum + Number(s.totalFee || 0), 0)
    const otherTotal = parseFloat(otherChargesAmount) || 0
    const discount = parseFloat(discountAmount) || 0
    const grossTotal = roomCharges + serviceTotal + otherTotal - discount
    const totalDeposits = (admissionDetails.deposits || []).reduce((sum: number, d: any) => sum + Number(d.amount || 0), 0)
    const balanceDue = Math.max(0, grossTotal - totalDeposits)
    const refundDue = Math.max(0, totalDeposits - grossTotal)
    return { days, roomRate, roomCharges, serviceTotal, otherTotal, discount, grossTotal, totalDeposits, balanceDue, refundDue }
  }

  const billData = admissionDetails ? calculateBill() : null
  const existingBill = admissionDetails?.finalBill || null

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
  }

  const handleGenerateBill = async () => {
    if (!admissionDetails) return
    setLoading(true)
    try {
      const res = await billingAPI.generateBill({
        admissionId: admissionDetails.id,
        otherCharges: parseFloat(otherChargesAmount) || 0,
        discountAmount: parseFloat(discountAmount) || 0,
        paymentMode: paymentMode || undefined,
        notes: notes || undefined,
      })
      const billResult = res.data.data
      setGeneratedBill(billResult)
      setShowPreview(false)
      setShowSuccessModal(true)
      // Auto-print the generated bill
      printBillDocument(billResult)
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to generate bill')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/billing')}
          className="p-2 hover:bg-slate-100 rounded-xl transition-colors"
        >
          <svg className="w-5 h-5 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Generate Final Bill</h1>
          <p className="text-slate-500">Search patient and generate discharge bill</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left - Search & Select */}
        <div className="space-y-6">
          {/* Search Box */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
            <h3 className="font-semibold text-slate-800 mb-4">Search Patient</h3>
            {initialLoading ? (
              <div className="flex flex-col items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-3"></div>
                <p className="text-sm text-slate-500">Loading patients...</p>
              </div>
            ) : (
              <>
                <div className="flex gap-2">
                  <Input
                    placeholder="Patient ID / Admit ID / Name"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  />
                  <Button onClick={handleSearch} disabled={searching}>
                    {searching ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    ) : (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                    )}
                  </Button>
                </div>

                {/* Searching indicator */}
                {searching && (
                  <div className="mt-4 flex items-center justify-center gap-2 py-4">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                    <p className="text-sm text-slate-500">Searching patients...</p>
                  </div>
                )}

                {/* Search Results */}
                {!searching && searchResults.length > 0 && (
                  <div className="mt-4 space-y-2">
                    <p className="text-sm text-slate-500">{searchResults.length} patient(s) found</p>
                    {searchResults.map(admission => (
                      <button
                        key={admission.id}
                        onClick={() => selectPatient(admission)}
                        className={`w-full p-3 rounded-xl border text-left transition-colors ${selectedAdmission?.id === admission.id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-slate-200 hover:border-blue-300 hover:bg-slate-50'
                          }`}
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-medium text-slate-800">{getPatientName(admission)}</p>
                            <p className="text-sm text-slate-500">{getPatientId(admission)}</p>
                          </div>
                          <span className={`px-2 py-0.5 rounded text-xs font-medium ${admission.status === 'ADMITTED' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'
                            }`}>
                            {admission.status === 'ADMITTED' ? 'Admitted' : admission.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">{admission.admitId} • Room {getRoomNumber(admission)}</p>
                      </button>
                    ))}
                  </div>
                )}

                {!searching && hasSearched && searchTerm && searchResults.length === 0 && (
                  <p className="mt-4 text-sm text-slate-500 text-center py-4">No patients found</p>
                )}
              </>
            )}
          </div>

          {/* Selected Patient Info */}
          {admissionDetails && (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5">
              <h3 className="font-semibold text-slate-800 mb-4">Patient Details</h3>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-linear-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-bold text-lg shrink-0">
                    {getPatientName(admissionDetails).charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 text-base">{getPatientName(admissionDetails)}</p>
                    <p className="text-sm text-slate-500">{getPatientAge(admissionDetails)} yrs / {getPatientGender(admissionDetails)}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 text-sm pt-2 border-t border-slate-100">
                  <div>
                    <p className="text-slate-500 text-xs">Admit ID</p>
                    <p className="font-mono font-semibold text-blue-600">{admissionDetails.admitId}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <p className="text-slate-500 text-xs">Admit Date</p>
                      <p className="font-medium">{formatDate(admissionDetails.admissionDate)}</p>
                    </div>
                     <div>
                      <p className="text-slate-500 text-xs">Discharge Date</p>
                      <p className="font-medium">{formatDate(admissionDetails.actualDischarge)}</p>
                    </div>
                    <div>
                      <p className="text-slate-500 text-xs">Room</p>
                      <p className="font-medium">{getRoomNumber(admissionDetails)} ({getRoomType(admissionDetails)})</p>
                    </div>
                  </div>
                  <div>
                    <p className="text-slate-500 text-xs">Doctor</p>
                    <p className="font-medium">{getDoctorName(admissionDetails)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 text-xs">Diagnosis</p>
                    <p className="font-medium">{admissionDetails.diagnosis}</p>
                  </div>
                </div>

                {/* Discharge Date */}
                {/* <div className="pt-3 border-t border-slate-100">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Discharge Date</label>
                  <Input
                    type="date"
                    value={dischargeDate}
                    min={admissionDetails.admissionDate?.slice?.(0, 10)}
                    onChange={(e) => setDischargeDate(e.target.value)}
                  />
                </div> */}
              </div>
            </div>
          )}
        </div>

        {/* Right - Bill Calculation */}
        <div className="lg:col-span-2">
          {fetchingDetails ? (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-12 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <h3 className="text-lg font-semibold text-slate-700 mb-2">Fetching Bill Details...</h3>
              <p className="text-slate-500">Loading patient admission and billing information</p>
            </div>
          ) : admissionDetails && billData ? (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
              <div className="p-6 border-b border-slate-100">
                <h3 className="font-semibold text-slate-800">{existingBill ? 'Bill Summary' : 'Bill Calculation'}</h3>
                <p className="text-sm text-slate-500">{existingBill ? 'Bill has already been generated for this admission' : 'Review charges before generating final bill'}</p>
                {existingBill && (
                  <span className="inline-flex items-center mt-2 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                    ✓ Bill Generated
                  </span>
                )}
              </div>

              <div className="p-6 space-y-6">
                {/* Room Charges */}
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="bg-slate-50 px-4 py-2 border-b border-slate-200">
                    <h4 className="font-medium text-slate-700">Room Charges</h4>
                  </div>
                  <div className="p-4">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-600">
                        {getRoomType(admissionDetails)} Room × {billData.days} days @ ₹{billData.roomRate}/day
                      </span>
                      <span className="font-semibold text-slate-800">₹{billData.roomCharges.toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                {/* Services */}
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="bg-slate-50 px-4 py-2 border-b border-slate-200">
                    <h4 className="font-medium text-slate-700">Services</h4>
                  </div>
                  <div className="p-4 space-y-2">
                    {(admissionDetails.patientServices || []).map((svc: any, idx: number) => (
                      <div key={idx} className="flex justify-between items-center text-sm">
                        <span className="text-slate-600">
                          {svc.service?.name || 'Service'} × {svc.quantity || 1}
                          <span className="text-xs text-slate-400 ml-2">({formatDate(svc.serviceDate)})</span>
                        </span>
                        <span>₹{Number(svc.totalFee).toLocaleString()}</span>
                      </div>
                    ))}
                    {(admissionDetails.patientServices || []).length === 0 && (
                      <p className="text-sm text-slate-400 text-center py-2">No services assigned</p>
                    )}
                    <div className="flex justify-between items-center pt-2 border-t border-slate-100 font-semibold">
                      <span>Services Subtotal</span>
                      <span>₹{billData.serviceTotal.toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                {/* Other Charges */}
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="bg-slate-50 px-4 py-2 border-b border-slate-200">
                    <h4 className="font-medium text-slate-700">Other Charges</h4>
                  </div>
                  <div className="p-4">
                    {existingBill ? (
                      <div className="flex justify-between items-center">
                        <span className="text-slate-600">Additional Charges</span>
                        <span className="font-semibold text-slate-800">₹{billData.otherTotal.toLocaleString()}</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3">
                        <Input
                          type="number"
                          placeholder="Enter other charges (Doctor visits, etc.)"
                          value={otherChargesAmount}
                          onChange={(e) => setOtherChargesAmount(e.target.value)}
                        />
                        <span className="font-semibold text-slate-800 whitespace-nowrap">₹{billData.otherTotal.toLocaleString()}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Discount */}
                <div className="border border-amber-200 rounded-xl overflow-hidden">
                  <div className="bg-amber-50 px-4 py-2 border-b border-amber-200">
                    <h4 className="font-medium text-amber-700">Discount</h4>
                  </div>
                  <div className="p-4">
                    {existingBill ? (
                      <div className="flex justify-between items-center">
                        <span className="text-amber-700">Discount Applied</span>
                        <span className="font-semibold text-amber-700">- ₹{billData.discount.toLocaleString()}</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-3">
                        <Input
                          type="number"
                          placeholder="Enter discount amount"
                          value={discountAmount}
                          onChange={(e) => setDiscountAmount(e.target.value)}
                        />
                        <span className="font-semibold text-amber-700 whitespace-nowrap">- ₹{billData.discount.toLocaleString()}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Gross Total */}
                <div className="bg-slate-800 text-white rounded-xl p-4">
                  <div className="flex justify-between items-center text-lg font-bold">
                    <span>GROSS TOTAL</span>
                    <span>₹{billData.grossTotal.toLocaleString()}</span>
                  </div>
                </div>

                {/* Deposits */}
                <div className="border border-emerald-200 bg-emerald-50 rounded-xl overflow-hidden">
                  <div className="bg-emerald-100 px-4 py-2 border-b border-emerald-200">
                    <h4 className="font-medium text-emerald-700">Deposits Received</h4>
                  </div>
                  <div className="p-4 space-y-2">
                    {(admissionDetails.deposits || []).map((dep: any, idx: number) => (
                      <div key={idx} className="flex justify-between items-center text-sm">
                        <span className="text-emerald-700">{formatDate(dep.paymentDate)} ({paymentModeLabel(dep.paymentMode)})</span>
                        <span className="font-semibold text-emerald-700">₹{Number(dep.amount).toLocaleString()}</span>
                      </div>
                    ))}
                    {(admissionDetails.deposits || []).length === 0 && (
                      <p className="text-sm text-emerald-500 text-center py-2">No deposits received</p>
                    )}
                    <div className="flex justify-between items-center pt-2 border-t border-emerald-200 font-semibold text-emerald-800">
                      <span>Total Deposits</span>
                      <span>₹{billData.totalDeposits.toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                {/* Balance/Refund */}
                {billData.balanceDue > 0 ? (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                    <div className="flex justify-between items-center text-lg font-bold text-red-700">
                      <span>BALANCE DUE</span>
                      <span>₹{billData.balanceDue.toLocaleString()}</span>
                    </div>
                    <div className="mt-4 pt-4 border-t border-red-200">
                      <label className="block text-sm font-medium text-red-700 mb-2">Payment Mode</label>
                      <Select
                        value={paymentMode}
                        onChange={(e) => setPaymentMode(e.target.value)}
                        options={paymentModeOptions}
                      />
                    </div>
                    <div className="mt-4 pt-4 border-t border-red-200">
                      <label className="block text-sm font-medium text-red-700 mb-2">Notes (Optional)</label>
                      <Input
                        placeholder="Any additional notes..."
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                      />
                    </div>
                  </div>
                ) : billData.refundDue > 0 ? (
                  <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
                    <div className="flex justify-between items-center text-lg font-bold text-orange-700">
                      <span>REFUND DUE TO PATIENT</span>
                      <span>₹{billData.refundDue.toLocaleString()}</span>
                    </div>
                    <p className="text-sm text-orange-600 mt-2">
                      Excess deposit will be refunded after bill generation
                    </p>
                  </div>
                ) : (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                    <div className="flex justify-between items-center text-lg font-bold text-emerald-700">
                      <span>BALANCE</span>
                      <span>₹0 (Fully Settled)</span>
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex gap-3 pt-4">
                  {existingBill ? (
                    <Button className="flex-1" onClick={() => {
                      const printData = {
                        ...existingBill,
                        days: billData.days,
                        roomRate: billData.roomRate,
                        dischargeDate,
                        admission: admissionDetails,
                      }
                      printBillDocument(printData)
                    }}>
                      <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                      </svg>
                      Print Bill
                    </Button>
                  ) : (
                    <>
                      <Button variant="outline" className="flex-1" onClick={() => setShowPreview(true)}>
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        Preview Bill
                      </Button>
                      <Button className="flex-1" onClick={handleGenerateBill} disabled={loading}>
                        <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {loading ? 'Generating...' : 'Generate & Print Bill'}
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-12 text-center">
              <svg className="w-16 h-16 text-slate-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z" />
              </svg>
              <h3 className="text-lg font-semibold text-slate-700 mb-2">Search Patient to Generate Bill</h3>
              <p className="text-slate-500">Enter Patient ID, Admit ID, or Name to search and select a patient for billing</p>
            </div>
          )}
        </div>
      </div>

      {/* Bill Preview Modal */}
      {showPreview && admissionDetails && billData && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-slate-100">
              <h3 className="text-lg font-semibold text-slate-800">Bill Preview</h3>
              <div className="flex items-center gap-2">
                <Button onClick={() => {
                  const previewBill = {
                    roomCharges: billData.roomCharges,
                    serviceCharges: billData.serviceTotal,
                    otherCharges: billData.otherTotal,
                    discountAmount: billData.discount,
                    grossTotal: billData.grossTotal,
                    totalDeposits: billData.totalDeposits,
                    balanceDue: billData.balanceDue,
                    refundAmount: billData.refundDue,
                    paymentStatus: 'PENDING',
                    paymentMode,
                    generatedDate: new Date().toISOString(),
                    days: billData.days,
                    roomRate: billData.roomRate,
                    dischargeDate,
                    notes,
                    admission: admissionDetails,
                  }
                  printBillDocument(previewBill)
                }}>
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                  </svg>
                  Print
                </Button>
                <button
                  onClick={() => setShowPreview(false)}
                  className="p-1 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
            <div className="p-6 overflow-y-auto max-h-[70vh]" id="printable-bill">
              {/* Hospital Header */}
              <div className="text-center border-b-2 border-slate-800 pb-4 mb-4">
                <h1 className="text-2xl font-bold text-slate-800">Dimag Hospital</h1>
                <p className="text-sm text-slate-600">42/4 बी, बिल्लोचपुरा, मथुरा रोड, आगरा-2</p>
                <p className="text-sm text-slate-600">Phone: 74090 00917</p>
                <p className="text-lg font-semibold text-blue-600 mt-2">FINAL BILL</p>
              </div>

              {/* Bill Info */}
              <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
                <div>
                  <p><span className="font-semibold">Bill ID:</span> (will be generated)</p>
                  <p><span className="font-semibold">Date:</span> {formatDate(new Date().toISOString())}</p>
                  <p><span className="font-semibold">Admission ID:</span> {admissionDetails.admitId}</p>
                </div>
                <div className="text-right">
                  <p><span className="font-semibold">Admit Date:</span> {formatDate(admissionDetails.admissionDate)}</p>
                  <p><span className="font-semibold">Discharge Date:</span> {formatDate(dischargeDate)}</p>
                  <p><span className="font-semibold">Duration:</span> {billData.days} days</p>
                </div>
              </div>

              {/* Patient Info */}
              <div className="bg-slate-50 rounded-lg p-4 mb-4">
                <h4 className="font-semibold text-slate-800 mb-2">Patient Information</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <p><span className="text-slate-600">Name:</span> {getPatientName(admissionDetails)}</p>
                  <p><span className="text-slate-600">Patient ID:</span> {getPatientId(admissionDetails)}</p>
                  <p><span className="text-slate-600">Age/Gender:</span> {getPatientAge(admissionDetails)} yrs / {getPatientGender(admissionDetails)}</p>
                  <p><span className="text-slate-600">Phone:</span> {getPatientPhone(admissionDetails)}</p>
                  <p><span className="text-slate-600">Address:</span> {getBillPatientAddress(admissionDetails)}</p>
                  <p><span className="text-slate-600">Room:</span> {getRoomNumber(admissionDetails)} (Bed {getBedNumber(admissionDetails)})</p>
                  <p><span className="text-slate-600">Room Type:</span> {getRoomType(admissionDetails)}</p>
                  <p className="col-span-2"><span className="text-slate-600">Doctor:</span> {getDoctorName(admissionDetails)}</p>
                </div>
              </div>

              {/* Charges Table */}
              <table className="w-full text-sm mb-4 border border-slate-200">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="text-left px-3 py-2 border-b border-slate-200">Description</th>
                    <th className="text-center px-3 py-2 border-b border-slate-200">Qty</th>
                    <th className="text-right px-3 py-2 border-b border-slate-200">Rate (₹)</th>
                    <th className="text-right px-3 py-2 border-b border-slate-200">Amount (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {/* Room */}
                  <tr className="bg-blue-50">
                    <td colSpan={4} className="px-3 py-2 font-semibold text-blue-800 border-b border-slate-200">Room Charges</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 border-b border-slate-100">{getRoomType(admissionDetails)} Room</td>
                    <td className="text-center px-3 py-2 border-b border-slate-100">{billData.days}</td>
                    <td className="text-right px-3 py-2 border-b border-slate-100">{billData.roomRate.toLocaleString()}</td>
                    <td className="text-right px-3 py-2 border-b border-slate-100 font-medium">{billData.roomCharges.toLocaleString()}</td>
                  </tr>

                  {/* Services */}
                  <tr className="bg-blue-50">
                    <td colSpan={4} className="px-3 py-2 font-semibold text-blue-800 border-b border-slate-200">Services</td>
                  </tr>
                  {(admissionDetails.patientServices || []).map((svc: any, idx: number) => (
                    <tr key={idx}>
                      <td className="px-3 py-2 border-b border-slate-100">{svc.service?.name || 'Service'}</td>
                      <td className="text-center px-3 py-2 border-b border-slate-100">{svc.quantity || 1}</td>
                      <td className="text-right px-3 py-2 border-b border-slate-100">{(Number(svc.totalFee) / (svc.quantity || 1)).toLocaleString()}</td>
                      <td className="text-right px-3 py-2 border-b border-slate-100">{Number(svc.totalFee).toLocaleString()}</td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50">
                    <td colSpan={3} className="px-3 py-2 text-right font-medium border-b border-slate-200">Services Subtotal</td>
                    <td className="text-right px-3 py-2 font-medium border-b border-slate-200">₹{billData.serviceTotal.toLocaleString()}</td>
                  </tr>

                  {/* Other Charges */}
                  {billData.otherTotal > 0 && (
                    <>
                      <tr className="bg-blue-50">
                        <td colSpan={4} className="px-3 py-2 font-semibold text-blue-800 border-b border-slate-200">Other Charges</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2 border-b border-slate-100">Additional Charges</td>
                        <td className="text-center px-3 py-2 border-b border-slate-100">1</td>
                        <td className="text-right px-3 py-2 border-b border-slate-100">{billData.otherTotal.toLocaleString()}</td>
                        <td className="text-right px-3 py-2 border-b border-slate-100">{billData.otherTotal.toLocaleString()}</td>
                      </tr>
                    </>
                  )}

                  {/* Discount */}
                  {billData.discount > 0 && (
                    <tr className="bg-amber-50">
                      <td colSpan={3} className="px-3 py-2 text-right font-medium text-amber-800 border-b border-slate-200">Discount</td>
                      <td className="text-right px-3 py-2 font-medium text-amber-800 border-b border-slate-200">- ₹{billData.discount.toLocaleString()}</td>
                    </tr>
                  )}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-800 text-white">
                    <td colSpan={3} className="px-3 py-3 font-bold text-lg">GROSS TOTAL</td>
                    <td className="text-right px-3 py-3 font-bold text-lg">₹{billData.grossTotal.toLocaleString()}</td>
                  </tr>
                </tfoot>
              </table>

              {/* Deposits */}
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 mb-4">
                <h4 className="font-semibold text-emerald-800 mb-2">Deposits Received</h4>
                <table className="w-full text-sm">
                  <tbody>
                    {(admissionDetails.deposits || []).map((dep: any, idx: number) => (
                      <tr key={idx}>
                        <td className="py-1">{formatDate(dep.paymentDate)}</td>
                        <td className="py-1">{paymentModeLabel(dep.paymentMode)}</td>
                        <td className="py-1 text-right font-medium">₹{Number(dep.amount).toLocaleString()}</td>
                      </tr>
                    ))}
                    <tr className="border-t border-emerald-300 font-semibold">
                      <td colSpan={2} className="py-2">Total Deposits</td>
                      <td className="py-2 text-right">₹{billData.totalDeposits.toLocaleString()}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Balance Summary */}
              <div className={`rounded-lg p-4 mb-4 ${billData.balanceDue > 0 ? 'bg-red-50 border border-red-200' :
                billData.refundDue > 0 ? 'bg-orange-50 border border-orange-200' :
                  'bg-emerald-50 border border-emerald-200'
                }`}>
                <div className="flex justify-between items-center">
                  <span className={`font-semibold text-lg ${billData.balanceDue > 0 ? 'text-red-800' :
                    billData.refundDue > 0 ? 'text-orange-800' :
                      'text-emerald-800'
                    }`}>
                    {billData.balanceDue > 0 ? 'BALANCE DUE' :
                      billData.refundDue > 0 ? 'REFUND DUE' :
                        'FULLY SETTLED'}
                  </span>
                  <span className={`text-2xl font-bold ${billData.balanceDue > 0 ? 'text-red-800' :
                    billData.refundDue > 0 ? 'text-orange-800' :
                      'text-emerald-800'
                    }`}>
                    ₹{(billData.balanceDue > 0 ? billData.balanceDue :
                      billData.refundDue > 0 ? billData.refundDue : 0).toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Footer */}
              <div className="text-center text-sm text-slate-500 border-t border-slate-200 pt-4">
                <p>Generated by: Reception</p>
                <p className="mt-1 text-xs">This is a computer generated bill. For queries, contact billing desk.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Success Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full text-center p-8">
            <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-slate-800 mb-2">Bill Generated!</h3>
            <p className="text-slate-500 mb-2">Final bill has been generated successfully.</p>
            {generatedBill && (
              <div className="bg-slate-50 rounded-xl p-3 mb-4 text-sm">
                <p className="text-slate-600">Bill ID: <span className="font-mono font-semibold">{generatedBill.id}</span></p>
                <p className="text-slate-600 mt-1">Gross Total: <span className="font-semibold">₹{Number(generatedBill.grossTotal).toLocaleString()}</span></p>
                {Number(generatedBill.balanceDue) > 0 && (
                  <p className="text-red-600 mt-1">Balance Due: <span className="font-semibold">₹{Number(generatedBill.balanceDue).toLocaleString()}</span></p>
                )}
                {Number(generatedBill.refundAmount) > 0 && (
                  <p className="text-orange-600 mt-1">Refund Due: <span className="font-semibold">₹{Number(generatedBill.refundAmount).toLocaleString()}</span></p>
                )}
              </div>
            )}
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => navigate('/billing')}>Go to Billing</Button>
              <Button className="flex-1" onClick={() => { setShowSuccessModal(false); setSelectedAdmission(null); setAdmissionDetails(null) }}>New Bill</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default GenerateBill
