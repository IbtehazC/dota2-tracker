import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import Navbar from './components/Navbar'
import Dashboard from './components/Dashboard'
import MatchTable from './components/MatchLog/MatchTable'
import QuickAddForm from './components/AddMatch/QuickAddForm'
import BatchImport from './components/AddMatch/BatchImport'
import EditMatch from './components/AddMatch/EditMatch'
import WeeklySummary from './components/WeeklySummary'
import Settings from './components/Settings'
import Login from './components/Auth/Login'
import Register from './components/Auth/Register'
import ForgotPassword from './components/Auth/ForgotPassword'
import ProtectedRoute from './components/Auth/ProtectedRoute'

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="min-h-screen bg-base-100">
          <Navbar />
          <main className="container mx-auto px-4 py-6 max-w-7xl">
            <Routes>
              {/* Public routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />

              {/* Protected routes */}
              <Route path="/" element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              } />
              <Route path="/matches" element={
                <ProtectedRoute>
                  <MatchTable />
                </ProtectedRoute>
              } />
              <Route path="/add" element={
                <ProtectedRoute>
                  <QuickAddForm />
                </ProtectedRoute>
              } />
              <Route path="/import" element={
                <ProtectedRoute>
                  <BatchImport />
                </ProtectedRoute>
              } />
              <Route path="/edit/:matchId" element={
                <ProtectedRoute>
                  <EditMatch />
                </ProtectedRoute>
              } />
              <Route path="/weekly" element={
                <ProtectedRoute>
                  <WeeklySummary />
                </ProtectedRoute>
              } />
              <Route path="/settings" element={
                <ProtectedRoute>
                  <Settings />
                </ProtectedRoute>
              } />
            </Routes>
          </main>
        </div>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
