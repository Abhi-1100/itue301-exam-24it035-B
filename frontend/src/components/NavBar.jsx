import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function NavBar() {
  const { user, role, logout } = useAuth()
  const navigate = useNavigate()
  function signOut() { logout(); navigate('/', { replace: true }) }

  return <header className="topbar">
    <div className="topbar__inner">
      <NavLink className="brand" to={role === 'doctor' ? '/doctor' : '/book'} aria-label="MediSlot home"><span className="brand__mark">M</span><span>MediSlot</span></NavLink>
      <nav className="main-nav" aria-label="Main navigation">
        {role === 'doctor' ? <NavLink to="/doctor">Doctor panel</NavLink> : <><NavLink to="/book">Book a visit</NavLink><NavLink to="/my-appointments">My appointments</NavLink></>}
      </nav>
      <div className="account-menu"><span className="avatar">{user?.name?.slice(0, 1) || 'M'}</span><span className="account-menu__name">{user?.name}</span><button className="text-button" onClick={signOut}>Sign out</button></div>
    </div>
  </header>
}
