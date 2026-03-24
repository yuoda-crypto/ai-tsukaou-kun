import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Avatar from "../components/Avatar";
import { useToast } from "../components/Toast";

export default function Home({ user }) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("new");
  const navigate = useNavigate();
  const toast = useToast();

  const fetchPosts = async (query = "", sortBy = sort) => {
    try {
      const params = new URLSearchParams({ current_user_id: user.id, sort: sortBy });
      if (query.trim()) params.append("search", query.trim());
      const res = await fetch(`/api/posts?${params}`);
      setPosts(await res.json());
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchPosts(); }, []);

  useEffect(() => {
    const timer = setTimeout(() => fetchPosts(search, sort), 300);
    return () => clearTimeout(timer);
  }, [search, sort]);

  const handleLike = async (e, postId) => {
    e.stopPropagation();
    const res = await fetch(`/api/posts/${postId}/like?user_id=${user.id}`, { method: "POST" });
    const data = await res.json();
    toast(data.liked ? "いいねしました！" : "いいねを取り消しました", "like");
    fetchPosts(search, sort);
  };

  const handleAdopt = async (e, postId) => {
    e.stopPropagation();
    const res = await fetch(`/api/posts/${postId}/adopt?user_id=${user.id}`, { method: "POST" });
    const data = await res.json();
    toast(data.adopted ? "導入しました！" : "導入を取り消しました", "adopt");
    fetchPosts(search, sort);
  };

  if (loading) return <div className="loading">読み込み中...</div>;

  return (
    <div>
      <div className="search-sort-bar">
        <div className="search-bar">
          <span className="search-icon">&#128269;</span>
          <input
            type="text"
            placeholder="キーワードで検索... 例: メール 自動化"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="sort-select"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="new">新着順</option>
          <option value="likes">いいね順</option>
          <option value="adoptions">導入数順</option>
        </select>
      </div>

      {posts.length === 0 ? (
        <div className="empty-state">
          <h2>{search ? "検索結果が見つかりません" : "まだ投稿がありません"}</h2>
          <p>
            {search ? (
              "別のキーワードで試してみてください"
            ) : (
              <>最初の投稿をしてみませんか？ <a className="btn-link" href="/new">投稿する</a></>
            )}
          </p>
        </div>
      ) : (
        posts.map((post) => (
          <div
            key={post.id}
            className="post-card"
            onClick={() => navigate(`/posts/${post.id}`)}
          >
            <div className="post-card-header">
              <div className="post-card-author">
                <Avatar name={post.author.name} size="sm" />
                <div>
                  <h3>{post.title}</h3>
                  <span className="post-card-meta">
                    {post.author.name} ・ {new Date(post.created_at).toLocaleDateString("ja-JP")}
                  </span>
                </div>
              </div>
            </div>
            <div>
              {post.ai_tools.split(",").map((tool, i) => (
                <span key={i} className="ai-tag">{tool.trim()}</span>
              ))}
            </div>
            <p className="post-card-desc">{post.description}</p>
            <div className="post-card-actions">
              <button
                className={`action-btn ${post.liked_by_me ? "active-like" : ""}`}
                onClick={(e) => handleLike(e, post.id)}
              >
                {post.liked_by_me ? "\u2665" : "\u2661"} {post.like_count}
              </button>
              {post.author.id !== user.id && (
                <button
                  className={`action-btn ${post.adopted_by_me ? "active-adopt" : ""}`}
                  onClick={(e) => handleAdopt(e, post.id)}
                >
                  {post.adopted_by_me ? "\u2713 導入済み" : "導入した！"} {post.adoption_count}
                </button>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
