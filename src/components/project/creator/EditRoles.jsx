import { useState } from 'react'
import { addRole, changeRole, fewestPlaces, LEVELS, removeRole } from './editDraft'
import { EditSelect } from './EditField'
import { RoleDialog } from './RoleDialog'

export function EditRoles({ project, draft, onChange }) {
  const [choosing, setChoosing] = useState(false)
  const { roles } = draft

  const remove = (index) => {
    onChange(removeRole(draft, index))
    document.getElementById('edit-add-role').focus()
  }

  return (
    <>
      {roles.length === 0 ? (
        <p className="manage-noroles">No roles currently listed.</p>
      ) : (
        <ul className="manage-editroles">
          {roles.map((role, i) => (
            <li key={role.id || role.name}>
              <strong>{role.name}</strong>
              <EditSelect
                label={`Experience for ${role.name}`}
                options={LEVELS}
                empty="Any experience"
                value={role.level}
                onChange={(level) => onChange(changeRole(draft, i, { level }))}
              />
              <span className="manage-count" role="group" aria-label={`Places for ${role.name}`}>
                <button
                  type="button"
                  aria-label={`Fewer places for ${role.name}`}
                  disabled={role.needed <= fewestPlaces(role)}
                  onClick={() => onChange(changeRole(draft, i, { needed: role.needed - 1 }))}
                >
                  −
                </button>
                <b aria-live="polite">{role.needed}</b>
                <button
                  type="button"
                  aria-label={`More places for ${role.name}`}
                  onClick={() => onChange(changeRole(draft, i, { needed: role.needed + 1 }))}
                >
                  +
                </button>
              </span>
              {role.filled > 0 ? (
                <span className="manage-kept" title="A role with accepted people can't be removed">{role.filled} filled</span>
              ) : (
                <button type="button" className="manage-link" aria-label={`Remove ${role.name}`} onClick={() => remove(i)}>
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <button type="button" id="edit-add-role" className="site-button site-button--line" onClick={() => setChoosing(true)}>
        {roles.length > 0 ? 'Add another role' : 'Add a role'}
      </button>
      {choosing && (
        <RoleDialog
          draft={draft}
          onChoose={(name) => {
            onChange(addRole(draft, name, project))
            setChoosing(false)
          }}
          onClose={() => setChoosing(false)}
        />
      )}
    </>
  )
}
