import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import Avatar from "../components/Avatar";
import { useToast } from "../components/Toast";

function extractYoutubeId(url) {
  if (!url) return null;
  const match = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([^&?\s]+)/
  );
  return match ? match[1] : null;
}

export default function PostDetail({ user }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showDelete, setShowDelete] = useState(false);

  const fetchPost = async () => {
    try {
      const res = await fetch(`/api/posts/${id}?current_user_id=${user.id}`);
      if (!res.ok) throw new Error();
      setPost(await res.json());
    } catch {
      setPost(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchPost(); }, [id]);

  const handleLike = async () => {
    const res = await fetch(`/api/posts/${id}/like?user_id=${user.id}`, { method: "POST" });
    const data = await res.json();
    toast(data.liked ? "いいねしました！" : "いいねを取り消しました", "like");
    fetchPost();
  };

  const handleAdopt = async () => {
    const res = await fetch(`/api/posts/${id}/adopt?user_id=${user.id}`, { method: "POST" });
    const data = await res.json();
    toast(data.adopted ? "導入しました！" : "導入を取り消しました", "adopt");
    fetchPost();
  };

  const handleDelete = async () => {
    await fetch(`/api/posts/${id}?user_id=${user.id}`, { method: "DELETE" });
    toast("投稿を削除しました", "info");
    navigate("/");
  };

  if (loading) return <div className="loading">読み込み中...</div>;
  if (!post) return <div className="empty-state"><h2>投稿が見つかりません</h2></div>;

  const youtubeId = extractYoutubeId(post.youtube_url);
  const isOwner = post.author.id === user.id;

  return (
    <div>
      <Link to="/" className="back-link">← 一覧に戻る</Link>
      <div className="post-detail">
        <h1>{post.title}</h1>
        <div className="post-detail-meta">
          <Avatar name={post.author.name} size="sm" />
          <span>{post.author.name} ・ {new Date(post.created_at).toLocaleDateString("ja-JP")}</span>
        </div>

        <div style={{ marginBottom: "16px" }}>
          {post.ai_tools.split(",").map((tool, i) => (
            <span key={i} className="ai-tag">{tool.trim()}</span>
          ))}
        </div>

        <h3 className="section-title">概要</h3>
        <div className="post-detail-body">{post.description}</div>

        {youtubeId && (
          <>
            <h3 className="section-title">動画</h3>
            <div className="youtube-embed">
              <iframe
                src={`https://www.youtube.com/embed/${youtubeId}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                title="YouTube"
              />
            </div>
          </>
        )}

        {post.youtube_url && !youtubeId && (
          <>
            <h3 className="section-title">参考リンク</h3>
            <a href={post.youtube_url} target="_blank" rel="noopener noreferrer" className="attachment-link">
              {post.youtube_url}
            </a>
          </>
        )}

        {post.attachments.length > 0 && (
          <>
            <h3 className="section-title">添付ファイル</h3>
            <div className="attachment-list">
              {post.attachments.map((a) => (
                <a key={a.id} href={a.filepath} target="_blank" rel="noopener noreferrer" className="attachment-link">
                  {a.filename}
                </a>
              ))}
            </div>
          </>
        )}

        <h3 className="section-title">導入方法</h3>
        <div className="setup-box">{post.how_to_setup}</div>

        <div className="detail-actions">
          <button
            className={`action-btn ${post.liked_by_me ? "active-like" : ""}`}
            onClick={handleLike}
          >
            {post.liked_by_me ? "\u2665" : "\u2661"} いいね {post.like_count}
          </button>
          {!isOwner && (
            <button
              className={`action-btn ${post.adopted_by_me ? "active-adopt" : ""}`}
              onClick={handleAdopt}
            >
              {post.adopted_by_me ? "\u2713 導入済み" : "導入した！"} {post.adoption_count}
            </button>
          )}
        </div>

        {isOwner && (
          <div className="owner-actions">
            <Link to={`/posts/${post.id}/edit`} className="btn-edit">編集する</Link>
            <button className="btn-delete" onClick={() => setShowDelete(true)}>削除する</button>
          </div>
        )}
      </div>

      {showDelete && (
        <div className="confirm-overlay" onClick={() => setShowDelete(false)}>
          <div className="confirm-dialog" onClick={(e) => e.stopPropagation()}>
            <h3>この投稿を削除しますか？</h3>
            <p>一度削除すると元に戻せません</p>
            <div className="confirm-buttons">
              <button className="btn-confirm-cancel" onClick={() => setShowDelete(false)}>キャンセル</button>
              <button className="btn-confirm-delete" onClick={handleDelete}>削除する</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
