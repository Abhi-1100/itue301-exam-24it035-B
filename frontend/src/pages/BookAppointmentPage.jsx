import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import NavBar from '../components/NavBar'
import { API_URL, useAuth } from '../context/AuthContext'

const slots = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30']
export default function BookAppointmentPage() {
  const { token, logout } = useAuth(); const navigate = useNavigate()
  const [doctors, setDoctors] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [notice, setNotice] = useState('')
  const [form, setForm] = useState({ doctorId: '', date: '', timeSlot: '', visitType: 'in-person' });
  useEffect(() => {
    let active = true
    fetch(`${API_URL}/doctors`).then(async response => { const data = await response.json(); if (!response.ok) throw new Error(data.message); return data.doctors })
      .then(items => { if (active) { setDoctors(items || []); setForm(current => ({ ...current, doctorId: current.doctorId || (items?.find(d => d.isAvailable)?._id || '') })) } })
      .catch(err => { if (active) setError(err.message || 'Unable to load doctors.') }).finally(() => active && setLoading(false))
    return () => { active = false }
  }, [])
  const doctor = doctors.find(item => item._id === form.doctorId)
  const fee = doctor ? Math.round(doctor.consultationFee * (form.visitType === 'video' ? 0.8 : 1)) : 0
  function update(event) { setForm({ ...form, [event.target.name]: event.target.value }); setNotice('') }
  async function submit(event) {
    event.preventDefault(); setError(''); setNotice('')
    try {
      const response = await fetch(`${API_URL}/appointments`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(form) })
      const data = await response.json()
      if (response.status === 401) { logout(); navigate('/', { replace: true }); return }
      if (!response.ok) throw new Error(data.message || 'Unable to book this appointment.')
      setNotice(`Appointment ${data.appointment.appointmentNo} is booked.`)
      setForm(current => ({ ...current, date: '', timeSlot: '' }))
    } catch (err) { setError(err.message) }
  }
  const now = new Date()
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  return <><NavBar/><main className="app-shell">
    <div className="page-heading"><div><span className="eyebrow">Patient workspace</span><h1>Book an appointment</h1><p>Choose a specialist and a time that works for you.</p></div><span className="heading-icon">＋</span></div>
    <div className="booking-layout"><form className="panel booking-form" onSubmit={submit}>
      <div className="panel-heading"><div><h2>Visit details</h2><p>All times are shown in your local clinic schedule.</p></div><span className="step-number">01</span></div>
      {error && <div className="notice notice--error" role="alert">{error}</div>}{notice && <div className="notice notice--success" role="status">{notice}</div>}
      <label>Doctor<select name="doctorId" value={form.doctorId} onChange={update} required disabled={loading}><option value="">{loading ? 'Loading doctors…' : 'Select a doctor'}</option>{doctors.map(item => <option key={item._id} value={item._id} disabled={!item.isAvailable}>{item.name} · {item.specialization}{!item.isAvailable ? ' · Unavailable' : ''}</option>)}</select></label>
      {doctor && <div className="selected-doctor"><div className="doctor-avatar">{doctor.name.split(' ').slice(-1)[0][0]}</div><div><strong>{doctor.name}</strong><span>{doctor.specialization}</span></div><span className={`availability ${doctor.isAvailable ? 'availability--open' : ''}`}>{doctor.isAvailable ? 'Available' : 'Unavailable'}</span></div>}
      <div className="form-row"><label>Date<input type="date" name="date" min={today} value={form.date} onChange={update} required /></label><label>Time slot<select name="timeSlot" value={form.timeSlot} onChange={update} required><option value="">Select a time</option>{slots.map(slot => <option key={slot}>{slot}</option>)}</select></label></div>
      <fieldset className="visit-options"><legend>Visit type</legend><label className={`visit-choice ${form.visitType === 'in-person' ? 'is-selected' : ''}`}><input type="radio" name="visitType" value="in-person" checked={form.visitType === 'in-person'} onChange={update}/><span className="choice-icon">⌂</span><span><strong>In person</strong><small>At the clinic</small></span><span className="radio-dot"/></label><label className={`visit-choice ${form.visitType === 'video' ? 'is-selected' : ''}`}><input type="radio" name="visitType" value="video" checked={form.visitType === 'video'} onChange={update}/><span className="choice-icon">▣</span><span><strong>Video visit</strong><small>Secure online call</small></span><span className="radio-dot"/></label></fieldset>
      <button className="button button--primary button--wide" disabled={!doctor?.isAvailable}>Confirm appointment <span aria-hidden="true">→</span></button>
    </form><aside className="panel summary-panel"><div className="summary-art"><div className="summary-art__circle"><span>✚</span></div><span className="summary-art__label">Your visit, organized</span></div><div className="summary-details"><span className="eyebrow">Appointment summary</span><h2>Today’s care, planned.</h2><p>Your doctor, date and visit type will appear here before you confirm.</p><div className="summary-line"><span>Consultation</span><strong>₹{doctor?.consultationFee || 0}</strong></div><div className="summary-line"><span>{form.visitType === 'video' ? 'Video visit adjustment' : 'Visit type'}</span><strong>{form.visitType === 'video' ? '−20%' : 'In person'}</strong></div><div className="summary-total"><span>Payable fee</span><strong>₹{fee}</strong></div><p className="summary-note">The fee is calculated by the clinic at booking.</p></div></aside></div>
  </main></>
}
