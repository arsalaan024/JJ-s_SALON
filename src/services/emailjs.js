import emailjs from '@emailjs/browser'

const SERVICE_ID = 'service_4esgruh'
const CONTACT_TEMPLATE_ID = 'template_8hlokvj'
const BOOKING_TEMPLATE_ID = 'template_iq69vgj'
const PUBLIC_KEY = 'WentrFCB7vXzKxnR_'

emailjs.init(PUBLIC_KEY)

/**
 * Send appointment notification email via EmailJS (Booking Confirmation Template)
 */
export async function sendAppointmentEmail({ name, email, phone, date, service, message, time }) {
  const formattedDate = date
    ? new Date(date).toLocaleDateString('en-IN', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
      })
    : date

  // Extract time from message if not provided directly (BookingCart fallback)
  let extractedTime = time || ''
  if (!extractedTime && message && message.includes('Time:')) {
    extractedTime = message.split('|')[0].replace('Time:', '').trim()
  }

  let paymentInfo = 'To be confirmed'
  if (message && message.includes('Payment:')) {
    paymentInfo = message.split('|').slice(1).join('|').trim() // Total & Payment ID
  } else {
    // If it's a guest booking from Contact page, they didn't pay yet
    paymentInfo = 'Pay at Salon'
  }

  const templateParams = {
    service: service,
    date: formattedDate,
    time: extractedTime || 'To be confirmed',
    client_name: name || 'Guest User',
    client_email: email || 'N/A',
    client_phone: phone || 'N/A',
    payment_info: paymentInfo
  }

  try {
    const response = await emailjs.send(SERVICE_ID, BOOKING_TEMPLATE_ID, templateParams)
    console.log('SUCCESS! Appointment email sent.', response.status, response.text)
    return { success: true }
  } catch (err) {
    console.error('FAILED to send appointment email.', err)
    return { success: false, error: err.message }
  }
}

/**
 * Send a general contact message via EmailJS (Contact Us Template)
 */
export async function sendContactEmail({ name, email, phone, subject, message }) {
  const templateParams = {
    title: subject || 'General Inquiry',
    name: name,
    from_name: name,
    from_email: email,
    phone: phone || 'Not provided',
    message: message
  }

  try {
    const response = await emailjs.send(SERVICE_ID, CONTACT_TEMPLATE_ID, templateParams)
    console.log('SUCCESS! Contact email sent.', response.status, response.text)
    return { success: true }
  } catch (err) {
    console.error('FAILED to send contact email.', err)
    return { success: false, error: err.message }
  }
}
