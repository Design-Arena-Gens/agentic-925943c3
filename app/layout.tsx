import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: "Somil's Personal AI Agent",
  description: 'A fully personal, private, voice-controlled AI agent created by Somil',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
