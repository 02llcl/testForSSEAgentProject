import { useState, useRef, useEffect } from 'react'
import { streamChatCompletion } from './config/deepseek'
import './App.css'

function App() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: '你好！我是你的智能客服助手，有什么可以帮助你的吗？',
    },
  ])
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const messagesEndRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = async () => {
    const content = inputValue.trim()
    if (!content || isLoading) return

    setError('')
    setInputValue('')
    setIsLoading(true)

    const newMessages = [...messages, { role: 'user', content }]
    setMessages(newMessages)

    try {
      setMessages(prev => [...prev, { role: 'assistant', content: '' }])

      await streamChatCompletion(newMessages, chunk => {
        setMessages(prev => {
          const updated = [...prev]
          updated[updated.length - 1] = {
            ...updated[updated.length - 1],
            content: updated[updated.length - 1].content + chunk,
          }
          return updated
        })
      })
    } catch (err) {
      setError(err.message)
      setMessages(prev => {
        const updated = [...prev]
        updated[updated.length - 1] = {
          ...updated[updated.length - 1],
          content: `❌ 错误: ${err.message}`,
        }
        return updated
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleClear = () => {
    setMessages([
      {
        role: 'assistant',
        content: '你好！我是你的智能客服助手，有什么可以帮助你的吗？',
      },
    ])
    setError('')
  }

  return (
    <div className="chat-container">
      <header className="chat-header">
        <div className="header-left">
          <div className="avatar">🤖</div>
          <div className="header-info">
            <h1>智能客服助手</h1>
            <span className="status">在线</span>
          </div>
        </div>
        <button className="clear-btn" onClick={handleClear}>
          清空对话
        </button>
      </header>

      {error && (
        <div className="error-message">
          ⚠️ {error}
        </div>
      )}

      <div className="messages-container">
        {messages.map((message, index) => (
          <div
            key={index}
            className={`message ${message.role === 'user' ? 'user-message' : 'assistant-message'}`}
          >
            <div className="message-avatar">
              {message.role === 'user' ? '👤' : '🤖'}
            </div>
            <div className="message-content">
              <p>{message.content}</p>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="message assistant-message">
            <div className="message-avatar">🤖</div>
            <div className="message-content">
              <div className="typing-indicator">
                <span className="dot"></span>
                <span className="dot"></span>
                <span className="dot"></span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="input-container">
        <textarea
          className="message-input"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="输入消息，按 Enter 发送..."
          disabled={isLoading}
        />
        <button className="send-btn" onClick={handleSend} disabled={isLoading || !inputValue.trim()}>
          {isLoading ? (
            <div className="loading-spinner"></div>
          ) : (
            '发送'
          )}
        </button>
      </div>
    </div>
  )
}

export default App