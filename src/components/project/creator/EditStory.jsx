import { limitStory, MOST_LOGLINE_LETTERS, MOST_STORY_LETTERS, MOST_TITLE_LETTERS, storyLetters } from './editDraft'
import { EditField, EditText } from './EditField'

export function EditStory({ draft, problem, onChange }) {
  return (
    <>
      <EditField id="edit-title" label="Project Title *">
        <EditText
          id="edit-title"
          required
          maxLength={MOST_TITLE_LETTERS}
          placeholder="e.g. Echoes of Silence"
          value={draft.title}
          problem={problem}
          onChange={(title) => onChange({ title })}
        />
      </EditField>
      <EditField id="edit-logline" label="Logline *" note={`${draft.logline.length}/${MOST_LOGLINE_LETTERS}`}>
        <EditText
          id="edit-logline"
          required
          maxLength={MOST_LOGLINE_LETTERS}
          placeholder="Short pitch of your film project..."
          value={draft.logline}
          problem={problem}
          onChange={(logline) => onChange({ logline })}
        />
      </EditField>
      <EditField id="edit-description" label="Description *" note={`${storyLetters(draft.description)}/${MOST_STORY_LETTERS}`}>
        <EditText
          as="textarea"
          id="edit-description"
          required
          placeholder="Full project description, story, vision, or background..."
          value={draft.description}
          problem={problem}
          onChange={(text) => onChange({ description: limitStory(text) })}
        />
      </EditField>
    </>
  )
}
