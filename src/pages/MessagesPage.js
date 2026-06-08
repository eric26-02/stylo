import React, { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../App'
import { demoOutfits } from '../data/demoCommunity'
import { createNotification } from '../lib/notifications'

export default function MessagesPage() {
  const { user, supabase } = useAuth()
  const [messages, setMessages] = useState([])
  const [demoMessages, setDemoMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('all')
  const [activeId, setActiveId] = useState('')
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [setupMissing, setSetupMissing] = useState(false)

  useEffect(() => { loadMessages() }, [])

  useEffect(() => {
    const channel = supabase
      .channel('messages-page-private-messages')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'private_messages' }, payload => {
        const message = payload.new || payload.old
        if (!message || message.sender_id === user.id || message.recipient_id === user.id) {
          loadMessages()
        }
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [supabase, user.id])

  async function loadMessages() {
    setLoading(true)
    setSetupMissing(false)
    const { data, error } = await supabase
      .from('private_messages')
      .select(`
        *,
        outfits(*, profiles(username, avatar_url)),
        sender:profiles!private_messages_sender_id_fkey(username, avatar_url),
        recipient:profiles!private_messages_recipient_id_fkey(username, avatar_url)
      `)
      .or(`sender_id.eq.${user.id},recipient_id.eq.${user.id}`)
      .order('created_at', { ascending: false })

    if (error) {
      setSetupMissing(true)
      setMessages([])
    } else {
      setMessages(data || [])
    }

    try {
      setDemoMessages(JSON.parse(localStorage.getItem(`stylo-demo-messages-${user.id}`) || '[]'))
    } catch {
      setDemoMessages([])
    }
    setLoading(false)
  }

  const conversations = useMemo(() => {
    const allMessages = [
      ...messages.map(message => normalizeMessage(message, user.id)),
      ...demoMessages.map(message => normalizeMessage(message, user.id, true)),
      ...buildStarterMessages(user.id),
    ].filter(message => tab === 'all' || message.direction === tab)

    const grouped = allMessages.reduce((acc, message) => {
      const id = message.outfit?.id || `removed-${message.id}`
      if (!acc[id]) {
        acc[id] = {
          id,
          outfit: message.outfit,
          username: message.username,
          messages: [],
        }
      }
      acc[id].messages.push(message)
      return acc
    }, {})

    return Object.values(grouped)
      .map(conversation => ({
        ...conversation,
        messages: conversation.messages.sort((a, b) => new Date(a.created_at) - new Date(b.created_at)),
      }))
      .sort((a, b) => new Date(lastMessage(b).created_at) - new Date(lastMessage(a).created_at))
  }, [messages, demoMessages, tab, user.id])

  const activeConversation = conversations.find(conversation => conversation.id === activeId) || conversations[0]

  useEffect(() => {
    if (conversations.length === 0) {
      setActiveId('')
      return
    }
    if (!conversations.some(conversation => conversation.id === activeId)) {
      setActiveId(conversations[0].id)
    }
  }, [conversations, activeId])

  useEffect(() => {
    if (!activeConversation || setupMissing) return
    markConversationRead(activeConversation)
  }, [activeConversation?.id, setupMissing])

  async function markConversationRead(conversation) {
    const unreadIds = conversation.messages
      .filter(message => message.direction === 'received' && !message.read_at && !message.id?.startsWith('starter-') && !message.id?.startsWith('demo-'))
      .map(message => message.id)

    if (unreadIds.length === 0) return
    await supabase.from('private_messages').update({ read_at: new Date().toISOString() }).in('id', unreadIds)
  }

  async function sendMessage() {
    const text = draft.trim()
    if (!text || !activeConversation || sending) return

    setSending(true)
    const activeOutfit = activeConversation.outfit
    const recipientId = activeConversation.messages.find(message => message.direction === 'received')?.sender_id
      || activeOutfit?.user_id

    if (!activeOutfit?.id || activeOutfit?.is_demo || setupMissing || String(recipientId || '').startsWith('demo-')) {
      const outgoing = createStoredDemoMessage({ text, activeConversation, userId: user.id, direction: 'sent' })
      saveDemoMessages(user.id, [outgoing, ...demoMessages])
      setDemoMessages(prev => [outgoing, ...prev])
      setDraft('')

      window.setTimeout(() => {
        const reply = createStoredDemoMessage({
          text: buildAutoReply(text, activeConversation.outfit),
          activeConversation,
          userId: user.id,
          direction: 'received',
        })
        setDemoMessages(prev => {
          const next = [reply, ...prev]
          saveDemoMessages(user.id, next)
          return next
        })
      }, 700)

      setSending(false)
      return
    }

    const { data: inserted, error } = await supabase.from('private_messages').insert({
      sender_id: user.id,
      recipient_id: recipientId,
      outfit_id: activeOutfit.id,
      text,
    }).select('id').single()

    if (!error) {
      await createNotification(supabase, {
        userId: recipientId,
        actorId: user.id,
        type: 'message',
        outfitId: activeOutfit.id,
        messageId: inserted?.id,
      })
      setDraft('')
      await loadMessages()
    }
    setSending(false)
  }

  return (
    <>
      <div className="page-header">
        <div>
          <div className="page-title">Mensagens</div>
          <div className="page-subtitle">Conversas por outfit, como uma inbox de artigos.</div>
        </div>
      </div>

      <div className="settings-tabs">
        <button className={'settings-tab' + (tab === 'all' ? ' active' : '')} onClick={() => setTab('all')}>Todas</button>
        <button className={'settings-tab' + (tab === 'received' ? ' active' : '')} onClick={() => setTab('received')}>Recebidas</button>
        <button className={'settings-tab' + (tab === 'sent' ? ' active' : '')} onClick={() => setTab('sent')}>Enviadas</button>
      </div>

      {loading && <div className="loading">A carregar mensagens...</div>}

      {!loading && conversations.length === 0 && (
        <div className="empty-state">
          <h3>{setupMissing ? 'Ativa a tabela de mensagens' : 'Ainda sem conversas'}</h3>
          <p>
            {setupMissing
              ? 'Corre a atualizacao v4 do supabase-schema.sql para guardar mensagens reais.'
              : 'Quando enviares mensagens sobre outfits, cada artigo aparece aqui com a sua conversa.'}
          </p>
        </div>
      )}

      {!loading && conversations.length > 0 && (
        <section className="messages-inbox">
          <aside className="conversation-list" aria-label="Outfits com mensagens">
            {conversations.map(conversation => {
              const latest = lastMessage(conversation)
              return (
                <button
                  key={conversation.id}
                  className={'conversation-item' + (conversation.id === activeConversation?.id ? ' active' : '')}
                  onClick={() => setActiveId(conversation.id)}
                >
                  <OutfitThumb outfit={conversation.outfit} />
                  <span className="conversation-copy">
                    <span className="conversation-top">
                      <strong>{conversation.outfit?.name || 'Outfit removido'}</strong>
                      <small>{formatDate(latest.created_at)}</small>
                    </span>
                    <span className="conversation-user">@{latest.username}</span>
                    <span className="conversation-preview">{latest.text}</span>
                  </span>
                  <span className="conversation-count">{conversation.messages.length}</span>
                </button>
              )
            })}
          </aside>

          <div className="conversation-panel">
            <div className="conversation-header">
              <OutfitThumb outfit={activeConversation.outfit} large />
              <div>
                <div className="conversation-kicker">Outfit</div>
                <h2>{activeConversation.outfit?.name || 'Outfit removido'}</h2>
                <p>
                  @{activeConversation.username}
                  {activeConversation.outfit?.occasion ? ` · ${activeConversation.outfit.occasion}` : ''}
                </p>
              </div>
            </div>

            <div className="chat-thread">
              {activeConversation.messages.map(message => (
                <div key={message.id} className={'chat-row ' + (message.direction === 'sent' ? 'sent' : 'received')}>
                  <div className="chat-bubble">
                    <div className="chat-meta">
                      <strong>{message.direction === 'sent' ? 'Tu' : `@${message.username}`}</strong>
                      <span>{formatDate(message.created_at)}</span>
                    </div>
                    <p>{message.text}</p>
                  </div>
                </div>
              ))}
            </div>

            <form className="chat-composer" onSubmit={e => { e.preventDefault(); sendMessage() }}>
              <textarea
                className="chat-input"
                value={draft}
                onChange={e => setDraft(e.target.value)}
                placeholder={`Mensagem sobre "${activeConversation.outfit?.name || 'este outfit'}"`}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    sendMessage()
                  }
                }}
              />
              <button className="btn-primary" type="submit" disabled={!draft.trim() || sending}>
                {sending ? 'A enviar...' : 'Enviar'}
              </button>
            </form>
          </div>
        </section>
      )}
    </>
  )
}

function normalizeMessage(message, userId, isDemo = false) {
  const outfit = message.outfits || message.outfit || null
  const direction = message.direction || (message.sender_id === userId || (isDemo && !message.sender_id) ? 'sent' : 'received')
  const otherUser = direction === 'sent' ? message.recipient : message.sender

  return {
    ...message,
    direction,
    outfit,
    username: otherUser?.username || message.recipient_username || message.sender_username || outfit?.profiles?.username || 'stylo',
  }
}

function saveDemoMessages(userId, messages) {
  localStorage.setItem(`stylo-demo-messages-${userId}`, JSON.stringify(messages.slice(0, 80)))
}

function createStoredDemoMessage({ text, activeConversation, userId, direction }) {
  const outfit = activeConversation.outfit
  const username = activeConversation.username || outfit?.profiles?.username || 'stylo'

  return {
    id: `demo-message-${direction}-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    text,
    direction,
    sender_id: direction === 'sent' ? userId : outfit?.user_id || `demo-user-${username}`,
    recipient_id: direction === 'sent' ? outfit?.user_id || `demo-user-${username}` : userId,
    sender_username: direction === 'received' ? username : undefined,
    recipient_username: direction === 'sent' ? username : undefined,
    created_at: new Date().toISOString(),
    outfit: {
      id: outfit?.id,
      name: outfit?.name,
      image_url: outfit?.image_url,
      occasion: outfit?.occasion,
      user_id: outfit?.user_id,
      is_demo: outfit?.is_demo,
      profiles: outfit?.profiles,
    },
  }
}

function buildAutoReply(text, outfit) {
  const lower = text.toLowerCase()
  if (lower.includes('preco') || lower.includes('quanto')) return 'Acho que ficou por volta dos 30 euros, mas apanhei em promocao.'
  if (lower.includes('onde') || lower.includes('compraste') || lower.includes('loja')) return 'Comprei numa loja online, mas posso enviar-te o link quando encontrar.'
  if (lower.includes('tamanho') || lower.includes('serve')) return 'Usei o meu tamanho normal. Se quiseres um efeito mais largo, escolhia um acima.'
  return `Sim, claro. Sobre o "${outfit?.name || 'outfit'}", a peca principal e mais versatil do que parece.`
}

function buildStarterMessages(userId) {
  const starters = [
    [
      'Gosto muito deste outfit. O blazer fica oversized ou e mais estruturado?',
      'E estruturado nos ombros, mas nao fica rigido. Fica bem com denim claro.',
      'Perfeito, era mesmo esse detalhe que queria perceber.',
    ],
    [
      'As botas sao confortaveis para andar o dia todo?',
      'Sim, usei num jantar e depois ainda fui sair. A pele cede bastante.',
    ],
    [
      'A mala pequena cabe telemovel e carteira?',
      'Cabe os dois e ainda batom. Para dia inteiro talvez seja curta.',
    ],
    [
      'Adorei as proporcoes. A camisa e mesmo oversized?',
      'Sim, escolhi um tamanho acima para cair melhor por cima das calcas.',
    ],
  ]

  return demoOutfits.slice(0, 4).flatMap((outfit, outfitIndex) =>
    starters[outfitIndex].map((text, index) => ({
      id: `starter-${userId}-${outfit.id}-${index}`,
      text,
      created_at: new Date(Date.now() - ((outfitIndex * 5 + starters[outfitIndex].length - index + 1) * 3600000)).toISOString(),
      sender_id: index % 2 === 0 ? userId : outfit.user_id,
      recipient_id: index % 2 === 0 ? outfit.user_id : userId,
      direction: index % 2 === 0 ? 'sent' : 'received',
      outfit,
      username: outfit.profiles?.username || 'stylo',
    }))
  )
}

function OutfitThumb({ outfit, large = false }) {
  return (
    <span className={'message-outfit-thumb' + (large ? ' large' : '')}>
      {outfit?.image_url ? <img src={outfit.image_url} alt={outfit.name} /> : <span>{outfit?.name?.charAt(0) || 'S'}</span>}
    </span>
  )
}

function lastMessage(conversation) {
  return conversation.messages[conversation.messages.length - 1]
}

function formatDate(value) {
  if (!value) return ''
  return new Date(value).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}
