import { useState, useEffect, useCallback } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Input, Select, Textarea, Button } from '../../components/ui'
import { doctorAPI, roomAPI, roomTypeAPI, ipdAPI, patientAPI } from '../../api/endpoints'

interface RoomType {
  id: string
  type: string
  rentPerDay: number
  facilities: string
}

interface Bed {
  id: string
  bedNumber: string
  status: string
}

interface Room {
  id: string
  roomNumber: string
  roomTypeId: string
  roomType: RoomType
  beds: Bed[]
}

interface Doctor {
  id: string
  name: string
  specialization: string
}

const todayStr = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const IPDAdmitPatient = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const patientFromState = location.state?.patient as { id: string; name: string; age: number; gender: string; phone: string; aadhar: string; address: string } | undefined

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showSuccessModal, setShowSuccessModal] = useState(false)
  const [lastAdmission, setLastAdmission] = useState<any>(null)
  const [doctors, setDoctors] = useState<Doctor[]>([])
  const [rooms, setRooms] = useState<Room[]>([])
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([])
  const [existingPatient, setExistingPatient] = useState<{ id: string; name: string; phone: string } | null>(null)
  const [searchingAadhar, setSearchingAadhar] = useState(false)

  // Form state
  const [patientName, setPatientName] = useState('')
  const [age, setAge] = useState('')
  const [gender, setGender] = useState('')
  const [phone, setPhone] = useState('')
  const [aadhar, setAadhar] = useState('')
  const [address, setAddress] = useState('')
  const [admissionDate, setAdmissionDate] = useState(todayStr())
  const [expectedDischarge, setExpectedDischarge] = useState('')
  const [roomTypeId, setRoomTypeId] = useState('')
  const [roomId, setRoomId] = useState('')
  const [bedId, setBedId] = useState('')
  const [doctorId, setDoctorId] = useState('')
  const [diagnosis, setDiagnosis] = useState('')
  const [initialDeposit, setInitialDeposit] = useState('')
  const [paymentMode, setPaymentMode] = useState('CASH')

  const [errors, setErrors] = useState<Record<string, string>>({})

  // Derived data
  const filteredRooms = roomTypeId ? rooms.filter(r => r.roomTypeId === roomTypeId) : []
  const selectedRoom = rooms.find(r => r.id === roomId)
  const availableBeds = selectedRoom?.beds.filter(b => b.status === 'AVAILABLE') || []
  const selectedRoomType = roomTypes.find(rt => rt.id === roomTypeId)
  const selectedDoctor = doctors.find(d => d.id === doctorId)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [doctorsRes, roomsRes, roomTypesRes] = await Promise.all([
          doctorAPI.getAll(),
          roomAPI.getAll(),
          roomTypeAPI.getAll(),
        ])
        setDoctors((doctorsRes.data.data || []).map((d: any) => ({ id: d.id, name: d.name, specialization: d.specialization })))
        setRooms(roomsRes.data.data?.rooms || roomsRes.data.data || [])
        setRoomTypes(roomTypesRes.data.data || [])
      } catch (err) {
        console.error('Failed to load data:', err)
      }
    }
    fetchData()
  }, [])

  // Pre-fill from patient passed via navigation state
  useEffect(() => {
    if (patientFromState) {
      setExistingPatient({ id: patientFromState.id, name: patientFromState.name, phone: patientFromState.phone })
      setPatientName(patientFromState.name || '')
      setAge(patientFromState.age?.toString() || '')
      setGender(patientFromState.gender || '')
      setPhone(patientFromState.phone || '')
      setAadhar(patientFromState.aadhar || '')
      setAddress(patientFromState.address || '')
    }
  }, [patientFromState])

  // phone lookup
  const lookupPatientByPhone = useCallback(async (phone: string) => {
    // Validate 10 digit phone number
    if (!/^\d{10}$/.test(phone)) {
      setExistingPatient(null)
      return
    }

    setSearchingAadhar(true) // you can rename this later if you want

    try {
      const res = await patientAPI.getAll({ search: phone })

      const patients = res.data.data?.patients || res.data.data || []

      const found = patients.find((p: any) => p.phone === phone)

      if (found) {
        setExistingPatient(found)
        setPatientName(found.name || '')
        setAge(found.age?.toString() || '')
        setGender(found.gender || '')
        setPhone(found.phone || '')
        setAddress(found.address || '')
      } else {
        setExistingPatient(null)
      }
    } catch {
      setExistingPatient(null)
    } finally {
      setSearchingAadhar(false)
    }
  }, [])

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 10)
    setPhone(val)
    if (errors.phone) setErrors(prev => ({ ...prev, phone: '' }))
    if (val.length === 10 && !patientFromState) lookupPatientByPhone(val)
  }

  const clearError = (field: string) => {
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }))
  }

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!patientName.trim()) newErrors.patientName = 'Patient name is required'
    if (!age || Number(age) <= 0) newErrors.age = 'Valid age is required'
    if (!gender) newErrors.gender = 'Gender is required'
    if (!phone || !/^[6-9]\d{9}$/.test(phone)) newErrors.phone = 'Valid phone number required'
    // if (!aadhar || !/^\d{12}$/.test(aadhar)) newErrors.aadhar = 'Valid 12-digit Aadhar required'
    if (!roomTypeId) newErrors.roomTypeId = 'Select room type'
    if (!roomId) newErrors.roomId = 'Select room'
    if (!bedId) newErrors.bedId = 'Select bed'
    if (!doctorId) newErrors.doctorId = 'Select doctor'
    if (!diagnosis.trim()) newErrors.diagnosis = 'Diagnosis is required'
    if (!initialDeposit || Number(initialDeposit) < 0) newErrors.initialDeposit = 'Initial deposit required'

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validateForm()) return

    setIsSubmitting(true)
    try {
      // Step 1: Get or create patient
      let patientId = existingPatient?.id || ''

      if (!patientId) {
        try {
          const patientRes = await patientAPI.create({
            name: patientName.trim(),
            age: Number(age),
            gender,
            phone,
            aadhar,
            address: address.trim(),
          })
          patientId = patientRes.data.data.id
        } catch (patientErr: any) {
          if (patientErr?.response?.status === 409) {
            const listRes = await patientAPI.getAll({ search: phone })
            const found = (listRes.data.data?.patients || listRes.data.data || []).find(
              (p: any) => p.phone === phone
            )
            if (!found) throw new Error('Patient exists but could not be found')
            patientId = found.id
          } else {
            throw patientErr
          }
        }
      }

      // Step 2: Admit patient
      const admitRes = await ipdAPI.admitPatient({
        patientId,
        doctorId,
        roomId,
        bedId,
        diagnosis: diagnosis.trim(),
        admissionDate,
        expectedDischarge: expectedDischarge || undefined,
        initialDeposit: Number(initialDeposit),
        paymentMode,
      })

      const data = admitRes.data.data
      setLastAdmission({
        admitId: data.admitId,
        admissionId: data.id,
        patientName: data.patient?.name || patientName,
        roomNumber: data.room?.roomNumber || selectedRoom?.roomNumber || '',
        bedNumber: data.bed?.bedNumber || availableBeds.find(b => b.id === bedId)?.bedNumber || '',
        doctorName: data.doctor?.name || selectedDoctor?.name || '',
        deposit: Number(initialDeposit),
        depositId: data.deposits && data.deposits.length > 0 ? data.deposits[0].id : null,
      })
      setShowSuccessModal(true)
    } catch (err: any) {
      console.error('Failed to admit patient:', err)
      alert(err?.response?.data?.message || 'Failed to admit patient')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleNewAdmission = () => {
    setShowSuccessModal(false)
    setLastAdmission(null)
    setExistingPatient(null)
    setPatientName(''); setAge(''); setGender(''); setPhone(''); setAadhar(''); setAddress('')
    setAdmissionDate(todayStr()); setExpectedDischarge('')
    setRoomTypeId(''); setRoomId(''); setBedId('')
    setDoctorId(''); setDiagnosis('')
    setInitialDeposit(''); setPaymentMode('CASH')
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Admit Patient (IPD)</h1>
          <p className="text-slate-500 mt-1">Register new inpatient admission</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => navigate('/ipd')}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
            </svg>
            View All IPD
          </Button>
        </div>
      </div>

      {/* From Patient List / OPD Notice */}
      {patientFromState && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-start gap-3">
          <svg className="w-5 h-5 text-emerald-500 mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div>
            <p className="text-sm font-medium text-emerald-800">Patient data pre-filled from records</p>
            <p className="text-sm text-emerald-600">{patientFromState.name} — {patientFromState.phone}</p>
          </div>
        </div>
      )}

      {/* Aadhaar lookup banner */}
      {searchingAadhar && (
        <div className="p-3 bg-blue-50 rounded-xl text-sm text-blue-600 flex items-center gap-2">
          <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          Searching for existing patient...
        </div>
      )}
      {existingPatient && !patientFromState && !searchingAadhar && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-sm text-emerald-700 flex items-center gap-2">
          <svg className="w-5 h-5 text-emerald-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Existing patient found: <strong>{existingPatient.name}</strong> ({existingPatient.phone}). Details auto-filled.</span>
        </div>
      )}

      {/* Admission Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        {/* Patient Information */}
        <div className="p-6 border-b border-slate-100">
          <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-bold">1</span>
            Patient Information
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Input
              label="Patient Name"
              name="patientName"
              value={patientName}
              onChange={(e) => { setPatientName(e.target.value); clearError('patientName') }}
              placeholder="Enter full name"
              required
              error={errors.patientName}
              disabled={!!existingPatient}
            />
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Age"
                name="age"
                type="number"
                value={age}
                onChange={(e) => { setAge(e.target.value); clearError('age') }}
                placeholder="Years"
                required
                error={errors.age}
                disabled={!!existingPatient}
              />
              <Select
                label="Gender"
                name="gender"
                value={gender}
                onChange={(e) => { setGender(e.target.value); clearError('gender') }}
                placeholder="Select"
                required
                error={errors.gender}
                disabled={!!existingPatient}
                options={[
                  { value: 'MALE', label: 'Male' },
                  { value: 'FEMALE', label: 'Female' },
                  { value: 'OTHER', label: 'Other' },
                ]}
              />
            </div>
            <Input
              label="Phone Number"
              name="phone"
              type="tel"
              value={phone}
              onChange={(e) => handlePhoneChange(e)}
              placeholder="10-digit number"
              maxLength={10}
              required
              error={errors.phone}
              disabled={!!existingPatient}
            />
            <Input
              label="Aadhar Number"
              name="aadhar"
              value={aadhar}
              onChange={(e) => { setAadhar(e.target.value); clearError('aadhar') }}
              placeholder="12-digit Aadhar"
              maxLength={12}
              // required
              // error={errors.aadhar}
              disabled={!!patientFromState}
            />
            <div className="lg:col-span-2">
              <Textarea
                label="Address"
                name="address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Complete address"
                rows={2}
                disabled={!!existingPatient}
              />
            </div>
          </div>
        </div>

        {/* Room & Bed Assignment */}
        <div className="p-6 border-b border-slate-100">
          <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center text-sm font-bold">2</span>
            Room & Bed Assignment
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Select
              label="Room Type"
              name="roomTypeId"
              value={roomTypeId}
              onChange={(e) => { setRoomTypeId(e.target.value); setRoomId(''); setBedId(''); clearError('roomTypeId') }}
              placeholder="Select type"
              required
              error={errors.roomTypeId}
              options={roomTypes.map(t => ({
                value: t.id,
                label: `${t.type.replace(/_/g, ' ')} (₹${Number(t.rentPerDay)}/day)`,
              }))}
            />
            <Select
              label="Room Number"
              name="roomId"
              value={roomId}
              onChange={(e) => { setRoomId(e.target.value); setBedId(''); clearError('roomId') }}
              placeholder={roomTypeId ? "Select room" : "Select type first"}
              required
              error={errors.roomId}
              disabled={!roomTypeId}
              options={filteredRooms.map(r => ({
                value: r.id,
                label: `Room ${r.roomNumber}`,
              }))}
            />
            <Select
              label="Bed Number"
              name="bedId"
              value={bedId}
              onChange={(e) => { setBedId(e.target.value); clearError('bedId') }}
              placeholder={roomId ? "Select bed" : "Select room first"}
              required
              error={errors.bedId}
              disabled={!roomId}
              options={availableBeds.map(b => ({
                value: b.id,
                label: `Bed ${b.bedNumber}`,
              }))}
            />
            <div>
              <Input
                label="Rent per Day"
                value={selectedRoomType ? `₹${Number(selectedRoomType.rentPerDay)}` : ''}
                disabled
                className="bg-slate-50 font-semibold"
              />
            </div>
          </div>

          {/* Available Beds Visual */}
          {roomId && selectedRoom && (
            <div className="mt-4 p-4 bg-slate-50 rounded-xl">
              <p className="text-sm font-medium text-slate-700 mb-3">Bed Availability in Room {selectedRoom.roomNumber}</p>
              <div className="flex flex-wrap gap-2">
                {selectedRoom.beds.map(bed => (
                  <div
                    key={bed.id}
                    className={`px-4 py-2 rounded-lg text-sm font-medium ${bed.status === 'AVAILABLE'
                        ? 'bg-emerald-100 text-emerald-700'
                        : bed.status === 'OCCUPIED'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}
                  >
                    Bed {bed.bedNumber} - {bed.status}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Doctor & Diagnosis */}
        <div className="p-6 border-b border-slate-100">
          <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center text-sm font-bold">3</span>
            Doctor & Diagnosis
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Input
              label="Admission Date"
              name="admissionDate"
              type="date"
              value={admissionDate}
              onChange={(e) => setAdmissionDate(e.target.value)}
              required
            />
            <Input
              label="Expected Discharge"
              name="expectedDischarge"
              type="date"
              value={expectedDischarge}
              onChange={(e) => setExpectedDischarge(e.target.value)}
            />
            <Select
              label="Visiting Doctor"
              name="doctorId"
              value={doctorId}
              onChange={(e) => { setDoctorId(e.target.value); clearError('doctorId') }}
              placeholder="Select doctor"
              required
              error={errors.doctorId}
              options={doctors.map(d => ({
                value: d.id,
                label: `${d.name} (${d.specialization})`,
              }))}
            />
            {selectedDoctor && (
              <div className="p-3 bg-emerald-50 rounded-xl flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold">
                  {selectedDoctor.name.split(' ')[1]?.[0] || 'D'}
                </div>
                <div>
                  <p className="font-medium text-slate-800">{selectedDoctor.name}</p>
                  <p className="text-sm text-slate-500">{selectedDoctor.specialization}</p>
                </div>
              </div>
            )}
            <div className="lg:col-span-3">
              <Textarea
                label="Diagnosis / Reason for Admission"
                name="diagnosis"
                value={diagnosis}
                onChange={(e) => { setDiagnosis(e.target.value); clearError('diagnosis') }}
                placeholder="Detailed diagnosis or reason for admission"
                rows={3}
                required
                error={errors.diagnosis}
              />
            </div>
          </div>
        </div>

        {/* Payment Section */}
        <div className="p-6 border-b border-slate-100">
          <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center text-sm font-bold">4</span>
            Initial Payment
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Input
              label="Initial Deposit (₹)"
              name="initialDeposit"
              type="number"
              value={initialDeposit}
              onChange={(e) => { setInitialDeposit(e.target.value); clearError('initialDeposit') }}
              placeholder="Enter amount"
              required
              error={errors.initialDeposit}
            />
            <Select
              label="Payment Mode"
              name="paymentMode"
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value)}
              options={[
                { value: 'CASH', label: 'Cash' },
                { value: 'CARD', label: 'Card' },
                { value: 'UPI', label: 'UPI' },
                { value: 'ONLINE', label: 'Online Transfer' },
              ]}
            />
            <div className="lg:col-span-2">
              <div className="p-4 bg-linear-to-r from-purple-50 to-blue-50 rounded-xl">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-600">Room Rent</p>
                    <p className="text-lg font-bold text-slate-800">₹{selectedRoomType ? Number(selectedRoomType.rentPerDay) : 0}/day</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-slate-600">Initial Deposit</p>
                    <p className="text-2xl font-bold text-purple-600">
                      ₹{initialDeposit || 0}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Form Actions */}
        <div className="p-6 bg-slate-50 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-slate-500">
            <svg className="w-4 h-4 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            All required fields are marked with <span className="text-red-500">*</span>
          </p>
          <div className="flex items-center gap-3">
            <Button type="button" variant="outline" onClick={() => navigate('/ipd')}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSubmitting}>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              </svg>
              Admit Patient
            </Button>
          </div>
        </div>
      </form>

      {/* Success Modal */}
      {showSuccessModal && lastAdmission && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="bg-linear-to-r from-purple-500 to-blue-500 p-6 text-center">
              <div className="w-16 h-16 bg-white rounded-full mx-auto flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-white">Patient Admitted!</h3>
              <p className="text-purple-100 mt-1">Admission completed successfully</p>
            </div>

            <div className="p-6 space-y-3">
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Admit ID</span>
                <span className="font-bold text-purple-600">{lastAdmission.admitId}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Patient</span>
                <span className="font-medium text-slate-800">{lastAdmission.patientName}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Room / Bed</span>
                <span className="font-medium text-slate-800">
                  {lastAdmission.roomNumber} / Bed {lastAdmission.bedNumber}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Doctor</span>
                <span className="font-medium text-slate-800">{lastAdmission.doctorName}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-slate-500">Deposit Paid</span>
                <span className="font-bold text-emerald-600">₹{lastAdmission.deposit}</span>
              </div>
            </div>

            <div className="p-6 pt-0 flex flex-col sm:flex-row gap-3">
              {lastAdmission.depositId && (
                <Button 
                  variant="outline"
                  className="flex-1"
                  onClick={() => navigate(`/ipd/deposit/${lastAdmission.depositId}/slip`)}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                  </svg>
                  Print Slip
                </Button>
              )}
              <Button variant="outline" className="flex-1" onClick={handleNewAdmission}>
                New Admission
              </Button>
              <Button className="flex-1" onClick={() => navigate('/ipd')}>
                View All IPD
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default IPDAdmitPatient
