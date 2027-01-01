export default function NotFound() {
  return (
    <main style={{ minHeight: "100vh", background: "#1C2120", color: "#fff", fontFamily: "Space Grotesk, sans-serif", padding: "4rem 1.5rem" }}>
      <p style={{ letterSpacing: "0.16em", textTransform: "uppercase", color: "#7E908C", fontSize: 12 }}>404</p>
      <h1>That page is not here.</h1>
      <p><a href="/" style={{ color: "#2DA8FF" }}>Return home</a></p>
    </main>
  );
}
