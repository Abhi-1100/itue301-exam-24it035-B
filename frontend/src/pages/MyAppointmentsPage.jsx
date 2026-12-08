import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AppointmentCard from '../components/AppointmentCard'
import NavBar from '../components/NavBar'
import { API_URL, useAuth } from '../context/AuthContext'

const statuses = ['All', 'booked', 'checked-in', 'in-consultation', 'completed', 'cancelled']
export default function MyAppointmentsPage() {
  const { token, logout } = useAuth(); const navigate = useNavigate()
  const [appointments, setAppointments] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [statusFilter, setStatusFilter] = useState('All'); const [visitFilter, setVisitFilter] = useState('All')
  useEffect(() => {
    let active = true
    fetch(`${API_URL}/appointments/my`, { headers: { Authorization: `Bearer ${token}` } }).then(async response => {
      if (response.status === 401) { logout(); navigate('/', { replace: true }); return null }
      if (!response.ok) throw new Error('Unable to load your appointments. Please try again.')
      return response.json()
    }).then(data => { if (active && data) setAppointments(data.appointments || []) }).catch(() => active && setError('Unable to load your appointments. Please try again.')).finally(() => active && setLoading(false))
    return () => { active = false }
  }, [token, logout, navigate])
  const filtered = useMemo(() => appointments.filter(item => (statusFilter === 'All' || item.status === statusFilter) && (visitFilter === 'All' || item.visitType === visitFilter)), [appointments, statusFilter, visitFilter])
  async function cancel(appointmentNo) {
    const current = appointments.find(item => item.appointmentNo === appointmentNo); if (!current) return
    try {
      const response = await fetch(`${API_URL}/appointments/${current._id}/cancel`, { method: 'PATCH', headers: { Authorization: `Bearer ${token}` } })
      const data = await response.json(); if (!response.ok) throw new Error(data.message || 'Unable to cancel this appointment.')
      setAppointments(items => items.map(item => item._id === current._id ? { ...item, ...data.appointment } : item))
    } catch (err) { setError(err.message) }
  }
  return <><NavBar/><main className="app-shell">
    <div className="page-heading"><div><span className="eyebrow">Patient workspace</span><h1>My appointments</h1><p>Your booked and completed clinic visits.</p></div><div className="heading-stat"><strong>{appointments.length}</strong><span>Total visits</span></div></div>
    <section className="appointments-section"><div className="filter-bar"><div className="filter-title"><h2>Appointment history</h2><span>{filtered.length} shown</span></div><div className="filter-controls"><label>Status<select value={statusFilter} onChange={event => setStatusFilter(event.target.value)}>{statuses.map(item => <option key={item} value={item}>{item === 'All' ? 'All statuses' : item.replaceAll('-', ' ')}</option>)}</select></label><label>Visit type<select value={visitFilter} onChange={event => setVisitFilter(event.target.value)}><option>All</option><option value="in-person">In person</option><option value="video">Video</option></select></label></div></div>
      {loading && <div className="state-panel"><span className="spinner"/>Loading your appointments…</div>}{error && <div className="notice notice--error">{error}</div>}
      {!loading && !error && filtered.length === 0 && <div className="state-panel empty-state"><span className="empty-icon">▤</span><h3>No appointments to show</h3><p>Try changing the filters or book a new visit.</p></div>}
      {!loading && filtered.length > 0 && <div className="appointment-grid">{filtered.map(item => <AppointmentCard key={item._id} appointmentNo={item.appointmentNo} doctorName={item.doctorId?.name || 'Doctor'} date={item.date} timeSlot={item.timeSlot} visitType={item.visitType} status={item.status} fee={item.fee} onCancel={cancel}/>)}</div>}
    </section>
  </main></>
}
