// Drawings for the two "join" panels. The clapperboard and the film reels move when a panel is hovered.

export function ScriptAndClapper() {
  return (
    <svg className="join-art" viewBox="28 14 590 414" preserveAspectRatio="xMinYMid meet" aria-hidden="true">
      <rect x="66" y="44" width="250" height="352" rx="4" fill="#31605B" transform="rotate(4 190 220)" />
      <g transform="rotate(-4 170 220)">
        <rect x="44" y="40" width="250" height="352" rx="4" fill="#F0F1EF" />
        <rect x="88" y="76" width="128" height="9" rx="2" fill="#17302F" />
        <rect x="88" y="98" width="172" height="7" rx="2" fill="#A9BBB7" />
        <rect x="88" y="112" width="148" height="7" rx="2" fill="#A9BBB7" />
        <rect x="152" y="140" width="52" height="8" rx="2" fill="#17302F" />
        <rect x="124" y="156" width="112" height="7" rx="2" fill="#A9BBB7" />
        <rect x="124" y="170" width="96" height="7" rx="2" fill="#A9BBB7" />
        <rect x="88" y="198" width="176" height="7" rx="2" fill="#A9BBB7" />
        <rect x="88" y="212" width="120" height="7" rx="2" fill="#A9BBB7" />
        <rect x="148" y="240" width="60" height="8" rx="2" fill="#17302F" />
        <rect x="124" y="256" width="108" height="7" rx="2" fill="#A9BBB7" />
        <rect x="124" y="270" width="116" height="7" rx="2" fill="#A9BBB7" />
        <rect x="124" y="284" width="74" height="7" rx="2" fill="#A9BBB7" />
        <rect x="88" y="312" width="140" height="9" rx="2" fill="#17302F" />
        <rect x="88" y="334" width="168" height="7" rx="2" fill="#A9BBB7" />
        <rect x="88" y="348" width="132" height="7" rx="2" fill="#A9BBB7" />
        <circle cx="64" cy="92" r="6" fill="#E5AE63" />
        <circle cx="64" cy="216" r="6" fill="#E5AE63" />
        <circle cx="64" cy="340" r="6" fill="#E5AE63" />
      </g>
      <g transform="translate(282 146) rotate(5)">
        <g className="join-art-clap">
          <rect x="0" y="8" width="304" height="30" rx="3" fill="#081211" />
          <path d="M22 8h30l-17 30h-30zM82 8h30l-17 30h-30zM142 8h30l-17 30h-30zM202 8h30l-17 30h-30zM262 8h30l-17 30h-30z" fill="#F0F1EF" />
        </g>
        <rect x="0" y="42" width="304" height="212" rx="5" fill="#081211" />
        <path d="M5 42h30l17 30h-30zM65 42h30l17 30h-30zM125 42h30l17 30h-30zM185 42h30l17 30h-30zM245 42h30l17 30h-30z" fill="#F0F1EF" />
        <path d="M0 72H304M0 132H304M0 192H304M102 192V254M204 192V254" fill="none" stroke="#3E6E69" strokeWidth="2.5" />
        <rect x="20" y="96" width="168" height="12" rx="2" fill="#F0F1EF" />
        <rect x="20" y="156" width="122" height="12" rx="2" fill="#7FB3AE" />
        <rect x="20" y="217" width="50" height="12" rx="2" fill="#E5AE63" />
        <rect x="122" y="217" width="36" height="12" rx="2" fill="#E5AE63" />
        <rect x="224" y="217" width="56" height="12" rx="2" fill="#E5AE63" />
        <circle cx="13" cy="40" r="5" fill="#E5AE63" />
      </g>
      <g transform="translate(196 404) rotate(-9)">
        <rect x="-26" y="0" width="20" height="17" rx="3" fill="#D9705A" />
        <rect x="-8" y="0" width="12" height="17" fill="#A9BBB7" />
        <rect x="4" y="0" width="150" height="17" fill="#E5AE63" />
        <rect x="4" y="5.5" width="150" height="6" fill="#F4CB8E" />
        <path d="M154 0l32 8.500-32 8.500z" fill="#F0F1EF" />
        <path d="M175 5.600l11 2.900-11 2.900z" fill="#081211" />
      </g>
    </svg>
  )
}

export function FilmCamera() {
  return (
    <svg className="join-art" viewBox="46 14 590 414" preserveAspectRatio="xMinYMid meet" aria-hidden="true">
      <path d="M262 316L166 440M262 316L358 440M262 316V440" fill="none" stroke="#1B0604" strokeWidth="15" />
      <path d="M203 392H321" stroke="#D9705A" strokeWidth="5" />
      <path d="M232 312L112 362" stroke="#F0F1EF" strokeWidth="7" strokeLinecap="round" />
      <path d="M128 355L92 370" stroke="#1B0604" strokeWidth="15" strokeLinecap="round" />
      <rect x="206" y="294" width="112" height="24" rx="5" fill="#D9705A" />
      <path d="M128 96C128 150 150 172 168 186M392 112C392 150 380 168 362 186" fill="none" stroke="#D9705A" strokeWidth="6" />
      <g className="join-art-reel">
        <circle cx="200" cy="96" r="76" fill="#1B0604" />
        <circle cx="200" cy="96" r="71" fill="none" stroke="#F0F1EF" strokeWidth="5" />
        <circle cx="200" cy="53" r="15" fill="#5E1710" />
        <circle cx="240.9" cy="82.7" r="15" fill="#5E1710" />
        <circle cx="225.3" cy="130.8" r="15" fill="#5E1710" />
        <circle cx="174.7" cy="130.8" r="15" fill="#5E1710" />
        <circle cx="159.1" cy="82.7" r="15" fill="#5E1710" />
        <circle cx="200" cy="96" r="9" fill="#E5AE63" />
      </g>
      <g className="join-art-reel">
        <circle cx="340" cy="110" r="60" fill="#1B0604" />
        <circle cx="340" cy="110" r="55" fill="none" stroke="#F0F1EF" strokeWidth="5" />
        <circle cx="340" cy="77" r="12" fill="#5E1710" />
        <circle cx="371.4" cy="99.8" r="12" fill="#5E1710" />
        <circle cx="359.4" cy="136.7" r="12" fill="#5E1710" />
        <circle cx="320.6" cy="136.7" r="12" fill="#5E1710" />
        <circle cx="308.6" cy="99.8" r="12" fill="#5E1710" />
        <circle cx="340" cy="110" r="9" fill="#E5AE63" />
      </g>
      <rect x="92" y="200" width="52" height="28" rx="5" fill="#1B0604" />
      <path d="M94 194L66 184V244L94 234z" fill="#D9705A" />
      <rect x="138" y="174" width="240" height="122" rx="10" fill="#F0F1EF" />
      <rect x="156" y="192" width="126" height="86" rx="8" fill="none" stroke="#5E1710" strokeWidth="3" />
      <path d="M174 235H226" stroke="#5E1710" strokeWidth="3" />
      <circle cx="256" cy="235" r="10" fill="#5E1710" />
      <circle cx="318" cy="216" r="19" fill="#1B0604" />
      <path d="M318 216L329 205" stroke="#F0F1EF" strokeWidth="4" strokeLinecap="round" />
      <circle cx="358" cy="194" r="6.5" fill="#D9705A" />
      <path d="M302 252H360M302 264H360M302 276H360" stroke="#5E1710" strokeWidth="3" />
      <rect x="378" y="204" width="40" height="64" fill="#1B0604" />
      <rect x="418" y="194" width="44" height="84" rx="3" fill="#D9705A" />
      <path d="M429 194V278M440 194V278M451 194V278" stroke="#5E1710" strokeWidth="3" />
      <path d="M462 204L522 166V306L462 268z" fill="#1B0604" />
      <rect x="518" y="156" width="15" height="160" rx="3" fill="#F0F1EF" />
      <path d="M526 160L584 130L590 141L532 171z" fill="#1B0604" />
    </svg>
  )
}
