import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Bell,
  CheckCheck,
  LayoutDashboard,
  LogOut,
  Menu,
  PhoneCall,
  ShieldCheck,
  User,
  X
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { notificationsApi, publicApi } from "../services/api";
import SosModal from "./SosModal";
import { formatDateTime } from "../utils/constants";

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const navigate = useNavigate();

  const loadNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const data = await notificationsApi.list();
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // Ignore transient notification fetch failure
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) {
      setNotifications([]);
      setUnreadCount(0);
      return undefined;
    }
    loadNotifications();

    const es = new EventSource(publicApi.eventsUrl);
    const refresh = () => loadNotifications();
    es.addEventListener("notification", refresh);
    es.addEventListener("report:created", refresh);
    es.addEventListener("report:updated", refresh);
    return () => es.close();
  }, [isAuthenticated, loadNotifications]);

  async function handleMarkRead(item) {
    if (!item.read) {
      await notificationsApi.markRead(item._id).catch(() => {});
      loadNotifications();
    }
    setNotifOpen(false);
    if (item.link) navigate(item.link);
  }

  async function handleMarkAllRead() {
    await notificationsApi.markAllRead().catch(() => {});
    loadNotifications();
  }

  function handleLogout() {
    logout();
    setMenuOpen(false);
    setNotifOpen(false);
    navigate("/");
  }

  return (
    <>
      <header className="site-header site-header-dark">
        {/* Subtle Crisis-Response Line-Art Doodle Overlay */}
        <div className="navbar-doodle-overlay" aria-hidden="true">
          <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="crisis-nav-doodles" width="320" height="68" patternUnits="userSpaceOnUse">
                {/* 1. Radio signal beacon */}
                <g transform="translate(18, 14) rotate(-8)" stroke="rgba(243,242,238,0.18)" strokeWidth="1.25" fill="none" strokeLinecap="round">
                  <circle cx="10" cy="22" r="2.2" fill="rgba(82,209,196,0.35)" stroke="none" />
                  <path d="M5 17a7 7 0 0 1 10 0" />
                  <path d="M2 13a11.5 11.5 0 0 1 16 0" />
                  <line x1="10" y1="24.5" x2="10" y2="33" />
                  <line x1="6" y1="33" x2="14" y2="33" />
                </g>
                {/* 2. First-aid / Medical cross kit */}
                <g transform="translate(66, 18) rotate(10)" stroke="rgba(243,242,238,0.16)" strokeWidth="1.25" fill="none" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="0" y="5" width="22" height="16" rx="3" />
                  <path d="M7 5V3a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  <path d="M11 9v8M7 13h8" stroke="rgba(239,83,80,0.4)" />
                </g>
                {/* 3. Heartbeat / Emergency pulse */}
                <path
                  d="M114 38 L124 38 L128 28 L134 46 L139 33 L143 38 L153 38"
                  stroke="rgba(82,209,196,0.28)"
                  strokeWidth="1.3"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* 4. Location pin + dotted route */}
                <g transform="translate(174, 13) rotate(-6)" stroke="rgba(243,242,238,0.18)" strokeWidth="1.25" fill="none" strokeLinecap="round">
                  <path d="M11 26s-7-7.2-7-13a7 7 0 1 1 14 0c0 5.8-7 13-7 13z" />
                  <circle cx="11" cy="13" r="2.3" />
                  <path d="M19 25 Q28 20 36 27" strokeDasharray="2 3" stroke="rgba(243,242,238,0.14)" />
                </g>
                {/* 5. Shield & Check */}
                <g transform="translate(224, 17) rotate(8)" stroke="rgba(243,242,238,0.16)" strokeWidth="1.25" fill="none" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M10 1L2 4.5v6.2c0 5.2 3.4 9.9 8 11.3 4.6-1.4 8-6.1 8-11.3V4.5L10 1z" />
                  <path d="M6.8 11.2l2.2 2.2 4.3-4.4" stroke="rgba(82,209,196,0.34)" />
                </g>
                {/* 6. Compass / Lifebuoy */}
                <g transform="translate(274, 18) rotate(-12)" stroke="rgba(243,242,238,0.16)" strokeWidth="1.25" fill="none" strokeLinecap="round">
                  <circle cx="11" cy="11" r="9.5" />
                  <circle cx="11" cy="11" r="4" />
                  <line x1="11" y1="1.5" x2="11" y2="7" />
                  <line x1="11" y1="15" x2="11" y2="20.5" />
                  <line x1="1.5" y1="11" x2="7" y2="11" />
                  <line x1="15" y1="11" x2="20.5" y2="11" />
                </g>
                <circle cx="52" cy="52" r="1.4" fill="rgba(243,242,238,0.18)" />
                <circle cx="162" cy="14" r="1.3" fill="rgba(239,83,80,0.3)" />
                <circle cx="258" cy="54" r="1.4" fill="rgba(82,209,196,0.28)" />
                <path d="M306 49l4 4m0-4l-4 4" stroke="rgba(243,242,238,0.16)" strokeWidth="1.1" strokeLinecap="round" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#crisis-nav-doodles)" />
          </svg>
        </div>

        <div className="header-inner">
          <Link className="brand brand-dark" to="/" onClick={() => setMenuOpen(false)}>
            <span className="brand-mark brand-mark-dark" aria-hidden="true">
              ✳
            </span>
            <span>
              Crisis<span className="brand-light-dark">Connect</span>
            </span>
          </Link>

          <nav className="nav-links nav-links-dark" aria-label="Main navigation">
            <NavLink to="/home">HOME</NavLink>
            <NavLink to="/emergencies">REPORTS</NavLink>
            <NavLink to="/shelters">SHELTERS</NavLink>
            <NavLink to="/volunteers">VOLUNTEERS</NavLink>
            <NavLink to="/lost-found">LOST &amp; FOUND</NavLink>
            <NavLink to="/about">ABOUT</NavLink>
          </nav>

          <div className="header-actions">
            <button type="button" className="btn btn-red btn-sm" onClick={() => setSosOpen(true)}>
              <PhoneCall size={13} /> SOS
            </button>

            {isAuthenticated ? (
              <>
                <div style={{ position: "relative" }}>
                  <button
                    type="button"
                    className="btn btn-dark-ghost btn-sm"
                    onClick={() => setNotifOpen((prev) => !prev)}
                    aria-label="Notifications"
                  >
                    <Bell size={14} />
                    {unreadCount > 0 && <span className="notif-count-badge">{unreadCount}</span>}
                  </button>

                  {notifOpen && (
                    <div className="notif-dropdown">
                      <div className="notif-dropdown-head">
                        <strong>Notifications ({unreadCount} unread)</strong>
                        {unreadCount > 0 && (
                          <button type="button" className="notif-mark-all" onClick={handleMarkAllRead}>
                            <CheckCheck size={13} /> Mark all read
                          </button>
                        )}
                      </div>
                      <div className="notif-list">
                        {notifications.length === 0 ? (
                          <div className="notif-empty">No notifications yet.</div>
                        ) : (
                          notifications.map((n) => (
                            <button
                              key={n._id}
                              type="button"
                              className={`notif-item ${n.read ? "" : "is-unread"}`}
                              onClick={() => handleMarkRead(n)}
                            >
                              <div className="notif-item-title">{n.title}</div>
                              <div className="notif-item-msg">{n.message}</div>
                              <div className="notif-item-time">{formatDateTime(n.createdAt)}</div>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <Link className="btn btn-dark-ghost btn-sm" to="/dashboard">
                  <LayoutDashboard size={14} /> Dashboard
                </Link>
                {isAdmin && (
                  <Link className="btn btn-dark-alabaster btn-sm" to="/admin">
                    <ShieldCheck size={14} /> Admin
                  </Link>
                )}
                <Link className="btn btn-dark-ghost btn-sm" to="/profile" title={user?.name}>
                  <User size={14} /> {user?.name?.split(" ")[0]}
                </Link>
                <button type="button" className="btn btn-dark-danger btn-sm" onClick={handleLogout}>
                  <LogOut size={14} />
                </button>
              </>
            ) : (
              <>
                <Link className="btn btn-dark-ghost btn-sm" to="/login">
                  LOGIN
                </Link>
                <Link className="btn btn-dark-alabaster btn-sm" to="/register">
                  REGISTER
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="mobile-menu-btn mobile-menu-btn-dark"
            aria-label="Toggle navigation menu"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        {menuOpen && (
          <div className="mobile-drawer mobile-drawer-dark">
            <NavLink to="/home" onClick={() => setMenuOpen(false)}>
              HOME
            </NavLink>
            <NavLink to="/emergencies" onClick={() => setMenuOpen(false)}>
              EMERGENCY REPORTS
            </NavLink>
            <NavLink to="/shelters" onClick={() => setMenuOpen(false)}>
              RELIEF SHELTERS
            </NavLink>
            <NavLink to="/volunteers" onClick={() => setMenuOpen(false)}>
              VOLUNTEERS
            </NavLink>
            <NavLink to="/lost-found" onClick={() => setMenuOpen(false)}>
              LOST &amp; FOUND
            </NavLink>
            <NavLink to="/about" onClick={() => setMenuOpen(false)}>
              ABOUT US
            </NavLink>
            <button
              type="button"
              className="btn btn-red btn-sm"
              onClick={() => {
                setMenuOpen(false);
                setSosOpen(true);
              }}
            >
              <PhoneCall size={14} /> EMERGENCY SOS HELPLINES
            </button>
            <hr style={{ border: "none", borderTop: "1px solid rgba(255,255,255,0.12)", margin: "6px 0" }} />
            {isAuthenticated ? (
              <>
                <Link className="btn btn-dark-ghost btn-sm" to="/dashboard" onClick={() => setMenuOpen(false)}>
                  User Dashboard
                </Link>
                {isAdmin && (
                  <Link className="btn btn-dark-alabaster btn-sm" to="/admin" onClick={() => setMenuOpen(false)}>
                    Admin Panel
                  </Link>
                )}
                <Link className="btn btn-dark-ghost btn-sm" to="/profile" onClick={() => setMenuOpen(false)}>
                  My Profile
                </Link>
                <button type="button" className="btn btn-dark-danger btn-sm" onClick={handleLogout}>
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link className="btn btn-dark-ghost btn-sm" to="/login" onClick={() => setMenuOpen(false)}>
                  LOGIN
                </Link>
                <Link className="btn btn-dark-alabaster btn-sm" to="/register" onClick={() => setMenuOpen(false)}>
                  REGISTER
                </Link>
              </>
            )}
          </div>
        )}
      </header>
      <div className="top-strip top-strip-editorial">
        <span className="enter-sub-tag">LIVE</span>
        <span>CRISIS CONNECT CIVIC NETWORK • VERIFIED DISPATCH &amp; VOLUNTEER MOBILIZATION</span>
      </div>
      <SosModal open={sosOpen} onClose={() => setSosOpen(false)} />
    </>
  );
}
