import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'

const MARQUEE_ITEMS = Array(8).fill(
  ['Premium Beauty', 'Hair Styling', 'Bridal Makeup', 'Skin Care', 'Nail Art', 'JJ Salon Pune']
).flat()

export default function Home() {
  const bannerRef = useRef(null)

  useEffect(() => {
    document.title = "JJ's Salon - Premium Hair & Beauty Services"
    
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

  return (
    <main>
      {/* ── Hero ──────────────────────────────────────────── */}
      <section className="hero-banner" ref={bannerRef}>
        <div className="banner-models">
          <img 
            src="/images/subject3.png" 
            alt="Model 3" 
            className="banner-model model-m1" 
          />
          <img 
            src="/images/Subject7.png" 
            alt="Model 7" 
            className="banner-model model-m7" 
          />
          <img 
            src="/images/subject4.png" 
            alt="Model 4" 
            className="banner-model model-m2" 
          />
          <img 
            src="/images/Subject1.png" 
            alt="Model 1" 
            className="banner-model model-m3" 
          />
          <img 
            src="/images/subject2.png" 
            alt="Model 2" 
            className="banner-model model-m4" 
          />
          <img 
            src="/images/subject5.png" 
            alt="Model 5" 
            className="banner-model model-m5" 
          />
          <img 
            src="/images/Subject8.png" 
            alt="Model 8" 
            className="banner-model model-m6" 
          />
        </div>

        <div className="hero-content">
          <p className="hero-eyebrow">A TOUCH OF ELEGANCE, A COMMITMENT TO YOU.</p>
          <h1 className="hero-title">JJ's SALON</h1>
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
                <img src="/images/jj%20salon%20ad.jpeg" alt="JJ Salon interior" />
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
                  alt="Janhvi Jana"
                  className="owner-card-img"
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
