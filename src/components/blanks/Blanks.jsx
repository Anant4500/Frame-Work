import { useRef, useState } from 'react'
import { columnsOf, moveInGrid } from './optionGrid'
import { Options } from './Options'
import './blanks.css'

/*
 * Blanks to fill in, right where the words stand: in a sentence, or a name. The words around them are in an element
 * that is positioned, and the page sets --u, the size that everything on it goes by. All of them get:
 *   id - of the control
 *   label - what it is called for people who can't see the sentence
 *   value, hint - what is filled in, and what it asks for while it is empty
 *   isOpen - whether it is being filled in, which is as long as it has the focus
 *   isWrong - whether it has to be put right
 *   noteId - the id of the element that says what is wrong
 *   onOpen, onClose - when it gets and loses the focus
 *   onChange - gets the new text, or a function that makes it out of the current one
 */

const LONG_WORDS = 24

const wrong = (isWrong, noteId) => ({
  'aria-invalid': isWrong || undefined,
  'aria-describedby': isWrong ? noteId : undefined,
})

/** The words that stand in the sentence while nothing is being filled in */
function wordsProps(value, words, hint, isWrong) {
  return {
    className: value ? 'blank-word' : 'blank-word blank-word--hint',
    'data-long': (value && words.length > LONG_WORDS) || undefined,
    'data-wrong': isWrong || undefined,
    children: value ? words : hint,
  }
}

/** One out of a few words. The arrow keys and letters move, Enter chooses. */
export function ChoiceBlank({
  id, label, value, words = value, hint, options, required, isOpen, isWrong, noteId, onOpen, onClose, onChange,
}) {
  const [active, setActive] = useState(0)
  const ref = useRef(null)
  const listRef = useRef(null)
  const listId = `${id}-options`

  const choose = (chosen) => {
    onChange(chosen)
    ref.current.blur()
  }

  const jumpTo = (letter) => {
    const order = options.map((_, i) => (active + 1 + i) % options.length)
    const found = order.find((i) => options[i].name.toLowerCase().startsWith(letter.toLowerCase()))
    if (found !== undefined) setActive(found)
  }

  const handleKeyDown = (e) => {
    if (!isOpen || e.ctrlKey || e.metaKey || e.altKey) return
    const next = moveInGrid(e.key, active, options.length, columnsOf(listRef.current))
    if (next !== null) setActive(next)
    else if (e.key === 'Enter' || e.key === ' ') choose(options[active].value)
    else if (e.key === 'Escape') ref.current.blur()
    else if (e.key.length === 1) jumpTo(e.key)
    else return
    e.preventDefault()
  }

  return (
    <>
      <button
        type="button"
        id={id}
        ref={ref}
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listId}
        aria-activedescendant={isOpen ? `${listId}-${active}` : undefined}
        aria-required={required || undefined}
        {...wrong(isWrong, noteId)}
        {...wordsProps(value, words, hint, isWrong)}
        data-open={isOpen || undefined}
        // Opens on the click and not on the press: some browsers never give a pressed button the focus
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => (isOpen ? ref.current.blur() : ref.current.focus())}
        onFocus={() => {
          setActive(Math.max(0, options.findIndex((option) => option.value === value)))
          onOpen()
        }}
        onBlur={onClose}
        onKeyDown={handleKeyDown}
      />
      {isOpen && (
        <Options
          id={listId}
          label={label}
          options={options}
          active={active}
          chosen={value}
          blankRef={ref}
          listRef={listRef}
          onActive={setActive}
          onChoose={choose}
        />
      )}
    </>
  )
}

/**
 * The words, and in their place the field itself while it is being filled in. The field is always there,
 * so that a click on the words can give it the focus and a phone then opens its keyboard.
 */
function FieldBlank({ id, value, words, hint, isOpen, isWrong, blankRef, children }) {
  const { children: text, ...rest } = wordsProps(value, words, hint, isWrong)
  return (
    <span className="blank" data-open={isOpen || undefined} ref={blankRef}>
      <label htmlFor={id} aria-hidden="true" {...rest}>{text}</label>
      {children}
    </span>
  )
}

const leaveOn = (e, ...keys) => {
  if (!keys.includes(e.key) || e.nativeEvent.isComposing) return
  e.preventDefault()
  e.currentTarget.blur()
}

/**
 * Any words
 * @param words - how the value reads in the sentence, if not the same
 * @param prefix - stands in front of what is typed, such as "₹"
 * @param rest - what else the field needs, such as maxLength
 */
export function TextBlank({
  id, label, value, words = value, hint, prefix, isOpen, isWrong, noteId, onOpen, onClose, onChange, ...rest
}) {
  return (
    <FieldBlank {...{ id, value, words, hint, isOpen, isWrong }}>
      <span className="blank-box">
        {prefix && <span aria-hidden="true">{prefix}</span>}
        <span className="blank-grow" data-text={value}>
          <input
            type="text"
            id={id}
            size={1}
            aria-label={label}
            {...wrong(isWrong, noteId)}
            autoComplete="off"
            enterKeyHint="done"
            {...rest}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onFocus={(e) => {
              e.target.setSelectionRange(value.length, value.length)
              onOpen()
            }}
            onBlur={() => {
              onChange((text) => text.trim())
              onClose()
            }}
            onKeyDown={(e) => leaveOn(e, 'Enter', 'Escape')}
          />
        </span>
      </span>
    </FieldBlank>
  )
}

/** @param min - the first day that makes sense */
export function DateBlank({ id, label, value, words, hint, min, isOpen, isWrong, noteId, onOpen, onClose, onChange }) {
  return (
    <FieldBlank {...{ id, value, words, hint, isOpen, isWrong }}>
      <span className="blank-box blank-box--date">
        <input
          type="date"
          id={id}
          aria-label={label}
          {...wrong(isWrong, noteId)}
          min={min || undefined}
          max="9999-12-31"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={onOpen}
          onBlur={onClose}
          onKeyDown={(e) => leaveOn(e, 'Enter', 'Escape')}
          // Also comes from a click on the words
          onClick={(e) => {
            try {
              e.currentTarget.showPicker()
            } catch {
              // This browser opens its calendar by itself, or has none
            }
          }}
        />
      </span>
    </FieldBlank>
  )
}

/**
 * A place, with well-known ones to pick. Any other place is fine too.
 * @param places - how it deals with them: ONE_PLACE or SEVERAL_PLACES
 */
export function LocationBlank({
  id, label, value, hint, places, maxLength, required, isOpen, isWrong, noteId, onOpen, onClose, onChange,
}) {
  const [active, setActive] = useState(-1)
  const [isTyping, setTyping] = useState(false)
  const ref = useRef(null)
  const listRef = useRef(null)
  const listId = `${id}-options`
  const cities = places.suggest(value, isTyping)
  const note = places.note(value)

  /** While somebody types, Enter takes the city that starts with those letters */
  const likely = (text) => {
    const typed = places.typed(text).toLowerCase()
    return typed && places.suggest(text, true)[0]?.toLowerCase().startsWith(typed) ? 0 : -1
  }

  const type = (text) => {
    onChange(text)
    setTyping(true)
    setActive(likely(text))
  }

  const choose = (city) => {
    onChange(places.pick(value, city))
    ref.current.querySelector('input').blur()
  }

  const handleKeyDown = (e) => {
    if (e.nativeEvent.isComposing) return
    // Left and right belong to the text, so up and down go through the cities one by one
    const next = ['ArrowDown', 'ArrowUp'].includes(e.key) ? moveInGrid(e.key, active, cities.length, 1) : null
    if (next !== null) {
      e.preventDefault()
      setActive(next)
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault()
      choose(cities[active])
    } else {
      leaveOn(e, 'Enter', 'Escape')
    }
  }

  return (
    <>
      <FieldBlank {...{ id, value, words: value, hint, isOpen, isWrong, blankRef: ref }}>
        <span className="blank-box">
          <span className="blank-grow" data-text={value}>
            <input
              type="text"
              id={id}
              size={1}
              role="combobox"
              aria-label={label}
              aria-autocomplete="list"
              aria-expanded={isOpen && cities.length > 0}
              aria-controls={listId}
              aria-activedescendant={isOpen && active >= 0 ? `${listId}-${active}` : undefined}
              aria-required={required || undefined}
              {...wrong(isWrong, noteId)}
              autoComplete="off"
              enterKeyHint="done"
              maxLength={maxLength}
              value={value}
              onChange={(e) => type(e.target.value)}
              onFocus={(e) => {
                setActive(-1)
                setTyping(false)
                places.replaces ? e.target.select() : e.target.setSelectionRange(value.length, value.length)
                onOpen()
              }}
              onBlur={() => {
                onChange(places.tidy)
                onClose()
              }}
              onKeyDown={handleKeyDown}
            />
          </span>
        </span>
      </FieldBlank>
      {isOpen && (cities.length > 0 || value.trim()) && (
        <Options
          id={listId}
          label="Suggested places"
          options={cities.map((city) => ({ value: city, name: city }))}
          active={active}
          blankRef={ref}
          listRef={listRef}
          onActive={setActive}
          onChoose={choose}
        >
          {note}
        </Options>
      )}
    </>
  )
}
