import { useState, useEffect } from "react";
import { useToast } from "../components/Toast";

function timeAgo(dateStr) {
  const now = new Date();
  const date = new Date(dateStr);
  const diff = Math.floor((now - date) / 1000);
  if (diff < 60) return "たった今";
  if (diff < 3600) return `${Math.floor(diff / 60)}分前`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}時間前`;
  return `${Math.floor(diff / 86400)}日前`;
}

export default function Board() {
  const [posts, setPosts] = useState([]);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const toast = useToast();

  const fetchPosts = async () => {
    try {
      const res = await fetch("/api/board");
      setPosts(await res.json());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchPosts(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    setPosting(true);
    try {
      const res = await fetch("/api/board", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: content.trim() }),
      });
      if (!res.ok) {
        const data = await res.json();
        toast(data.detail || "投稿に失敗しました", "info");
        return;
      }
      setContent("");
      toast("投稿しました！", "adopt");
      fetchPosts();
    } catch {
      toast("投稿に失敗しました", "info");
    } finally {
      setPosting(false);
    }
  };

  return (
    <div>
      <div className="board-header">
        <h1>みんなの声</h1>
        <p className="board-subtitle">
          「こんな自動化ほしい！」を匿名で気軽に書き込もう（1週間で自動削除）
        </p>
      </div>

      <form className="board-form" onSubmit={handleSubmit}>
        <textarea
          className="board-input"
          placeholder={"例: メール返信のテンプレ自動生成ほしい...\n例: 毎月の売上レポート、AIで作れないかな？"}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          maxLength={500}
        />
        <div className="board-form-footer">
          <span className="board-char-count">{content.length}/500</span>
          <button className="board-submit" type="submit" disabled={posting || !content.trim()}>
            {posting ? "送信中..." : "匿名で投稿"}
          </button>
        </div>
      </form>

      {loading ? (
        <div className="loading">読み込み中...</div>
      ) : posts.length === 0 ? (
        <div className="empty-state">
          <h2>まだ書き込みがありません</h2>
          <p>最初の一言を投稿してみましょう！</p>
        </div>
      ) : (
        <div className="board-list">
          {posts.map((post) => (
            <div key={post.id} className="board-card">
              <div className="board-card-avatar">?</div>
              <div className="board-card-body">
                <p className="board-card-content">{post.content}</p>
                <span className="board-card-time">{timeAgo(post.created_at)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
