export default function TermsOfUse() {
  return (
    <main style={{ minHeight: '100vh', backgroundColor: '#FFF7ED', color: '#492D35', fontFamily: 'Arial, sans-serif', fontSize: '1.125rem', lineHeight: 1.7, padding: '40px 20px', overflowWrap: 'anywhere' }}>
      <article style={{ maxWidth: '800px', margin: '0 auto' }}>
        <a href="/" style={{ color: '#652C46', textDecoration: 'underline', display: 'inline-block', padding: '12px 0' }}>BACK TO SHOP</a>
        <h1 style={{ fontFamily: 'Georgia, serif', color: '#652C46', fontWeight: 'normal', fontSize: 'clamp(2rem, 5vw, 3rem)', textAlign: 'center' }}>Terms of Use</h1>
        <p>Last updated: December 11, 2026</p>
        <p>Welcome to NOVÉA ODELIS PRINTABLES. These terms describe the use of our digital printables and the purchase of personalized, made-to-order merchandise through noveaodelis.com.</p>

        <h2 style={heading}>Digital Products</h2>
        <p>Coloring pages, activities, cursive worksheets, calendars and other digital printables are supplied as downloadable files. Product listings identify the available formats. Digital orders are delivered electronically and are not physically shipped. Prices are displayed in U.S. dollars.</p>

        <h2 style={heading}>Digital Downloads — Final Sale</h2>
        <p><strong>Digital products are non-returnable and non-refundable once files are made available after purchase, except where required by law.</strong> If you experience an incorrect, damaged or inaccessible file or a duplicate charge, contact us so we can investigate and resolve the problem.</p>

        <h2 style={heading}>Personalized Physical Products</h2>
        <p>Personalized gifts and merchandise are made to order after checkout by our fulfillment providers. Please review your design, item, size, color and shipping address carefully before completing payment.</p>
        <p>Change-of-mind returns or exchanges are not accepted for made-to-order merchandise. Cancellation cannot be guaranteed once production begins. If an item arrives damaged, defective or incorrect, please contact us. Our <a href="/refund-policy" style={{ color: '#652C46', textDecoration: 'underline' }}>Returns &amp; Refunds Policy</a> explains the review and resolution process.</p>

        <h2 style={heading}>Personal Use of Printables</h2>
        <div style={{ backgroundColor: '#F5EDE3', borderRadius: '16px', padding: '20px' }}>
          <p style={{ marginTop: 0 }}>Your purchase or authorized free download grants you permission to download and print your digital printables as often as you like for personal use.</p>
          <p>Please do not share, redistribute, resell or upload the digital files elsewhere. You may not sell printed copies or use our designs in products offered for sale without express authorization.</p>
          <p style={{ marginBottom: 0 }}>Commercial use is not included unless expressly authorized. Purchasing or downloading a file does not transfer ownership of any intellectual property rights.</p>
        </div>

        <h2 style={heading}>Purchases, Downloads and Shipping</h2>
        <p>Purchased digital files are made available after checkout. Keep your private purchase confirmation or use your available My Orders account download tools if you need to access them again.</p>
        <p>Eligible personalized products ship after production to the U.S. address provided at checkout. Standard U.S. shipping is included where a product advertises Free U.S. Shipping; faster options may carry an additional charge. Delivery dates are not guaranteed.</p>

        <h2 style={heading}>Refunds, Returns and Consumer Rights</h2>
        <p>Please review our <a href="/refund-policy" style={{ color: '#652C46', textDecoration: 'underline' }}>Returns &amp; Refunds Policy</a>. Nothing in these terms limits any consumer rights or remedies that cannot lawfully be waived.</p>

        <h2 style={heading}>Privacy</h2>
        <p>Please review our <a href="/privacy-policy" style={{ color: '#652C46', textDecoration: 'underline' }}>Privacy Policy</a> for information about how personal information is handled.</p>

        <h2 style={heading}>Changes to These Terms</h2>
        <p>We may update these terms as our shop and services change. The latest version will be available on our website.</p>

        <h2 style={heading}>Contact Us</h2>
        <p>For questions about your purchase or permitted use, email <a href="mailto:noveaprintables@gmail.com" style={{ color: '#652C46', textDecoration: 'underline' }}>noveaprintables@gmail.com</a>.</p>

        <footer style={{ textAlign: 'center', marginTop: '40px', color: '#492D35', fontFamily: 'Georgia, serif' }}>Thank you for supporting NOVÉA ODELIS PRINTABLES. ♡</footer>
      </article>
    </main>
  );
}

const heading = { fontFamily: 'Georgia, serif', fontWeight: 'normal', fontSize: '1.5rem', color: '#652C46', marginTop: '28px' } as const;
