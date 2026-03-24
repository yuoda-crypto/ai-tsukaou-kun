import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";

const AI_OPTIONS = [
  "ChatGPT",
  "Claude",
  "GitHub Copilot",
  "Gemini",
  "Perplexity",
  "Cursor",
  "その他",
];

export default function PostEdit({ user }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [title, setTitle] = useState("");
  const [aiTools, setAiTools] = useState([]);
  const [otherTool, setOtherTool] = useState("");
  const [description, setDescription] = useState("");
  const [howToSetup, setHowToSetup] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [existingAttachments, setExistingAttachments] = useState([]);
  const [removeIds, setRemoveIds] = useState([]);
  const [newFiles, setNewFiles] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/posts/${id}?current_user_id=${user.id}`);
        const post = await res.json();
        if (post.author.id !== user.id) { navigate("/"); return; }
        setTitle(post.title);
        setDescription(post.description);
        setHowToSetup(post.how_to_setup);
        setYoutubeUrl(post.youtube_url || "");
        setExistingAttachments(post.attachments);

        const tools = post.ai_tools.split(",").map((t) => t.trim());
        const known = [];
        let other = "";
        for (const t of tools) {
          if (AI_OPTIONS.includes(t)) known.push(t);
          else other = t;
        }
        if (other) { known.push("その他"); setOtherTool(other); }
        setAiTools(known);
      } catch {
        navigate("/");
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const toggleTool = (tool) => {
    setAiTools((prev) =>
      prev.includes(tool) ? prev.filter((t) => t !== tool) : [...prev, tool]
    );
  };

  const addFiles = (files) => setNewFiles((prev) => [...prev, ...Array.from(files)]);
  const removeNewFile = (index) => setNewFiles((prev) => prev.filter((_, i) => i !== index));

  const toggleRemoveExisting = (attId) => {
    setRemoveIds((prev) =>
      prev.includes(attId) ? prev.filter((id) => id !== attId) : [...prev, attId]
    );
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || aiTools.length === 0 || !description.trim() || !howToSetup.trim()) {
      setError("必須項目を入力してください");
      return;
    }
    setSaving(true);
    setError("");

    const tools = aiTools.includes("その他") && otherTool.trim()
      ? [...aiTools.filter((t) => t !== "その他"), otherTool.trim()]
      : aiTools.filter((t) => t !== "その他");

    const formData = new FormData();
    formData.append("title", title.trim());
    formData.append("ai_tools", tools.join(", "));
    formData.append("description", description.trim());
    formData.append("how_to_setup", howToSetup.trim());
    formData.append("youtube_url", youtubeUrl.trim());
    formData.append("user_id", user.id);
    if (removeIds.length) formData.append("remove_attachment_ids", removeIds.join(","));
    for (const file of newFiles) formData.append("files", file);

    try {
      const res = await fetch(`/api/posts/${id}`, { method: "PUT", body: formData });
      if (!res.ok) throw new Error("更新に失敗しました");
      navigate(`/posts/${id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loading">読み込み中...</div>;

  return (
    <div className="create-page">
      <Link to={`/posts/${id}`} className="back-link">← 投稿に戻る</Link>
      <h1>投稿を編集する</h1>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>タイトル *</label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>

        <div className="form-group">
          <label>使用したAIツール *（複数選択OK）</label>
          <div className="tool-chips">
            {AI_OPTIONS.map((tool) => (
              <button
                key={tool}
                type="button"
                className={`tool-chip ${aiTools.includes(tool) ? "selected" : ""}`}
                onClick={() => toggleTool(tool)}
              >
                {tool}
              </button>
            ))}
          </div>
          {aiTools.includes("その他") && (
            <input
              type="text"
              placeholder="AIツール名を入力"
              value={otherTool}
              onChange={(e) => setOtherTool(e.target.value)}
              style={{ marginTop: "10px" }}
            />
          )}
        </div>

        <div className="form-group">
          <label>何を自動化・開発したか *</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>

        <div className="form-group">
          <label>導入方法 *</label>
          <textarea value={howToSetup} onChange={(e) => setHowToSetup(e.target.value)} />
        </div>

        <div className="form-group">
          <label>YouTube URL（任意）</label>
          <input type="url" value={youtubeUrl} onChange={(e) => setYoutubeUrl(e.target.value)} />
        </div>

        <div className="form-group">
          <label>添付ファイル</label>

          {existingAttachments.length > 0 && (
            <div className="file-list" style={{ marginBottom: "12px" }}>
              {existingAttachments.map((a) => (
                <span
                  key={a.id}
                  className="file-chip"
                  style={{ opacity: removeIds.includes(a.id) ? 0.4 : 1, textDecoration: removeIds.includes(a.id) ? "line-through" : "none" }}
                >
                  {a.filename}
                  <button
                    type="button"
                    className="file-chip-remove"
                    onClick={() => toggleRemoveExisting(a.id)}
                    title={removeIds.includes(a.id) ? "削除を取消" : "削除する"}
                  >
                    {removeIds.includes(a.id) ? "+" : "x"}
                  </button>
                </span>
              ))}
            </div>
          )}

          <div
            className={`file-drop-zone ${dragging ? "dragging" : ""}`}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
          >
            <div className="file-drop-label">新しいファイルを追加</div>
            <div className="file-drop-sublabel">クリック or ドラッグ＆ドロップ</div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              style={{ display: "none" }}
              onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }}
            />
          </div>
          {newFiles.length > 0 && (
            <div className="file-list">
              {newFiles.map((f, i) => (
                <span key={i} className="file-chip">
                  {f.name}
                  <button type="button" className="file-chip-remove" onClick={() => removeNewFile(i)}>x</button>
                </span>
              ))}
            </div>
          )}
        </div>

        {error && <p className="error-msg">{error}</p>}

        <button className="btn-primary" type="submit" disabled={saving}>
          {saving ? "保存中..." : "更新する"}
        </button>
      </form>
    </div>
  );
}
