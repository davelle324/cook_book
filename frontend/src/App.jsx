import React, { useEffect, useState } from "react";
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import Home from "./pages/Home";
import RecipeDetail from "./pages/RecipeDetail";
import AddRecipe from "./pages/AddRecipe";
import EditRecipe from "./pages/EditRecipe";
import Login from "./pages/Login";
import SuggestRecipe from "./pages/SuggestRecipe";
import Pending from "./pages/Pending";
import Cookbooks from "./pages/Cookbooks";
import { clearToken, isLoggedIn, getPendingCount } from "./api";

const S = {
  nav: {
    background: "rgba(255,255,255,0.92)",
    backdropFilter: "blur(8px)",
    borderBottom: "1px solid #e8e0d6",
    padding: "0 2rem",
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

function Nav() {
  const location = useLocation();
  const loggedIn = isLoggedIn();
  const navigate = useNavigate();
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    if (!loggedIn) return;
    getPendingCount().then(setPendingCount).catch(() => {});
  }, [loggedIn, location.pathname]);

  function handleLogout() {
    clearToken();
    navigate("/");
  }

  return (
    <nav style={S.nav}>
      <Link to="/" style={S.brand} className="nav-brand">🍴 My Cookbook</Link>
      <div style={S.navRight}>
        {loggedIn ? (
          <>
            <Link to="/cookbooks" style={S.pendingBtn}>Cookbooks</Link>
            <Link to="/pending" style={S.pendingBtn}>
              Pending{pendingCount > 0 && (
                <span style={{
                  marginLeft: "6px", background: "#c45c26", color: "#fff",
                  borderRadius: "999px", fontSize: "0.7rem", fontWeight: 700,
                  padding: "1px 6px", verticalAlign: "middle",
                }}>
                  {pendingCount}
                </span>
              )}
            </Link>
            <Link to="/add" style={S.addBtn} className="nav-add-btn">+ Add Recipe</Link>
            <button style={S.logoutBtn} onClick={handleLogout}>Sign out</button>
          </>
        ) : (
          <>
            <Link to="/suggest" style={S.addBtn}>Suggest a Recipe</Link>
            <Link to="/login" style={S.loginLink}>Sign in</Link>
          </>
        )}
      </div>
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
        </Routes>
      </main>
    </BrowserRouter>
  );
}
