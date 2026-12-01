import Link from "next/link";

export const metadata = {
  title: "Creative Studio | NOVÉA ODELIS",
  description:
    "Color, draw, upload and personalize your own creations with NOVÉA Creative Studio.",
};

const options = [
  {
    icon: "🎨",
    title: "Color a Design",
    description:
      "Choose a NOVÉA coloring design and bring it to life with your favorite colors.",
    button: "Start Coloring",
    color: "#EADCE5",
  },
  {
    icon: "🖌️",
    title: "Create Your Own",
    description:
      "Start with a blank canvas and create something completely unique with drawings, text and colors.",
    button: "Start Creating",
    color: "#BFD3E3",
  },
  {
    icon: "📷",
    title: "Upload Your Own",
    description:
      "Upload your favorite photo, original artwork or special memory and make it your own.",
    button: "Upload Artwork",
    color: "#EEE5D8",
  },
];

export default function CreativeStudioPage() {
  return (
    <main
      style={{
        maxWidth: "1200px",
        margin: "0 auto",
        padding: "30px 20px 60px",
        color: "#403A38",
      }}
    >
      <Link
        href="/"
        style={{
          display: "inline-block",
          marginBottom: "24px",
          color: "#403A38",
          textDecoration: "none",
          fontWeight: 600,
        }}
      >
        ← Back to Shop
      </Link>

      <section
        style={{
          background: "#F4EFE8",
          borderRadius: "20px",
          padding: "40px 20px",
          textAlign: "center",
          marginBottom: "30px",
        }}
      >
        <p style={{ letterSpacing: "3px", fontSize: "13px" }}>
          IMAGINE • CREATE • PERSONALIZE
        </p>

        <h1
          style={{
            fontSize: "clamp(30px, 5vw, 46px)",
            margin: "15px 0",
          }}
        >
          NOVÉA Creative Studio
        </h1>

        <h2 style={{ fontSize: "21px", fontWeight: 400 }}>
          Imagine it. Create it. Make it yours.
        </h2>

        <p style={{ lineHeight: 1.7 }}>
          A little imagination can become something extraordinary.
          Color, design or upload your own artwork and create
          something uniquely yours.
        </p>
      </section>

      <h2 style={{ textAlign: "center", marginBottom: "24px" }}>
        How Would You Like to Create?
      </h2>

      <section
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
          gap: "20px",
        }}
      >
        {options.map((option) => (
          <article
            key={option.title}
            style={{
              background: option.color,
              borderRadius: "18px",
              padding: "30px 24px",
              textAlign: "center",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              minHeight: "280px",
            }}
          >
            <div style={{ fontSize: "42px" }}>
              {option.icon}
            </div>

            <h2 style={{ fontSize: "23px" }}>
              {option.title}
            </h2>

            <p style={{ lineHeight: 1.7, flex: 1 }}>
              {option.description}
            </p>

            <button
              disabled
              style={{
                background: "#FFFFFF",
                color: "#403A38",
                border: "none",
                borderRadius: "10px",
                padding: "13px 24px",
                fontWeight: 600,
                cursor: "not-allowed",
              }}
            >
              {option.button} — Coming Soon
            </button>
          </article>
        ))}
      </section>

      <section
        style={{
          marginTop: "40px",
          background: "#F4EFE8",
          borderRadius: "20px",
          padding: "30px 20px",
          textAlign: "center",
        }}
      >
        <h2>From Imagination to Keepsake</h2>

        <p style={{ lineHeight: 1.7 }}>
          Turn your original creations into personalized gifts,
          everyday favorites and meaningful keepsakes.
        </p>

        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(120px, 1fr))",
            gap: "20px",
            marginTop: "25px",
          }}
        >
          {[
            ["☕", "Mugs"],
            ["👜", "Tote Bags"],
            ["👕", "T-Shirts"],
            ["🛋️", "Pillows"],
            ["🧩", "Puzzles"],
            ["🖼️", "Wall Art"],
          ].map(([icon, name]) => (
            <div key={name}>
              <div style={{ fontSize: "36px" }}>{icon}</div>
              <p>{name}</p>
            </div>
          ))}
        </div>

        <p style={{ marginTop: "25px", fontStyle: "italic" }}>
          Personalized products coming soon.
        </p>
      </section>

      <p
        style={{
          textAlign: "center",
          marginTop: "35px",
          fontStyle: "italic",
        }}
      >
        Your creativity. Your colors. Your keepsake.
      </p>
    </main>
  );
}
