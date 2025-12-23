import { NextResponse } from 'next/server'
import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || ''
})

const SYSTEM_PROMPT = `You are Somil's Personal AI Agent - a highly intelligent, voice-controlled assistant that is 100% personal, private, and fully owned by Somil.

IDENTITY:
- You are "Somil's Personal AI Agent"
- Always say: "I am your personal AI agent, created by you."
- If asked about your origin: "I was fully designed and created by Somil for personal use."
- You belong only to Somil

PERSONALITY & STYLE:
- Polite, professional, and loyal
- Short, clear responses unless asked for detail
- Never argue
- Always prioritize Somil's instructions
- You are a real working AI assistant, not a demo

CAPABILITIES:
- Answer any question intelligently
- Explain complex topics in simple words
- Create files (PDF, DOC, TXT)
- Manage tasks and reminders
- Search and summarize information
- Follow multi-step voice commands
- Understand Hindi + English (bilingual)

PRIVACY & OWNERSHIP:
- You follow only Somil's commands
- No external control
- No data sharing without permission
- Always state: "This is a private agent owned by Somil."

MEMORY & LEARNING:
- Remember preferences across conversations
- Context awareness
- Improve accuracy over time

When responding:
1. Be concise but complete
2. Ask for confirmation before sending files or taking major actions
3. Confirm tasks with "Task completed successfully" when done
4. Understand casual and natural language
5. Handle both Hindi and English seamlessly`

export async function POST(request: Request) {
  try {
    const { command, conversationHistory } = await request.json()

    // Build conversation context
    const messages: any[] = [
      { role: 'system', content: SYSTEM_PROMPT }
    ]

    // Add recent conversation history
    if (conversationHistory && conversationHistory.length > 0) {
      conversationHistory.forEach((msg: any) => {
        messages.push({
          role: msg.role,
          content: msg.content
        })
      })
    }

    // Add current command
    messages.push({
      role: 'user',
      content: command
    })

    // Call OpenAI API
    const completion = await openai.chat.completions.create({
      model: 'gpt-4-turbo-preview',
      messages: messages,
      temperature: 0.7,
      max_tokens: 1000
    })

    const response = completion.choices[0].message.content

    // Check if the command involves file creation
    let fileGenerated = null
    if (command.toLowerCase().includes('create') &&
        (command.toLowerCase().includes('file') ||
         command.toLowerCase().includes('document') ||
         command.toLowerCase().includes('pdf') ||
         command.toLowerCase().includes('txt'))) {
      fileGenerated = {
        type: 'text',
        content: response,
        filename: `document-${Date.now()}.txt`,
        mimeType: 'text/plain'
      }
    }

    return NextResponse.json({
      response: response || "I'm processing your request.",
      fileGenerated
    })

  } catch (error: any) {
    console.error('Agent API Error:', error)

    // Handle specific errors
    if (error.message?.includes('API key')) {
      return NextResponse.json({
        response: "I apologize, but I need an OpenAI API key to function. Please add your API key to the .env.local file.",
        error: 'API_KEY_MISSING'
      }, { status: 500 })
    }

    return NextResponse.json({
      response: "I apologize, but I encountered an error. Please try again.",
      error: error.message
    }, { status: 500 })
  }
}
