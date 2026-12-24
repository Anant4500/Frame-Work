// What a ChoiceBlank offers, and how it reads in a sentence
import { upperFirst } from '../home/cardText.js'

/** @param value - what is chosen; if something is, it can be taken away again */
export const toOptions = (names, value) => [
  ...names.map((name) => ({ value: name, name })),
  ...(value ? [{ value: '', name: 'Leave blank' }] : []),
]

/** "Limited Availability" in the middle of a sentence */
export const toWords = (value) => upperFirst(value.toLowerCase())
