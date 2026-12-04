
import Link from "next/link";

export const metadata = {
  title: "Create a Keepsake | NOVÉA ODELIS",
};

const products = [
  {
    name: "Car Coasters",
    icon: "🚗",
    description: "Add a personal touch to your car.",
    color: "#EEE5D8",
  },
  {
    name: "Magnets",
    icon: "🧲",
    description: "Turn your artwork into a little everyday keepsake.",
    color: "#EADCE5",
  },
  {
    name: "Mouse Pads",
    icon: "🖱️",
    description: "Bring your creativity to your workspace.",
    color: "#BFD3E3",
    href: "/creative-studio/products/mouse-pad",
    price: "$14.99",
    shipping: "Free US Shipping",
  },
  {
    name: "Puzzles",
    icon: "🧩",
    description: "Turn your favorite artwork into a fun puzzle.",
    color: "#E0E6D9",
  },
  {
    name: "Stickers",
    icon: "🌸",
    description: "Make something uniquely yours.",
    color: "#F3E2D5",
  },
  {
    name: "Tote Bags",
    icon: "👜",
    description: "Carry your creativity wherever you go.",
    color: "#DDD5E5",
  },
];

export default function ProductsPage() {
  return (
    <main
      style={{
        maxWidth: 1100,
        margin: "0 auto",
        padding: "30px 20px 60px",
        color: "#403A36",
      }}
    >
      <Link
        href="/creative-studio"
        style={{
          color: "#403A36",
          textDecoration: "none",
          fontSize: 14,
        }}
      >
        ← Back to Creative Studio
      </Link>

      <section
        style={{
          textAlign: "center",
          padding: "35px 10px",
        }}
      >
        <h1 style={{ fontSize: 36, marginBottom: 12 }}>
          Create a Keepsake
        </h1>

        <p style={{ fontSize: 17, lineHeight: 1.6 }}>
          Your artwork. Your imagination. Your keepsake.
          <br />
          Turn your creativity into something you can hold.
        </p>

        <p style={{ fontSize: 14, color: "#74665E" }}>
          Create, personalize and preview your own unique products.
        </p>
      </section>

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(240px, 1fr))",
          gap: 20,
        }}
      >
        {products.map((product) => (
          <div
            key={product.name}
            style={{
              background: product.color,
              borderRadius: 16,
              padding: "30px 20px",
              textAlign: "center",
              minHeight: 280,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div style={{ fontSize: 48 }}>
              {product.icon}
            </div>

            <h2 style={{ fontSize: 22, margin: "14px 0 8px" }}>
              {product.name}
            </h2>

            <p style={{ fontSize: 15, lineHeight: 1.5 }}>
              {product.description}
            </p>

            {product.href ? (
              <>
                <p
                  style={{
                    fontSize: 22,
                    fontWeight: 700,
                    margin: "8px 0 4px",
                  }}
                >
                  {product.price}
                </p>

                <p
                  style={{
                    fontSize: 13,
                    margin: "0 0 16px",
                  }}
                >
                  {product.shipping}
                </p>

                <Link
                  href={product.href}
                  style={{
                    background: "#FFFFFF",
                    color: "#403A36",
                    padding: "12px 18px",
                    borderRadius: 24,
                    textDecoration: "none",
                    fontSize: 14,
                    fontWeight: 600,
                  }}
                >
                  Customize Your Mouse Pad
                </Link>
              </>
            ) : (
              <span
                style={{
                  fontSize: 12,
                  background: "#FFFFFF",
                  padding: "7px 15px",
                  borderRadius: 20,
                }}
              >
                Coming Soon
              </span>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}
