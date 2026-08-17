import Link from "next/link";

export default function ItemNotFound() {
  return (
    <div
      style={{
        maxWidth: 480,
        margin: "5rem auto",
        padding: "2rem",
        textAlign: "center",
      }}
    >
      <p style={{ fontSize: "2rem", marginBottom: "1rem" }}>🏷️</p>
      <h1
        style={{
          fontFamily: "Georgia, serif",
          fontSize: "1.4rem",
          marginBottom: "0.75rem",
        }}
      >
        Item not found
      </h1>
      <p style={{ color: "var(--text-muted)", marginBottom: "2rem" }}>
        This QR tag may point to an item that hasn&apos;t been added to the
        demo catalogue yet.
      </p>
      <Link href="/shopkeeper" style={{ color: "var(--accent)" }}>
        View inventory →
      </Link>
    </div>
  );
}
