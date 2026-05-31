import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Badge, Input, Select } from '../../components/ui'
import { doctorAPI, ipdAPI, roomAPI, roomTypeAPI, reportAPI } from '../../api/endpoints'
import ConfirmModal from '../../components/modal/ConfirmModal'
import SuccessModal from '../../components/modal/SuccessModal'
import { useAppSelector } from '../../hooks/useRedux'

const ROOM_TYPE_COLORS: Record<string, string> = {
  GENERAL_WARD: 'bg-slate-100 text-slate-700',
  NON_AC: 'bg-blue-100 text-blue-700',
  AC: 'bg-emerald-100 text-emerald-700',
  PRIVATE: 'bg-amber-100 text-amber-700',
  ICU: 'bg-red-100 text-red-700',
}

interface Admission {
  id: string
  admitId: string
  status: string
  admissionDate: string
  expectedDischarge: string | null
  actualDischarge: string | null
  diagnosis: string
  totalDeposits: number
  patient: { id: string; name: string; age: number; gender: string; phone: string; aadhar: string }
  doctor: { id: string; name: string }
  room: { id: string; roomNumber: string; roomType: { id: string; type: string; rentPerDay: number } }
  bed: { id: string; bedNumber: string }
  deposits: { id: string; amount: number; paymentMode: string; notes?: string; createdAt: string }[]
}

// ── Edit form shape ───────────────────────────────────────
interface EditForm {
  doctorId: string
  roomId: string
  bedId: string
  diagnosis: string
  expectedDischarge: string
  admissionDate: string
  status: string
  actualDischarge: string
}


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

const IPDPatientList = () => {
  const navigate = useNavigate()
  const { user } = useAppSelector((state) => state.auth)
  const isSuperAdmin = user?.role === 'SUPER_ADMIN'
  const [admissions, setAdmissions] = useState<Admission[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [pdfLoading, setPdfLoading] = useState(false)
  const [selectedAdmission, setSelectedAdmission] = useState<Admission | null>(null)
  const [showDepositModal, setShowDepositModal] = useState(false)
  const [depositAmount, setDepositAmount] = useState('')
  const [depositPaymentMode, setDepositPaymentMode] = useState('CASH')
  const [depositDate, setDepositDate] = useState(new Date().toISOString().split('T')[0])
  const [isAddingDeposit, setIsAddingDeposit] = useState(false)
  const [lastDepositId, setLastDepositId] = useState<string | null>(null)
  const [showPrintModal, setShowPrintModal] = useState(false)
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 20, totalPages: 1 })


  const [editingAdmission, setEditingAdmission] = useState<Admission | null>(null)
  const [editForm, setEditForm] = useState<EditForm>({
    doctorId: '',
    roomId: '',
    bedId: '',
    diagnosis: '',
    expectedDischarge: '',
    admissionDate: '',
    status: '',
    actualDischarge: '',
  })
  const [editLoading, setEditLoading] = useState(false)
  const [editError, setEditError] = useState('')

  const [doctors, setDoctors] = useState<{ id: string; name: string; specialization: string }[]>([])
  const [rooms, setRooms] = useState<Room[]>([])
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([])
  const [editRoomTypeId, setEditRoomTypeId] = useState('')

  // Deposit edit/delete state
  const [editingDeposit, setEditingDeposit] = useState<{ id: string; amount: string; paymentMode: string; notes: string } | null>(null)
  const [editDepositLoading, setEditDepositLoading] = useState(false)

  const [confirmModal, setConfirmModal] = useState<{ open: boolean; title: string; message: string; onConfirm: () => Promise<void> }>({
    open: false, title: '', message: '', onConfirm: async () => { }
  })
  const [successModal, setSuccessModal] = useState({ open: false, message: '' })

  const showSuccess = (msg: string) => setSuccessModal({ open: true, message: msg })



  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm)
      setPage(1)
    }, 400)
    return () => clearTimeout(timer)
  }, [searchTerm])

  useEffect(() => {
    fetchIPDPatients()
  }, [page, debouncedSearch, statusFilter, fromDate, toDate])

  const fetchIPDPatients = async () => {
    try {
      setLoading(true)
      const params: Record<string, any> = { page, limit: 20 }
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim()
      if (statusFilter) params.status = statusFilter
      if (fromDate) params.from = fromDate
      if (toDate) params.to = toDate
      const res = await ipdAPI.getAdmittedPatients(params)
      const data = res.data.data
      setAdmissions(data?.admissions || data || [])
      if (data?.pagination) setPagination(data.pagination)
    } catch (err) {
      console.error('Failed to load IPD patients:', err)
    } finally {
      setLoading(false)
    }
  }

  // Stats
  const totalAdmitted = admissions.filter(a => a.status !== 'DISCHARGED').length
  const criticalPatients = admissions.filter(a => a.status === 'CRITICAL').length
  const readyDischarge = admissions.filter(a => a.status === 'READY_FOR_DISCHARGE').length
  const totalDeposits = admissions.reduce((sum, a) => sum + (Number(a.totalDeposits) || 0), 0)
  const cashDeposits = admissions.reduce((sum, a) => sum + (a.deposits || []).filter(d => d.paymentMode === 'CASH').reduce((s, d) => s + Number(d.amount), 0), 0)
  const onlineDeposits = admissions.reduce((sum, a) => sum + (a.deposits || []).filter(d => ['UPI', 'CARD', 'CHEQUE', 'ONLINE', 'BANK_TRANSFER'].includes(d.paymentMode)).reduce((s, d) => s + Number(d.amount), 0), 0)

  // Only gender-style client-side filters that API doesn't support
  const filteredAdmissions = admissions

  const getStatusBadge = (status: string) => {
    const config: Record<string, { variant: 'success' | 'warning' | 'danger' | 'info' | 'default'; label: string }> = {
      ADMITTED: { variant: 'info', label: 'Admitted' },
      CRITICAL: { variant: 'danger', label: 'Critical' },
      READY_FOR_DISCHARGE: { variant: 'warning', label: 'Ready for Discharge' },
      DISCHARGED: { variant: 'success', label: 'Discharged' },
    }
    const c = config[status] || { variant: 'default', label: status }
    return <Badge variant={c.variant}>{c.label}</Badge>
  }

  const getDaysAdmitted = (admissionDate: string, status?: string, actualDischarge?: string) => {
    const endDate = status === 'DISCHARGED' && actualDischarge ? new Date(actualDischarge).getTime() : Date.now()
    const diff = Math.max(1, Math.ceil((endDate - new Date(admissionDate).getTime()) / (1000 * 60 * 60 * 24)) + 1)
    return diff
  }

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
  }

  const handleAddDeposit = async () => {
    if (!selectedAdmission || !depositAmount) return
    setIsAddingDeposit(true)
    try {
      const res = await ipdAPI.addDeposit(selectedAdmission.id, {
        amount: Number(depositAmount),
        paymentMode: depositPaymentMode,
        paymentDate: depositDate || undefined,
      })
      const depositId = res.data.data?.id
      setLastDepositId(depositId)
      setShowDepositModal(false)
      setDepositAmount('')
      setDepositPaymentMode('CASH')
      setDepositDate(new Date().toISOString().split('T')[0])
      setSelectedAdmission(null)
      setShowPrintModal(true)
      fetchIPDPatients()
    } catch (err: any) {
      console.error('Failed to add deposit:', err)
      alert(err?.response?.data?.message || 'Failed to add deposit')
    } finally {
      setIsAddingDeposit(false)
    }
  }

  const handlePrintSlip = () => {
    if (lastDepositId) {
      navigate(`/ipd/deposit/${lastDepositId}/slip`)
    }
  }

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [doctorsRes, roomsRes, roomTypesRes] = await Promise.all([
          doctorAPI.getAll(),
          roomAPI.getAll(),
          roomTypeAPI.getAll(),
        ])
        setDoctors((doctorsRes.data.data?.doctors || doctorsRes.data.data || []).map((d: any) => ({ id: d.id, name: d.name, specialization: d.specialization || '' })))
        setRooms(roomsRes.data.data?.rooms || roomsRes.data.data || [])
        setRoomTypes(roomTypesRes.data.data || [])
      } catch (err) {
        console.error('Failed to load data:', err)
      }
    }
    fetchData()
  }, [])


  const openEdit = (admission: Admission) => {
    setEditingAdmission(admission)
    setEditError('')
    setEditRoomTypeId(admission.room?.roomType?.id || rooms.find(r => r.id === admission.room.id)?.roomTypeId || '')
    setEditForm({
      doctorId: admission.doctor.id || '',
      roomId: admission.room.id || '',
      bedId: admission.bed.id || '',
      diagnosis: admission.diagnosis || '',
      expectedDischarge: admission.expectedDischarge || '',
      admissionDate: admission.admissionDate || '',
      status: admission.status || '',
      actualDischarge: admission.actualDischarge || '',
    })
  }

  const handleEditSave = async () => {
    if (!editingAdmission) return
    setEditLoading(true)
    setEditError('')
    try {
      const payload = editingAdmission.status === 'DISCHARGED'
        ? {
            admissionDate: editForm.admissionDate || undefined,
            actualDischarge: editForm.actualDischarge || undefined,
          }
        : {
            doctorId: editForm.doctorId || undefined,
            roomId: editForm.roomId || undefined,
            bedId: editForm.bedId || undefined,
            diagnosis: editForm.diagnosis || undefined,
            expectedDischarge: editForm.expectedDischarge || undefined,
            admissionDate: editForm.admissionDate || undefined,
            status: editForm.status || undefined,
            actualDischarge: editForm.actualDischarge || undefined,
          }
      await ipdAPI.update(editingAdmission.id, payload)
      setEditingAdmission(null)
      showSuccess('Admission updated successfully!')
      fetchIPDPatients()
    } catch (err: any) {
      setEditError(err?.response?.data?.message || 'Failed to update IPD admission')
    } finally {
      setEditLoading(false)
    }
  }

  const handleEditDepositSave = async () => {
    if (!editingDeposit) return
    setEditDepositLoading(true)
    try {
      await ipdAPI.updateDeposit(editingDeposit.id, {
        amount: Number(editingDeposit.amount),
        paymentMode: editingDeposit.paymentMode,
        notes: editingDeposit.notes || undefined,
      })
      setEditingDeposit(null)
      showSuccess('Deposit updated successfully!')
      setSelectedAdmission(null)
      fetchIPDPatients()
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to update deposit')
    } finally {
      setEditDepositLoading(false)
    }
  }

  const handleDeleteDeposit = (dep: { id: string; amount: number }) => {
    setConfirmModal({
      open: true,
      title: 'Delete Deposit',
      message: `Are you sure you want to delete this deposit of ₹${Number(dep.amount).toLocaleString()}? This action cannot be undone.`,
      onConfirm: async () => {
        await ipdAPI.deleteDeposit(dep.id)
        setConfirmModal(prev => ({ ...prev, open: false }))
        showSuccess('Deposit deleted successfully!')
        setSelectedAdmission(null)
        fetchIPDPatients()
      }
    })
  }

  const handleDelete = (IPD: Admission) => {
    setConfirmModal({
      open: true,
      title: 'Delete IPD',
      message: `Are you sure you want to delete "${IPD.patient.name}" IPD? This action cannot be undone.`,
      onConfirm: async () => {
        await ipdAPI.delete(IPD.id)
        setConfirmModal(prev => ({ ...prev, open: false }))
        showSuccess('IPD deleted successfully!')
        fetchIPDPatients()
      }
    })
  }


  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">IPD - Admitted Patients</h1>
          <p className="text-slate-500 mt-1">Manage inpatient admissions</p>
        </div>
        <Button onClick={() => navigate('/ipd/admit')}>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
          </svg>
          New Admission
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="bg-white rounded-xl p-4 border border-slate-100">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-100 rounded-lg">
              <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-slate-500">Total Admitted</p>
              <p className="text-xl font-bold text-slate-800">{totalAdmitted}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-100">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 rounded-lg">
              <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-slate-500">Critical</p>
              <p className="text-xl font-bold text-red-600">{criticalPatients}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-100">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-100 rounded-lg">
              <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-slate-500">Ready to Discharge</p>
              <p className="text-xl font-bold text-amber-600">{readyDischarge}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-100">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-100 rounded-lg">
              <svg className="w-5 h-5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-slate-500">Total Deposits</p>
              <p className="text-xl font-bold text-emerald-600">₹{totalDeposits.toLocaleString('en-IN')}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-100">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-slate-500">Cash Deposits</p>
              <p className="text-xl font-bold text-green-600">₹{cashDeposits.toLocaleString('en-IN')}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-100">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-100 rounded-lg">
              <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-slate-500">Online Deposits</p>
              <p className="text-xl font-bold text-indigo-600">₹{onlineDeposits.toLocaleString('en-IN')}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl p-4 border border-slate-100">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <svg className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="text"
                  placeholder="Search by name, admit ID, or phone..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
            </div>
            <div className="flex gap-3">
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                placeholder="All Status"
                options={[
                  { value: '', label: 'All Status' },
                  { value: 'ADMITTED', label: 'Admitted' },
                  { value: 'CRITICAL', label: 'Critical' },
                  { value: 'READY_FOR_DISCHARGE', label: 'Ready to Discharge' },
                  { value: 'DISCHARGED', label: 'Discharged' },
                ]}
                className="w-48"
              />
            </div>
          </div>
          <div className="flex flex-col sm:flex-row items-end gap-4">
            <div className="flex gap-3 flex-1">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">From Date</label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => { setFromDate(e.target.value); setPage(1) }}
                  className="px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">To Date</label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => { setToDate(e.target.value); setPage(1) }}
                  className="px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-sm"
                />
              </div>
              {(fromDate || toDate) && (
                <button
                  onClick={() => { setFromDate(''); setToDate(''); setPage(1) }}
                  className="self-end px-3 py-2 text-sm text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Clear
                </button>
              )}
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={pdfLoading}
              onClick={async () => {
                try {
                  setPdfLoading(true)
                  const params: Record<string, any> = {}
                  if (fromDate) params.from = fromDate
                  if (toDate) params.to = toDate
                  if (statusFilter) params.status = statusFilter
                  if (debouncedSearch.trim()) params.search = debouncedSearch.trim()
                  const res = await reportAPI.exportIpdPdf(params)
                  const blob = new Blob([res.data], { type: 'application/pdf' })
                  const url = window.URL.createObjectURL(blob)
                  const a = document.createElement('a')
                  a.href = url
                  a.download = `IPD_Report_${fromDate || 'all'}_${toDate || 'all'}.pdf`
                  a.click()
                  window.URL.revokeObjectURL(url)
                } catch (err: any) {
                  const msg = err?.response?.data?.message || err?.response?.statusText || 'Failed to generate PDF'
                  alert(typeof msg === 'string' ? msg : 'No records found for the given filters')
                } finally {
                  setPdfLoading(false)
                }
              }}
            >
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              {pdfLoading ? 'Generating...' : 'Download PDF'}
            </Button>
          </div>
        </div>
      </div>

      {/* Patient Table */}
      <div className="bg-white rounded-xl border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Patient</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Room/Bed</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Doctor</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Admitted</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Deposits</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Status</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center">
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    </div>
                  </td>
                </tr>
              ) :
                filteredAdmissions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center">
                          <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                          </svg>
                        </div>
                        <p className="text-slate-500">No patients found</p>
                        <Button size="sm" onClick={() => navigate('/ipd/admit')}>
                          New Admission
                        </Button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredAdmissions.map((admission) => {
                    const roomTypeStr = admission.room?.roomType?.type || ''
                    return (
                      <tr key={admission.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-linear-to-br from-purple-500 to-blue-500 flex items-center justify-center text-white font-semibold text-sm">
                              {admission.patient.name.split(' ').map(n => n[0]).join('')}
                            </div>
                            <div>
                              <p className="font-medium text-slate-800">{admission.patient.name}</p>
                              <p className="text-xs text-slate-500">
                                {admission.patient.age}y • {admission.patient.gender === 'MALE' ? 'M' : admission.patient.gender === 'FEMALE' ? 'F' : 'O'} • {admission.admitId.slice(-8)}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div>
                            <p className="font-medium text-slate-800">Room {admission.room?.roomNumber}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-xs text-slate-500">Bed {admission.bed?.bedNumber}</span>
                              <span className={`px-1.5 py-0.5 rounded text-xs ${ROOM_TYPE_COLORS[roomTypeStr] || 'bg-slate-100 text-slate-600'}`}>
                                {roomTypeStr.replace(/_/g, ' ')}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-sm font-medium text-slate-700">{admission.doctor?.name}</p>
                        </td>
                        <td className="px-4 py-3">
                          <div>
                            <p className="text-sm text-slate-700">{formatDate(admission.admissionDate)}</p>
                            <p className="text-xs text-slate-500">{getDaysAdmitted(admission.admissionDate, admission.status, admission.actualDischarge ?? undefined)} days</p>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-emerald-600">₹{Number(admission.totalDeposits || 0).toLocaleString()}</p>
                        </td>
                        <td className="px-4 py-3">
                          {getStatusBadge(admission.status)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              onClick={() => { setSelectedAdmission(admission); setShowDepositModal(false) }}
                              className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors"
                              title="View Details"
                            >
                              <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                              </svg>
                            </button>
                            <button
                              onClick={() => { setSelectedAdmission(admission); setShowDepositModal(true) }}
                              className="p-1.5 hover:bg-emerald-50 rounded-lg transition-colors"
                              title="Add Deposit"
                            >
                              <svg className="w-4 h-4 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                            </button>
                            {admission.status !== 'DISCHARGED' && (
                              <button
                                onClick={() => navigate(`/ipd/discharge/${admission.id}`)}
                                className="p-1.5 hover:bg-amber-50 rounded-lg transition-colors"
                                title="Discharge"
                              >
                                <svg className="w-4 h-4 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                                </svg>
                              </button>
                            )}
                            {isSuperAdmin && (
                              <button
                                onClick={() => openEdit(admission)}
                                className="p-1.5 hover:bg-amber-50 rounded-lg transition-colors"
                                title="Edit IPD Admission"
                              >
                                <svg className="w-4 h-4 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                              </button>
                            )}
                            {isSuperAdmin && (
                              <button
                                onClick={() => handleDelete(admission)}
                                className="p-1.5 hover:bg-red-50 rounded-lg transition-colors"
                                title="Delete"
                              >
                                <svg className="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })
                )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filteredAdmissions.length > 0 && (
          <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Showing <span className="font-medium">{(pagination.page - 1) * pagination.limit + 1}</span>–<span className="font-medium">{Math.min(pagination.page * pagination.limit, pagination.total)}</span> of <span className="font-medium">{pagination.total}</span> patients
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page <= 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <span className="text-sm text-slate-600">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage(p => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Patient Details Modal */}
      {selectedAdmission && !showDepositModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b border-slate-100 sticky top-0 bg-white">
              <h3 className="text-lg font-semibold text-slate-800">Patient Details</h3>
              <button
                onClick={() => setSelectedAdmission(null)}
                className="p-1 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-4 space-y-4">
              {/* Header */}
              <div className="flex items-start gap-4 p-4 bg-linear-to-r from-purple-50 to-blue-50 rounded-xl">
                <div className="w-14 h-14 rounded-full bg-linear-to-br from-purple-500 to-blue-500 flex items-center justify-center text-white font-bold text-lg">
                  {selectedAdmission.patient.name.split(' ').map(n => n[0]).join('')}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h4 className="text-lg font-semibold text-slate-800">{selectedAdmission.patient.name}</h4>
                    {getStatusBadge(selectedAdmission.status)}
                  </div>
                  <p className="text-sm text-slate-500">
                    {selectedAdmission.patient.age} years • {selectedAdmission.patient.gender} • {selectedAdmission.patient.phone}
                  </p>
                  <p className="text-sm font-mono text-purple-600 mt-1">{selectedAdmission.admitId}</p>
                </div>
              </div>

              {/* Room & Doctor Info */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 rounded-xl">
                  <p className="text-xs text-slate-500 mb-1">Room / Bed</p>
                  <p className="font-semibold text-slate-800">Room {selectedAdmission.room?.roomNumber} / Bed {selectedAdmission.bed?.bedNumber}</p>
                  <span className={`inline-block mt-1 px-2 py-0.5 rounded text-xs ${ROOM_TYPE_COLORS[selectedAdmission.room?.roomType?.type] || 'bg-slate-100 text-slate-600'}`}>
                    {(selectedAdmission.room?.roomType?.type || '').replace(/_/g, ' ')}
                  </span>
                </div>
                <div className="p-4 bg-emerald-50 rounded-xl">
                  <p className="text-xs text-emerald-600 mb-1">Attending Doctor</p>
                  <p className="font-semibold text-slate-800">{selectedAdmission.doctor?.name}</p>
                </div>
              </div>

              {/* Dates */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-slate-500 mb-1">Admission Date</p>
                  <p className="font-medium text-slate-800">{formatDate(selectedAdmission.admissionDate)}</p>
                  <p className="text-sm text-slate-500">{getDaysAdmitted(selectedAdmission.admissionDate, selectedAdmission.status, selectedAdmission.actualDischarge ?? undefined)} days admitted</p>
                </div>
                {selectedAdmission.expectedDischarge && (
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Expected Discharge</p>
                    <p className="font-medium text-slate-800">{formatDate(selectedAdmission.expectedDischarge)}</p>
                  </div>
                )}
              </div>

              {/* Diagnosis */}
              <div>
                <p className="text-xs text-slate-500 mb-1">Diagnosis</p>
                <p className="text-sm text-slate-700 bg-slate-50 p-3 rounded-xl">{selectedAdmission.diagnosis}</p>
              </div>

              {/* Financial Summary */}
              <div className="p-4 bg-linear-to-r from-emerald-50 to-teal-50 rounded-xl">
                <h5 className="text-sm font-semibold text-slate-700 mb-3">Financial Summary</h5>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-slate-500">Total Deposits</p>
                    <p className="text-lg font-bold text-emerald-600">₹{Number(selectedAdmission.totalDeposits || 0).toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Room Rent/Day</p>
                    <p className="text-lg font-bold text-slate-800">₹{Number(selectedAdmission.room?.roomType?.rentPerDay || 0).toLocaleString()}</p>
                  </div>
                </div>
              </div>

              {/* Deposit History */}
              {selectedAdmission.deposits && selectedAdmission.deposits.length > 0 && (
                <div>
                  <h5 className="text-sm font-semibold text-slate-700 mb-2">Deposit History</h5>
                  <div className="space-y-2">
                    {selectedAdmission.deposits.map(dep => (
                      <div key={dep.id} className="flex justify-between items-center p-2 bg-slate-50 rounded-lg text-sm group">
                        <div>
                          <span className="text-slate-600">{formatDate(dep.createdAt)} — {dep.paymentMode}</span>
                          {dep.notes && <p className="text-xs text-slate-400 mt-0.5">{dep.notes}</p>}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-emerald-600">₹{Number(dep.amount).toLocaleString()}</span>
                          {isSuperAdmin && (
                            <button
                              onClick={() => setEditingDeposit({
                                id: dep.id,
                                amount: String(dep.amount),
                                paymentMode: dep.paymentMode,
                                notes: dep.notes || '',
                              })}
                              className="p-1 hover:bg-blue-50 rounded transition-colors opacity-0 group-hover:opacity-100"
                              title="Edit Deposit"
                            >
                              <svg className="w-3.5 h-3.5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                            </button>
                          )}
                          {isSuperAdmin && (
                            <button
                              onClick={() => handleDeleteDeposit(dep)}
                              className="p-1 hover:bg-red-50 rounded transition-colors opacity-0 group-hover:opacity-100"
                              title="Delete Deposit"
                            >
                              <svg className="w-3.5 h-3.5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setSelectedAdmission(null)}>
                Close
              </Button>
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => setShowDepositModal(true)}
              >
                Add Deposit
              </Button>
              {selectedAdmission.status !== 'DISCHARGED' && (
                <Button className="flex-1" onClick={() => navigate(`/ipd/discharge/${selectedAdmission.id}`)}>
                  Discharge
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Deposit Modal */}
      {showDepositModal && selectedAdmission && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-slate-100">
              <h3 className="text-lg font-semibold text-slate-800">Add Deposit</h3>
              <button
                onClick={() => { setShowDepositModal(false); setDepositAmount('') }}
                className="p-1 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-4 space-y-4">
              <div className="p-3 bg-slate-50 rounded-xl">
                <p className="text-sm text-slate-500">Patient</p>
                <p className="font-semibold text-slate-800">{selectedAdmission.patient.name}</p>
                <p className="text-xs text-slate-500">{selectedAdmission.admitId}</p>
              </div>

              <div>
                <p className="text-xs text-slate-500 mb-1">Current Deposits</p>
                <p className="font-bold text-emerald-600">₹{Number(selectedAdmission.totalDeposits || 0).toLocaleString()}</p>
              </div>

              <Input
                label="Deposit Amount (₹)"
                type="number"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                placeholder="Enter amount"
                required
              />

              <Input
                label="Date"
                type="date"
                value={depositDate}
                onChange={(e) => setDepositDate(e.target.value)}
                max={new Date().toISOString().split('T')[0]}
              />

              <Select
                label="Payment Mode"
                value={depositPaymentMode}
                onChange={(e) => setDepositPaymentMode(e.target.value)}
                options={[
                  { value: 'CASH', label: 'Cash' },
                  { value: 'CARD', label: 'Card' },
                  { value: 'UPI', label: 'UPI' },
                  { value: 'ONLINE', label: 'Online Transfer' },
                ]}
              />
            </div>

            <div className="p-4 bg-slate-50 flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => { setShowDepositModal(false); setDepositAmount('') }}
              >
                Cancel
              </Button>
              <Button
                className="flex-1"
                onClick={handleAddDeposit}
                disabled={!depositAmount || isAddingDeposit}
                isLoading={isAddingDeposit}
              >
                Add ₹{depositAmount || '0'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Print Slip Modal */}
      {showPrintModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="bg-linear-to-r from-purple-500 to-blue-500 p-6 text-center">
              <div className="w-16 h-16 bg-white rounded-full mx-auto flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-white">Deposit Added!</h3>
              <p className="text-purple-100 mt-1">Deposit recorded successfully</p>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-slate-600 text-center">Would you like to print the deposit receipt slip?</p>
            </div>

            <div className="p-6 pt-0 flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setShowPrintModal(false)
                  setLastDepositId(null)
                }}
              >
                Skip
              </Button>
              <Button
                className="flex-1"
                onClick={handlePrintSlip}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                </svg>
                Print Slip
              </Button>
            </div>
          </div>
        </div>
      )}

      {editingAdmission && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full h-full max-h-[90vh] overflow-y-auto">

            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-semibold text-slate-800">Edit IPD Admission</h3>
                <p className="text-xs text-slate-500">
                  Admit #{editingAdmission.admitId} — {editingAdmission.patient?.name}
                </p>
              </div>
              <button onClick={() => setEditingAdmission(null)}>
                ✕
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-5">

              {/* Dates */}
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Admission Date"
                  type="date"
                  value={editForm.admissionDate?.slice(0, 10)}
                  onChange={(e) =>
                    setEditForm({ ...editForm, admissionDate: e.target.value })
                  }
                />

                <Input
                  label="Expected Discharge"
                  type="date"
                  value={editForm.expectedDischarge?.slice(0, 10)}
                  onChange={(e) =>
                    setEditForm({ ...editForm, expectedDischarge: e.target.value })
                  }
                />
              </div>

              {/* Actual Discharge Date — only for discharged patients */}
              {editForm.status === 'DISCHARGED' && (
                <Input
                  label="Actual Discharge Date"
                  type="date"
                  value={editForm.actualDischarge?.slice(0, 10)}
                  onChange={(e) =>
                    setEditForm({ ...editForm, actualDischarge: e.target.value })
                  }
                  max={new Date().toISOString().slice(0, 10)}
                  min={editForm.admissionDate?.slice(0, 10)}
                />
              )}

              {/* Doctor */}
              <Select
                label="Doctor"
                value={editForm.doctorId}
                onChange={(e) =>
                  setEditForm({ ...editForm, doctorId: e.target.value })
                }
                options={doctors.map(d => ({
                  value: d.id,
                  label: `${d.name}${d.specialization ? ` (${d.specialization})` : ''}`,
                }))}
              />

              {/* Room Type */}
              <Select
                label="Room Type"
                value={editRoomTypeId}
                onChange={(e) => {
                  setEditRoomTypeId(e.target.value)
                  setEditForm({
                    ...editForm,
                    roomId: '',
                    bedId: '',
                  })
                }}
                options={roomTypes.map(t => ({
                  value: t.id,
                  label: `${t.type.replace(/_/g, ' ')} (₹${t.rentPerDay}/day)`,
                }))}
              />

              {/* Room */}
              <Select
                label="Room"
                value={editForm.roomId}
                onChange={(e) =>
                  setEditForm({
                    ...editForm,
                    roomId: e.target.value,
                    bedId: '',
                  })
                }
                options={(
                  editRoomTypeId
                    ? rooms.filter(r => r.roomTypeId === editRoomTypeId)
                    : rooms
                ).map(r => ({
                  value: r.id,
                  label: `Room ${r.roomNumber}`,
                }))}
              />

              {/* Bed */}
              <Select
                label="Bed"
                value={editForm.bedId}
                onChange={(e) =>
                  setEditForm({ ...editForm, bedId: e.target.value })
                }
                options={
                  rooms
                    .find(r => r.id === editForm.roomId)
                    ?.beds.filter(b => b.status === 'AVAILABLE' || b.id === editingAdmission?.bed.id)
                    .map(b => ({
                      value: b.id,
                      label: `Bed ${b.bedNumber}${b.id === editingAdmission?.bed.id ? ' (current)' : ''}`,
                    })) || []
                }
              />

              {/* Diagnosis */}
              <div>
                <label className="text-sm font-medium text-slate-600">
                  Diagnosis
                </label>
                <textarea
                  value={editForm.diagnosis}
                  onChange={(e) =>
                    setEditForm({ ...editForm, diagnosis: e.target.value })
                  }
                  className="w-full mt-1 border rounded-xl p-3 text-sm focus:ring-2 focus:ring-blue-500/20"
                  rows={3}
                />
              </div>

              {/* Status */}
              <Select
                label="Status"
                value={editForm.status}
                onChange={(e) =>
                  setEditForm({ ...editForm, status: e.target.value })
                }
                options={[
                  { value: 'ADMITTED', label: 'Admitted' },
                  { value: 'CRITICAL', label: 'Critical' },
                  { value: 'READY_FOR_DISCHARGE', label: 'Ready for Discharge' },
                  { value: 'DISCHARGED', label: 'Discharged' },
                ]}
              />

              {editError && (
                <p className="text-sm text-red-500">{editError}</p>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 bg-slate-50 flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => setEditingAdmission(null)}
              >
                Cancel
              </Button>
              <Button
                className="flex-1"
                onClick={handleEditSave}
                isLoading={editLoading}
              >
                Save Changes
              </Button>
            </div>
          </div>
        </div>
      )}
      {/* Edit Deposit Modal */}
      {editingDeposit && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-slate-100">
              <h3 className="text-lg font-semibold text-slate-800">Edit Deposit</h3>
              <button
                onClick={() => setEditingDeposit(null)}
                className="p-1 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-4 space-y-4">
              <Input
                label="Amount (₹)"
                type="number"
                value={editingDeposit.amount}
                onChange={(e) => setEditingDeposit({ ...editingDeposit, amount: e.target.value })}
                placeholder="Enter amount"
                required
              />
              <Select
                label="Payment Mode"
                value={editingDeposit.paymentMode}
                onChange={(e) => setEditingDeposit({ ...editingDeposit, paymentMode: e.target.value })}
                options={[
                  { value: 'CASH', label: 'Cash' },
                  { value: 'CARD', label: 'Card' },
                  { value: 'UPI', label: 'UPI' },
                  { value: 'ONLINE', label: 'Online Transfer' },
                ]}
              />
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Notes</label>
                <textarea
                  value={editingDeposit.notes}
                  onChange={(e) => setEditingDeposit({ ...editingDeposit, notes: e.target.value })}
                  rows={2}
                  placeholder="Optional notes..."
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>
            </div>
            <div className="p-4 bg-slate-50 flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setEditingDeposit(null)}>
                Cancel
              </Button>
              <Button
                className="flex-1"
                onClick={handleEditDepositSave}
                disabled={!editingDeposit.amount || editDepositLoading}
                isLoading={editDepositLoading}
              >
                Update Deposit
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Modal */}
      <ConfirmModal
        open={confirmModal.open}
        title={confirmModal.title}
        message={confirmModal.message}
        onConfirm={confirmModal.onConfirm}
        onCancel={() => setConfirmModal(prev => ({ ...prev, open: false }))}
      />

      {/* Success Modal */}
      <SuccessModal
        open={successModal.open}
        title="Success"
        message={successModal.message}
        onClose={() => setSuccessModal({ open: false, message: '' })}
      />
    </div>
  )
}

export default IPDPatientList
