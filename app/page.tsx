'use client'

import { useState, useEffect, useRef } from 'react'
import { Mic, MicOff, Volume2, FileText, Download, Settings, User } from 'lucide-react'

interface Message {
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

export default function Home() {
  const [isListening, setIsListening] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [currentTranscript, setCurrentTranscript] = useState('')
  const [isProcessing, setIsProcessing] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [preferences, setPreferences] = useState({
    voiceEnabled: true,
    language: 'en-US',
    bilingual: true
  })
  const [showSettings, setShowSettings] = useState(false)
  const [hasGreeted, setHasGreeted] = useState(false)

  const recognitionRef = useRef<any>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
      if (SpeechRecognition) {
        recognitionRef.current = new SpeechRecognition()
        recognitionRef.current.continuous = true
        recognitionRef.current.interimResults = true
        recognitionRef.current.lang = preferences.language

        recognitionRef.current.onresult = (event: any) => {
          let interimTranscript = ''
          let finalTranscript = ''

          for (let i = event.resultIndex; i < event.results.length; i++) {
            const transcript = event.results[i][0].transcript
            if (event.results[i].isFinal) {
              finalTranscript += transcript
            } else {
              interimTranscript += transcript
            }
          }

          if (finalTranscript) {
            setCurrentTranscript('')
            handleVoiceCommand(finalTranscript)
          } else {
            setCurrentTranscript(interimTranscript)
          }
        }

        recognitionRef.current.onerror = (event: any) => {
          console.error('Speech recognition error:', event.error)
          setIsListening(false)
        }

        recognitionRef.current.onend = () => {
          if (isListening) {
            recognitionRef.current.start()
          }
        }
      }
    }

    if (!hasGreeted) {
      const greeting = "Welcome. Your personal AI agent, created by you, is ready."
      setMessages([{ role: 'assistant', content: greeting, timestamp: new Date() }])
      speak(greeting)
      setHasGreeted(true)
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop()
      }
    }
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert('Speech recognition is not supported in your browser. Please use Chrome or Edge.')
      return
    }

    if (isListening) {
      recognitionRef.current.stop()
      setIsListening(false)
    } else {
      recognitionRef.current.start()
      setIsListening(true)
    }
  }

  const speak = (text: string) => {
    if (!preferences.voiceEnabled) return

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = preferences.language
    utterance.rate = 1.0
    utterance.pitch = 1.0

    utterance.onstart = () => setIsSpeaking(true)
    utterance.onend = () => setIsSpeaking(false)

    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(utterance)
  }

  const handleVoiceCommand = async (command: string) => {
    const userMessage: Message = {
      role: 'user',
      content: command,
      timestamp: new Date()
    }
    setMessages(prev => [...prev, userMessage])
    setIsProcessing(true)

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          command,
          conversationHistory: messages.slice(-10)
        })
      })

      const data = await response.json()

      const assistantMessage: Message = {
        role: 'assistant',
        content: data.response,
        timestamp: new Date()
      }
      setMessages(prev => [...prev, assistantMessage])
      speak(data.response)

      if (data.fileGenerated) {
        handleFileDownload(data.fileGenerated)
      }
    } catch (error) {
      const errorMessage: Message = {
        role: 'assistant',
        content: 'I apologize, but I encountered an error processing your request. Please try again.',
        timestamp: new Date()
      }
      setMessages(prev => [...prev, errorMessage])
      speak(errorMessage.content)
    } finally {
      setIsProcessing(false)
    }
  }

  const handleFileDownload = (fileData: any) => {
    const blob = new Blob([fileData.content], { type: fileData.mimeType })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileData.filename
    document.body.appendChild(a)
    a.click()
    window.URL.revokeObjectURL(url)
    document.body.removeChild(a)
  }

  const generateDocument = async (type: 'pdf' | 'txt' | 'docx') => {
    const response = await fetch('/api/generate-document', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, conversation: messages })
    })

    const blob = await response.blob()
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `conversation-${Date.now()}.${type}`
    document.body.appendChild(a)
    a.click()
    window.URL.revokeObjectURL(url)
    document.body.removeChild(a)
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-4xl bg-white/95 backdrop-blur-lg rounded-3xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-6 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                <User className="w-7 h-7" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Somil's Personal AI Agent</h1>
                <p className="text-sm text-purple-100">Created by Somil • Fully Private & Personal</p>
              </div>
            </div>
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="p-2 hover:bg-white/20 rounded-full transition-colors"
            >
              <Settings className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Settings Panel */}
        {showSettings && (
          <div className="bg-gray-50 p-6 border-b">
            <h3 className="font-semibold mb-4">Agent Settings</h3>
            <div className="space-y-3">
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={preferences.voiceEnabled}
                  onChange={(e) => setPreferences({ ...preferences, voiceEnabled: e.target.checked })}
                  className="w-4 h-4"
                />
                <span>Voice Responses Enabled</span>
              </label>
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={preferences.bilingual}
                  onChange={(e) => setPreferences({ ...preferences, bilingual: e.target.checked })}
                  className="w-4 h-4"
                />
                <span>Bilingual Support (Hindi + English)</span>
              </label>
            </div>
          </div>
        )}

        {/* Conversation Area */}
        <div className="h-96 overflow-y-auto p-6 space-y-4">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] p-4 rounded-2xl ${
                  message.role === 'user'
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-100 text-gray-800'
                }`}
              >
                <p className="whitespace-pre-wrap">{message.content}</p>
                <p className="text-xs mt-2 opacity-70">
                  {message.timestamp.toLocaleTimeString()}
                </p>
              </div>
            </div>
          ))}
          {currentTranscript && (
            <div className="flex justify-end">
              <div className="max-w-[80%] p-4 rounded-2xl bg-purple-300 text-purple-900 italic">
                {currentTranscript}
              </div>
            </div>
          )}
          {isProcessing && (
            <div className="flex justify-start">
              <div className="bg-gray-100 p-4 rounded-2xl">
                <div className="flex space-x-2">
                  <div className="w-2 h-2 bg-purple-600 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-purple-600 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 bg-purple-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Control Panel */}
        <div className="bg-gray-50 p-6 border-t">
          <div className="flex items-center justify-center space-x-4 mb-4">
            <button
              onClick={toggleListening}
              className={`p-6 rounded-full transition-all transform hover:scale-110 ${
                isListening
                  ? 'bg-red-500 hover:bg-red-600 animate-pulse'
                  : 'bg-purple-600 hover:bg-purple-700'
              } text-white shadow-lg`}
            >
              {isListening ? <MicOff className="w-8 h-8" /> : <Mic className="w-8 h-8" />}
            </button>
            {isSpeaking && (
              <div className="flex items-center space-x-2 text-purple-600">
                <Volume2 className="w-6 h-6 animate-pulse" />
                <span className="text-sm font-medium">Speaking...</span>
              </div>
            )}
          </div>

          <div className="text-center mb-4">
            <p className="text-sm text-gray-600">
              {isListening ? '🎤 Listening to your voice...' : 'Click the microphone to start'}
            </p>
          </div>

          {/* Document Generation */}
          <div className="flex items-center justify-center space-x-3">
            <button
              onClick={() => generateDocument('pdf')}
              className="flex items-center space-x-2 px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg transition-colors"
              disabled={messages.length === 0}
            >
              <FileText className="w-4 h-4" />
              <span className="text-sm">PDF</span>
            </button>
            <button
              onClick={() => generateDocument('txt')}
              className="flex items-center space-x-2 px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg transition-colors"
              disabled={messages.length === 0}
            >
              <FileText className="w-4 h-4" />
              <span className="text-sm">TXT</span>
            </button>
            <button
              onClick={() => generateDocument('docx')}
              className="flex items-center space-x-2 px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg transition-colors"
              disabled={messages.length === 0}
            >
              <Download className="w-4 h-4" />
              <span className="text-sm">DOCX</span>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-4 text-center text-white text-sm">
          <p>🔒 This is a private agent owned by Somil • No external control • Your data is yours</p>
        </div>
      </div>
    </div>
  )
}
