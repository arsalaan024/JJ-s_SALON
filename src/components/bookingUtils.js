// ── Parse all items from SERVICES data ──────────────────────────
export function parseServiceItems(services) {
  const items = []
  services.forEach((service) => {
    service.items.forEach((item) => {
      const dashIdx = item.lastIndexOf(' - ')
      if (dashIdx === -1) return
      const name = item.substring(0, dashIdx).trim()
      const priceStr = item.substring(dashIdx + 3).trim()
      const slashIdx = priceStr.indexOf('/')
      let memberPrice = 0, nonMemberPrice = 0
      if (slashIdx !== -1) {
        memberPrice = parseInt(priceStr.substring(0, slashIdx).replace(/[^\d]/g, '')) || 0
        nonMemberPrice = parseInt(priceStr.substring(slashIdx + 1).replace(/[^\d]/g, '')) || 0
      } else {
        memberPrice = parseInt(priceStr.replace(/[^\d]/g, '')) || 0
        nonMemberPrice = memberPrice
      }
      items.push({
        id: `${service.title}__${name}`,
        serviceTitle: service.title,
        serviceIcon: service.icon,
        name,
        memberPrice,
        nonMemberPrice,
        rawMember: priceStr.split('/')[0]?.trim() || '',
        rawNon: priceStr.split('/')[1]?.trim() || priceStr,
      })
    })
  })
  return items
}

// ── Razorpay loader ──────────────────────────────────────────────
export function loadRazorpay() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true)
    const s = document.createElement('script')
    s.src = 'https://checkout.razorpay.com/v1/checkout.js'
    s.onload = () => resolve(true)
    s.onerror = () => resolve(false)
    document.body.appendChild(s)
  })
}

// ── Time slots ───────────────────────────────────────────────────
export const TIME_SLOTS = [
  { label: '10:00 AM', period: 'Morning' },
  { label: '10:30 AM', period: 'Morning' },
  { label: '11:00 AM', period: 'Morning' },
  { label: '11:30 AM', period: 'Morning' },
  { label: '12:00 PM', period: 'Afternoon' },
  { label: '12:30 PM', period: 'Afternoon' },
  { label: '01:00 PM', period: 'Afternoon' },
  { label: '01:30 PM', period: 'Afternoon' },
  { label: '02:00 PM', period: 'Afternoon' },
  { label: '02:30 PM', period: 'Afternoon' },
  { label: '03:00 PM', period: 'Afternoon' },
  { label: '03:30 PM', period: 'Afternoon' },
  { label: '04:00 PM', period: 'Evening' },
  { label: '04:30 PM', period: 'Evening' },
  { label: '05:00 PM', period: 'Evening' },
  { label: '05:30 PM', period: 'Evening' },
  { label: '06:00 PM', period: 'Evening' },
  { label: '06:30 PM', period: 'Evening' },
  { label: '07:00 PM', period: 'Evening' },
  { label: '07:30 PM', period: 'Evening' },
]

export const PERIOD_ICONS = { Morning: 'fa-sun', Afternoon: 'fa-cloud-sun', Evening: 'fa-moon' }

// ── Get current IST time as minutes from midnight ────────────────
// IST = UTC+5:30. Browser system clock is already set to IST on
// this machine, so getHours()/getMinutes() return IST directly.
// We also apply UTC+5:30 math as a safety net.
export function getISTMinutesNow() {
  const now = new Date()
  // Convert to IST explicitly: UTC + 330 min
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60 * 1000
  const ist = new Date(utcMs + 330 * 60 * 1000)
  return ist.getHours() * 60 + ist.getMinutes()
}

// ── Get "today" as a plain midnight Date in IST ──────────────────
export function getISTToday() {
  const now = new Date()
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60 * 1000
  const ist = new Date(utcMs + 330 * 60 * 1000)
  // Return midnight of that IST day, expressed in local time
  // (safe for same-day comparisons via isSameDay)
  return new Date(ist.getFullYear(), ist.getMonth(), ist.getDate())
}

// ── Parse "10:30 AM" → minutes from midnight ─────────────────────
export function parseSlotMinutes(label) {
  const [timePart, period] = label.split(' ')
  let [h, m] = timePart.split(':').map(Number)
  if (period === 'PM' && h !== 12) h += 12
  if (period === 'AM' && h === 12) h = 0
  return h * 60 + m
}

// ── Is a time slot disabled for the selected date? ───────────────
// Disabled only if it's today AND within the 2-hour IST buffer.
// No other restrictions — salon decides its own off days.
export function isSlotDisabled(slotLabel, selectedDate) {
  if (!selectedDate) return false
  if (!isSameDay(selectedDate, getISTToday())) return false
  const cutoff = getISTMinutesNow() + 120  // 2-hour buffer in IST
  return parseSlotMinutes(slotLabel) <= cutoff
}

// ── isSameDay ────────────────────────────────────────────────────
export function isSameDay(a, b) {
  if (!a || !b) return false
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

// ── Next N days strip (quick pills) ─────────────────────────────
// No day is ever marked "closed" here — that's a business setting.
export function getNext7Days() {
  const days = []
  const today = getISTToday()
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  for (let i = 0; i < 7; i++) {
    const d = new Date(today)
    d.setDate(today.getDate() + i)
    days.push({
      label: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : dayNames[d.getDay()],
      sub: `${monthNames[d.getMonth()]} ${d.getDate()}`,
      date: d,
    })
  }
  return days
}

// ── Calendar month generation ────────────────────────────────────
export function getCalendarMonth(year, month) {
  const today = getISTToday()
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)

  // Mon-based offset: 0=Mon…6=Sun
  const startDow = (firstDay.getDay() + 6) % 7
  const cells = []

  for (let i = 0; i < startDow; i++) cells.push(null)

  for (let d = 1; d <= lastDay.getDate(); d++) {
    const date = new Date(year, month, d)
    const dayStart = new Date(year, month, d)
    cells.push({
      date,
      day: d,
      isPast: dayStart < today,
      isDisabled: dayStart < today,
      isToday: isSameDay(date, today),
    })
  }

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December']

  return { cells, title: `${monthNames[month]} ${year}`, year, month }
}

// ── Format a Date for display ────────────────────────────────────
export function formatDateDisplay(date) {
  if (!date) return ''
  const today = getISTToday()
  const tom = new Date(today); tom.setDate(today.getDate() + 1)
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  if (isSameDay(date, today)) return `Today · ${monthNames[date.getMonth()]} ${date.getDate()}`
  if (isSameDay(date, tom)) return `Tomorrow · ${monthNames[date.getMonth()]} ${date.getDate()}`
  return `${dayNames[date.getDay()]} · ${monthNames[date.getMonth()]} ${date.getDate()}`
}
