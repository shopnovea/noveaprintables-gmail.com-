
import Link from "next/link";

export const metadata = {
  title: "Creative Studio | NOVÉA ODELIS",
  description: "Color, draw, upload and personalize your own creations with NOVÉA Creative Studio.",
};

const options = [
  {
    icon: "🎨",
    title: "Color a Design",
    description: "Bring a NOVÉA coloring design to life.",
    button: "Start Coloring",
    color: "#EADCE5",
    href: "/creative-studio/gallery"
  },
  {
    icon: "🖌️",
    title: "Create Your Own",
    description: "Start with a blank canvas and make something unique.",
    button: "Start Creating",
    color: "#BFD3E3",
    href: "/creative-studio/editor"
  },
  {
    icon: "📷",
    title: "Upload Your Own",
    description: "Personalize your favorite photo or original artwork.",
    button: "Upload Artwork",
    color: "#EEE5D8",
    href: "/creative-studio/editor"
  },
  {
    icon: "🎁",
    title: "Create a Keepsake",
    description: "Turn your artwork into personalized gifts and everyday treasures.",
    button: "Explore Products",
    color: "#E0E6D9",
    href: "/creative-studio/products"
  },
];

export default function CreativeStudioPage() {
  return (
    <main style={{
      maxWidth: 1100,
      margin: "0 auto",
      padding: "24px 20px 40px",
      color: "#652C46"
    }}>

      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 12,
        marginBottom: 16
      }}>

        <Link href="/" style={{
          display: "inline-block",
          color: "#652C46",
          fontWeight: 600
        }}>
          ← Back to Shop
        </Link>

        <Link href="/my-designs" style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#652C46",
          color: "#FFF7ED",
          borderRadius: 24,
          padding: "10px 20px",
          minHeight: 44,
          fontWeight: 600,
          textDecoration: "none",
          boxSizing: "border-box"
        }}>
          My Designs
        </Link>

      </div>

      <header style={{
        textAlign: "center",
        marginBottom: 24
      }}>

        <h1 style={{
          fontFamily: "Georgia, serif",
          fontSize: "clamp(28px, 5vw, 42px)",
          margin: "8px 0"
        }}>
          NOVÉA Creative Studio
        </h1>

        <p style={{
          fontFamily: "Georgia, serif",
          fontStyle: "italic",
          fontSize: 20,
          margin: "8px 0"
        }}>
          Imagine it. Create it. Make it yours.
        </p>

        <p style={{
          color: "#492D35",
          lineHeight: 1.6
        }}>
          Color, design or personalize your own artwork. Free to create.
        </p>

      </header>

      <section
        aria-label="Choose how to create"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 230px), 1fr))",
          gap: 16
        }}
      >

        {options.map(option => (
          <Link
            key={option.title}
            href={option.href}
            style={{
              background: option.color,
              borderRadius: 12,
              padding: "24px 18px",
              textAlign: "center",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              minHeight: 230,
              color: "#492D35",
              textDecoration: "none"
            }}
          >

            <span aria-hidden="true" style={{
              fontSize: 42
            }}>
              {option.icon}
            </span>

            <h2 style={{
              fontFamily: "Georgia, serif",
              fontSize: 23,
              margin: "12px 0 4px",
              color: "#652C46"
            }}>
              {option.title}
            </h2>

            <p style={{
              flex: 1,
              lineHeight: 1.5,
              margin: "8px 0 18px"
            }}>
              {option.description}
            </p>

            {option.title === "Create a Keepsake" && (
              <span style={{
                fontSize: 12,
                fontWeight: 600,
                marginBottom: 12
              }}>
                COMING SOON
              </span>
            )}

            <span style={{
              background: "#652C46",
              color: "#FFF7ED",
              borderRadius: 24,
              padding: "12px 20px",
              fontWeight: 600
            }}>
              {option.button}
            </span>

          </Link>
        ))}

      </section>

      <p style={{
        textAlign: "center",
        marginTop: 28,
        fontFamily: "Georgia, serif",
        fontStyle: "italic"
      }}>
        Your creativity. Your colors. Your imagination. ♡
      </p>

    </main>
  );
}
