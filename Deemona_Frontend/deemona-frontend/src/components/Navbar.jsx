import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useCart } from "../context/CartContext.jsx";
import { Search } from "../api/index.js";
import useCategories from "../hooks/useCategories.js";
import { LANGS, saveLang } from "../lib/languages.js";
import { useLang, useT } from "../lib/useT.js";

// Category names now come from the database (see hooks/useCategories.js),
// so every menu link matches a real category.
//
// The language list and the "current language" come from lib/languages.js /
// lib/useT.js — the same source the AI chat widget and the compare page use,
// so picking a language here, in the chat, or on the compare page all stay
// in sync everywhere, instantly, with no page reload.

const COUNTRIES = [
  { code: "in", label: "India" },
  { code: "us", label: "United States" },
  { code: "gb", label: "United Kingdom" },
  { code: "ae", label: "UAE" },
  { code: "sg", label: "Singapore" },
  { code: "au", label: "Australia" },
  { code: "ca", label: "Canada" },
  { code: "de", label: "Germany" },
];

const flagUrl = (code) => `https://flagcdn.com/w40/${code}.png`;

function AddressSelector() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [loading, setLoading] = useState(false);
  const ref = useRef();
  const navigate = useNavigate();

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    if (open) loadAddresses();
  }, [open]);

  const loadAddresses = async () => {
    setLoading(true);
    try {
      // Replace with your actual API endpoint
      // const response = await fetch('/api/addresses', {
      //   headers: { Authorization: `Bearer ${localStorage.getItem('access_token')}` }
      // });
      // const data = await response.json();
      // setAddresses(data.addresses || []);

      // Mock data for now
      setAddresses([
        { id: 1, name: "Abhishek", street: "Flat No. 102, Block B1A, Samridhi Apartment", area: "Sector 18 B, Dwarka", city: "NEW DELHI", state: "DELHI", pincode: "110075", isDefault: true },
        { id: 2, name: "Abhishek", street: "flat no. 303, block A1 Samridhi Apartment", area: "Sector 18 B, Dwarka", city: "NEW DELHI", state: "DELHI", pincode: "110075", isDefault: false },
        { id: 3, name: "Abhishek", street: "flat no. 701, C1C block, Samridhi Apartment", area: "sector 18b, Dwarka", city: "NEW DELHI", state: "DELHI", pincode: "110075", isDefault: false },
      ]);

      const defaultAddr = addresses.find(a => a.isDefault) || addresses[0];
      setSelectedAddress(defaultAddr);
    } catch (error) {
      console.error('Failed to load addresses:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAddress = (address) => {
    setSelectedAddress(address);
    // Save selected address to backend
    setOpen(false);
  };

  const displayLocation = selectedAddress
    ? `${selectedAddress.city}, ${selectedAddress.pincode}`
    : "India";

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <div
        onClick={() => setOpen(true)}
        style={{
          display: "flex",
          flexDirection: "column",
          color: "#fff",
          fontSize: 14,
          flexShrink: 0,
          cursor: "pointer",
          padding: "4px 8px",
          border: "1px solid transparent",
          borderRadius: 4
        }}
        onMouseEnter={e => e.currentTarget.style.borderColor = "#fff"}
        onMouseLeave={e => e.currentTarget.style.borderColor = "transparent"}
      >
        <span style={{ color: "rgba(255,255,255,.7)", fontSize: 11 }}>{t('deliver_to')}</span>
        <span style={{ fontWeight: 700, fontSize: 14, display: "flex", alignItems: "center", gap: 4 }}>
          📍 {displayLocation}
        </span>
      </div>

      {open && (
        <div style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,.6)",
          zIndex: 9999,
          display: "flex",
          alignItems: "center",
          justifyContent: "center"
        }} onClick={() => setOpen(false)}>
          <div style={{
            background: "#fff",
            borderRadius: 8,
            width: "90%",
            maxWidth: 600,
            maxHeight: "80vh",
            overflow: "auto",
            boxShadow: "0 4px 24px rgba(0,0,0,.3)"
          }} onClick={e => e.stopPropagation()}>

            {/* Header */}
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "16px 20px",
              borderBottom: "1px solid #ddd"
            }}>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: "#0F1111", margin: 0 }}>
                Choose your location
              </h2>
              <button onClick={() => setOpen(false)} style={{
                background: "none",
                border: "none",
                fontSize: 24,
                cursor: "pointer",
                color: "#666",
                padding: 0,
                width: 32,
                height: 32
              }}>×</button>
            </div>

            {/* Subtitle */}
            <div style={{ padding: "16px 20px", fontSize: 14, color: "#565959" }}>
              Select a delivery location to see product availability and delivery options
            </div>

            {/* Addresses List */}
            <div style={{ padding: "0 20px 20px" }}>
              {loading ? (
                <div style={{ textAlign: "center", padding: 40, color: "#999" }}>
                  Loading addresses...
                </div>
              ) : (
                <>
                  {addresses.map((addr) => (
                    <div
                      key={addr.id}
                      onClick={() => handleSelectAddress(addr)}
                      style={{
                        border: `2px solid ${selectedAddress?.id === addr.id ? "#FF9900" : "#ddd"}`,
                        borderRadius: 8,
                        padding: 16,
                        marginBottom: 12,
                        cursor: "pointer",
                        background: selectedAddress?.id === addr.id ? "#fff8f0" : "#fff",
                        transition: "all 0.2s"
                      }}
                      onMouseEnter={e => {
                        if (selectedAddress?.id !== addr.id) {
                          e.currentTarget.style.borderColor = "#c7c7c7";
                        }
                      }}
                      onMouseLeave={e => {
                        if (selectedAddress?.id !== addr.id) {
                          e.currentTarget.style.borderColor = "#ddd";
                        }
                      }}
                    >
                      <div style={{
                        fontSize: 15,
                        fontWeight: 700,
                        color: "#0F1111",
                        marginBottom: 8,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between"
                      }}>
                        <span>{addr.name} {addr.street}</span>
                        {addr.isDefault && (
                          <span style={{
                            fontSize: 11,
                            background: "#232F3E",
                            color: "#fff",
                            padding: "2px 8px",
                            borderRadius: 4
                          }}>Default address</span>
                        )}
                      </div>
                      <div style={{ fontSize: 13, color: "#565959", lineHeight: 1.5 }}>
                        {addr.area}, {addr.city}, {addr.state} {addr.pincode}
                      </div>
                    </div>
                  ))}

                  {/* Add New Address Button */}
                  <button
                    onClick={() => {
                      setOpen(false);
                      navigate("/account?tab=addresses");
                    }}
                    style={{
                      width: "100%",
                      padding: 16,
                      border: "2px dashed #ddd",
                      borderRadius: 8,
                      background: "#f7f8f8",
                      cursor: "pointer",
                      fontSize: 14,
                      fontWeight: 600,
                      color: "#007185",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                      marginTop: 4
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.background = "#e7f3f8";
                      e.currentTarget.style.borderColor = "#007185";
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.background = "#f7f8f8";
                      e.currentTarget.style.borderColor = "#ddd";
                    }}
                  >
                    <span style={{ fontSize: 20 }}>+</span>
                    Add a new address
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function LangCountrySelector() {
  const t = useT();
  const lang = useLang();                       // shared across chat widget, compare page and here
  const [open, setOpen] = useState(false);
  const [country, setCountry] = useState({ code: "in", label: "India" });
  const ref = useRef();

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const current = LANGS.find(l => l.name === lang) || LANGS[0];
  const shortCode = current.locale.slice(0, 2).toUpperCase();

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button onClick={() => setOpen(o => !o)} style={{
        display: "flex", alignItems: "center", gap: 5, background: "none",
        border: "1px solid transparent", borderRadius: 4, cursor: "pointer",
        padding: "4px 8px", color: "#fff",
      }}
        onMouseEnter={e => e.currentTarget.style.borderColor = "#fff"}
        onMouseLeave={e => e.currentTarget.style.borderColor = "transparent"}
      >
        <img src={flagUrl(country.code)} alt={country.label} style={{ width: 32, height: 22, objectFit: "cover", borderRadius: 3, border: "1px solid rgba(255,255,255,.4)", display: "block" }} />
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", lineHeight: 1.2 }}>
          <span style={{ fontSize: 10, color: "rgba(255,255,255,.7)" }}>{country.label}</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}>{shortCode} ▾</span>
        </div>
      </button>

      {open && (
        <div style={{
          position: "absolute", top: "calc(100% + 8px)", right: 0,
          background: "#fff", border: "1px solid #ddd", borderRadius: 8,
          boxShadow: "0 4px 24px rgba(0,0,0,.2)", zIndex: 9999,
          width: 280, padding: 16,
        }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: "#0F1111", marginBottom: 12 }}>{t('change_language')}</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16, maxHeight: 220, overflowY: "auto" }}>
            {LANGS.map(l => (
              <label key={l.name} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 13, color: "#0F1111" }}>
                <input type="radio" name="lang" checked={lang === l.name} onChange={() => saveLang(l.name)} style={{ accentColor: "#FF9900", width: 14, height: 14 }} />
                {l.name}
              </label>
            ))}
          </div>

          <div style={{ borderTop: "1px solid #eee", paddingTop: 12, marginBottom: 12 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#0F1111", marginBottom: 10 }}>{t('country_region')}</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
              {COUNTRIES.map(c => (
                <button key={c.code} onClick={() => setCountry(c)} style={{
                  display: "flex", alignItems: "center", gap: 6,
                  padding: "6px 10px", borderRadius: 6,
                  border: `1px solid ${country.code === c.code ? "#FF9900" : "#ddd"}`,
                  background: country.code === c.code ? "#fff8f0" : "#fff",
                  cursor: "pointer", fontSize: 12, color: "#0F1111",
                  fontWeight: country.code === c.code ? 700 : 400,
                }}>
                  <img src={flagUrl(c.code)} alt={c.label} style={{ width: 24, height: 16, objectFit: "cover", borderRadius: 2 }} />
                  <span>{c.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div style={{ borderTop: "1px solid #eee", paddingTop: 10, display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "#565959" }}>
            <img src={flagUrl(country.code)} alt={country.label} style={{ width: 24, height: 16, objectFit: "cover", borderRadius: 2 }} />
            <span>{t('shopping_from')} <strong style={{ color: "#0F1111" }}>{country.label}</strong></span>
          </div>

          <button onClick={() => setOpen(false)} style={{
            width: "100%", marginTop: 12, padding: "8px",
            background: "linear-gradient(to bottom,#f7dfa5,#f0c14b)",
            border: "1px solid #a88734", borderRadius: 4, cursor: "pointer",
            fontSize: 13, fontWeight: 600, color: "#111"
          }}>{t('save_changes')}</button>
        </div>
      )}
    </div>
  );
}

function AccountDropdown({ isAuthed, user, isAdmin, onLogout }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const ref = useRef();

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const name = user?.FirstName || user?.email?.split("@")[0] || t('sign_in');

  return (
    <div ref={ref} style={{ position: "relative" }}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <div style={{
        padding: "4px 10px", border: `1px solid ${open ? "#fff" : "transparent"}`,
        borderRadius: 4, color: "#fff", cursor: "pointer", whiteSpace: "nowrap"
      }}>
        <div style={{ fontSize: 11, color: "rgba(255,255,255,.8)" }}>{t('hello')}, {isAuthed ? name : t('sign_in')}</div>
        <div style={{ fontSize: 13, fontWeight: 700 }}>{t('account_lists')} ▾</div>
      </div>

      {open && (
        <div style={{
          position: "absolute", top: "100%", right: 0,
          background: "#fff", border: "1px solid #ddd", borderRadius: 4,
          boxShadow: "0 4px 24px rgba(0,0,0,.2)", zIndex: 9999, width: 380, padding: 16,
        }}>
          {!isAuthed && (
            <div style={{ textAlign: "center", marginBottom: 14, paddingBottom: 14, borderBottom: "1px solid #eee" }}>
              <a href="/auth" style={{ display: "block", width: "100%", padding: "10px", background: "linear-gradient(to bottom,#f7dfa5,#f0c14b)", border: "1px solid #a88734", borderRadius: 20, textDecoration: "none", fontSize: 14, fontWeight: 700, color: "#111", marginBottom: 8 }}>{t('sign_in')}</a>
              <div style={{ fontSize: 13, color: "#0F1111" }}>New customer? <a href="/auth?mode=register" style={{ color: "#007185" }}>Start here</a></div>
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "#0F1111", marginBottom: 8 }}>Your Lists</div>
              {[
                { label: "Create a Wish List", href: "/wishlist" },
                { label: "Find a Wish List", href: "/wishlist" },
                { label: "Your Saved Items", href: "/cart" },
                { label: "Discover Your Style", href: "/shop/Clothing" },
                { label: "Explore Deals", href: "/shop?featured=true" },
              ].map(item => (
                <a key={item.label} href={item.href} style={{ display: "block", fontSize: 13, color: "#0F1111", textDecoration: "none", padding: "3px 0", lineHeight: 1.6 }}
                  onMouseEnter={e => e.target.style.color = "#C7511F"}
                  onMouseLeave={e => e.target.style.color = "#0F1111"}
                >{item.label}</a>
              ))}
            </div>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "#0F1111", marginBottom: 8 }}>Your Account</div>
              {[
                { label: "Your Account", href: "/account" },
                { label: "Your Orders", href: "/orders" },
                { label: "Your Addresses", href: "/account" },
                { label: "Your Recommendations", href: "/shop" },
                { label: "Security Settings", href: "/account" },
                ...(isAdmin ? [{ label: "Admin Panel", href: "/admin" }] : []),
                { label: "Contact Us", href: "/" },
                ...(isAuthed ? [{ label: "Sign Out", href: "#", onClick: onLogout, red: true }] : []),
              ].map(item => (
                <a key={item.label} href={item.href}
                  onClick={item.onClick ? (e) => { e.preventDefault(); item.onClick(); } : undefined}
                  style={{ display: "block", fontSize: 13, color: item.red ? "#C7511F" : "#0F1111", textDecoration: "none", padding: "3px 0", lineHeight: 1.6, cursor: "pointer" }}
                  onMouseEnter={e => e.target.style.color = "#C7511F"}
                  onMouseLeave={e => e.target.style.color = item.red ? "#C7511F" : "#0F1111"}
                >{item.label}</a>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const navStyle = {
  background: "#0F1111",
  position: "sticky", top: 0, zIndex: 1000,
  boxShadow: "0 2px 8px rgba(0,0,0,.3)",
};

const navLink = {
  display: "flex", flexDirection: "column",
  padding: "4px 10px", border: "1px solid transparent",
  borderRadius: 4, color: "#fff", textDecoration: "none",
  cursor: "pointer",
};

export default function Navbar() {
  const t = useT();
  const { isAuthed, isAdmin, user, logout } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("All");
  const [suggestions, setSuggestions] = useState([]);
  const [showSugg, setShowSugg] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const debounceRef = useRef();
  const categories = useCategories();
  const catNames = categories.map(c => c.name);

  const handleLogout = () => { logout(); navigate("/"); };

  const handleSearch = (e) => {
    e.preventDefault();
    const q = search.trim();
    if (!q) return;
    setShowSugg(false);
    const base = catFilter !== "All" ? `/shop/${encodeURIComponent(catFilter)}` : "/shop";
    navigate(`${base}?q=${encodeURIComponent(q)}`);
  };

  const onSearchChange = (val) => {
    setSearch(val);
    clearTimeout(debounceRef.current);
    if (val.length < 2) { setSuggestions([]); setShowSugg(false); return; }
    debounceRef.current = setTimeout(async () => {
      try {
        const d = await Search.autocomplete(val);
        const rows = Array.isArray(d?.data) ? d.data : (d?.data?.suggestions || []);
        setSuggestions(rows.map(r => ({
          id:   r.productid ?? r.ProductID,
          name: r.name ?? r.Name ?? r.productname ?? r.ProductName,
        })).filter(r => r.id != null && r.name).slice(0, 8));
        setShowSugg(true);
      } catch { setSuggestions([]); }
    }, 300);
  };

  return (
    <nav style={navStyle}>
      {/* Top Bar */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 16px", maxWidth: 1500, margin: "0 auto" }}>
        {/* Logo */}
        <Link to="/" style={{ textDecoration: "none", marginRight: 8, flexShrink: 0 }}>
          <div style={{ fontSize: 28, fontWeight: 900, color: "#fff", fontFamily: "Georgia,serif", letterSpacing: -1 }}>
            Deemona
          </div>
        </Link>

        {/* Deliver to - Address Selector */}
        <AddressSelector />

        {/* Search Bar - LIMITED WIDTH */}
        <form onSubmit={handleSearch} style={{ flex: 1, maxWidth: 650, display: "flex", position: "relative", minWidth: 0 }}>
          <select value={catFilter} onChange={e => { const v = e.target.value; setCatFilter(v); const q = search.trim() ? `?q=${encodeURIComponent(search.trim())}` : ""; navigate(v !== "All" ? `/shop/${encodeURIComponent(v)}${q}` : `/shop${q}`); }}
            style={{ padding: "0 6px", background: "#f3f3f3", border: "none", borderRadius: "4px 0 0 4px", fontSize: 11, cursor: "pointer", flexShrink: 0, width: 45 }}>
            <option value="All">{t('all')}</option>
            {catNames.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <div style={{ flex: 1, position: "relative" }}>
            <input value={search} onChange={e => onSearchChange(e.target.value)}
              onBlur={() => setTimeout(() => setShowSugg(false), 200)}
              placeholder={t('search_placeholder')}
              style={{ width: "100%", padding: "10px 14px", border: "none", fontSize: 15, outline: "none", boxSizing: "border-box" }}
            />
            {showSugg && suggestions.length > 0 && (
              <div style={{ position: "absolute", top: "100%", left: 0, right: 0, background: "#fff", border: "1px solid #ddd", borderRadius: "0 0 4px 4px", zIndex: 1000, boxShadow: "0 4px 12px rgba(0,0,0,.15)" }}>
                {suggestions.map((s, i) => (
                  <div key={s.id ?? i} onClick={() => { setSearch(s.name); setShowSugg(false); navigate(`/products/${s.id}`); }}
                    style={{ padding: "10px 14px", cursor: "pointer", fontSize: 14, color: "#0F1111", borderBottom: "1px solid #f5f5f5" }}
                    onMouseEnter={e => e.currentTarget.style.background = "#f7f8f8"}
                    onMouseLeave={e => e.currentTarget.style.background = "#fff"}
                  >{s.name}</div>
                ))}
              </div>
            )}
          </div>
          <button type="submit" style={{ padding: "0 16px", background: "linear-gradient(135deg,#00b4d8,#7209b7)", border: "none", borderRadius: "0 4px 4px 0", cursor: "pointer", fontSize: 20, color: "#0F1111" }}>🔍</button>
        </form>

        {/* Right side */}
        <div style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }}>
          <LangCountrySelector />
          <AccountDropdown isAuthed={isAuthed} user={user} isAdmin={isAdmin} onLogout={handleLogout} />
          <Link to="/orders" style={{ ...navLink, display: "flex", flexDirection: "column" }}
            onMouseEnter={e => e.currentTarget.style.borderColor = "#fff"}
            onMouseLeave={e => e.currentTarget.style.borderColor = "transparent"}
          >
            <span style={{ fontSize: 11, color: "rgba(255,255,255,.8)" }}>{t('returns')}</span>
            <span style={{ fontSize: 13, fontWeight: 700 }}>{t('and_orders')}</span>
          </Link>
          <Link to="/cart" style={{ ...navLink, display: "flex", alignItems: "center", gap: 6, position: "relative" }}
            onMouseEnter={e => e.currentTarget.style.borderColor = "#fff"}
            onMouseLeave={e => e.currentTarget.style.borderColor = "transparent"}
          >
            <div style={{ position: "relative" }}>
              <span style={{ fontSize: 28 }}>🛒</span>
              {count > 0 && (
                <span style={{ position: "absolute", top: -4, right: -4, background: "#FF9900", color: "#111", borderRadius: "50%", width: 18, height: 18, fontSize: 11, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>{count}</span>
              )}
            </div>
            <span style={{ fontSize: 13, fontWeight: 700 }}>{t('cart')}</span>
          </Link>
        </div>
      </div>

      {/* Category Bar */}
      <div style={{ background: "#232F3E", overflowX: "auto" }}
        className="cat-scroll-bar">
        <style>{`.cat-scroll-bar::-webkit-scrollbar{height:6px}.cat-scroll-bar::-webkit-scrollbar-track{background:#131921}.cat-scroll-bar::-webkit-scrollbar-thumb{background:linear-gradient(to right,#00b4d8,#7209b7);border-radius:4px}.cat-scroll-bar::-webkit-scrollbar-thumb:hover{background:linear-gradient(to right,#0096c7,#560bad)}`}</style>
        <div style={{ display: "flex", gap: 0, padding: "0 8px", width: "max-content" }}>
          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 12px", color: "#fff", background: "none", border: "none", cursor: "pointer", fontWeight: 700, fontSize: 13, whiteSpace: "nowrap", flexShrink: 0 }}>
            ☰ {t('all')}
          </button>
          {catNames.map(cat => (
            <Link key={cat} to={`/shop/${encodeURIComponent(cat)}`}
              style={{ padding: "8px 10px", color: "#fff", textDecoration: "none", fontSize: 13, whiteSpace: "nowrap", flexShrink: 0, display: "block" }}
              onMouseEnter={e => { e.currentTarget.style.outline = "1px solid #fff"; e.currentTarget.style.borderRadius = "3px"; }}
              onMouseLeave={e => { e.currentTarget.style.outline = "none"; }}
            >{cat}</Link>
          ))}
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 2000 }}
          onClick={() => setMobileMenuOpen(false)}>
          <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 280, background: "#fff", overflowY: "auto" }}
            onClick={e => e.stopPropagation()}>
            <div style={{ padding: "16px", background: "#232F3E", color: "#fff", fontSize: 16, fontWeight: 700, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              All Categories
              <button onClick={() => setMobileMenuOpen(false)} style={{ background: "none", border: "none", color: "#fff", fontSize: 20, cursor: "pointer" }}>✕</button>
            </div>
            {catNames.map(cat => (
              <button key={cat}
                onClick={() => { setMobileMenuOpen(false); navigate(`/shop/${encodeURIComponent(cat)}`); }}
                style={{ display: "block", width: "100%", textAlign: "left", padding: "12px 16px", color: "#0F1111", background: "none", border: "none", borderBottom: "1px solid #f5f5f5", fontSize: 14, cursor: "pointer" }}
                onMouseEnter={e => e.currentTarget.style.background = "#f7f8f8"}
                onMouseLeave={e => e.currentTarget.style.background = "none"}
              >{cat}</button>
            ))}
          </div>
        </div>
      )}
    </nav>
  );
}
