import React, { useEffect, useRef, useState } from "react";
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import Home from "./pages/Home";
import RecipeDetail from "./pages/RecipeDetail";
import AddRecipe from "./pages/AddRecipe";
import EditRecipe from "./pages/EditRecipe";
import Login from "./pages/Login";
import SuggestRecipe from "./pages/SuggestRecipe";
import Pending from "./pages/Pending";
import CookbookShelf from "./pages/CookbookShelf";
import CookbookDetail from "./pages/CookbookDetail";
import BulkEdit from "./pages/BulkEdit";
import About from "./pages/About";
import { clearToken, isLoggedIn, getPendingCount } from "./api";
import { DarkModeProvider, useDark } from "./context/DarkModeContext";

const S = {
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
  const { isDark, toggleDark } = useDark();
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

  const C = {
    nav: {
      background: "var(--c-nav-bg)",
      backdropFilter: "blur(8px)",
      borderBottom: "1px solid var(--c-nav-border)",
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
      color: "var(--c-text)",
      letterSpacing: "-0.01em",
    },
    pendingBtn: {
      padding: "0.5rem 1.1rem",
      background: "transparent",
      color: "var(--c-accent)",
      borderRadius: "999px",
      textDecoration: "none",
      fontWeight: 600,
      fontSize: "0.875rem",
      border: "1.5px solid var(--c-border)",
    },
    logoutBtn: {
      padding: "0.5rem 1rem",
      background: "transparent",
      color: "var(--c-text-muted)",
      border: "1.5px solid var(--c-border)",
      borderRadius: "999px",
      fontWeight: 600,
      fontSize: "0.875rem",
      cursor: "pointer",
    },
    loginLink: {
      padding: "0.5rem 1rem",
      color: "var(--c-text-muted)",
      textDecoration: "none",
      fontWeight: 600,
      fontSize: "0.875rem",
    },
    darkBtn: {
      padding: "0.4rem 0.6rem",
      background: "transparent",
      border: "1.5px solid var(--c-border)",
      borderRadius: "8px",
      cursor: "pointer",
      fontSize: "1rem",
      lineHeight: 1,
      color: "var(--c-text-muted)",
    },
    hamburger: {
      background: "none",
      border: "1.5px solid var(--c-border)",
      borderRadius: "8px",
      padding: "0.4rem 0.65rem",
      cursor: "pointer",
      fontSize: "1.1rem",
      lineHeight: 1,
      color: "var(--c-text)",
    },
    mobileMenu: {
      position: "absolute", top: "calc(100% + 0.5rem)", right: 0,
      background: "var(--c-surface)",
      border: "1px solid var(--c-border)",
      borderRadius: "12px",
      boxShadow: "0 4px 16px rgba(44,36,32,0.12)",
      padding: "0.75rem",
      display: "flex", flexDirection: "column", gap: "0.5rem",
      minWidth: "180px", zIndex: 200,
    },
  };

  const darkToggle = (
    <button onClick={toggleDark} style={C.darkBtn} title={isDark ? "Light mode" : "Dark mode"} aria-label="Toggle dark mode">
      {isDark ? "☀️" : "🌙"}
    </button>
  );

  const desktopLinks = loggedIn ? (
    <>
      {darkToggle}
      <Link to="/about" style={C.loginLink}>About</Link>
      <Link to="/cookbooks" style={C.pendingBtn}>Cookbooks</Link>
      <Link to="/bulk-edit" style={C.loginLink}>Bulk Edit</Link>
      <Link to="/pending" style={C.pendingBtn}>
        Pending{pendingCount > 0 && (
          <span style={{ marginLeft: "6px", background: "#c45c26", color: "#fff", borderRadius: "999px", fontSize: "0.7rem", fontWeight: 700, padding: "1px 6px", verticalAlign: "middle" }}>
            {pendingCount}
          </span>
        )}
      </Link>
      <Link to="/add" style={S.addBtn} className="nav-add-btn">+ Add Recipe</Link>
      <button style={C.logoutBtn} onClick={handleLogout}>Sign out</button>
    </>
  ) : (
    <>
      {darkToggle}
      <Link to="/about" style={C.loginLink}>About</Link>
      <Link to="/cookbooks" style={C.loginLink}>Cookbooks</Link>
      <Link to="/suggest" style={S.addBtn}>Suggest a Recipe</Link>
      <Link to="/login" style={C.loginLink}>Sign in</Link>
    </>
  );

  return (
    <nav style={C.nav} ref={menuRef}>
      <Link to="/" style={C.brand} className="nav-brand">🍴 Davelle's Cookbook</Link>

      {isMobile ? (
        <div style={{ position: "relative", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          {darkToggle}
          <button onClick={() => setMenuOpen((o) => !o)} style={C.hamburger} aria-label="Menu">
            {menuOpen ? "✕" : "☰"}
          </button>
          {menuOpen && (
            <div style={C.mobileMenu}>
              {loggedIn ? (
                <>
                  <Link to="/about" style={{ ...C.loginLink, textAlign: "center" }}>About</Link>
                  <Link to="/cookbooks" style={{ ...C.pendingBtn, textAlign: "center" }}>Cookbooks</Link>
                  <Link to="/bulk-edit" style={{ ...C.loginLink, textAlign: "center" }}>Bulk Edit</Link>
                  <Link to="/pending" style={{ ...C.pendingBtn, textAlign: "center" }}>
                    Pending{pendingCount > 0 && ` (${pendingCount})`}
                  </Link>
                  <Link to="/add" style={{ ...S.addBtn, textAlign: "center" }}>+ Add Recipe</Link>
                  <button style={{ ...C.logoutBtn, width: "100%" }} onClick={handleLogout}>Sign out</button>
                </>
              ) : (
                <>
                  <Link to="/about" style={{ ...C.loginLink, textAlign: "center" }}>About</Link>
                  <Link to="/cookbooks" style={{ ...C.loginLink, textAlign: "center" }}>Cookbooks</Link>
                  <Link to="/suggest" style={{ ...S.addBtn, textAlign: "center" }}>Suggest a Recipe</Link>
                  <Link to="/login" style={{ ...C.loginLink, textAlign: "center" }}>Sign in</Link>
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
    <DarkModeProvider>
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
            <Route path="/bulk-edit" element={<ProtectedRoute><BulkEdit /></ProtectedRoute>} />
            <Route path="/cookbooks" element={<CookbookShelf />} />
            <Route path="/cookbook/:id" element={<CookbookDetail />} />
            <Route path="/about" element={<About />} />
          </Routes>
        </main>
      </BrowserRouter>
    </DarkModeProvider>
  );
}
