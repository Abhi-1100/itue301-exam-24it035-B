import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import LoginPage from './pages/LoginPage'
import BookAppointmentPage from './pages/BookAppointmentPage'
import MyAppointmentsPage from './pages/MyAppointmentsPage'
import './index.css'

const DoctorPanel = lazy(() => import('./pages/DoctorPanel'))
function HomeRedirect() { const { token, role } = useAuth(); return token ? <Navigate to={role === 'doctor' ? '/doctor' : '/book'} replace/> : <LoginPage/> }
function RoutedApp() {
  return <BrowserRouter><Routes>
    <Route path="/" element={<HomeRedirect/>}/>
    <Route element={<ProtectedRoute roles={['patient']}/> }><Route path="/book" element={<BookAppointmentPage/>}/><Route path="/my-appointments" element={<MyAppointmentsPage/>}/></Route>
    <Route element={<ProtectedRoute roles={['doctor']}/> }><Route path="/doctor" element={<Suspense fallback={<main className="loading-screen">Loading doctor tools…</main>}><DoctorPanel/></Suspense>}/></Route>
    <Route path="*" element={<Navigate to="/" replace/>}/>
  </Routes></BrowserRouter>
}
export default function App() { return <AuthProvider><RoutedApp/></AuthProvider> }
