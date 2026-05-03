import { useState, useEffect, useCallback, useMemo } from 'react'
import { useUser, useClerk } from '@clerk/react'
import { saveAppointment } from '../services/supabase'
import { sendAppointmentEmail } from '../services/emailjs'
import {
  parseServiceItems,
  loadRazorpay,
  TIME_SLOTS,
  PERIOD_ICONS,
  getCalendarMonth,
  getNext7Days,
  getISTToday,
  isSlotDisabled,
  formatDateDisplay,
  isSameDay,
} from './bookingUtils'

export default function BookingCart({ services }) {
  const [modalOpen, setModalOpen] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const [cartStep, setCartStep] = useState(1)
  const [cart, setCart] = useState([])
  const [liked, setLiked] = useState(() => {
    try { return JSON.parse(localStorage.getItem('jj_liked') || '[]') } catch { return [] }
  })
  const [isMember, setIsMember] = useState(false)
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState('All')

  // Date & time
  const [selectedDate, setSelectedDate] = useState(null)
  const [selectedTime, setSelectedTime] = useState(null)

  // Calendar state
  const now = new Date()
  const [calMonth, setCalMonth] = useState(now.getMonth())
  const [calYear, setCalYear] = useState(now.getFullYear())
  const [calOpen, setCalOpen] = useState(false)

  // Payment
  const [paymentLoading, setPaymentLoading] = useState(false)
  const [paymentSuccess, setPaymentSuccess] = useState(false)

  const allItems = useMemo(() => parseServiceItems(services), [services])
  const categories = useMemo(() => ['All', 'Liked', ...new Set(services.map(s => s.title))], [services])
  const days = useMemo(() => getNext7Days(), [])
  const calendar = useMemo(() => getCalendarMonth(calYear, calMonth), [calYear, calMonth])
  const istToday = useMemo(() => getISTToday(), [])
  const periods = useMemo(() => {
    const seen = new Set()
    return TIME_SLOTS
      .filter(s => { if (seen.has(s.period)) return false; seen.add(s.period); return true })
      .map(s => s.period)
  }, [])

  useEffect(() => {
    localStorage.setItem('jj_liked', JSON.stringify(liked))
  }, [liked])

  const toggleLike = useCallback((id) => {
    setLiked(prev => prev.includes(id) ? prev.filter(l => l !== id) : [...prev, id])
  }, [])

  const addToCart = useCallback((id) => {
    setCart(prev => prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id])
  }, [])

  const removeFromCart = useCallback((id) => {
    setCart(prev => prev.filter(c => c !== id))
  }, [])

  const cartItems = allItems.filter(item => cart.includes(item.id))
  const cartTotal = cartItems.reduce((sum, item) =>
    sum + (isMember ? item.memberPrice : item.nonMemberPrice), 0)

  const filteredItems = allItems.filter(item => {
    const cat = activeCategory === 'All' ? true
      : activeCategory === 'Liked' ? liked.includes(item.id)
        : item.serviceTitle === activeCategory
    const q = search.trim().toLowerCase()
    return cat && (!q || item.name.toLowerCase().includes(q) || item.serviceTitle.toLowerCase().includes(q))
  })

  const openCart = () => { setCartStep(1); setCartOpen(true) }

  // When date changes, clear time & close calendar
  const selectDate = (date) => {
    setSelectedDate(date)
    setSelectedTime(null)
    setCalOpen(false)
  }

  // Calendar nav — don't go before current IST month
  const prevMonth = () => {
    const today = istToday
    if (calYear === today.getFullYear() && calMonth === today.getMonth()) return
    if (calMonth === 0) { setCalMonth(11); setCalYear(y => y - 1) }
    else setCalMonth(m => m - 1)
  }
  const nextMonth = () => {
    if (calMonth === 11) { setCalMonth(0); setCalYear(y => y + 1) }
    else setCalMonth(m => m + 1)
  }

  const canGoPrev = !(calYear === istToday.getFullYear() && calMonth === istToday.getMonth())

  const { user } = useUser()
  const clerk = useClerk()

  const handlePayment = async () => {
    if (cartItems.length === 0 || !selectedDate || !selectedTime) return
    setPaymentLoading(true)
    const loaded = await loadRazorpay()
    setPaymentLoading(false)
    if (!loaded) { alert('Razorpay failed to load.'); return }

    const displayDate = formatDateDisplay(selectedDate)
    const options = {
      key: import.meta.env.VITE_RAZORPAY_KEY_ID,
      amount: cartTotal * 100,
      currency: 'INR',
      name: "JJ's Salon",
      description: `Appt: ${displayDate} at ${selectedTime}`,
      image: '/logo.png',
      handler: async (response) => {
        // Save to Supabase (using only known columns to avoid errors)
        const appointmentData = {
          name: user?.fullName || 'Guest User',
          email: user?.primaryEmailAddress?.emailAddress || '',
          phone: user?.primaryPhoneNumber?.phoneNumber || 'N/A',
          date: selectedDate.toISOString().split('T')[0],
          service: cartItems.map(i => i.name).join(', '),
          message: `Time: ${selectedTime} | Total: ₹${cartTotal} | Payment: ${response.razorpay_payment_id}`,
          status: 'scheduled'
        }

        const saveResult = await saveAppointment(appointmentData)
        if (!saveResult.success) {
          console.error('Failed to save appointment:', saveResult.error)
          // Fallback to local storage if DB fail
          const localBookings = JSON.parse(localStorage.getItem('jj_local_bookings') || '[]')
          localBookings.push({ ...appointmentData, id: Date.now().toString(), created_at: new Date().toISOString() })
          localStorage.setItem('jj_local_bookings', JSON.stringify(localBookings))
        }

        // Send Email Notification
        try {
          await sendAppointmentEmail(appointmentData)
        } catch (emailErr) {
          console.error('Failed to send confirmation email:', emailErr)
        }

        setPaymentSuccess(true)
        setCart([])
        setTimeout(() => {
          setCartOpen(false)
          setPaymentSuccess(false)
          setCartStep(1)
          setSelectedDate(null)
          setSelectedTime(null)
        }, 4000)
      },
      prefill: { name: '', email: '', contact: '' },
      theme: { color: '#C9A86C' },
    }
    new window.Razorpay(options).open()
  }

  useEffect(() => {
    const fn = (e) => { if (e.key === 'Escape') { setModalOpen(false); setCartOpen(false); setCalOpen(false) } }
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [])

  useEffect(() => {
    document.body.style.overflow = (modalOpen || cartOpen) ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [modalOpen, cartOpen])

  const DOW_LABELS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']

  const handleAuthCheck = () => {
    if (!user) {
      if (window.confirm("Please sign in to use the Express Booking Cart.\n\nClick 'OK' to Sign In, or 'Cancel' to book as a guest via our Contact page.")) {
        clerk.openSignIn()
      } else {
        window.location.href = '/contact'
      }
      return false
    }
    return true
  }

  return (
    <>
      {/* ── Booking Bar ─────────────────────────────────────── */}
      <div className="booking-bar">
        <button className="btn-primary booking-bar-btn"
          onClick={() => {
            if (!handleAuthCheck()) return;
            setModalOpen(true); 
            setActiveCategory('All');
          }}>
          <i className="fas fa-calendar-check"></i> Book an Appointment
        </button>
        <button className="btn-outline booking-cart-trigger" onClick={() => {
            if (!handleAuthCheck()) return;
            openCart();
          }} title="View Cart">
          <i className="fas fa-shopping-bag"></i>
          {cart.length > 0 && <span className="cart-badge">{cart.length}</span>}
        </button>
        <button className="btn-outline booking-liked-trigger"
          onClick={() => { 
            if (!handleAuthCheck()) return;
            setModalOpen(true); 
            setActiveCategory('Liked'); 
          }} title="Liked Services">
          <i className="fas fa-heart"></i>
          {liked.length > 0 && <span className="liked-badge">{liked.length}</span>}
        </button>
      </div>

      {/* ── Service Selection Modal ─────────────────────────── */}
      {modalOpen && (
        <div className="booking-overlay" onClick={() => setModalOpen(false)}>
          <div className="booking-modal" onClick={e => e.stopPropagation()}>
            <div className="booking-modal-header">
              <div>
                <h2 className="booking-modal-title">
                  <i className="fas fa-scissors" style={{ color: 'var(--gold)', marginRight: 10 }}></i>
                  Select Your Services
                </h2>
                <p className="booking-modal-subtitle">Choose one or more services — add to cart to book</p>
              </div>
              <button className="booking-close" onClick={() => setModalOpen(false)}>
                <i className="fas fa-times"></i>
              </button>
            </div>

            <div className="booking-controls">
              <div className="booking-search-wrap">
                <i className="fas fa-search booking-search-icon"></i>
                <input className="booking-search" placeholder="Search services…"
                  value={search} onChange={e => setSearch(e.target.value)} />
              </div>
              <label className="member-toggle">
                <input type="checkbox" checked={isMember} onChange={e => setIsMember(e.target.checked)} />
                <span className="member-slider"></span>
                <span className="member-label">Member Price</span>
              </label>
            </div>

            <div className="booking-cats">
              {categories.map(cat => (
                <button key={cat}
                  className={`booking-cat-pill ${activeCategory === cat ? 'active' : ''}`}
                  onClick={() => setActiveCategory(cat)}>
                  {cat === 'Liked' && <i className="fas fa-heart" style={{ marginRight: 4, fontSize: '0.75rem' }}></i>}
                  {cat === 'All' ? 'All Services' : cat}
                </button>
              ))}
            </div>

            <div className="booking-items-grid">
              {filteredItems.length === 0 ? (
                <div className="booking-empty">
                  <i className="fas fa-search" style={{ fontSize: '2rem', color: 'var(--text-3)', marginBottom: 12 }}></i>
                  <p>No services found</p>
                </div>
              ) : filteredItems.map(item => {
                const inCart = cart.includes(item.id)
                const isLiked = liked.includes(item.id)
                const price = isMember ? item.rawMember : item.rawNon
                return (
                  <div key={item.id} className={`booking-item ${inCart ? 'in-cart' : ''}`}>
                    <div className="booking-item-top">
                      <span className="booking-item-cat">
                        <i className={`fas ${item.serviceIcon}`}></i> {item.serviceTitle}
                      </span>
                      <button className={`like-btn ${isLiked ? 'liked' : ''}`}
                        onClick={() => toggleLike(item.id)}>
                        <i className={`${isLiked ? 'fas' : 'far'} fa-heart`}></i>
                      </button>
                    </div>
                    <p className="booking-item-name">{item.name}</p>
                    <div className="booking-item-bottom">
                      <span className="booking-item-price">{price}</span>
                      {isMember && <span className="member-tag">Member</span>}
                      <button className={`booking-add-btn ${inCart ? 'added' : ''}`}
                        onClick={() => addToCart(item.id)}>
                        {inCart ? <><i className="fas fa-check"></i> Added</> : <><i className="fas fa-plus"></i> Add</>}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="booking-modal-footer">
              <span className="booking-footer-count">
                {cart.length} service{cart.length !== 1 ? 's' : ''} selected
              </span>
              <button className="btn-primary" disabled={cart.length === 0}
                onClick={() => { setModalOpen(false); openCart() }}
                style={{ opacity: cart.length === 0 ? 0.5 : 1 }}>
                <i className="fas fa-shopping-bag"></i> View Cart & Book
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Cart Sidebar ────────────────────────────────────── */}
      {cartOpen && (
        <div className="cart-overlay" onClick={() => { setCartOpen(false); setCalOpen(false) }}>
          <div className="cart-sidebar" onClick={e => e.stopPropagation()}>

            {/* Header */}
            <div className="cart-header">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <h3 className="cart-title">
                  {cartStep === 1 && <><i className="fas fa-shopping-bag" style={{ color: 'var(--gold)', marginRight: 8 }}></i>Your Cart</>}
                  {cartStep === 2 && <><i className="fas fa-calendar-alt" style={{ color: 'var(--gold)', marginRight: 8 }}></i>Pick a Time</>}
                  {cartStep === 3 && <><i className="fas fa-receipt" style={{ color: 'var(--gold)', marginRight: 8 }}></i>Review & Pay</>}
                </h3>
                <div className="cart-steps">
                  {[1, 2, 3].map(s => (
                    <div key={s} className={`cart-step-dot ${cartStep >= s ? 'active' : ''} ${cartStep === s ? 'current' : ''}`}>
                      <span>{s}</span>
                    </div>
                  ))}
                  <div className="cart-steps-label">
                    {cartStep === 1 ? 'Services' : cartStep === 2 ? 'Date & Time' : 'Confirm'}
                  </div>
                </div>
              </div>
              <button className="booking-close" onClick={() => setCartOpen(false)}>
                <i className="fas fa-times"></i>
              </button>
            </div>

            {/* ── PAYMENT SUCCESS ──────────────────────────── */}
            {paymentSuccess ? (
              <div className="payment-success">
                <div className="success-icon"><i className="fas fa-check-circle"></i></div>
                <h3>Booking Confirmed!</h3>
                <p style={{ color: 'var(--gold)', fontFamily: 'var(--font-serif)', fontSize: '1.05rem' }}>
                  {formatDateDisplay(selectedDate)} · {selectedTime}
                </p>
                <p>Thank you! We'll see you at JJ's Salon soon.</p>
              </div>

            ) : cartItems.length === 0 ? (
              <div className="cart-empty">
                <i className="fas fa-shopping-bag"></i>
                <p>Your cart is empty</p>
                <button className="btn-outline" style={{ marginTop: 16 }}
                  onClick={() => { setCartOpen(false); setModalOpen(true) }}>
                  Browse Services
                </button>
              </div>

            ) : cartStep === 1 ? (
              /* ── STEP 1: SERVICES ───────────────────────── */
              <>
                <label className="member-toggle cart-member-toggle">
                  <input type="checkbox" checked={isMember} onChange={e => setIsMember(e.target.checked)} />
                  <span className="member-slider"></span>
                  <span className="member-label">Member Pricing</span>
                </label>
                <div className="cart-items">
                  {cartItems.map(item => (
                    <div key={item.id} className="cart-item">
                      <div className="cart-item-info">
                        <span className="cart-item-service">
                          <i className={`fas ${item.serviceIcon}`}></i> {item.serviceTitle}
                        </span>
                        <p className="cart-item-name">{item.name}</p>
                      </div>
                      <div className="cart-item-right">
                        <span className="cart-item-price">{isMember ? item.rawMember : item.rawNon}</span>
                        <button className="cart-remove" onClick={() => removeFromCart(item.id)}>
                          <i className="fas fa-trash-alt"></i>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="cart-summary">
                  <div className="cart-summary-row">
                    <span>Subtotal ({cartItems.length} service{cartItems.length !== 1 ? 's' : ''})</span>
                    <span>₹{cartTotal.toLocaleString('en-IN')}</span>
                  </div>
                  {isMember && (
                    <div className="cart-summary-row member-savings">
                      <span><i className="fas fa-tag"></i> Member Savings</span>
                      <span className="savings-amt">Applied ✓</span>
                    </div>
                  )}
                  <div className="cart-total-row">
                    <span>Total</span>
                    <span className="cart-total-price">₹{cartTotal.toLocaleString('en-IN')}</span>
                  </div>
                  <button className="btn-primary cart-pay-btn" onClick={() => setCartStep(2)}>
                    <i className="fas fa-calendar-alt"></i> Select Date & Time
                  </button>
                  <button className="btn-outline cart-add-more-btn"
                    onClick={() => { setCartOpen(false); setModalOpen(true) }}>
                    <i className="fas fa-plus"></i> Add More Services
                  </button>
                </div>
              </>

            ) : cartStep === 2 ? (
              /* ── STEP 2: DATE & TIME ────────────────────── */
              <div className="datetime-picker">

                {/* ── Date section ──────────────────────────── */}
                <div className="dt-section">
                  <p className="dt-section-label"><i className="fas fa-calendar"></i> Choose a Date</p>

                  {/* 7-day grid */}
                  <div className="week-day-grid">
                    {days.map((d) => (
                      <button key={d.label}
                        onClick={() => selectDate(d.date)}
                        className={`week-day-pill glass-btn ${isSameDay(selectedDate, d.date) ? 'selected' : ''}`}>
                        <span className="week-day-name">{d.label}</span>
                        <span className="week-day-sub">{d.sub}</span>
                      </button>
                    ))}
                  </div>

                  {/* Calendar toggle button below */}
                  <button
                    onClick={() => setCalOpen(o => !o)}
                    className={`cal-toggle-wide-btn glass-btn ${calOpen ? 'selected' : ''}`}
                  >
                    <div className="cal-toggle-wide-content">
                      <i className="fas fa-calendar-alt"></i>
                      <span>
                        {selectedDate && !days.some(d => isSameDay(d.date, selectedDate))
                          ? `Selected: ${formatDateDisplay(selectedDate).split('·')[0].trim()}`
                          : 'Choose from Calendar'}
                      </span>
                    </div>
                    <i className={`fas fa-chevron-${calOpen ? 'up' : 'down'}`} style={{ fontSize: '0.7rem', opacity: 0.6 }}></i>
                  </button>

                  {/* Mini Calendar */}
                  {calOpen && (
                    <div className="mini-cal">
                      <div className="mini-cal-header">
                        <button
                          className="cal-nav-btn"
                          onClick={prevMonth}
                          disabled={!canGoPrev}
                          style={{ opacity: canGoPrev ? 1 : 0.3 }}
                        >
                          <i className="fas fa-chevron-left"></i>
                        </button>
                        <span className="cal-month-label">{calendar.title}</span>
                        <button className="cal-nav-btn" onClick={nextMonth}>
                          <i className="fas fa-chevron-right"></i>
                        </button>
                      </div>

                      {/* Day-of-week row */}
                      <div className="cal-dow-row">
                        {DOW_LABELS.map(d => (
                          <span key={d} className={`cal-dow ${d === 'Su' ? 'cal-dow-sun' : ''}`}>{d}</span>
                        ))}
                      </div>

                      {/* Date cells */}
                      <div className="cal-grid">
                        {calendar.cells.map((cell, i) => {
                          if (!cell) return <span key={`blank-${i}`} className="cal-blank" />
                          const isSelected = isSameDay(selectedDate, cell.date)
                          return (
                            <button
                              key={i}
                              disabled={cell.isDisabled}
                              onClick={() => !cell.isDisabled && selectDate(cell.date)}
                              className={[
                                'cal-day',
                                isSelected ? 'selected' : '',
                                cell.isToday ? 'today' : '',
                                cell.isPast ? 'past' : '',
                                cell.isSunday ? 'sunday' : '',
                              ].filter(Boolean).join(' ')}
                              title={cell.isSunday ? 'Closed on Sundays' : ''}
                            >
                              {cell.day}
                            </button>
                          )
                        })}
                      </div>

                      <p className="cal-closed-note">
                        <i className="fas fa-info-circle"></i> Closed on Sundays
                      </p>
                    </div>
                  )}

                  {/* Selected date display */}
                  {selectedDate && (
                    <div className="selected-date-badge">
                      <i className="fas fa-check-circle" style={{ color: 'var(--gold)' }}></i>
                      <span>{formatDateDisplay(selectedDate)}</span>
                    </div>
                  )}
                </div>

                {/* ── Time section ──────────────────────────── */}
                {selectedDate ? (
                  <div className="dt-section dt-time-section">
                    <p className="dt-section-label">
                      <i className="fas fa-clock"></i> Choose a Time Slot
                      {isSameDay(selectedDate, days[0].date) && (
                        <span className="buffer-note">
                          <i className="fas fa-hourglass-half"></i> 2hr buffer applied
                        </span>
                      )}
                    </p>
                    <div className="time-periods-wrap">
                      {periods.map(period => {
                        const slots = TIME_SLOTS.filter(s => s.period === period)
                        const availableSlots = slots.filter(s => !isSlotDisabled(s.label, selectedDate))
                        if (availableSlots.length === 0) return null
                        return (
                          <div key={period} className="time-period-group">
                            <div className="time-period-header">
                              <i className={`fas ${PERIOD_ICONS[period]}`}></i>
                              <span>{period}</span>
                            </div>
                            <div className="time-slots-row">
                              {slots.map(slot => {
                                const disabled = isSlotDisabled(slot.label, selectedDate)
                                return (
                                  <button key={slot.label}
                                    disabled={disabled}
                                    className={`time-slot glass-btn ${selectedTime === slot.label ? 'selected' : ''} ${disabled ? 'past-slot' : ''}`}
                                    onClick={() => !disabled && setSelectedTime(slot.label)}
                                    title={disabled ? 'Too soon — 2hr buffer required' : ''}>
                                    {slot.label}
                                  </button>
                                )
                              })}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="dt-no-day-hint">
                    <i className="fas fa-hand-point-up"></i>
                    <p>Select a date above to see available slots</p>
                  </div>
                )}

                <div className="dt-footer">
                  <button className="btn-outline dt-back-btn" onClick={() => setCartStep(1)}>
                    <i className="fas fa-arrow-left"></i> Back
                  </button>
                  <button className="btn-primary dt-next-btn"
                    disabled={!selectedDate || !selectedTime}
                    onClick={() => setCartStep(3)}
                    style={{ opacity: (!selectedDate || !selectedTime) ? 0.45 : 1 }}>
                    Review Booking <i className="fas fa-arrow-right"></i>
                  </button>
                </div>
              </div>

            ) : (
              /* ── STEP 3: REVIEW & PAY ───────────────────── */
              <>
                <div className="review-appt-card">
                  <div className="review-appt-row">
                    <i className="fas fa-calendar-alt"></i>
                    <div>
                      <span className="review-appt-label">Date</span>
                      <span className="review-appt-val">{formatDateDisplay(selectedDate)}</span>
                    </div>
                  </div>
                  <div className="review-appt-divider"></div>
                  <div className="review-appt-row">
                    <i className="fas fa-clock"></i>
                    <div>
                      <span className="review-appt-label">Time</span>
                      <span className="review-appt-val">{selectedTime}</span>
                    </div>
                  </div>
                </div>

                <div className="cart-items" style={{ maxHeight: 200 }}>
                  {cartItems.map(item => (
                    <div key={item.id} className="cart-item">
                      <div className="cart-item-info">
                        <span className="cart-item-service">
                          <i className={`fas ${item.serviceIcon}`}></i> {item.serviceTitle}
                        </span>
                        <p className="cart-item-name">{item.name}</p>
                      </div>
                      <div className="cart-item-right">
                        <span className="cart-item-price">{isMember ? item.rawMember : item.rawNon}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="cart-summary">
                  <div className="cart-summary-row">
                    <span>Services ({cartItems.length})</span>
                    <span>₹{cartTotal.toLocaleString('en-IN')}</span>
                  </div>
                  {isMember && (
                    <div className="cart-summary-row member-savings">
                      <span><i className="fas fa-tag"></i> Member Savings</span>
                      <span className="savings-amt">Applied ✓</span>
                    </div>
                  )}
                  <div className="cart-total-row">
                    <span>Total</span>
                    <span className="cart-total-price">₹{cartTotal.toLocaleString('en-IN')}</span>
                  </div>
                  <button className="btn-primary cart-pay-btn"
                    onClick={handlePayment} disabled={paymentLoading}>
                    {paymentLoading
                      ? <><i className="fas fa-spinner fa-spin"></i> Loading…</>
                      : <><i className="fas fa-lock"></i> Pay ₹{cartTotal.toLocaleString('en-IN')} · Razorpay</>}
                  </button>
                  <button className="btn-outline cart-add-more-btn" onClick={() => setCartStep(2)}>
                    <i className="fas fa-arrow-left"></i> Change Date & Time
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  )
}
