import { useState, useEffect } from 'react'
import { useUser } from '@clerk/react'
import { loadAppointments } from '../services/supabase'
import PageBanner from '../components/PageBanner'

export default function Bookings() {
  const { user } = useUser()
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    document.title = "My Bookings - JJ's Salon"
    if (user) {
      fetchBookings()
    }
  }, [user])

  const fetchBookings = async () => {
    setLoading(true)
    let allBookings = []
    
    // 1. Fetch from DB
    const { data } = await loadAppointments()
    if (data) {
      const userBookings = data.filter(b => b.email === user?.primaryEmailAddress?.emailAddress)
      allBookings = [...userBookings]
    }
    
    // 2. Load from Local Fallback
    try {
      const local = JSON.parse(localStorage.getItem('jj_local_bookings') || '[]')
      const userLocal = local.filter(b => b.email === user?.primaryEmailAddress?.emailAddress)
      // Merge and remove duplicates by payment_id or date/time
      userLocal.forEach(lb => {
        if (!allBookings.some(ab => ab.message?.includes(lb.payment_id) || (ab.date === lb.date && ab.message?.includes(lb.selectedTime)))) {
          allBookings.push(lb)
        }
      })
    } catch (e) { console.error(e) }

    // Parse message fields for UI
    const processed = allBookings.map(b => {
      if (b.message && b.message.includes('|')) {
        const parts = b.message.split('|')
        const timePart = parts[0]?.split(':')[1]?.trim()
        const totalPart = parts[1]?.split('₹')[1]?.trim()
        const payPart = parts[2]?.split(':')[1]?.trim()
        return { ...b, appointment_time: timePart, total_amount: totalPart, payment_id: payPart }
      }
      return b
    })

    setBookings(processed)
    setLoading(false)
  }

  return (
    <main className="bookings-page">
      <PageBanner title="My Bookings" subtitle="Manage your scheduled and past appointments" />
      
      <section className="bookings-section section-padding">
        <div className="container">
          {loading ? (
            <div className="bookings-loading">
              <i className="fas fa-spinner fa-spin"></i>
              <p>Fetching your appointments...</p>
            </div>
          ) : bookings.length === 0 ? (
            <div className="bookings-empty-state glass-panel">
              <div className="empty-icon">
                <i className="fas fa-calendar-times"></i>
              </div>
              <h3>No Bookings Found</h3>
              <p>You haven't scheduled any appointments yet. Ready for a transformation?</p>
              <a href="/services" className="btn-primary">Browse Services</a>
            </div>
          ) : (
            <div className="bookings-list">
              {bookings.map((booking) => (
                <div key={booking.id} className="booking-card glass-panel">
                  <div className="booking-card-status">
                    <span className={`status-badge ${booking.status}`}>
                      {booking.status === 'scheduled' ? (
                        <><i className="fas fa-clock"></i> Scheduled</>
                      ) : (
                        <><i className="fas fa-check-double"></i> Completed</>
                      )}
                    </span>
                  </div>
                  
                  <div className="booking-card-main">
                    <div className="booking-date-box">
                      <span className="booking-day">{new Date(booking.date).getDate()}</span>
                      <span className="booking-month">
                        {new Date(booking.date).toLocaleString('default', { month: 'short' })}
                      </span>
                    </div>
                    
                    <div className="booking-details">
                      <h3 className="booking-services">{booking.service}</h3>
                      <div className="booking-meta">
                        <span><i className="far fa-clock"></i> {booking.appointment_time}</span>
                        <span><i className="fas fa-wallet"></i> ₹{booking.total_amount}</span>
                      </div>
                      <p className="booking-id">ID: {booking.payment_id || booking.id.slice(0, 8)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  )
}
