import React, { useEffect, useRef, useState } from "react";
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import Home from "./pages/Home";
import RecipeDetail from "./pages/RecipeDetail";
import AddRecipe from "./pages/AddRecipe";
import EditRecipe from "./pages/EditRecipe";
import Login from "./pages/Login";
import SuggestRecipe from "./pages/SuggestRecipe";
import Pending from "./pages/Pending";
import Cookbooks from "./pages/Cookbooks";
import About from "./pages/About";
import { clearToken, isLoggedIn, getPendingCount } from "./api";

const S = {
  nav: {
    background: "rgba(255,255,255,0.92)",
    backdropFilter: "blur(8px)",
    borderBottom: "1px solid #e8e0d6",
    padding: "0 1.25rem",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    height: "64px",
    position: "sticky",
    top: 0,
    zIndex: 100,
  },
  brand: {
    fontFamily: "'Playfair Display', Georgia, serif",
    fontWeight: 800,
    fontSize: "1.35rem",
    textDecoration: "none",
    color: "#2c2420",
    letterSpacing: "-0.01em",
  },
  navRight: { display: "flex", alignItems: "center", gap: "0.75rem" },
  addBtn: {
    padding: "0.5rem 1.1rem",
    background: "#c45c26",
    color: "#fff",
    borderRadius: "999px",
    textDecoration: "none",
    fontWeight: 600,
    fontSize: "0.875rem",
  },
  pendingBtn: {
    padding: "0.5rem 1.1rem",
    background: "transparent",
    color: "#c45c26",
    borderRadius: "999px",
    textDecoration: "none",
    fontWeight: 600,
    fontSize: "0.875rem",
    border: "1.5px solid #e8c4aa",
  },
  logoutBtn: {
    padding: "0.5rem 1rem",
    background: "transparent",
    color: "#8a7f74",
    border: "1.5px solid #e8e0d6",
    borderRadius: "999px",
    fontWeight: 600,
    fontSize: "0.875rem",
    cursor: "pointer",
  },
  loginLink: {
    padding: "0.5rem 1rem",
    color: "#8a7f74",
    textDecoration: "none",
    fontWeight: 600,
    fontSize: "0.875rem",
  },
  main: {
    maxWidth: "1140px",
    margin: "0 auto",
    padding: "2.5rem 1.5rem",
  },
};

function ProtectedRoute({ children }) {
  if (!isLoggedIn()) return <Navigate to="/login" replace />;
  return children;
}

function useIsMobile() {
  const [mobile, setMobile] = useState(() => window.innerWidth < 640);
  useEffect(() => {
    const fn = () => setMobile(window.innerWidth < 640);
    window.addEventListener("resize", fn);
    return () => window.removeEventListener("resize", fn);
  }, []);
  return mobile;
}

function Nav() {
  const location = useLocation();
  const isMobile = useIsMobile();
  const loggedIn = isLoggedIn();
  const navigate = useNavigate();
  const [pendingCount, setPendingCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!loggedIn) return;
    getPendingCount().then(setPendingCount).catch(() => {});
  }, [loggedIn, location.pathname]);

  useEffect(() => { setMenuOpen(false); }, [location.pathname]);

  useEffect(() => {
    function handleClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  function handleLogout() {
    clearToken();
    navigate("/");
  }

  const desktopLinks = loggedIn ? (
    <>
      <Link to="/about" style={S.loginLink}>About</Link>
      <Link to="/cookbooks" style={S.pendingBtn}>Cookbooks</Link>
      <Link to="/pending" style={S.pendingBtn}>
        Pending{pendingCount > 0 && (
          <span style={{ marginLeft: "6px", background: "#c45c26", color: "#fff", borderRadius: "999px", fontSize: "0.7rem", fontWeight: 700, padding: "1px 6px", verticalAlign: "middle" }}>
            {pendingCount}
          </span>
        )}
      </Link>
      <Link to="/add" style={S.addBtn} className="nav-add-btn">+ Add Recipe</Link>
      <button style={S.logoutBtn} onClick={handleLogout}>Sign out</button>
    </>
  ) : (
    <>
      <Link to="/about" style={S.loginLink}>About</Link>
      <Link to="/suggest" style={S.addBtn}>Suggest a Recipe</Link>
      <Link to="/login" style={S.loginLink}>Sign in</Link>
    </>
  );

  return (
    <nav style={S.nav} ref={menuRef}>
      <Link to="/" style={S.brand} className="nav-brand">🍴 Davelle's Cookbook</Link>

      {isMobile ? (
        <div style={{ position: "relative" }}>
          <button
            onClick={() => setMenuOpen((o) => !o)}
            style={{ background: "none", border: "1.5px solid #e8e0d6", borderRadius: "8px", padding: "0.4rem 0.65rem", cursor: "pointer", fontSize: "1.1rem", lineHeight: 1 }}
            aria-label="Menu"
          >
            {menuOpen ? "✕" : "☰"}
          </button>
          {menuOpen && (
            <div style={{
              position: "absolute", top: "calc(100% + 0.5rem)", right: 0,
              background: "#fff", border: "1px solid #e8e0d6", borderRadius: "12px",
              boxShadow: "0 4px 16px rgba(44,36,32,0.12)",
              padding: "0.75rem", display: "flex", flexDirection: "column", gap: "0.5rem", minWidth: "180px", zIndex: 200,
            }}>
              {loggedIn ? (
                <>
                  <Link to="/about" style={{ ...S.loginLink, textAlign: "center" }}>About</Link>
                  <Link to="/cookbooks" style={{ ...S.pendingBtn, textAlign: "center" }}>Cookbooks</Link>
                  <Link to="/pending" style={{ ...S.pendingBtn, textAlign: "center" }}>
                    Pending{pendingCount > 0 && ` (${pendingCount})`}
                  </Link>
                  <Link to="/add" style={{ ...S.addBtn, textAlign: "center" }}>+ Add Recipe</Link>
                  <button style={{ ...S.logoutBtn, width: "100%" }} onClick={handleLogout}>Sign out</button>
                </>
              ) : (
                <>
                  <Link to="/about" style={{ ...S.loginLink, textAlign: "center" }}>About</Link>
                  <Link to="/suggest" style={{ ...S.addBtn, textAlign: "center" }}>Suggest a Recipe</Link>
                  <Link to="/login" style={{ ...S.loginLink, textAlign: "center" }}>Sign in</Link>
                </>
              )}
            </div>
          )}
        </div>
      ) : (
        <div style={S.navRight}>{desktopLinks}</div>
      )}
    </nav>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Nav />
      <main style={S.main}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/recipe/:id" element={<RecipeDetail />} />
          <Route path="/suggest" element={<SuggestRecipe />} />
          <Route path="/login" element={<Login />} />
          <Route path="/add" element={<ProtectedRoute><AddRecipe /></ProtectedRoute>} />
          <Route path="/recipe/:id/edit" element={<ProtectedRoute><EditRecipe /></ProtectedRoute>} />
          <Route path="/pending" element={<ProtectedRoute><Pending /></ProtectedRoute>} />
          <Route path="/cookbooks" element={<ProtectedRoute><Cookbooks /></ProtectedRoute>} />
          <Route path="/about" element={<About />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}
