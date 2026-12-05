import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { UserProvider } from './context/UserContext';
import ProfilePage from './pages/ProfilePage';
import MatchesPage from './pages/MatchesPage';
import FounderPage from './pages/FounderPage';
import EmailPage from './pages/EmailPage';
import TrackerPage from './pages/TrackerPage';

// Root application shell defining the shared header, skip link, and 5-step router
export default function App() {
  return (
    <UserProvider>
      <BrowserRouter>
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>

        <header className="site-header">
          <div className="header-inner">
            <Link to="/" className="brand">
              <span className="brand-mark" aria-hidden="true">
                R
              </span>
              <span>ReachOut</span>
            </Link>
            <p className="brand-tag">Student Cold-Email Practice · Safe Test Mode</p>
          </div>
        </header>

        <main id="main-content" tabIndex={-1}>
          <Routes>
            <Route path="/" element={<ProfilePage />} />
            <Route path="/matches" element={<MatchesPage />} />
            <Route path="/founder/:id" element={<FounderPage />} />
            <Route path="/email/:id" element={<EmailPage />} />
            <Route path="/tracker" element={<TrackerPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

        <footer className="site-footer">
          <p>
            ReachOut never sends emails to real founders. All test sends go strictly to your own
            configured inbox or Ethereal test preview.
          </p>
        </footer>
      </BrowserRouter>
    </UserProvider>
  );
}
