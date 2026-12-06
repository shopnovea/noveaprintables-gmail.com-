const collections = [
  { name: "Christmas", emoji: "🎄", count: 23, color: "#83A69A", href: "/holiday/christmas" },
  { name: "Thanksgiving", emoji: "🍂", count: 17, color: "#E4AD88", href: "/coloring-pages?collection=thanksgiving" },
];

export default function HolidayColoring() {
  return (
    <main style={{ minHeight: "100vh", background: "#FFF7ED", color: "#492D35", fontFamily: "Arial, sans-serif", padding: "32px 7% 70px", textAlign: "center" }}>
      <a href="/" style={{ color: "#652C46", textDecoration: "underline" }}>← BACK TO SHOP</a>
      <h1 style={{ fontFamily: "Georgia, serif", color: "#652C46", fontSize: "clamp(32px, 5vw, 44px)", fontWeight: "normal", margin: "40px 0 12px" }}>Holiday Coloring</h1>
      <p style={{ fontSize: "1.125rem", color: "#492D35" }}>Choose your favorite holiday collection.</p>
      <section aria-label="Holiday collections" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: "22px", maxWidth: "850px", margin: "36px auto" }}>
        {collections.map(item => (
          <a key={item.name} href={item.href} style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "235px", padding: "24px", borderRadius: "12px", background: item.color, color: "#492D35", textDecoration: "none" }}>
            <span aria-hidden="true" style={{ fontSize: "4.5rem" }}>{item.emoji}</span>
            <h2 style={{ fontFamily: "Georgia, serif", fontSize: "1.75rem", margin: "16px 0 6px" }}>{item.name}</h2>
            <span>{item.count} coloring pages</span>
          </a>
        ))}
      </section>
      <p style={{background:"#F5EDE3",borderRadius:14,padding:"18px 20px",maxWidth:680,margin:"0 auto 22px",lineHeight:1.6}}>
        <strong>New!</strong> Six free Christmas coloring pages are ready to print. <a href="/christmas-coloring-bonus" style={{color:"#652C46",fontWeight:700}}>Explore the free Christmas bonus pages →</a>
      </p>
      <a href="/coloring-pages" style={{ color: "#652C46", textDecoration: "underline" }}>View all collections</a>
    </main>
  );
}
