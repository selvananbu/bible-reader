const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';

/** Link to the React Native app running on the web (exported by CI to /app/). */
export function AppPreviewLink() {
  return (
    <a className="app-preview" href={`${BASE}/app/`}>
      <span aria-hidden style={{ fontSize: 28 }}>📱</span>
      <span>
        <strong>Try the mobile app</strong>
        <small>The React Native app, running in your browser</small>
      </span>
    </a>
  );
}
