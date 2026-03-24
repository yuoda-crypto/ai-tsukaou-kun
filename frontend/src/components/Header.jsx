import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Avatar from "./Avatar";

export default function Header({ user, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  const close = () => setMenuOpen(false);

  return (
    <>
      <header className="header">
        <Link to="/" className="header-logo">AI使おう君</Link>
        <nav className="header-nav">
          <Link to="/">一覧</Link>
          <Link to="/new">投稿する</Link>
          <Link to="/board">みんなの声</Link>
          <Link to="/mypage">マイページ</Link>
          <span className="header-user">{user.name}</span>
          <button className="btn-logout" onClick={onLogout}>ログアウト</button>
        </nav>
        <button className="hamburger" onClick={() => setMenuOpen(true)}>
          &#9776;
        </button>
      </header>

      <div
        className={`mobile-menu-overlay ${menuOpen ? "open" : ""}`}
        onClick={close}
      />
      <div className={`mobile-menu ${menuOpen ? "open" : ""}`}>
        <button className="mobile-menu-close" onClick={close}>&#10005;</button>
        <div className="mobile-menu-user">
          <Avatar name={user.name} />
          <div>
            <div style={{ fontWeight: 700, color: "#3d3d5c" }}>{user.name}</div>
            <div style={{ fontSize: "12px", color: "#8b8baa" }}>{user.email}</div>
          </div>
        </div>
        <div className="mobile-menu-links">
          <Link to="/" onClick={close}>一覧</Link>
          <Link to="/new" onClick={close}>投稿する</Link>
          <Link to="/board" onClick={close}>みんなの声</Link>
          <Link to="/mypage" onClick={close}>マイページ</Link>
        </div>
        <button className="mobile-menu-logout" onClick={() => { onLogout(); close(); }}>
          ログアウト
        </button>
      </div>
    </>
  );
}
