import { useState } from 'react'
import NavBar from '../components/NavBar'
import { API_URL, useAuth } from '../context/AuthContext'

const nextStatus = { booked: 'checked-in', 'checked-in': 'in-consultation', 'in-consultation': 'completed' }
export default function DoctorPanel() {
  const { token } = useAuth(); const [appointmentId, setAppointmentId] = useState(''); const [status, setStatus] = useState('checked-in'); const [error, setError] = useState(''); const [notice, setNotice] = useState(''); const [busy, setBusy] = useState(false)
  async function advance(event) {
    event.preventDefault(); setError(''); setNotice(''); setBusy(true)
    try { const response = await fetch(`${API_URL}/appointments/${appointmentId}/status`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ status }) }); const data = await response.json(); if (!response.ok) throw new Error(data.message); setNotice(`Appointment ${data.appointment.appointmentNo} is now ${data.appointment.status}.`); setAppointmentId('') } catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  return <><NavBar/><main className="app-shell"><div className="page-heading"><div><span className="eyebrow">Doctor workspace</span><h1>Appointment status</h1><p>Update a patient visit as it moves through the clinic.</p></div><span className="heading-icon">✚</span></div><section className="panel doctor-list"><div className="panel-heading"><div><h2>Move a visit forward</h2><p>Use the appointment number shown on the patient’s appointment card.</p></div></div>{error && <div className="notice notice--error" role="alert">{error}</div>}{notice && <div className="notice notice--success" role="status">{notice}</div>}<form className="status-update-form" onSubmit={advance}><label>Appointment number<input value={appointmentId} onChange={event => setAppointmentId(event.target.value)} required placeholder="MS appointment number" /></label><label>Next status<select value={status} onChange={event => setStatus(event.target.value)}><option value="checked-in">Checked in</option><option value="in-consultation">In consultation</option><option value="completed">Completed</option></select></label><button className="button button--primary" disabled={busy}>{busy ? 'Updating…' : 'Update status'} <span aria-hidden="true">→</span></button></form><p className="doctor-panel-note">The API accepts only the next status in sequence. Skipped or backward changes return a validation error.</p></section></main></>
}
