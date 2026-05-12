import type { Task, AIProvider as AIProviderType } from '../types'

interface AIProviderInterface {
  complete(prompt: string): Promise<string>
}

interface ClaudeMessage {
  role: 'user'
  content: string
}

interface ClaudeResponse {
  content: Array<{ type: string; text: string }>
}

interface OpenAIMessage {
  role: 'user'
  content: string
}

interface OpenAIResponse {
  choices: Array<{ message: { content: string } }>
}

interface GeminiResponse {
  candidates: Array<{ content: { parts: Array<{ text: string }> } }>
}

class ClaudeProvider implements AIProviderInterface {
  private readonly apiKey: string
  private readonly model: string

  constructor(apiKey: string, model: string) {
    this.apiKey = apiKey
    this.model = model || 'claude-opus-4-5'
  }

  async complete(prompt: string): Promise<string> {
    const messages: ClaudeMessage[] = [{ role: 'user', content: prompt }]

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: 1024,
        messages,
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`Claude API error ${response.status}: ${errorText}`)
    }

    const data = (await response.json()) as ClaudeResponse
    const textBlock = data.content.find((b) => b.type === 'text')

    if (!textBlock) throw new Error('Claude returned no text content')
    return textBlock.text
  }
}

class OpenAIProvider implements AIProviderInterface {
  private readonly apiKey: string
  private readonly model: string

  constructor(apiKey: string, model: string) {
    this.apiKey = apiKey
    this.model = model || 'gpt-4o'
  }

  async complete(prompt: string): Promise<string> {
    const messages: OpenAIMessage[] = [{ role: 'user', content: prompt }]

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages,
        max_tokens: 1024,
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`OpenAI API error ${response.status}: ${errorText}`)
    }

    const data = (await response.json()) as OpenAIResponse
    const content = data.choices[0]?.message?.content

    if (!content) throw new Error('OpenAI returned no content')
    return content
  }
}

class GeminiProvider implements AIProviderInterface {
  private readonly apiKey: string
  private readonly model: string

  constructor(apiKey: string, model: string) {
    this.apiKey = apiKey
    this.model = model || 'gemini-1.5-flash'
  }

  async complete(prompt: string): Promise<string> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 1024 },
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`Gemini API error ${response.status}: ${errorText}`)
    }

    const data = (await response.json()) as GeminiResponse
    const text = data.candidates[0]?.content?.parts[0]?.text

    if (!text) throw new Error('Gemini returned no text content')
    return text
  }
}

interface AIServiceConfig {
  provider: AIProviderType
  apiKey: string
  model: string
}

function createProvider(config: AIServiceConfig): AIProviderInterface | null {
  switch (config.provider) {
    case 'claude':
      return new ClaudeProvider(config.apiKey, config.model)
    case 'openai':
      return new OpenAIProvider(config.apiKey, config.model)
    case 'gemini':
      return new GeminiProvider(config.apiKey, config.model)
    case 'none':
      return null
  }
}

export class AIService {
  private readonly provider: AIProviderInterface | null

  constructor(config: AIServiceConfig) {
    this.provider = createProvider(config)
  }

  isAvailable(): boolean {
    return this.provider !== null
  }

  async complete(prompt: string): Promise<string> {
    if (!this.provider) {
      throw new Error('No AI provider configured. Configure one in Settings.')
    }
    return this.provider.complete(prompt)
  }
}

export async function analyzeTaskCompletion(
  service: AIService,
  task: Task,
  additionalContext: string
): Promise<string> {
  const prompt = `Analiza la siguiente tarea completada y genera un resumen conciso en markdown de lo que se logró.

**Tarea:** ${task.title}
**Descripción:** ${task.description ?? 'Sin descripción'}
**Pomodoros completados:** ${task.pomodoroCount} de ${task.pomodoroTarget}
**Tags:** ${task.tags ?? 'Ninguno'}
**Contexto adicional:** ${additionalContext}

Genera un resumen estructurado en markdown con:
- Lo que se logró
- Tiempo invertido (basado en pomodoros, cada uno ~25 min)
- Observaciones relevantes

Sé conciso y directo.`

  return service.complete(prompt)
}

export async function suggestNextTask(service: AIService, tasks: Task[]): Promise<string> {
  const pendingTasks = tasks
    .filter((t) => t.status !== 'completed')
    .slice(0, 10)
    .map((t) => `- [${t.priority}] ${t.title} (${t.status})`)
    .join('\n')

  if (!pendingTasks) return 'No hay tareas pendientes.'

  const prompt = `Dadas las siguientes tareas pendientes, sugiere cuál debería abordarse a continuación y por qué. Considera prioridad y estado actual.

${pendingTasks}

Responde en 2-3 oraciones en español, directamente y sin preámbulos.`

  return service.complete(prompt)
}

export async function testAIConnection(config: AIServiceConfig): Promise<boolean> {
  const service = new AIService(config)
  if (!service.isAvailable()) return false

  try {
    await service.complete('Responde solo: OK')
    return true
  } catch {
    return false
  }
}
