import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Avatar from "../components/Avatar";

export default function MyPage({ user }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/mypage/${user.id}`);
        setData(await res.json());
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    })();
  }, [user.id]);

  if (loading) return <div className="loading">読み込み中...</div>;
  if (!data) return <div className="empty-state"><h2>データの取得に失敗しました</h2></div>;

  return (
    <div>
      <div className="mypage-header">
        <div className="mypage-profile">
          <Avatar name={data.user.name} size="lg" />
          <h1>{data.user.name} さんのマイページ</h1>
        </div>
        <div className="mypage-stats">
          <div className="stat-box">
            <div className="stat-number">{data.posts.length}</div>
            <div className="stat-label">投稿数</div>
          </div>
          <div className="stat-box">
            <div className="stat-number">{data.total_likes}</div>
            <div className="stat-label">もらったいいね</div>
          </div>
          <div className="stat-box">
            <div className="stat-number">{data.total_adoptions}</div>
            <div className="stat-label">導入された数</div>
          </div>
        </div>
      </div>

      {data.posts.length === 0 ? (
        <div className="empty-state">
          <h2>まだ投稿がありません</h2>
          <p><Link to="/new" className="btn-link">最初の投稿をしてみましょう</Link></p>
        </div>
      ) : (
        data.posts.map((post) => (
          <Link to={`/posts/${post.id}`} key={post.id} style={{ textDecoration: "none" }}>
            <div className="post-card">
              <div className="post-card-header">
                <div>
                  <h3>{post.title}</h3>
                  <span className="post-card-meta">
                    {new Date(post.created_at).toLocaleDateString("ja-JP")}
                  </span>
                </div>
              </div>
              <div>
                {post.ai_tools.split(",").map((tool, i) => (
                  <span key={i} className="ai-tag">{tool.trim()}</span>
                ))}
              </div>
              <div className="post-card-actions" style={{ marginTop: "12px" }}>
                <span className="action-btn" style={{ cursor: "default" }}>
                  {"\u2665"} {post.like_count}
                </span>
                <span className="action-btn active-adopt" style={{ cursor: "default" }}>
                  導入 {post.adoption_count}人
                </span>
              </div>
              {post.adopters.length > 0 && (
                <div className="adopter-list">
                  <span style={{ fontSize: "13px", color: "#8b8baa" }}>導入者:</span>{" "}
                  {post.adopters.map((a) => (
                    <span key={a.id} className="adopter-chip">{a.name}</span>
                  ))}
                </div>
              )}
            </div>
          </Link>
        ))
      )}
    </div>
  );
}
