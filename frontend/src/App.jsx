import { Routes, Route } from "react-router-dom"
import './App.css'
import Landing from "./pages/Landing/Landing"
import Login from "./pages/Auth/Login"
import Register from "./pages/Auth/Register"
import About from "./pages/About/About"
import HomePage from "./pages/HomePage/HomePage"
import Profile from "./pages/Profile/Profile"
import Contacts from "./pages/Contacts/Contacts"
import ProtectedRoute from "./components/ProtectedRoute"
import { Toaster } from 'sonner';

function App() {

  return (
    <>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/home"
          element={
            <ProtectedRoute>
              <HomePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/contacts"
          element={
            <ProtectedRoute>
              <Contacts />
            </ProtectedRoute>
          }
        />
        <Route path="/about" element={<About />} />
      </Routes>
      <Toaster position="top-center" />

    </>
  )
}

export default App
