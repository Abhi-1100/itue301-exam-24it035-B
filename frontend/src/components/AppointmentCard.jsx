const statusColors = {
  booked: 'blue', 'checked-in': 'teal', 'in-consultation': 'orange', completed: 'green', cancelled: 'grey'
}

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }).format(date)
}

export default function AppointmentCard({ appointmentNo, doctorName, date, timeSlot, visitType, status, fee, onCancel }) {
  const label = status?.replaceAll('-', ' ')
  return <article className="appointment-card">
    <div className="appointment-card__top"><span className="appointment-number">{appointmentNo}</span><span className={`status-badge status-badge--${statusColors[status] || 'grey'}`}>{label}</span></div>
    <h3>{doctorName}</h3>
    <div className="appointment-card__details">
      <div><span>Date</span><strong>{formatDate(date)}</strong></div>
      <div><span>Time</span><strong>{timeSlot}</strong></div>
      <div><span>Visit</span><strong>{visitType === 'video' ? 'VIDEO' : 'In person'}</strong></div>
      <div><span>Fee</span><strong>₹{fee}</strong></div>
    </div>
    {status === 'booked' && <button className="cancel-button" onClick={() => onCancel?.(appointmentNo)}>Cancel appointment</button>}
  </article>
}
