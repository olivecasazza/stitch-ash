import { EmailMessage } from 'cloudflare:email'
import { DurableObject, WorkerEntrypoint } from 'cloudflare:workers'
import { type Message, mail } from './mail'

interface Env {
    INBOX: DurableObjectNamespace<Inbox>
    MAIL: SendEmail
    MAIL_TO?: string
}

const FROM = 'noreply@noreply.casazza.io'
const BATCH = 20, PAUSE = 60 * 60 * 1000

/** Every message, kept until someone deletes it, and whether it has been mailed. */
export class Inbox extends DurableObject<Env> {
    constructor(ctx: DurableObjectState, env: Env) {
        super(ctx, env)
        ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS messages (id TEXT PRIMARY KEY, body TEXT NOT NULL, mailed INTEGER NOT NULL DEFAULT 0)')
    }

    async save(message: Message) {
        this.ctx.storage.sql.exec('INSERT INTO messages (id, body) VALUES (?, ?)', message.id, JSON.stringify(message))
        if (await this.ctx.storage.getAlarm() === null) await this.ctx.storage.setAlarm(Date.now())
    }

    /** Mails what is waiting. Cloudflare runs it again if it throws, so a failed mail is not lost. */
    async alarm() {
        const to = this.env.MAIL_TO
        if (!to) return
        const waiting = this.ctx.storage.sql.exec<{ id: string, body: string }>('SELECT id, body FROM messages WHERE mailed = 0 ORDER BY rowid LIMIT ?', BATCH).toArray()
        for (const { id, body } of waiting) {
            await this.env.MAIL.send(new EmailMessage(FROM, to, mail(JSON.parse(body), FROM, to)))
            this.ctx.storage.sql.exec('UPDATE messages SET mailed = 1 WHERE id = ?', id)
        }
        // a flood goes out slowly
        if (waiting.length === BATCH) await this.ctx.storage.setAlarm(Date.now() + PAUSE)
    }
}

export default class extends WorkerEntrypoint<Env> {
    async save(message: Message) {
        await this.env.INBOX.get(this.env.INBOX.idFromName('shop')).save(message)
    }
}
