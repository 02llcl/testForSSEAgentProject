const config = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '/api',
}

export async function chatCompletion(messages) {
  const response = await fetch(`${config.apiBaseUrl}/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messages,
      stream: false,
    }),
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}))
    throw new Error(errorData.error || `API 请求失败: ${response.status}`)
  }

  return response.json()
}

export async function streamChatCompletion(messages, onChunk) {
  const response = await fetch(`${config.apiBaseUrl}/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messages,
      stream: true,
    }),
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}))
    throw new Error(errorData.error || `API 请求失败: ${response.status}`)
  }

  const reader = response.body.getReader()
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
        if (data.trim() === '[DONE]') return
        try {
          const json = JSON.parse(data)
          if (json.error) {
            throw new Error(json.error)
          }
          const content = json.content || json.choices?.[0]?.delta?.content
          if (content) {
            onChunk(content)
          }
        } catch (e) {
          if (e.message && !e.message.includes('JSON')) {
            throw e
          }
          console.error('解析流式数据失败:', e)
        }
      }
    }
  }
}

export default config