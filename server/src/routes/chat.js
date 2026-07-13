import { Router } from 'express'
import { createChatStream, chatCompletion } from '../services/deepseekService.js'

const router = Router()

router.post('/chat', async (req, res) => {
  const { messages, stream = true } = req.body

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'messages 不能为空' })
  }

  try {
    if (stream) {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Transfer-Encoding': 'chunked',
      })

      const reader = (await createChatStream(messages)).getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })

        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6)
            if (data.trim() === '[DONE]') {
              res.write(`${line}\n`)
              res.write('data: [DONE]\n\n')
              res.end()
              return
            }
            try {
              const json = JSON.parse(data)
              const content = json.choices?.[0]?.delta?.content
              if (content !== undefined) {
                res.write(`data: ${JSON.stringify({ content })}\n\n`)
              }
            } catch (e) {
              console.error('Parse SSE chunk error:', e)
            }
          } else if (line.trim()) {
            res.write(`${line}\n`)
          }
        }
      }

      if (buffer.trim()) {
        res.write(`${buffer}\n`)
      }
      res.write('data: [DONE]\n\n')
      res.end()
    } else {
      const result = await chatCompletion(messages)
      res.json(result)
    }
  } catch (error) {
    console.error('Chat error:', error)
    if (stream) {
      res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`)
      res.write('data: [DONE]\n\n')
      res.end()
    } else {
      res.status(500).json({ error: error.message })
    }
  }
})

router.post('/chat/non-stream', async (req, res) => {
  const { messages } = req.body

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'messages 不能为空' })
  }

  try {
    const result = await chatCompletion(messages)
    res.json(result)
  } catch (error) {
    console.error('Chat error:', error)
    res.status(500).json({ error: error.message })
  }
})

export default router