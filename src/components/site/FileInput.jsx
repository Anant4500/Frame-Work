/** Lies unseen over the part of the page it belongs to, so that a file can also be dropped there */
export function FileInput({ id, label, accept, describedBy, onPick }) {
  return (
    <input
      type="file"
      id={id}
      className="site-file-input"
      aria-label={label}
      aria-describedby={describedBy}
      accept={accept}
      onChange={(e) => {
        const [file] = e.target.files
        e.target.value = '' // so that the same file can be chosen again
        if (file) onPick(file)
      }}
    />
  )
}
