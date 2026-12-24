// Suggestions for a location field. Most of it is about fields that may hold several places: "Mumbai, Pune"
import { DEFAULT_LOCATION_SUGGESTIONS } from '../../utils/projectDetailsFormatters.js'

/** The place being typed: everything after the last comma */
const typedPlace = (value) => value.slice(value.lastIndexOf(',') + 1).trim()

/** Well-known places with these letters in them, first the ones that start with them. Small letters only. */
function placesWith(typed) {
  const places = DEFAULT_LOCATION_SUGGESTIONS.filter((city) => city.toLowerCase().includes(typed))
  const starts = (city) => city.toLowerCase().startsWith(typed)
  return [...places.filter(starts), ...places.filter((city) => !starts(city))]
}

/** Well-known places that match what is being typed and are not in the field yet */
export function suggestLocations(value) {
  const typed = typedPlace(value).toLowerCase()
  const present = value.split(',').map((place) => place.trim().toLowerCase())
  return placesWith(typed).filter((city) => !present.includes(city.toLowerCase()))
}

/** The place being typed when it is none of the well-known ones, otherwise an empty text */
export function unknownPlace(value) {
  const typed = typedPlace(value)
  return placesWith(typed.toLowerCase()).length > 0 ? '' : typed
}

/** "mumbai,, wai, " as "Mumbai, wai": without empty places, and with well-known ones in their own spelling */
export function tidyLocations(value) {
  const known = (place) => DEFAULT_LOCATION_SUGGESTIONS.find((city) => city.toLowerCase() === place.toLowerCase())
  return value.split(',').map((place) => place.trim()).filter(Boolean).map((place) => known(place) || place).join(', ')
}

/** Puts the chosen place where the visitor was typing */
export function withLocation(value, city) {
  const before = value.slice(0, value.lastIndexOf(',') + 1).trimEnd()
  return before ? `${before} ${city}` : city
}

const notInList = (place) => (place ? `“${place}” is not in our list. It will be saved as you typed it.` : '')

const known = (place) => DEFAULT_LOCATION_SUGGESTIONS.find((city) => city.toLowerCase() === place.trim().toLowerCase())

/*
 * How a blank for a place works (LocationBlank in blanks/Blanks.jsx):
 *   replaces - whether typing starts all over
 *   typed(value) - the part that somebody is typing
 *   suggest(value, isTyping) - the places to pick from
 *   pick(value, city) - the new value when one is picked
 *   tidy(value) - the value once the blank is left
 *   note(value) - a line under the places
 */

/** Where a film is shot: a comma stands between the places */
export const SEVERAL_PLACES = {
  replaces: false,
  typed: typedPlace,
  suggest: suggestLocations,
  pick: withLocation,
  tidy: tidyLocations,
  note: (value) => notInList(unknownPlace(value)) || (value.trim() && 'Shooting in more than one place? Put a comma between them.'),
}

/** Where somebody lives. A comma only belongs to the name: "Mumbai, India". */
export const ONE_PLACE = {
  replaces: true,
  typed: (value) => value.trim(),
  suggest: (value, isTyping) =>
    placesWith(isTyping ? value.trim().toLowerCase() : '').filter((city) => city !== value),
  pick: (value, city) => city,
  tidy: (value) => known(value) || value.trim(),
  note: (value) => notInList(placesWith(value.trim().toLowerCase()).length > 0 ? '' : value.trim()),
}
