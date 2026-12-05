import { NavLink } from 'react-router-dom';
import { useUser } from '../context/UserContext';

const STEPS = [
  { number: 1, label: 'Add Background', path: '/' },
  { number: 2, label: 'Find Founders', path: '/matches' },
  { number: 3, label: 'Profile View', path: '/founder' },
  { number: 4, label: 'Review & Send', path: '/email' },
  { number: 5, label: 'Track Outreach', path: '/tracker' },
];

// Renders the 5-step horizontal navigation bar showing current progress and clickable steps
export default function Stepper({ currentStep }) {
  const { userId, selectedFounderId } = useUser();

  // Resolves the concrete route for steps that carry an ID parameter
  function getStepTarget(step) {
    if (step.path === '/matches') {
      return userId ? '/matches' : '/';
    }
    if (step.path === '/founder') {
      return selectedFounderId ? `/founder/${selectedFounderId}` : userId ? '/matches' : '/';
    }
    if (step.path === '/email') {
      return selectedFounderId ? `/email/${selectedFounderId}` : userId ? '/matches' : '/';
    }
    return step.path;
  }

  return (
    <nav aria-label="Outreach Progress" className="stepper-nav">
      <ol className="stepper-list">
        {STEPS.map((step) => {
          const isActive = currentStep === step.number;
          const isCompleted = currentStep > step.number;
          const target = getStepTarget(step);
          const isDisabled =
            (step.number === 2 && !userId) ||
            ((step.number === 3 || step.number === 4) && !selectedFounderId);

          return (
            <li
              key={step.number}
              className={`stepper-item ${isActive ? 'is-active' : ''} ${
                isCompleted ? 'is-completed' : ''
              }`}
            >
              {isDisabled ? (
                <span className="stepper-link is-disabled" aria-disabled="true">
                  <span className="stepper-num">{step.number}</span>
                  <span className="stepper-label">{step.label}</span>
                </span>
              ) : (
                <NavLink
                  to={target}
                  className="stepper-link"
                  aria-current={isActive ? 'step' : undefined}
                >
                  <span className="stepper-num">{isCompleted ? '✓' : step.number}</span>
                  <span className="stepper-label">{step.label}</span>
                </NavLink>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
