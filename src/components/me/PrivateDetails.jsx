import { useState } from 'react'
import { openWhenReady } from '../../utils/openWhenReady'
import { validateResumeFile } from '../../utils/profileHelpers'
import { createResumeLink } from '../../utils/resumeLink'
import { TextBlank } from '../blanks/Blanks'
import { FileInput } from '../site/FileInput'
import { PdfReader } from '../site/PdfReader'
import { accountText } from './profilePage'

const NOT_OPENED = 'We couldn’t open your resume. Please try again.'

/** What only you see, except for the resume */
export function PrivateDetails({ user, profile, blank, say, onChange }) {
  return (
    <section className="me-screen me-private" aria-labelledby="me-private-title">
      <h2 id="me-private-title">Your private details</h2>
      <dl>
        <div className="me-row">
          <dt>Email</dt>
          <dd><p>{user.email || 'Not available'}</p></dd>
        </div>
        <div className="me-row">
          <dt>Phone</dt>
          <dd>
            <p>
              <TextBlank
                {...blank('phone', 'Your phone number')}
                hint="your phone number"
                maxLength={30}
                inputMode="tel"
                autoComplete="tel"
              />
            </p>
          </dd>
          <dd className="me-links">
            <label htmlFor="me-phone" className="site-underlined" aria-hidden="true">{profile.phone ? 'Edit' : 'Add'}</label>
          </dd>
        </div>
        {/* A creator has one only when it was added to the account long ago */}
        {(user.role !== 'creator' || user.resumeUrl) && (
          <Resume user={user} chosen={profile.resume !== user.resumeUrl && profile.resume} say={say} onChange={onChange} />
        )}
        <div className="me-row">
          <dt>Account</dt>
          <dd><p>{accountText(user.role, user.createdAt)}</p></dd>
        </div>
      </dl>
    </section>
  )
}

/** @param chosen - the file that will take the place of the resume once the profile is saved */
function Resume({ user, chosen, say, onChange }) {
  const [problem, setProblem] = useState('')
  const [opening, setOpening] = useState(false)
  const [url, setUrl] = useState(null) // the resume that is open over the page

  const pick = (file) => {
    const { valid, error } = validateResumeFile(file)
    setProblem(valid ? '' : error)
    if (valid) onChange({ resume: file })
  }

  const open = async () => {
    if (opening) return
    setOpening(true)
    const link = await createResumeLink(user.resumeUrl)
    setOpening(false)
    if (link) setUrl(link)
    else say(NOT_OPENED)
  }

  // By now the address may not work any more
  const openInTab = async (e) => {
    e.preventDefault()
    if (!(await openWhenReady(() => createResumeLink(user.resumeUrl)))) say(NOT_OPENED)
  }

  const canOpen = user.resumeUrl && !chosen
  const note = chosen ? 'Not saved yet.' : user.resumeUrl ? '' : 'A PDF, up to 10 MB.'
  return (
    <div className="me-row">
      <dt>Resume</dt>
      <dd>
        <p className={chosen || user.resumeUrl ? 'me-file-name' : 'me-hint'}>
          {chosen ? chosen.name : user.resumeUrl ? `${user.name}.pdf` : 'Not added yet'}
        </p>
        <p className="me-note" id="me-resume-note" role="status" data-wrong={Boolean(problem) || undefined}>
          {problem || `${note} Creators can open it when you apply`.trim()}
        </p>
      </dd>
      <dd className="me-links">
        {canOpen && <button type="button" className="site-underlined" aria-label="Open your resume" onClick={open}>Open</button>}
        <span className="me-file site-underlined">
          {chosen || user.resumeUrl ? 'Replace' : 'Upload Resume'}
          <FileInput
            id="me-resume"
            label={chosen || user.resumeUrl ? 'Replace your resume' : 'Upload your resume'}
            accept=".pdf,application/pdf"
            describedBy="me-resume-note"
            onPick={pick}
          />
        </span>
        {url && <PdfReader title="Your resume" url={url} onOpenInTab={openInTab} onClose={() => setUrl(null)} />}
      </dd>
    </div>
  )
}
