/** The largest a poster is ever shown: its frame is upright, 2:3 */
const POSTER = { width: 1200, height: 1800, longest: 2400 }

/** How large a picture has to be to fill a frame, and never larger than it already is */
export function shrunkSize({ width, height }, frame = POSTER) {
  const fills = Math.max(frame.width / width, frame.height / height)
  const scale = Math.min(1, fills, frame.longest / Math.max(width, height))
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }
}

const toBlob = (canvas, type) => new Promise((resolve) => canvas.toBlob(resolve, type, .86))

/**
 * A lighter copy of a picture, so that pages with posters open quickly. It also leaves out what a camera writes
 * into its files, such as the place. If that does not work or saves nothing, the picture itself.
 */
export async function shrinkPicture(file, frame) {
  try {
    const picture = await createImageBitmap(file)
    const canvas = document.createElement('canvas')
    Object.assign(canvas, shrunkSize(picture, frame))
    const context = canvas.getContext('2d')
    context.imageSmoothingQuality = 'high'
    context.drawImage(picture, 0, 0, canvas.width, canvas.height)
    picture.close()
    let copy = await toBlob(canvas, 'image/webp')
    if (copy?.type !== 'image/webp') copy = await toBlob(canvas, 'image/jpeg') // some browsers can't write WebP
    if (!copy || copy.size >= file.size) return file
    return new File([copy], `picture.${copy.type === 'image/webp' ? 'webp' : 'jpg'}`, { type: copy.type })
  } catch (error) {
    console.warn('Could not make a lighter copy of a picture:', error)
    return file
  }
}
