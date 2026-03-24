const COLORS = [
  "#f472b6", "#a78bfa", "#60a5fa", "#34d399",
  "#fbbf24", "#fb923c", "#f87171", "#818cf8",
  "#2dd4bf", "#e879f9", "#38bdf8", "#4ade80",
];

function getColor(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return COLORS[Math.abs(hash) % COLORS.length];
}

function getInitial(name) {
  return name ? name.charAt(0) : "?";
}

export default function Avatar({ name, size = "" }) {
  return (
    <span
      className={`avatar ${size === "sm" ? "avatar-sm" : size === "lg" ? "avatar-lg" : ""}`}
      style={{ background: getColor(name || "") }}
    >
      {getInitial(name)}
    </span>
  );
}
