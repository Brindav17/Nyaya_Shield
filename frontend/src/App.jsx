import { useState, useEffect } from "react";
import LoginPage from "./pages/Loginpage";
import ProfilePage from "./pages/ProfilePage";
import DashboardPage from "./pages/Dashboardpage";
import ComplaintPage from "./pages/ComplaintPage";
import EvidencePage from "./pages/EvidencePage";
import "./index.css";

export default function App() {
  const [page, setPage] = useState("login");
  const [user, setUser] = useState(null);

  useEffect(() => {
    const stored = localStorage.getItem("nyaya_user");
    if (stored) {
      setUser(JSON.parse(stored));
      setPage("dashboard");
    }
  }, []);

  const navigate = (p) => setPage(p);

  const handleLogin = (userData) => {
    localStorage.setItem("nyaya_user", JSON.stringify(userData));
    setUser(userData);
    setPage("dashboard");
  };

  const handleLogout = () => {
    localStorage.removeItem("nyaya_user");
    setUser(null);
    setPage("login");
  };

  return (
    <div className="app-root">
      {page === "login" && <LoginPage onLogin={handleLogin} />}
      {page === "profile" && <ProfilePage user={user} setUser={setUser} navigate={navigate} onLogout={handleLogout} />}
      {page === "dashboard" && <DashboardPage user={user} navigate={navigate} onLogout={handleLogout} />}
      {page === "complaint" && <ComplaintPage user={user} navigate={navigate} />}
      {page === "evidence" && <EvidencePage navigate={navigate} />}
    </div>
  );
}