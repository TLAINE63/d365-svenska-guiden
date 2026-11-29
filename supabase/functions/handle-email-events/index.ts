import { createEmailWebhookHandler } from 'npm:@lovable.dev/email-js@0.3.1'
import { createClient } from 'npm:@supabase/supabase-js@2'

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
)

type Reason = 'bounce' | 'complaint' | 'unsubscribe'
const STATUS: Record<Reason, 'bounced' | 'complained' | 'suppressed'> = {
  bounce: 'bounced',
  complaint: 'complained',
  unsubscribe: 'suppressed',
}
const MESSAGE: Record<Reason, string> = {
  bounce: 'Permanent bounce: email address is invalid or rejected',
  complaint: 'Spam complaint: recipient marked email as spam',
  unsubscribe: 'Recipient unsubscribed',
}

async function record(reason: Reason, recipient: string, eventId: string, messageId: string | null) {
  const email = recipient.toLowerCase()
  const { error: upsertError } = await supabase
    .from('suppressed_emails')
    .upsert({ email, reason, metadata: null }, { onConflict: 'email' })
  if (upsertError) {
    console.error('suppressed_emails write failed', { code: upsertError.code, message: upsertError.message, event_id: eventId })
    throw new Error('suppressed_emails write failed')
  }
  const { error: subscriberError } = await supabase.from('newsletter_subscribers').update({
    status: 'avregistrerad', unsubscribed_at: new Date().toISOString(), confirmation_expires_at: null, pending_details: null,
  }).eq('email', email)
  if (subscriberError) {
    console.error('newsletter subscriber suppression failed', { code: subscriberError.code, message: subscriberError.message, event_id: eventId })
    throw new Error('newsletter subscriber suppression failed')
  }
  if (reason !== 'unsubscribe') {
    let deliveryId: string | null = null
    if (messageId) {
      const { data } = await supabase.from('newsletter_deliveries').select('id').eq('message_id', messageId).maybeSingle()
      deliveryId = data?.id ?? null
    } else {
      const { data } = await supabase.from('newsletter_deliveries').select('id').eq('email', email).order('sent_at', { ascending: false }).limit(1).maybeSingle()
      deliveryId = data?.id ?? null
    }
    if (deliveryId) {
      const { error } = await supabase.from('newsletter_deliveries').update({
        status: reason === 'bounce' ? 'studs' : 'misslyckad', error: MESSAGE[reason],
      }).eq('id', deliveryId)
      if (error) throw new Error('newsletter delivery update failed')
    }
  }
  const { error: logError } = await supabase.from('email_send_log').insert({
    message_id: messageId,
    template_name: 'system',
    recipient_email: email,
    status: STATUS[reason],
    error_message: MESSAGE[reason],
  })
  if (logError) {
    console.error('email_send_log write failed', { code: logError.code, message: logError.message, event_id: eventId })
    throw new Error('email_send_log write failed')
  }
}

const eventMessageId = (data: unknown): string | null => {
  if (!data || typeof data !== 'object') return null
  const value = (data as { email_id?: unknown; message_id?: unknown })
  return typeof value.email_id === 'string' ? value.email_id : typeof value.message_id === 'string' ? value.message_id : null
}

const handler = createEmailWebhookHandler({
  apiKey: Deno.env.get('LOVABLE_API_KEY')!,
  on: {
    'email.bounced': async (event) => {
      await record('bounce', event.data.recipient, event.event_id, eventMessageId(event.data))
    },
    'email.complained': async (event) => {
      await record('complaint', event.data.recipient, event.event_id, eventMessageId(event.data))
    },
    'email.unsubscribed': async (event) => {
      await record('unsubscribe', event.data.recipient, event.event_id, eventMessageId(event.data))
    },
  },
})

Deno.serve((req) => handler(req))
