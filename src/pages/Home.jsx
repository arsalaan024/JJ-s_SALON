import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'

const MARQUEE_ITEMS = Array(8).fill(
  ['Premium Beauty', 'Hair Styling', 'Bridal Makeup', 'Skin Care', 'Nail Art', 'JJ Salon Pune']
).flat()

export default function Home() {
  const bannerRef = useRef(null)

  useEffect(() => {
    let requestRef
    let currentScroll = window.scrollY
    let targetScroll = window.scrollY
    
    const smoothScroll = () => {
      // Linear Interpolation (lerp) for buttery smooth motion
      currentScroll += (targetScroll - currentScroll) * 0.1
      
      if (bannerRef.current) {
        bannerRef.current.style.setProperty('--scroll-y', `${currentScroll}px`)
      }
      
      requestRef = requestAnimationFrame(smoothScroll)
    }

    const handleScroll = () => {
      targetScroll = window.scrollY
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    requestRef = requestAnimationFrame(smoothScroll)

    return () => {
      window.removeEventListener('scroll', handleScroll)
      cancelAnimationFrame(requestRef)
    }
  }, [])

  const schemaData = {
    "@context": "https://schema.org",
    "@type": "BeautySalon",
    "name": "JJ's Salon",
    "url": "https://www.jjsalon.in",
    "telephone": "+91-9657311509",
    "priceRange": "₹₹",
    "address": {
      "@type": "PostalAddress",
      "streetAddress": "Shop no.5, Suncity Ambegaon, near Bhumkar Petrol pump",
      "addressLocality": "Pune",
      "addressRegion": "Maharashtra",
      "postalCode": "411046",
      "addressCountry": "IN"
    },
    "openingHoursSpecification": [{
      "@type": "OpeningHoursSpecification",
      "dayOfWeek": ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"],
      "opens": "10:00",
      "closes": "21:00"
    }]
  }

  return (
    <main>
      <Helmet>
        <title>JJ's Salon – Best Hair & Beauty Salon in Pune</title>
        <meta name="description" content="JJ's Salon offers premium hair, skin & bridal beauty services in Pune. Book your appointment today and experience elegance reimagined." />
        <link rel="canonical" href="https://www.jjsalon.in/" />
        <script type="application/ld+json">
          {JSON.stringify(schemaData)}
        </script>
      </Helmet>

      {/* ── Hero ──────────────────────────────────────────── */}
      <section className="hero-banner" ref={bannerRef}>
        <div className="banner-models">
          <img 
            src="/images/subject3.png" 
            alt="Expert hair styling at JJ's Salon Pune" 
            className="banner-model model-m1" 
          />
          <img 
            src="/images/Subject7.png" 
            alt="Professional bridal makeup artist in Pune" 
            className="banner-model model-m7" 
          />
          <img 
            src="/images/subject4.png" 
            alt="Luxury skin treatment services Pune" 
            className="banner-model model-m2" 
          />
          <img 
            src="/images/Subject1.png" 
            alt="JJ's Salon Pune - Premium Beauty Experience" 
            className="banner-model model-m3" 
          />
          <img 
            src="/images/subject2.png" 
            alt="Modern haircut styles for women in Pune" 
            className="banner-model model-m4" 
          />
          <img 
            src="/images/subject5.png" 
            alt="Elegant bridal beauty services Pune" 
            className="banner-model model-m5" 
          />
          <img 
            src="/images/Subject8.png" 
            alt="Best beauty salon in Suncity Ambegaon Pune" 
            className="banner-model model-m6" 
          />
        </div>

        <div className="hero-content">
          <p className="hero-eyebrow">A TOUCH OF ELEGANCE, A COMMITMENT TO YOU.</p>
          <h1 className="hero-title">
            JJ's SALON
            <span className="visually-hidden"> - Best Hair & Beauty Salon in Pune</span>
          </h1>
          <p className="hero-tagline">HAIR &bull; SKINCARE &bull; BEAUTY</p>
          <Link to="/services" className="hero-btn-glass">
            Book an appointment
          </Link>
        </div>
      </section>

      {/* ── About ─────────────────────────────────────────── */}
      <section id="about" className="about">
        <div className="container">
          <div className="about-layout">
            {/* Image side */}
            <div className="about-image-side">
              <div className="about-img-stack">
                <img src="/images/jj%20salon%20ad.jpeg" alt="Luxurious interior of JJ's Salon in Pune" loading="lazy" />
              </div>
            </div>

            {/* Text side */}
            <div className="about-text-side">
              <p className="section-label">Our Story</p>
              <h2 className="section-title" style={{ textAlign: 'left' }}>
                About JJ Salon
              </h2>

              <p>
                Janhvi Jana, the founder and creative force behind our salon, is known for a refined approach to beauty and style. With extensive experience and a keen eye for detail, she specializes in creating sophisticated, customized looks that reflect each client’s personality. Passionate about excellence, Janhvi Jana is committed to offering a luxurious and unforgettable salon experience.
              </p>
              <p>
                Janhvi Jana's philosophy is simple: every person deserves to feel confident and beautiful. Her dedication to continuous learning and staying ahead of beauty trends ensures that JJ Salon remains at the forefront of the industry.
              </p>

              {/* Owner card */}
              <div className="owner-card">
                <img
                  src="/images/jj%20salon%20ad.jpeg"
                  alt="Janhvi Jana - Founder of JJ's Salon Pune"
                  className="owner-card-img"
                  loading="lazy"
                />
                <div className="owner-card-info">
                  <h3>Janhvi Jana</h3>
                  <p className="owner-role">Founder &amp; Master Stylist</p>
                  <p>
                    Janhvi founded JJ Salon
                    with a vision to create a space where artistry meets expertise.
                  </p>
                </div>
              </div>

              {/* Stat pills */}
              <div className="stat-pills">
                {[
                  { icon: 'fa-users',  num: '500+', label: 'Clients' },
                  { icon: 'fa-star',   num: '250+',  label: '5-Star Reviews' },
                ].map(s => (
                  <div key={s.label} className="stat-pill">
                    <i className={`fas ${s.icon}`}></i>
                    <div>
                      <div className="stat-pill-num">{s.num}</div>
                      <div className="stat-pill-label">{s.label}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
