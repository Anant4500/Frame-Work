/** An application as its project's creator sees it, from a row of the database */
export function toApplicant(a) {
  return {
    id: a.id,
    applicant_id: a.applicant_id,
    project_role_id: a.project_role_id,
    name: a.applicant?.name || 'Applicant',
    role: a.role?.role || 'Collaborator',
    message: a.message || '',
    status: (a.status || 'pending').toLowerCase(),
    created_at: a.created_at || null,
    avatar: a.applicant?.profile_photo_url || null,
    resumeUrl: a.applicant?.resume_url || null,
    location: a.applicant?.location || null,
  }
}
