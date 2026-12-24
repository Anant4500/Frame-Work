import { upperFirst } from '../../home/cardText'
import { acceptWarning } from './creatorPage'
import { QuestionDialog } from './QuestionDialog'

/**
 * Asked before someone takes the last place of a role that others are still waiting for
 * @param film - its name, where it would not be clear which film this is about
 */
export function AcceptDialog({ application, rivals, film, accepting, onAccept, onClose }) {
  const name = upperFirst(application.name)
  return (
    <QuestionDialog
      title={`Accept ${name}?`}
      text={acceptWarning(application, rivals, film)}
      no="Not Yet"
      yes={accepting ? 'Accepting…' : `Accept ${name.split(/\s+/)[0]}`}
      busy={accepting}
      onNo={onClose}
      onYes={onAccept}
    />
  )
}
