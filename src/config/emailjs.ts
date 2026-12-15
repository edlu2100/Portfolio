import { sendForm } from '@emailjs/browser'

export const SERVICE_ID  = 'service_2pmgh0g'
export const TEMPLATE_ID = 'template_lnewyoo'
export const PUBLIC_KEY  = 'mL-GfCn096khj94DZ'

export function sendContactForm(form: HTMLFormElement) {
  return sendForm(SERVICE_ID, TEMPLATE_ID, form, { publicKey: PUBLIC_KEY })
}
