import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  StatCard,
  QuickAction,
  ActivityItem,
  RoomStatus,
  UpcomingAppointment
} from '../../components/dashboard'
import DischargePatient from '../../components/dashboard/DischargePatient'
import { dashboardAPI } from '../../api/endpoints'

interface DashboardStats {
  todayOPD: { count: number; change: number }
  admittedPatients: number
  availableBeds: string
  todayRevenue: number
  totalServices: number
  totalExpense: number
}

interface RoomData {
  type: string
  total: number
  occupied: number
  available: number
  cleaning: number
}

interface RevenueDay {
  day: string
  opd: number
  ipd: number
}

interface Activity {
  title: string
  description: string
  time: string
  type: 'opd' | 'ipd' | 'payment' | 'discharge'
}

interface Appointment {
  patient: string
  doctor: string
  time: string
  type: string
  token?: number
}

interface DischargePatientData {
  name: string
  room: string
  status: string
  admitId?: string
}

// Main Dashboard Page
const DashboardPage = () => {
  const navigate = useNavigate()
  const [selectedPeriod, setSelectedPeriod] = useState<'today' | 'week' | 'month'>('today')
  const [loading, setLoading] = useState(true)
  const [dashStats, setDashStats] = useState<DashboardStats | null>(null)
  const [roomData, setRoomData] = useState<RoomData[]>([])
  const [revenueData, setRevenueData] = useState<RevenueDay[]>([])
  const [activities, setActivities] = useState<Activity[]>([])
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [dischargePatients, setDischargePatients] = useState<DischargePatientData[]>([])

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true)
        const [statsRes, activitiesRes, appointmentsRes] = await Promise.all([
          dashboardAPI.getStats(selectedPeriod),
          dashboardAPI.getRecentActivities(),
          dashboardAPI.getUpcomingAppointments(),
        ])
        const statsData = statsRes.data.data
        setDashStats(statsData.stats)
        setRoomData(statsData.roomData || [])
        setRevenueData(statsData.revenueData || [])
        setDischargePatients(statsData.dischargePatients || [])
        setActivities(activitiesRes.data.data || [])
        setAppointments(appointmentsRes.data.data || [])
      } catch (err) {
        console.error('Failed to load dashboard:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchDashboard()
  }, [selectedPeriod])

  const formatTime = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return 'Just now'
    if (mins < 60) return `${mins} min ago`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs} hour${hrs > 1 ? 's' : ''} ago`
    return `${Math.floor(hrs / 24)} day${Math.floor(hrs / 24) > 1 ? 's' : ''} ago`
  }

  const periodLabel = selectedPeriod === 'today' ? "Today's" : selectedPeriod === 'week' ? "This Week's" : "This Month's"
  const prevLabel = selectedPeriod === 'today' ? 'yesterday' : selectedPeriod === 'week' ? 'last week' : 'last month'

  const stats = [
    {
      title: `${periodLabel} OPD`,
      value: dashStats?.todayOPD.count ?? 0,
      change: `${Number(dashStats?.todayOPD.change ?? 0) >= 0 ? '+' : ''}${dashStats?.todayOPD.change ?? 0}% from ${prevLabel}`,
      changeType: Number(dashStats?.todayOPD.change ?? 0) >= 0 ? 'increase' as const : 'decrease' as const,
      color: 'bg-blue-100',
      icon: (
        <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
      ),
    },
    {
      title: 'Admitted Patients',
      value: dashStats?.admittedPatients ?? 0,
      change: '',
      changeType: 'neutral' as const,
      color: 'bg-purple-100',
      icon: (
        <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
        </svg>
      ),
    },
    {
      title: 'Available Beds',
      value: dashStats?.availableBeds ?? '0/0',
      change: '',
      changeType: 'neutral' as const,
      color: 'bg-emerald-100',
      icon: (
        <svg className="w-6 h-6 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
        </svg>
      ),
    },
    {
      title: `${periodLabel} Revenue`,
      value: `₹${(dashStats?.todayRevenue ?? 0).toLocaleString('en-IN')}`,
      change: '',
      changeType: 'neutral' as const,
      color: 'bg-amber-100',
      icon: (
        <svg className="w-6 h-6 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
    },
    {
      title: 'Total Services',
      value: dashStats?.totalServices ?? 0,
      change: '',
      changeType: 'neutral' as const,
      color: 'bg-cyan-100',
      icon: (
        <svg className="w-6 h-6 text-cyan-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10m-9 4h6m-7 4h8a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      ),
    },
    {
      title: `${periodLabel} Expense`,
      value: `₹${(dashStats?.totalExpense ?? 0).toLocaleString('en-IN')}`,
      change: '',
      changeType: 'neutral' as const,
      color: 'bg-red-100',
      icon: (
        <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
    },
  ]

  const maxRevenue = Math.max(...(revenueData.length ? revenueData.map(d => d.opd + d.ipd) : [1]))

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
          <p className="text-slate-500 mt-1">Here's what's happening today.</p>
        </div>
        <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl">
          {(['today', 'week', 'month'] as const).map((period) => (
            <button
              key={period}
              onClick={() => setSelectedPeriod(period)}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${selectedPeriod === period
                ? 'bg-white text-slate-800 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
                }`}
            >
              {period.charAt(0).toUpperCase() + period.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, index) => (
          <StatCard key={index} {...stat} />
        ))}
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100">
        <h2 className="text-lg font-semibold text-slate-800 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-7 gap-4">
          <QuickAction
            title="New OPD"
            icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>}
            onClick={() => navigate('/opd/register')}
          />
          <QuickAction
            title="Admit Patient"
            icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" /></svg>}
            onClick={() => navigate('/ipd/admit')}
          />
          <QuickAction
            title="Generate Bill"
            icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2zM10 8.5a.5.5 0 11-1 0 .5.5 0 011 0zm5 5a.5.5 0 11-1 0 .5.5 0 011 0z" /></svg>}
            onClick={() => navigate('/billing/generate')}
          />
          <QuickAction
            title="Add Expense"
            icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" /></svg>}
            onClick={() => navigate('/expenses')}
          />
          <QuickAction
            title="Manage Rooms"
            icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>}
            onClick={() => navigate('/rooms')}
          />
          <QuickAction
            title="Reports"
            icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>}
            onClick={() => navigate('/reports')}
          />
          <QuickAction
            title="Patients"
            icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>}
            onClick={() => navigate('/patients')}
          />
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Revenue Chart */}
        <div className="lg:col-span-2 bg-white rounded-xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-slate-800">Revenue Overview</h2>
            <div className="flex items-center gap-4 text-sm">
              <span className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-blue-500"></span>
                OPD
              </span>
              <span className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-cyan-500"></span>
                IPD
              </span>
            </div>
          </div>

          {/* Simple Bar Chart */}
          <div className="flex items-end justify-between gap-2 h-52">
            {revenueData.map((item, index) => (
              <div key={index} className="flex-1 flex flex-col items-center gap-2">
                <div className="w-full flex flex-col gap-1" style={{ height: '180px' }}>
                  <div
                    className="w-full bg-cyan-500 rounded-t-lg transition-all duration-500 hover:bg-cyan-400"
                    style={{ height: `${(item.ipd / maxRevenue) * 100}%` }}
                    title={`IPD: ₹${item.ipd.toLocaleString()}`}
                  />
                  <div
                    className="w-full bg-blue-500 rounded-b-lg transition-all duration-500 hover:bg-blue-400"
                    style={{ height: `${(item.opd / maxRevenue) * 100}%` }}
                    title={`OPD: ₹${item.opd.toLocaleString()}`}
                  />
                </div>
                <span className="text-xs text-slate-500">{item.day}</span>
              </div>
            ))}
          </div>

          {/* Summary */}
          <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-slate-100">
            <div>
              <p className="text-sm text-slate-500">Total Revenue</p>
              <p className="text-xl font-bold text-slate-800">₹{revenueData.reduce((s, d) => s + d.opd + d.ipd, 0).toLocaleString('en-IN')}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500">OPD Revenue</p>
              <p className="text-xl font-bold text-blue-600">₹{revenueData.reduce((s, d) => s + d.opd, 0).toLocaleString('en-IN')}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500">IPD Revenue</p>
              <p className="text-xl font-bold text-cyan-600">₹{revenueData.reduce((s, d) => s + d.ipd, 0).toLocaleString('en-IN')}</p>
            </div>
          </div>
        </div>

        {/* Room Occupancy */}
        <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-slate-800">Room Occupancy</h2>
            <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">View All</button>
          </div>

          {/* Legend */}
          <div className="flex items-center gap-4 mb-4 text-xs text-slate-500">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              Available
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-red-500"></span>
              Occupied
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
              Cleaning
            </span>
          </div>

          <div className="space-y-1">
            {roomData.map((room, index) => (
              <RoomStatus key={index} {...room} />
            ))}
          </div>

          {/* Total Summary */}
          <div className="mt-4 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-600">Total Beds</span>
              <span className="text-sm font-bold text-slate-800">{roomData.reduce((s, r) => s + r.total, 0)}</span>
            </div>
            <div className="flex items-center justify-between mt-1">
              <span className="text-sm font-medium text-slate-600">Overall Occupancy</span>
              <span className="text-sm font-bold text-blue-600">
                {roomData.reduce((s, r) => s + r.total, 0) > 0
                  ? Math.round((roomData.reduce((s, r) => s + r.occupied, 0) / roomData.reduce((s, r) => s + r.total, 0)) * 100)
                  : 0}%
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent Activities */}
        <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-slate-800">Recent Activity</h2>
            <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">View All</button>
          </div>
          <div className="space-y-1">
            {activities.map((activity, index) => (
              <ActivityItem key={index} {...activity} time={formatTime(activity.time)} />
            ))}
          </div>
        </div>

        {/* Upcoming Appointments */}
        <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-slate-800">Upcoming OPD</h2>
            <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">View All</button>
          </div>
          <div className="space-y-3">
            {appointments.map((appointment, index) => (
              <UpcomingAppointment key={index} {...appointment} />
            ))}
          </div>

          {/* Today Summary */}
          <div className="mt-4 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-500">Today's OPD</span>
              <span className="font-semibold text-slate-800">{dashStats?.todayOPD.count ?? 0} total</span>
            </div>
            <div className="flex items-center justify-between text-sm mt-1">
              <span className="text-slate-500">Remaining</span>
              <span className="font-semibold text-blue-600">{appointments.length}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Section */}
      {/* <div className="grid grid-cols-1 lg:grid-cols-2 gap-4"> */}
        {/* Discharge Patients */}
        <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-slate-800">Discharge List</h2>
            <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">View All</button>
          </div>
          <div className="space-y-3">
            {dischargePatients.map((patient, index) => (
              <DischargePatient key={index} {...patient} status={patient.status as 'completed' | 'pending' | 'ready'} />
            ))}
          </div>

          {/* Today's Discharge Summary */}
          <div className="mt-4 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-500">Ready for Discharge</span>
              <span className="font-semibold text-slate-800">{dischargePatients.length} total</span>
            </div>
          </div>
        </div>
      {/* </div> */}
    </div>
  )
}

export default DashboardPage