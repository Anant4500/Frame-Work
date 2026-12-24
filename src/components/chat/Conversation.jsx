import { useMemo, useRef } from 'react'
import { PhotoOrInitial } from '../site/PhotoOrInitial'
import { shortRole } from '../home/cardText'
import { shortestRole, toRows } from './chatPage'
import { useChatScroll } from './useChatScroll'

/** The messages of a film's team, and your own that are still on their way */
export function Conversation({ chat, userId }) {
  const { messages, members, outbox, hasOlder, older } = chat
  const listRef = useRef(null)
  const rows = useMemo(() => toRows(messages, members, userId), [messages, members, userId])
  const newest = outbox.at(-1)
  const { hasNews, toEnd, handleScroll } = useChatScroll(listRef, {
    first: rows[0]?.id,
    last: rows.at(-1)?.id,
    sending: newest?.state === 'sending' ? newest.id : null,
  })

  return (
    <div className="chat-messages">
      <div className="chat-list" role="log" aria-label="Messages" tabIndex={0} ref={listRef} onScroll={handleScroll}>
        <div className="chat-lines">
          {hasOlder && (
            <p className="chat-older">
              <button type="button" className="site-underlined" onClick={chat.loadOlder}>
                {older === 'busy' ? 'Loading…' : 'Show older messages'}
              </button>
              {older === 'failed' && (
                <span role="alert">That didn’t work. Check your internet connection and try again.</span>
              )}
            </p>
          )}
          {rows.map((row) => <Message key={row.id} row={row} />)}
          {outbox.map((item) => (
            <div key={item.id} className="chat-line is-mine" data-state={item.state}>
              <p className="chat-text">{item.body}</p>
              {item.state === 'sending' ? (
                <p className="chat-sending">Sending…</p>
              ) : (
                <p className="chat-failed" role="alert">
                  Not sent.{' '}
                  <button type="button" className="site-underlined" onClick={() => chat.sendAgain(item.id)}>Send again</button>
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
      {hasNews && <button type="button" className="chat-news site-button" onClick={toEnd}>New messages</button>}
    </div>
  )
}

function Message({ row }) {
  const time = <time dateTime={row.sentAt}>{row.time}</time>
  return (
    <>
      {row.newDay && <p className="chat-day"><span>{row.newDay}</span></p>}
      {row.isMine ? (
        <div className="chat-line is-mine">
          <p className="chat-who"><span className="sr-only">You, </span>{time}</p>
          <p className="chat-text">{row.body}</p>
        </div>
      ) : (
        <div className="chat-line">
          <span className="chat-face" style={{ background: row.colour }} aria-hidden="true">
            <PhotoOrInitial src={row.photo} name={row.name} />
          </span>
          <div>
            <p className="chat-who">
              <strong>{row.name}</strong>{' '}
              <span>
                {row.role && (
                  <>
                    <span className="chat-role">{shortRole(row.role)}</span>
                    <span className="chat-role-short">{shortestRole(row.role)}</span>
                    {', '}
                  </>
                )}
                {time}
              </span>
            </p>
            <p className="chat-text">{row.body}</p>
          </div>
        </div>
      )}
    </>
  )
}
