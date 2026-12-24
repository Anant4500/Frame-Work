/** The empty director's chair shown when there are no projects to list */
export function DirectorsChair() {
  return (
    <svg className="explore-chair" aria-hidden="true" viewBox="0 0 320 400">
      <path d="M60 372L246 214M260 372L74 214" stroke="#E5AE63" strokeWidth="15" strokeLinecap="round" />
      <path d="M44 378H92M228 378H276" stroke="#E5AE63" strokeWidth="13" strokeLinecap="round" />
      <path d="M62 30V222M258 30V222" stroke="#E5AE63" strokeWidth="13" strokeLinecap="round" />
      <path d="M62 150L46 214M258 150L274 214" stroke="#B98743" strokeWidth="10" strokeLinecap="round" />
      <path d="M54 208H266V232Q160 250 54 232z" fill="#5E1710" />
      <rect x="54" y="38" width="212" height="72" rx="3" fill="#5E1710" />
      <path d="M62 46H258M62 102H258" stroke="#D9705A" strokeWidth="2" strokeDasharray="7 6" />
      <rect x="36" y="142" width="54" height="15" rx="7" fill="#F4CB8E" />
      <rect x="230" y="142" width="54" height="15" rx="7" fill="#F4CB8E" />
    </svg>
  )
}
