import { useState, useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Header from "./components/Header";
import { ToastProvider } from "./components/Toast";
import Login from "./pages/Login";
import Home from "./pages/Home";
import PostCreate from "./pages/PostCreate";
import PostDetail from "./pages/PostDetail";
import PostEdit from "./pages/PostEdit";
import MyPage from "./pages/MyPage";
import Board from "./pages/Board";

export default function App() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const saved = localStorage.getItem("ai_tsukaou_user");
    if (saved) setUser(JSON.parse(saved));
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
    localStorage.setItem("ai_tsukaou_user", JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem("ai_tsukaou_user");
  };

  if (!user) return <Login onLogin={handleLogin} />;

  return (
    <ToastProvider>
      <div className="app">
        <Header user={user} onLogout={handleLogout} />
        <main className="main">
          <Routes>
            <Route path="/" element={<Home user={user} />} />
            <Route path="/new" element={<PostCreate user={user} />} />
            <Route path="/posts/:id" element={<PostDetail user={user} />} />
            <Route path="/posts/:id/edit" element={<PostEdit user={user} />} />
            <Route path="/mypage" element={<MyPage user={user} />} />
            <Route path="/board" element={<Board />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </main>
      </div>
    </ToastProvider>
  );
}
