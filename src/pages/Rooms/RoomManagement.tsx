import React, { useState, useEffect } from 'react'
import { Button, Badge, Input, Select } from '../../components/ui'
import { roomAPI, roomTypeAPI } from '../../api/endpoints'
import { useAppSelector } from '../../hooks/useRedux'

// ─── Types ──────────────────────────────────────────────────
interface RoomTypeConfig {
  id: string
  type: string
  rentPerDay: string | number
  facilities: string
  description: string | null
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
  totalBeds: number
  status: string
  roomType: RoomTypeConfig
  beds: Bed[]
  bedStats: { total: number; available: number; occupied: number; cleaning: number }
}

const ROOM_TYPE_LABELS: Record<string, string> = {
  GENERAL_WARD: 'General Ward', NON_AC: 'Non-AC Room', AC: 'AC Room', PRIVATE: 'Private Room', ICU: 'ICU',
}
const ROOM_TYPE_BADGE: Record<string, 'default' | 'info' | 'success' | 'warning' | 'danger'> = {
  GENERAL_WARD: 'default', NON_AC: 'info', AC: 'success', PRIVATE: 'warning', ICU: 'danger',
}

const RoomManagement = () => {
  const { user } = useAppSelector((state) => state.auth)
  const isSuperAdmin = user?.role === 'SUPER_ADMIN'
  const [rooms, setRooms] = useState<Room[]>([])
  const [roomTypes, setRoomTypes] = useState<RoomTypeConfig[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState('')

  // Room modal
  const [showRoomModal, setShowRoomModal] = useState(false)
  const [editingRoom, setEditingRoom] = useState<Room | null>(null)
  const [roomForm, setRoomForm] = useState({ roomNumber: '', roomTypeId: '', totalBeds: '' })
  const [savingRoom, setSavingRoom] = useState(false)

  // Room type modal
  const [showTypeModal, setShowTypeModal] = useState(false)
  const [editingType, setEditingType] = useState<RoomTypeConfig | null>(null)
  const [typeForm, setTypeForm] = useState({ type: '', rentPerDay: '', facilities: '', description: '' })
  const [savingType, setSavingType] = useState(false)

  // Bed expansion
  const [expandedRoomId, setExpandedRoomId] = useState<string | null>(null)
  const [updatingBedId, setUpdatingBedId] = useState<string | null>(null)

  // Confirm delete modal
  const [confirmModal, setConfirmModal] = useState<{ show: boolean; title: string; message: string; onConfirm: () => void }>({
    show: false, title: '', message: '', onConfirm: () => { },
  })
  const [deleting, setDeleting] = useState(false)

  // Success modal
  const [successModal, setSuccessModal] = useState<{ show: boolean; message: string }>({ show: false, message: '' })

  useEffect(() => { fetchAll() }, [])

  const fetchAll = async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const [roomsRes, typesRes] = await Promise.all([roomAPI.getAll(), roomTypeAPI.getAll()])
      setRooms(roomsRes.data.data || [])
      setRoomTypes(typesRes.data.data || [])
    } catch (err) {
      console.error('Failed to load rooms:', err)
    } finally {
      if (!silent) setLoading(false)
    }
  }

  // Stats
  const totalBeds = rooms.reduce((sum, r) => sum + (r.bedStats?.total || r.totalBeds || 0), 0)
  const occupiedBeds = rooms.reduce((sum, r) => sum + (r.bedStats?.occupied || 0), 0)
  const availableBeds = rooms.reduce((sum, r) => sum + (r.bedStats?.available || 0), 0)
  const cleaningBeds = rooms.reduce((sum, r) => sum + (r.bedStats?.cleaning || 0), 0)

  const filteredRooms = rooms.filter(room => {
    const matchesType = !filterType || room.roomTypeId === filterType
    const matchesSearch = room.roomNumber.toLowerCase().includes(searchTerm.toLowerCase())
    return matchesType && matchesSearch
  })

  const showSuccess = (message: string) => {
    setSuccessModal({ show: true, message })
    setTimeout(() => setSuccessModal({ show: false, message: '' }), 2000)
  }
  const getTypeLabel = (type: string) => ROOM_TYPE_LABELS[type] || type
  const getTypeBadge = (type: string) => <Badge variant={ROOM_TYPE_BADGE[type] || 'default'}>{getTypeLabel(type)}</Badge>

  // ─── Bed Status ───────────────────────────────────────────
  const handleMarkAvailable = async (bedId: string) => {
    setUpdatingBedId(bedId)
    try {
      await roomAPI.updateBedStatus(bedId, { status: 'AVAILABLE' })
      await fetchAll(true)
      showSuccess('Bed marked as available')
    } catch (err) {
      console.error('Failed to update bed status:', err)
    } finally {
      setUpdatingBedId(null)
    }
  }

  // ─── Room CRUD ────────────────────────────────────────────
  const openRoomModal = (room?: Room) => {
    if (room) {
      setEditingRoom(room)
      setRoomForm({ roomNumber: room.roomNumber, roomTypeId: room.roomTypeId, totalBeds: String(room.totalBeds) })
    } else {
      setEditingRoom(null)
      setRoomForm({ roomNumber: '', roomTypeId: '', totalBeds: '' })
    }
    setShowRoomModal(true)
  }

  const handleRoomSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingRoom(true)
    try {
      if (editingRoom) {
        await roomAPI.update(editingRoom.id, { roomNumber: roomForm.roomNumber, roomTypeId: roomForm.roomTypeId, totalBeds: Number(roomForm.totalBeds) })
        showSuccess('Room updated successfully!')
      } else {
        await roomAPI.create({ roomNumber: roomForm.roomNumber, roomTypeId: roomForm.roomTypeId, totalBeds: Number(roomForm.totalBeds) })
        showSuccess('Room added successfully!')
      }
      setShowRoomModal(false)
      await fetchAll(true)
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to save room')
    } finally {
      setSavingRoom(false)
    }
  }

  const handleDeleteRoom = (room: Room) => {
    setConfirmModal({
      show: true, title: 'Delete Room',
      message: `Are you sure you want to delete room "${room.roomNumber}"? This will also delete all beds in this room.`,
      onConfirm: async () => {
        setDeleting(true)
        try {
          await roomAPI.delete(room.id)
          setConfirmModal({ show: false, title: '', message: '', onConfirm: () => { } })
          showSuccess('Room deleted successfully!')
          await fetchAll(true)
        } catch (err: any) {
          alert(err?.response?.data?.message || 'Failed to delete room')
        } finally { setDeleting(false) }
      },
    })
  }

  // ─── Room Type CRUD ───────────────────────────────────────
  const openTypeModal = (rt?: RoomTypeConfig) => {
    if (rt) {
      setEditingType(rt)
      setTypeForm({ type: rt.type, rentPerDay: String(rt.rentPerDay), facilities: rt.facilities, description: rt.description || '' })
    } else {
      setEditingType(null)
      setTypeForm({ type: '', rentPerDay: '', facilities: '', description: '' })
    }
    setShowTypeModal(true)
  }

  const handleTypeSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingType(true)
    try {
      if (editingType) {
        await roomTypeAPI.update(editingType.id, { rentPerDay: Number(typeForm.rentPerDay), facilities: typeForm.facilities, description: typeForm.description || undefined })
        showSuccess('Room type updated successfully!')
      } else {
        await roomTypeAPI.create({ type: typeForm.type, rentPerDay: Number(typeForm.rentPerDay), facilities: typeForm.facilities, description: typeForm.description || undefined })
        showSuccess('Room type added successfully!')
      }
      setShowTypeModal(false)
      await fetchAll(true)
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to save room type')
    } finally { setSavingType(false) }
  }

  const handleDeleteType = (rt: RoomTypeConfig) => {
    setConfirmModal({
      show: true, title: 'Delete Room Type',
      message: `Are you sure you want to delete "${getTypeLabel(rt.type)}"? This won't work if rooms are using this type.`,
      onConfirm: async () => {
        setDeleting(true)
        try {
          await roomTypeAPI.delete(rt.id)
          setConfirmModal({ show: false, title: '', message: '', onConfirm: () => { } })
          showSuccess('Room type deleted successfully!')
          await fetchAll(true)
        } catch (err: any) {
          alert(err?.response?.data?.message || 'Failed to delete room type')
        } finally { setDeleting(false) }
      },
    })
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
    </div>
  )

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Room Management</h1>
          <p className="text-slate-500 mt-1">Manage hospital rooms, beds, and room types</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => openTypeModal()}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>
            Add Room Type
          </Button>
          <Button onClick={() => openRoomModal()}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>
            Add Room
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-4 border border-slate-100">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-slate-500">Total Beds</p>
              <p className="text-xl font-bold text-slate-800">{totalBeds}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-100">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 rounded-lg">
              <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-slate-500">Occupied</p>
              <p className="text-xl font-bold text-red-600">{occupiedBeds}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-100">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-100 rounded-lg">
              <svg className="w-5 h-5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-slate-500">Available</p>
              <p className="text-xl font-bold text-emerald-600">{availableBeds}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-100">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-100 rounded-lg">
              <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-slate-500">Cleaning</p>
              <p className="text-xl font-bold text-amber-600">{cleaningBeds}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Room Types Summary + CRUD */}
      <div className="bg-white rounded-xl p-6 border border-slate-100">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-800">Room Types</h2>
          <Button variant="ghost" size="sm" onClick={() => openTypeModal()}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>
            Add Type
          </Button>
        </div>
        {roomTypes.length === 0 ? (
          <p className="text-slate-400 text-center py-8">No room types configured. Add one to get started.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {roomTypes.map(rt => {
              const typeRooms = rooms.filter(r => r.roomTypeId === rt.id)
              const typeTotal = typeRooms.reduce((s, r) => s + (r.bedStats?.total || 0), 0)
              const typeAvail = typeRooms.reduce((s, r) => s + (r.bedStats?.available || 0), 0)
              return (
                <div key={rt.id} className="p-4 bg-slate-50 rounded-xl group relative">
                  <div className="flex items-start justify-between">
                    <div className="min-w-0 flex-1">
                      {getTypeBadge(rt.type)}
                      <p className="text-2xl font-bold text-slate-800 mt-2">{typeAvail}/{typeTotal}</p>
                      <p className="text-xs text-slate-500 mt-1">₹{Number(rt.rentPerDay)}/day</p>
                      {rt.facilities && <p className="text-xs text-slate-400 mt-1 truncate">{rt.facilities}</p>}
                    </div>
                    {isSuperAdmin && (
                      <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => openTypeModal(rt)} className="p-1 hover:bg-white rounded" title="Edit">
                          <svg className="w-3.5 h-3.5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                        </button>
                        <button onClick={() => handleDeleteType(rt)} className="p-1 hover:bg-red-50 rounded" title="Delete">
                          <svg className="w-3.5 h-3.5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl p-4 border border-slate-100">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <svg className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="Search by room number..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
          </div>
          <div className="flex-1">
            <Select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              placeholder="All Types"
              options={[
                { value: '', label: 'All Types' },
                ...roomTypes.map(t => ({ value: t.id, label: getTypeLabel(t.type) }))
              ]}
              className="w-40"
            />
          </div>
        </div>
      </div>

      {/* Rooms Table */}
      <div className="bg-white rounded-xl border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Room #</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Type</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Total Beds</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Status</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Rent/Day</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRooms.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-12 text-center text-slate-400">No rooms found.</td></tr>
              ) : filteredRooms.map((room) => (
                <React.Fragment key={room.id}>
                <tr className="hover:bg-slate-50 transition-colors cursor-pointer" onClick={() => setExpandedRoomId(expandedRoomId === room.id ? null : room.id)}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <svg className={`w-4 h-4 text-slate-400 transition-transform ${expandedRoomId === room.id ? 'rotate-90' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                      <span className="font-semibold text-slate-800">{room.roomNumber}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {getTypeBadge(room.roomType?.type || '')}
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-slate-700">{room.totalBeds}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1 text-sm" title="Available">
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                        {room.bedStats?.available || 0}
                      </span>
                      <span className="flex items-center gap-1 text-sm" title="Occupied">
                        <span className="w-2 h-2 rounded-full bg-red-500"></span>
                        {room.bedStats?.occupied || 0}
                      </span>
                      <span className="flex items-center gap-1 text-sm" title="Cleaning">
                        <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                        {room.bedStats?.cleaning || 0}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-semibold text-slate-800">₹{Number(room.roomType?.rentPerDay || 0)}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      {isSuperAdmin && (
                        <button onClick={(e) => { e.stopPropagation(); openRoomModal(room) }} className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors" title="Edit Room">
                          <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                        </button>
                      )}
                      {isSuperAdmin && (
                        <button onClick={(e) => { e.stopPropagation(); handleDeleteRoom(room) }} className="p-1.5 hover:bg-red-50 rounded-lg transition-colors" title="Delete Room">
                          <svg className="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
                {expandedRoomId === room.id && (
                  <tr>
                    <td colSpan={6} className="px-4 py-3 bg-slate-50/50">
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                        {(room.beds || []).map((bed) => (
                          <div key={bed.id} className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border ${bed.status === 'AVAILABLE' ? 'bg-emerald-50 border-emerald-200' : bed.status === 'OCCUPIED' ? 'bg-red-50 border-red-200' : 'bg-amber-50 border-amber-200'}`}>
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-slate-700">{bed.bedNumber}</p>
                              <p className={`text-xs font-medium ${bed.status === 'AVAILABLE' ? 'text-emerald-600' : bed.status === 'OCCUPIED' ? 'text-red-600' : 'text-amber-600'}`}>
                                {bed.status}
                              </p>
                            </div>
                            {bed.status === 'CLEANING' && (
                              <button
                                onClick={(e) => { e.stopPropagation(); handleMarkAvailable(bed.id) }}
                                disabled={updatingBedId === bed.id}
                                className="shrink-0 px-2 py-1 text-xs font-medium text-emerald-700 bg-emerald-100 hover:bg-emerald-200 disabled:opacity-50 rounded-md transition-colors"
                                title="Mark as Available"
                              >
                                {updatingBedId === bed.id ? (
                                  <span className="animate-spin inline-block w-3 h-3 border-2 border-emerald-600 border-t-transparent rounded-full"></span>
                                ) : '✓ Available'}
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </td>
                  </tr>
                )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ─── Add/Edit Room Modal ─────────────────────────────── */}
      {showRoomModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-slate-100">
              <h3 className="text-lg font-semibold text-slate-800">{editingRoom ? 'Edit Room' : 'Add New Room'}</h3>
              <button onClick={() => setShowRoomModal(false)} className="p-1 hover:bg-slate-100 rounded-lg transition-colors">
                <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <form onSubmit={handleRoomSubmit} className="p-4 space-y-4">
              <Input label="Room Number" value={roomForm.roomNumber} onChange={(e) => setRoomForm(prev => ({ ...prev, roomNumber: e.target.value }))} placeholder="e.g., 101, ICU-1" required />
              <Select label="Room Type" value={roomForm.roomTypeId} onChange={(e) => setRoomForm(prev => ({ ...prev, roomTypeId: e.target.value }))} placeholder="Select room type" options={roomTypes.map(t => ({ value: t.id, label: `${getTypeLabel(t.type)} (₹${Number(t.rentPerDay)}/day)` }))} required />
              <Input label="Total Beds" type="number" value={roomForm.totalBeds} onChange={(e) => setRoomForm(prev => ({ ...prev, totalBeds: e.target.value }))} placeholder="Number of beds" min={1} required />
              <div className="flex gap-3 pt-4">
                <Button type="button" variant="outline" className="flex-1" onClick={() => setShowRoomModal(false)}>Cancel</Button>
                <Button type="submit" className="flex-1" disabled={savingRoom}>
                  {savingRoom ? <span className="flex items-center gap-2"><span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></span>Saving...</span> : editingRoom ? 'Update Room' : 'Add Room'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── Add/Edit Room Type Modal ────────────────────────── */}
      {showTypeModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-slate-100">
              <h3 className="text-lg font-semibold text-slate-800">{editingType ? `Edit ${getTypeLabel(editingType.type)}` : 'Add Room Type'}</h3>
              <button onClick={() => setShowTypeModal(false)} className="p-1 hover:bg-slate-100 rounded-lg transition-colors">
                <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <form onSubmit={handleTypeSubmit} className="p-4 space-y-4">
              {!editingType ? (
                <Select label="Room Type" value={typeForm.type} onChange={(e) => setTypeForm(prev => ({ ...prev, type: e.target.value }))} placeholder="Select type" options={Object.entries(ROOM_TYPE_LABELS).map(([val, label]) => ({ value: val, label }))} required />
              ) : (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Room Type</label>
                  <p className="text-sm text-slate-600 bg-slate-50 p-2.5 rounded-lg">{getTypeLabel(editingType.type)}</p>
                </div>
              )}
              <Input label="Rent Per Day (₹)" type="number" value={typeForm.rentPerDay} onChange={(e) => setTypeForm(prev => ({ ...prev, rentPerDay: e.target.value }))} placeholder="500" min={0} required />
              <Input label="Facilities" value={typeForm.facilities} onChange={(e) => setTypeForm(prev => ({ ...prev, facilities: e.target.value }))} placeholder="e.g., AC, TV, WiFi, Attached Bathroom" required />
              <Input label="Description (optional)" value={typeForm.description} onChange={(e) => setTypeForm(prev => ({ ...prev, description: e.target.value }))} placeholder="Brief description" />
              <div className="flex gap-3 pt-4">
                <Button type="button" variant="outline" className="flex-1" onClick={() => setShowTypeModal(false)}>Cancel</Button>
                <Button type="submit" className="flex-1" disabled={savingType}>
                  {savingType ? <span className="flex items-center gap-2"><span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></span>Saving...</span> : editingType ? 'Update Type' : 'Add Type'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── Confirm Delete Modal ────────────────────────────── */}
      {confirmModal.show && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden">
            <div className="p-6 text-center">
              <div className="mx-auto w-14 h-14 rounded-full bg-red-100 flex items-center justify-center mb-4">
                <svg className="w-7 h-7 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" /></svg>
              </div>
              <h3 className="text-lg font-semibold text-slate-800 mb-2">{confirmModal.title}</h3>
              <p className="text-sm text-slate-500 mb-6">{confirmModal.message}</p>
              <div className="flex gap-3">
                <Button variant="outline" className="flex-1" onClick={() => setConfirmModal({ show: false, title: '', message: '', onConfirm: () => { } })} disabled={deleting}>Cancel</Button>
                <button onClick={confirmModal.onConfirm} disabled={deleting} className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-700 disabled:bg-red-300 text-white rounded-xl font-medium text-sm transition-colors flex items-center justify-center gap-2">
                  {deleting ? <><span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></span>Deleting...</> : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── Success Modal ───────────────────────────────────── */}
      {successModal.show && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden">
            <div className="p-6 text-center">
              <div className="mx-auto w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center mb-4">
                <svg className="w-7 h-7 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
              </div>
              <h3 className="text-lg font-semibold text-slate-800 mb-1">Success!</h3>
              <p className="text-sm text-slate-500">{successModal.message}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default RoomManagement
