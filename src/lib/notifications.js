export async function createNotification(supabase, { userId, actorId, type, outfitId, messageId }) {
  if (!userId || !actorId || userId === actorId) return
  await supabase.from('notifications').insert({
    user_id: userId,
    actor_id: actorId,
    type,
    outfit_id: outfitId || null,
    message_id: messageId || null,
  })
}

export function notificationCopy(notification) {
  const name = notification.actor?.username ? `@${notification.actor.username}` : 'Alguém'
  switch (notification.type) {
    case 'follow':
      return { title: 'Novo seguidor', body: `${name} começou a seguir-te` }
    case 'like':
      return {
        title: 'Novo like',
        body: `${name} gostou do teu outfit${notification.outfit?.name ? ` "${notification.outfit.name}"` : ''}`,
      }
    case 'message':
      return {
        title: 'Nova mensagem',
        body: `${name} enviou-te uma mensagem${notification.outfit?.name ? ` sobre "${notification.outfit.name}"` : ''}`,
      }
    default:
      return { title: 'Notificação', body: 'Tens uma nova atualização' }
  }
}
