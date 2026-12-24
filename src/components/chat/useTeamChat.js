import { useEffect, useRef, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { EMPTY_CHAT, openChatRoom } from './chatRoom'

/** The team chat of a film, kept live. Use it with a key: another film or another person starts afresh. */
export function useTeamChat(projectId, userId) {
  const [chat, setChat] = useState(EMPTY_CHAT)
  const roomRef = useRef(null)

  useEffect(() => {
    const room = openChatRoom({ supabase, projectId, userId, onChange: setChat })
    roomRef.current = room
    return room.close
  }, [projectId, userId])

  return {
    ...chat,
    send: (body) => roomRef.current.send(body),
    sendAgain: (id) => roomRef.current.sendAgain(id),
    loadOlder: () => roomRef.current.loadOlder(),
    retry: () => roomRef.current.retry(),
  }
}
