import { formatBudgetRange, formatOptions, GENRES, MAX_TAG_LENGTH, MAX_TAGS } from '../../../utils/projectDetailsFormatters'
import { addTypedTag, hasMostTags, oldBudget } from './editDraft'
import { EditField, EditSelect, EditText } from './EditField'
import { LocationField } from './LocationField'

export function EditDetails({ project, draft, problem, onChange, onProblem }) {
  return (
    <div className="manage-grid">
      <EditField id="edit-format" label="Format" className="is-third is-half-phone">
        <EditSelect
          id="edit-format"
          options={formatOptions}
          empty="Select format"
          value={draft.format}
          onChange={(format) => onChange({ format })}
        />
      </EditField>
      <EditField id="edit-genre" label="Genre" className="is-third is-half-phone">
        <EditSelect
          id="edit-genre"
          options={GENRES}
          empty={project.genre ? '' : 'Select genre'}
          value={draft.genre}
          onChange={(genre) => onChange({ genre })}
        />
      </EditField>
      <EditField id="edit-language" label="Language" className="is-third">
        <EditText
          id="edit-language"
          placeholder="e.g. Hindi, English"
          value={draft.language}
          problem={problem}
          onChange={(language) => onChange({ language })}
        />
      </EditField>
      <EditField id="edit-location" label="Location *" className="is-third">
        <LocationField
          id="edit-location"
          value={draft.location}
          problem={problem}
          onChange={(location) => onChange({ location })}
        />
      </EditField>
      <EditField id="edit-shoot-start" label="Shoot Start Date" className="is-third is-half-phone">
        <EditText
          type="date"
          id="edit-shoot-start"
          value={draft.shootStart}
          problem={problem}
          onChange={(shootStart) => onChange({ shootStart })}
        />
      </EditField>
      <EditField id="edit-shoot-end" label="Shoot End Date" className="is-third is-half-phone">
        <EditText
          type="date"
          id="edit-shoot-end"
          min={draft.shootStart || undefined}
          value={draft.shootEnd}
          problem={problem}
          onChange={(shootEnd) => onChange({ shootEnd })}
        />
      </EditField>
      <EditField id="edit-budget-min" label="Min Budget (₹)" className="is-half-phone">
        <EditText
          inputMode="decimal"
          id="edit-budget-min"
          placeholder="e.g. 100000"
          value={draft.budgetMin}
          problem={problem}
          onChange={(budgetMin) => onChange({ budgetMin, clearOldBudget: false })}
        />
      </EditField>
      <EditField id="edit-budget-max" label="Max Budget (₹)" className="is-half-phone">
        <EditText
          inputMode="decimal"
          id="edit-budget-max"
          placeholder="e.g. 500000"
          value={draft.budgetMax}
          problem={problem}
          onChange={(budgetMax) => onChange({ budgetMax, clearOldBudget: false })}
        />
      </EditField>
      <OldBudget project={project} draft={draft} onChange={onChange} />
      <EditField id="edit-target" label="Target Goals / Festivals">
        <EditText
          id="edit-target"
          placeholder="e.g. Film festivals, streaming, theatrical"
          value={draft.target}
          problem={problem}
          onChange={(target) => onChange({ target })}
        />
      </EditField>
      <Tags draft={draft} problem={problem} onChange={onChange} onProblem={onProblem} />
    </div>
  )
}

/** Early projects have one amount; it stays until it is cleared or a range is written */
function OldBudget({ project, draft, onChange }) {
  const amount = oldBudget(project)
  if (amount === null || draft.budgetMin.trim() || draft.budgetMax.trim()) return null
  const { clearOldBudget } = draft
  return (
    <p className="manage-oldbudget">
      {clearOldBudget
        ? 'The saved budget will be cleared when you save.'
        : <>Current saved budget: <b>{formatBudgetRange(null, null, amount)}</b></>}
      <button type="button" className="manage-link" onClick={() => onChange({ clearOldBudget: !clearOldBudget })}>
        {clearOldBudget ? 'Undo' : 'Clear Budget'}
      </button>
    </p>
  )
}

function Tags({ draft, problem, onChange, onProblem }) {
  const addTag = () => {
    const result = addTypedTag(draft)
    if (result.problem) onProblem(result.problem)
    else onChange(result.draft)
  }
  const keepTyping = () => document.getElementById('edit-tag').focus()

  const removeTag = (tag) => {
    onChange({ tags: draft.tags.filter((other) => other !== tag) })
    keepTyping()
  }

  return (
    <>
      <EditField id="edit-tag" label="Tags" note={draft.tags.length > 0 ? `${draft.tags.length}/${MAX_TAGS}` : '(optional)'}>
        <div className="manage-addtag">
          <EditText
            id="edit-tag"
            maxLength={MAX_TAG_LENGTH}
            placeholder={hasMostTags(draft) ? `You have ${MAX_TAGS} tags` : 'e.g. Student Film, Festival'}
            value={draft.tagText}
            problem={problem}
            onChange={(tagText) => onChange({ tagText })}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return
              e.preventDefault()
              addTag()
            }}
          />
          <button
            type="button"
            className="site-button site-button--line"
            aria-label="Add tag"
            onClick={() => {
              addTag()
              keepTyping()
            }}
          >
            Add
          </button>
        </div>
      </EditField>
      {draft.tags.length > 0 && (
        <div className="manage-chips">
          <ul aria-label="Tags">
            {draft.tags.map((tag) => (
              <li key={tag}>
                {tag}
                <button type="button" aria-label={`Remove ${tag} tag`} onClick={() => removeTag(tag)}>×</button>
              </li>
            ))}
          </ul>
          {draft.tags.length > 1 && (
            <button
              type="button"
              className="manage-link"
              onClick={() => {
                onChange({ tags: [] })
                keepTyping()
              }}
            >
              Clear all
            </button>
          )}
        </div>
      )}
    </>
  )
}
