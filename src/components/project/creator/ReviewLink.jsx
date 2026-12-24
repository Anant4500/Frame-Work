import { countText } from '../../explore/exploreFilters'

/** "Review 2 applicants": goes to the waiting applications for one role. Shows nothing when nobody is waiting. */
export function ReviewLink({ role, waiting, onReview }) {
  if (!waiting) return null
  const who = countText(waiting, 'applicant')
  const [count, people] = who.split(' ')
  return (
    <button type="button" className="manage-link" aria-label={`Review ${who} for ${role}`} onClick={() => onReview(role)}>
      Review {count}<span className="manage-review-who"> {people}</span>
    </button>
  )
}
