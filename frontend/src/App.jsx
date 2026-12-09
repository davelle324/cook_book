import React from "react";
import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import Home from "./pages/Home";
import RecipeDetail from "./pages/RecipeDetail";
import AddRecipe from "./pages/AddRecipe";
import EditRecipe from "./pages/EditRecipe";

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
  addBtn: {
    padding: "0.5rem 1.1rem",
    background: "#c45c26",
    color: "#fff",
    borderRadius: "999px",
    textDecoration: "none",
    fontWeight: 600,
    fontSize: "0.875rem",
    letterSpacing: "0.01em",
  },
  main: {
    maxWidth: "1140px",
    margin: "0 auto",
    padding: "2.5rem 1.5rem",
  },
};

export default function App() {
  return (
    <BrowserRouter>
      <nav style={S.nav}>
        <Link to="/" style={S.brand} className="nav-brand">🍴 My Cookbook</Link>
        <Link to="/add" style={S.addBtn} className="nav-add-btn">+ Add Recipe</Link>
      </nav>
      <main style={S.main}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/recipe/:id" element={<RecipeDetail />} />
          <Route path="/add" element={<AddRecipe />} />
          <Route path="/recipe/:id/edit" element={<EditRecipe />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}
