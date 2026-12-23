export function LoadingScreen() {
  return <div className="loading-screen" role="status" aria-label="Loading">
    <div className="loading-pacman" aria-hidden="true">
      <svg viewBox="0 0 32 32" className="loading-pacman-character">
        <path className="pacman-upper" d="M1 16 A15 15 0 0 1 31 16 H16 Z" />
        <path className="pacman-lower" d="M31 16 A15 15 0 0 1 1 16 H16 Z" />
      </svg>
      <span className="pacman-pellets"><i /><i /><i /></span>
    </div>
    <span className="sr-only">Loading</span>
  </div>;
}
