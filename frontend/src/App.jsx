import { useState } from "react";
import LoginPage from "./pages/Loginpage";
import ProfilePage from "./pages/ProfilePage";
import DashboardPage from "./pages/Dashboardpage";
import ComplaintPage from "./pages/ComplaintPage";
import EvidencePage from "./pages/EvidencePage";
import { useAuth } from "./context/AuthContext";
import "./index.css";

export default function App() {
  const { user, logout } = useAuth();
  const [page, setPage] = useState("login");

  const navigate = (p) => setPage(p);

  // Called once AuthContext has already registered/logged the user in and
  // fetched their profile — this just moves the UI forward.
  const handleLogin = () => setPage("dashboard");

  const handleLogout = () => {
    logout();
    setPage("login");
  };

  const loggedIn = !!user;

  return (
    <div className="app-root">
      {(!loggedIn || page === "login") && <LoginPage onLogin={handleLogin} />}
      {loggedIn && page === "profile" && <ProfilePage user={user} navigate={navigate} onLogout={handleLogout} />}
      {loggedIn && page === "dashboard" && <DashboardPage user={user} navigate={navigate} onLogout={handleLogout} />}
      {loggedIn && page === "complaint" && <ComplaintPage user={user} navigate={navigate} />}
      {loggedIn && page === "evidence" && <EvidencePage navigate={navigate} />}
    </div>
  );
}
