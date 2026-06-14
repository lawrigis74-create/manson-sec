// src/App.jsx
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { GoogleOAuthProvider } from "@react-oauth/google";

// Components
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";

// Pages
import LandingPage from "./pages/LandingPage";
import Login from "./pages/Login";
import StaffLogin from "./pages/StaffLogin";
import ManagementLogin from "./pages/ManagementLogin";
import Signup from "./pages/Signup";
import ResetPassword from "./pages/ResetPassword";

// Protected Business Pages
import Profile from "./pages/Profile";
import Advance from "./pages/advance";
import Clients from "./pages/clients/Clients";
import VisitorCheckin from "./pages/VisitorCheckin";
import BadgeGeneration from "./pages/receptionist/BadgeGeneration";
import Geolocation from "./pages/Geolocation";
import Support from "./pages/Support";
import AdminTickets from "./pages/admin/AdminTickets";
import Report from "./pages/Report";
import Incident from "./pages/Incident";
import UserList from "./pages/userlist";
import Payroll from "./pages/payroll";
import ShiftRoster from "./pages/ShiftRoster";
import DailyActivityReport from "./pages/DailyActivityReport";
import GuardRegister from "./pages/Hr/GuardRegister";
import Message from "./pages/message";
import GuardClock from "./pages/guards/GuardClock";
import GuardPatrol from "./pages/guards/GuardPatrol";
import ChequeRecorder from "./pages/receptionist/ChequeRecorder";
import Settings from "./pages/Settings";
import AutoMasterPayroll from "./pages/admin/AutoMasterPayroll";
import Zone from "./pages/zone";
import ParameterizedReport from "./pages/ParameterizedReport";
import HRApprovals from "./pages/HRApprovals";
import SupervisorObDashboard from "./pages/SupervisorObDashboard";
import Ob from "./pages/Ob";
import SiteSelector from "./components/SiteSelector";
import IncidentManagement from "./pages/incidentManagement";
import SupervisorPatrol from "./pages/supervisors/SupervisorPatrol";
import GuardChecklist from "./pages/guards/GuardChecklist";
import VisitorBadges from "./pages/VisitorBadges";
import LowStockAlert from "./pages/storekeeper/Alerts/LowStockAlert";
import MyProfile from "./pages/storekeeper/Profile/MyProfile";
import AddItem from "./pages/storekeeper/Inventory/AddItem";
import EditItem from "./pages/storekeeper/Inventory/EditItem";
import InventoryList from "./pages/storekeeper/Inventory/InventoryList";
import ItemDetails from "./pages/storekeeper/Inventory/ItemDetails";
import Reports from "./pages/storekeeper/Reports/Reports";
import ReportDetails from "./pages/storekeeper/Reports/ReportDetails";
import SuppliersList from "./pages/storekeeper/Suppliers/SuppliersList";
import AddSupplier from "./pages/storekeeper/Suppliers/AddSupplier";
import StockAdjustment from "./pages/storekeeper/Transactions/StockAdjustment";
import IssueItems from "./pages/storekeeper/Transactions/IssueItems";
import ReceiveGoods from "./pages/storekeeper/Transactions/ReceiveGoods";
import ReturnItems from "./pages/storekeeper/Transactions/ReturnItems";
import Dashboard from "./pages/Dashboard";
import ReportPage from "./pages/ReportPage";
import AdminApplications from "./pages/AdminApplications";
import GuardApplicationForm from "./pages/clients/GuardApplicationForm";
import PersonnelTracking from "./pages/clients/PersonnelTracking";
import ContractManagement from "./pages/clients/ContractManagement";
import OBReport from "./pages/clients/OBReport";
import GuardApplicationsView from "./pages/GuardApplicationsView";
import AssignPage from "./pages/AssignPage";
import LeavesPage from "./pages/Leaves";
import LeaveApprovals from "./pages/LeaveApprovals";
import QRScanner from "./pages/supervisors/QRScanner";
import Guardlist from "./pages/GuardsList";
import MyShift from "./pages/MyShift";
import VisitorTable from "./pages/VisitorTable";
import Visitors from "./pages/Visitors";
import ComplaintForm from "./pages/clients/ComplaintForm";
import SupervisorComplaintsView from "./pages/supervisors/SupervisorComplaintsView";

function App() {
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

  return (
    // ✅ ORDER MATTERS: GoogleOAuthProvider → AuthProvider → Router
    // AuthProvider must wrap Router so auth state never resets on navigation.
    // If AuthProvider were inside Router, changing routes could remount it
    // and wipe the token/user state mid-session.
    <GoogleOAuthProvider clientId={googleClientId}>
      <AuthProvider>
        <Router>
          <Routes>
            {/* ===================== PUBLIC ROUTES ===================== */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/staff-login" element={<StaffLogin />} />
            <Route path="/management-login" element={<ManagementLogin />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            {/* ===================== PROTECTED ROUTES ===================== */}
            {/*
              Single ProtectedRoute wrapper for ALL authenticated pages.
              Layout sits inside so the sidebar/navbar only renders when authed.
              Adding a new protected page = add it here. Never outside this block.
            */}
            <Route element={<ProtectedRoute />}>
              <Route element={<Layout />}>
                {/* Core */}
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/user-list" element={<UserList />} />
                <Route path="/message" element={<Message />} />
                <Route path="/support" element={<Support />} />

                {/* Operations */}
                <Route path="/clients" element={<Clients />} />
                <Route path="/zone" element={<Zone />} />
                <Route path="/geolocation" element={<Geolocation />} />
                <Route path="/shift-roster" element={<ShiftRoster />} />
                <Route path="/advance" element={<Advance />} />

                {/* Guards */}
                <Route path="/guards-list" element={<Guardlist />} />
                <Route path="/guard-register" element={<GuardRegister />} />
                <Route path="/guardclock" element={<GuardClock />} />
                <Route path="/guardpatrol" element={<GuardPatrol />} />
                <Route path="/my-shift" element={<MyShift />} />
                <Route path="/guard-checklist/:patrolId" element={<GuardChecklist />} />

                {/* Supervisors & Incidents */}
                <Route path="/ob" element={<Ob />} />
                <Route path="/ob/supervisor-dashboard" element={<SupervisorObDashboard />} />
                <Route path="/ob/site-selector" element={<SiteSelector />} />
                <Route path="/incidents" element={<Incident />} />
                <Route path="/incident-management" element={<IncidentManagement />} />
                <Route path="/supervisor-patrol" element={<SupervisorPatrol />} />
                <Route path="/qr-scanner" element={<QRScanner />} />

                {/* Visitors */}
                <Route path="/visitor-checkin" element={<VisitorCheckin />} />
                <Route path="/visitor-badges" element={<VisitorBadges />} />
                <Route path="/visitor-table" element={<VisitorTable />} />
                <Route path="/visitors" element={<Visitors />} />
                <Route path="/badge-generation" element={<BadgeGeneration />} />
                <Route path="/cheque-recorder" element={<ChequeRecorder />} />

                {/* HR & Payroll */}
                <Route path="/payroll" element={<Payroll />} />
                <Route path="/auto-master-payroll" element={<AutoMasterPayroll />} />
                <Route path="/hr-approvals" element={<HRApprovals />} />
                <Route path="/assign-page" element={<AssignPage />} />
                <Route path="/leaves-page" element={<LeavesPage />} />
                <Route path="/leave-approvals" element={<LeaveApprovals />} />

                {/* Admin & Applications */}
                <Route path="/admin-tickets" element={<AdminTickets />} />
                <Route path="/admin-applications" element={<AdminApplications />} />
                <Route path="/guard-application-form" element={<GuardApplicationForm />} />
                <Route path="/guard-applications-view" element={<GuardApplicationsView />} />
                <Route path="/personnel-tracking" element={<PersonnelTracking />} />
                <Route path="/contract-management" element={<ContractManagement />} />

                {/* Clients */}
                <Route path="/ComplaintForm" element={<ComplaintForm />} />

                {/* Reports */}
                <Route path="/report" element={<Report />} />
                <Route path="/report-page" element={<ReportPage />} />
                <Route path="/ob-report" element={<OBReport />} />
                <Route path="/daily-activity-report" element={<DailyActivityReport />} />
                <Route path="/parameterized-report" element={<ParameterizedReport />} />

                {/* Supervisor */}
                <Route path="/SupervisorComplaintsView" element={<SupervisorComplaintsView />} />

                {/* Storekeeper */}
                <Route path="/my-profile" element={<MyProfile />} />
                <Route path="/low-stock-alert" element={<LowStockAlert />} />
                <Route path="/inventory-list" element={<InventoryList />} />
                <Route path="/add-item" element={<AddItem />} />
                <Route path="/edit-item/:itemId" element={<EditItem />} />
                <Route path="/item-details/:itemId" element={<ItemDetails />} />
                <Route path="/suppliers" element={<SuppliersList />} />
                <Route path="/add-supplier" element={<AddSupplier />} />
                <Route path="/stock-adjustment" element={<StockAdjustment />} />
                <Route path="/issue-items" element={<IssueItems />} />
                <Route path="/receive-goods" element={<ReceiveGoods />} />
                <Route path="/return-items" element={<ReturnItems />} />
                <Route path="/store-reports" element={<Reports />} />
                <Route path="/store-reports/:reportType" element={<ReportDetails />} />
              </Route>
            </Route>

            {/* ===================== CATCH-ALL ===================== */}
            {/*
              ✅ FIX: Was redirecting ALL unknown paths to /login (Guard portal).
              Now sends to / (landing page) so the user can choose the right portal.
              Avoids confusion where staff/management users hit the wrong login page.
            */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
      </AuthProvider>
    </GoogleOAuthProvider>
  );
}

export default App;
