import { shortRole, upperFirst } from '../home/cardText.js'
import { formatDay } from '../mine/minePage.js'

export const LONGEST_MESSAGE = 2000

/** From how many letters on the box says how many are left */
const COUNT_FROM = 1800

/** "150 letters left", or nothing while there is plenty of room */
export function lettersLeft(text) {
  if (text.length <= COUNT_FROM) return null
  const left = LONGEST_MESSAGE - text.length
  return `${left} ${left === 1 ? 'letter' : 'letters'} left`
}

/** "First Assistant Director (1st AD)" is "1st AD" where there is little room; most roles have no short form */
export function shortestRole(role) {
  return role.match(/\(([^)]*)\)/)?.[1] || shortRole(role)
}

/** Everything somebody does on the film: "Creator, Editor" */
export const rolesText = (member) => member.roles.map(shortRole).join(', ')

/** The people whose name or role contains what was typed */
export function findPeople(members, search) {
  const wanted = search.trim().toLowerCase()
  if (!wanted) return members
  return members.filter(({ name, roles }) => [name, ...roles].some((text) => text.toLowerCase().includes(wanted)))
}

/** "9:10 AM" */
export function formatTime(iso) {
  return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

/** "Today", "Yesterday" or "19 December" */
export function dayName(iso, now = new Date()) {
  const day = new Date(iso).toDateString()
  if (day === now.toDateString()) return 'Today'
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  return day === yesterday.toDateString() ? 'Yesterday' : formatDay(iso, 'long', now)
}

/** The colours behind the initials of people without a photo, one after the other */
const FACES = ['#31605B', '#7A3B22', '#3D4C7A', '#6A5426', '#5A3350']
const FACE_OF_SOMEBODY_GONE = '#3A4443'

export const faceColour = (index) => (index < 0 ? FACE_OF_SOMEBODY_GONE : FACES[index % FACES.length])

/**
 * What the page shows for each message, oldest first
 * @param now - messages of the same day stand under one line with its name
 */
export function toRows(messages, members, userId, now = new Date()) {
  let lastDay = null
  return messages.map((message) => {
    const day = dayName(message.created_at, now)
    const index = members.findIndex((member) => member.id === message.sender_id)
    const member = members[index]
    const row = {
      id: message.id,
      body: message.body,
      sentAt: message.created_at,
      time: formatTime(message.created_at),
      newDay: day === lastDay ? null : day,
      isMine: message.sender_id === userId,
      name: upperFirst(message.sender?.name || member?.name) || 'Someone',
      photo: message.sender?.profile_photo_url || member?.avatar || null,
      role: member?.roles[0] || null, // nobody has a role after leaving the team
      colour: faceColour(index),
    }
    lastDay = day
    return row
  })
}
