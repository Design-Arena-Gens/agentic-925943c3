import { NextResponse } from 'next/server'
import { jsPDF } from 'jspdf'
import { Document, Paragraph, Packer, TextRun } from 'docx'

export async function POST(request: Request) {
  try {
    const { type, conversation } = await request.json()

    if (type === 'pdf') {
      return generatePDF(conversation)
    } else if (type === 'docx') {
      return generateDOCX(conversation)
    } else if (type === 'txt') {
      return generateTXT(conversation)
    }

    return NextResponse.json({ error: 'Invalid document type' }, { status: 400 })
  } catch (error) {
    console.error('Document generation error:', error)
    return NextResponse.json({ error: 'Failed to generate document' }, { status: 500 })
  }
}

function generatePDF(conversation: any[]) {
  const doc = new jsPDF()
  let yPosition = 20

  // Title
  doc.setFontSize(18)
  doc.text("Somil's Personal AI Agent - Conversation Log", 20, yPosition)
  yPosition += 10

  doc.setFontSize(10)
  doc.text(`Generated: ${new Date().toLocaleString()}`, 20, yPosition)
  yPosition += 15

  // Conversation
  doc.setFontSize(11)
  conversation.forEach((message) => {
    const role = message.role === 'user' ? 'You' : 'AI Agent'
    const text = `${role}: ${message.content}`

    const lines = doc.splitTextToSize(text, 170)
    lines.forEach((line: string) => {
      if (yPosition > 280) {
        doc.addPage()
        yPosition = 20
      }
      doc.text(line, 20, yPosition)
      yPosition += 7
    })
    yPosition += 5
  })

  // Footer
  const pageCount = doc.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.setFontSize(8)
    doc.text(
      'Private & Confidential - Created by Somil',
      doc.internal.pageSize.getWidth() / 2,
      doc.internal.pageSize.getHeight() - 10,
      { align: 'center' }
    )
  }

  const pdfBuffer = doc.output('arraybuffer')

  return new NextResponse(pdfBuffer, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="conversation-${Date.now()}.pdf"`
    }
  })
}

async function generateDOCX(conversation: any[]) {
  const children = [
    new Paragraph({
      children: [
        new TextRun({
          text: "Somil's Personal AI Agent - Conversation Log",
          bold: true,
          size: 32
        })
      ]
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: `Generated: ${new Date().toLocaleString()}`,
          size: 20
        })
      ]
    }),
    new Paragraph({ text: '' })
  ]

  conversation.forEach((message) => {
    const role = message.role === 'user' ? 'You' : 'AI Agent'
    children.push(
      new Paragraph({
        children: [
          new TextRun({
            text: `${role}: `,
            bold: true,
            size: 24
          }),
          new TextRun({
            text: message.content,
            size: 24
          })
        ]
      }),
      new Paragraph({ text: '' })
    )
  })

  children.push(
    new Paragraph({ text: '' }),
    new Paragraph({
      children: [
        new TextRun({
          text: 'Private & Confidential - Created by Somil',
          italics: true,
          size: 20
        })
      ]
    })
  )

  const doc = new Document({
    sections: [{ children }]
  })

  const buffer = await Packer.toBuffer(doc)
  const uint8Array = new Uint8Array(buffer)

  return new NextResponse(uint8Array, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'Content-Disposition': `attachment; filename="conversation-${Date.now()}.docx"`
    }
  })
}

function generateTXT(conversation: any[]) {
  let content = "SOMIL'S PERSONAL AI AGENT - CONVERSATION LOG\n"
  content += `Generated: ${new Date().toLocaleString()}\n`
  content += '='.repeat(60) + '\n\n'

  conversation.forEach((message) => {
    const role = message.role === 'user' ? 'YOU' : 'AI AGENT'
    content += `${role}:\n${message.content}\n\n`
    content += '-'.repeat(60) + '\n\n'
  })

  content += '\nPrivate & Confidential - Created by Somil'

  return new NextResponse(content, {
    headers: {
      'Content-Type': 'text/plain',
      'Content-Disposition': `attachment; filename="conversation-${Date.now()}.txt"`
    }
  })
}
