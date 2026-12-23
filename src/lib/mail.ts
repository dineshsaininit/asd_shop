import 'server-only'
import nodemailer from 'nodemailer'

export const mailReady = () => Boolean(process.env.SMTP_URL && process.env.MAIL_FROM)
/** Best effort: a mail failure never breaks the action that caused it. */
export async function mail(to: string, subject: string, text: string) {
  if (!mailReady()) {
    if (process.env.NODE_ENV === 'development') console.log(`[mail not configured] to=${to} subject=${subject}\n${text}`)
    return
  }
  try {
    await nodemailer.createTransport(process.env.SMTP_URL!).sendMail({ from: process.env.MAIL_FROM, to, subject, text })
  } catch (e) {
    console.error('mail failed', (e as Error).message)
  }
}
