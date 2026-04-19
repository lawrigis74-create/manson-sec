import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";

// Components
import Layout from "./components/Layout";        // ← Import Layout
import ProtectedRoute from "./components/ProtectedRoute";

// Pages
import LandingPage from "./pages/LandingPage";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ResetPassword from "./pages/ResetPassword";
import ManagementLogin from "./pages/ManagementLogin";
import StaffLogin from "./pages/StaffLogin";

// Protected Pages
import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";
import Advance from "./pages/advance";
import ClientsList from "./pages/ClientsList";
import VisitorCheckin from "./pages/VisitorCheckin";
import BadgeGeneration from "./pages/BadgeGeneration";
import Geolocation from "./pages/Geolocation";
import Support from "./pages/Support";
import AdminTickets from "./pages/AdminTickets";
import Report from "./pages/Report";
import Incident from "./pages/Incident";
import UserList from "./pages/userlist";
import Payroll from "./pages/payroll";
import ShiftRoster from "./pages/ShiftRoster";
import HRDashboard from "./pages/HRDashboard";
import DailyActivityReport from "./pages/DailyActivityReport";
import GuardRegister from "./pages/GuardRegister";
import ClientRegister from "./pages/ClientRegister";
import Message from "./pages/message";
import GuardClock from  "./pages/GuardClock";
import GuardPatrol from "./pages/GuardPatrol";
import ControlRoom from "./pages/ControlRoom";
import ChequeRecorder from "./pages/ChequeRecorder";
import Clients from "./pages/Clients";
import AdminDashboard from "./pages/dashboard/AdminDashboard";
import Settings from "./pages/Settings";
import AutoMasterPayroll from "./pages/AutoMasterPayroll";
function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/staff-login" element={<StaffLogin />} />
          <Route path="/management-login" element={<ManagementLogin />} />
          <Route path="/dashboard" element={<Dashboard />} />


          {/* Protected Routes with Layout */}
          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>          {/* ← Layout must wrap here */}

              
              <Route path="/profile" element={<Profile />} />
              <Route path="/advance" element={<Advance />} />
              <Route path="/geolocation" element={<Geolocation />} />
              <Route path="/support" element={<Support />} />
              <Route path="/Report" element={<Report />} />
              <Route path="/incidents" element={<Incident />} />
              <Route path="/admin-tickets" element={<AdminTickets />} />
              <Route path="/payroll" element={<Payroll />} />
              <Route path="/user-list" element={<UserList />} />
              {/*<Route path="/clients" element={<ClientsList />} /> */}
              <Route path="/Clients" element={<Clients />} />
              <Route path="/visitor-checkin" element={<VisitorCheckin />} />
              <Route path="/badge-generation" element={<BadgeGeneration />} />
              <Route path="/shift-roster" element={<ShiftRoster />} />
              <Route path="/hr-dashboard" element={<HRDashboard />} />
              <Route path="/daily-activity-report" element={<DailyActivityReport />} />
              <Route path="/guard-register" element={<GuardRegister />} />
              <Route path="/client-register" element={<ClientRegister />} />
              <Route path="/message" element={<Message />}/>
              <Route path="/guardclock" element={<GuardClock />} />
              <Route path="/guardpatrol" element={<GuardPatrol />}/>
              <Route path="/ControlRoom" element={<ControlRoom />}/>
              <Route path="/ChequeRecorder" element={<ChequeRecorder />}/>
              <Route path="/pages/dashboard/AdminDashboard" element={<AdminDashboard />}/>
              <Route path="/settings" element={<Settings />} />
              <Route path="/AutoMasterPayroll" element={<AutoMasterPayroll />} />

              

              {/* Add more routes here as needed */}
            </Route>
          </Route>



          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;