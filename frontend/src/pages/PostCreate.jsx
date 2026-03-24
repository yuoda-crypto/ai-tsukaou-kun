import { useState, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";

const AI_OPTIONS = [
  "ChatGPT",
  "Claude",
  "GitHub Copilot",
  "Gemini",
  "Perplexity",
  "Cursor",
  "その他",
];

export default function PostCreate({ user }) {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [title, setTitle] = useState("");
  const [aiTools, setAiTools] = useState([]);
  const [otherTool, setOtherTool] = useState("");
  const [description, setDescription] = useState("");
  const [howToSetup, setHowToSetup] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [files, setFiles] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const toggleTool = (tool) => {
    setAiTools((prev) =>
      prev.includes(tool) ? prev.filter((t) => t !== tool) : [...prev, tool]
    );
  };

  const addFiles = (newFiles) => {
    setFiles((prev) => [...prev, ...Array.from(newFiles)]);
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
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
    setLoading(true);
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
    for (const file of files) {
      formData.append("files", file);
    }

    try {
      const res = await fetch("/api/posts", { method: "POST", body: formData });
      if (!res.ok) throw new Error("投稿に失敗しました");
      const data = await res.json();
      navigate(`/posts/${data.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="create-page">
      <Link to="/" className="back-link">← 一覧に戻る</Link>
      <h1>AI活用事例を投稿する</h1>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>タイトル *</label>
          <input
            type="text"
            placeholder="例: GSCレポート自動生成ツール"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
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
          <textarea
            placeholder={"どんな業務をAIで効率化しましたか？\n具体的に書くと他の人も真似しやすくなります"}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>導入方法 *</label>
          <textarea
            placeholder={"他の人が使い始めるための手順を書いてください\n例:\n1. ChatGPTにこのプロンプトを貼る\n2. CSVファイルをアップロード\n3. 出力結果をコピーして完了"}
            value={howToSetup}
            onChange={(e) => setHowToSetup(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>YouTube URL（任意）</label>
          <input
            type="url"
            placeholder="https://www.youtube.com/watch?v=..."
            value={youtubeUrl}
            onChange={(e) => setYoutubeUrl(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>ファイル添付（任意・複数OK）</label>
          <div
            className={`file-drop-zone ${dragging ? "dragging" : ""}`}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
          >
            <div className="file-drop-label">
              ここをクリック or ドラッグ＆ドロップ
            </div>
            <div className="file-drop-sublabel">
              画像・PDF・ドキュメントなど何でもOK
            </div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              style={{ display: "none" }}
              onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }}
            />
          </div>
          {files.length > 0 && (
            <div className="file-list">
              {files.map((f, i) => (
                <span key={i} className="file-chip">
                  {f.name}
                  <button type="button" className="file-chip-remove" onClick={() => removeFile(i)}>
                    x
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {error && <p className="error-msg">{error}</p>}

        <button className="btn-primary" type="submit" disabled={loading}>
          {loading ? "投稿中..." : "投稿する"}
        </button>
      </form>
    </div>
  );
}
