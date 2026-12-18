import { Component, lazy, Suspense, useEffect } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import Landing from './pages/Landing';

const DispatchTicket = lazy(() => import('./components/DispatchTicket'));
const Explore = lazy(() => import('./explore/Explore'));

const stations = new Map([
  ['/suggestions', { name: 'Idea', Tool: lazy(() => import('./pages/Suggestions')) }],
  ['/generator', { name: 'Draft', Tool: lazy(() => import('./pages/Generator')) }],
  ['/calendar', { name: 'Schedule', Tool: lazy(() => import('./pages/Calendar')) }],
  ['/export', { name: 'Export', Tool: lazy(() => import('./pages/Export')) }],
  ['/templates', { name: 'Templates', Tool: lazy(() => import('./pages/Templates')) }],
  ['/history', { name: 'Depot', Tool: lazy(() => import('./pages/ContentHistory')) }],
  ['/insights', { name: 'Signal Tower', Tool: lazy(() => import('./pages/ContentInsights')) }],
]);

// A failed tool import or rendering error must not take the train down with it.
class ToolBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="spark-tool-message">
        <p>We couldn’t open this workspace.</p>
        <button type="button" onClick={() => window.location.reload()}>Reload this workspace</button>
        <Link to={this.props.fromWalk ? '/explore' : '/'} replace>
          {this.props.fromWalk ? 'Back to walk' : 'Back to the train'}
        </Link>
      </div>
    );
  }
}

function Railway() {
  const { pathname, search, hash, state, key: entry } = useLocation();
  const { colors } = useTheme();
  const path = pathname.toLowerCase().replace(/\/+$/, '') || '/';
  const station = stations.get(path);
  const Tool = station?.Tool;
  const legacyInsights = path === '/analytics';
  const exploring = path === '/' || path === '/explore';
  const notFound = !exploring && path !== '/landing' && !station && !legacyInsights;
  const title = station?.name ?? (exploring ? 'Explore the railway' : notFound ? 'Station not found' : 'Timeline Railway');

  useEffect(() => {
    document.title = `${title} | Content Spark`;
  }, [title]);

  if (exploring) return (
    <ToolBoundary>
      <Suspense fallback={<div className="spark-tool-message" role="status">Opening the platform…</div>}>
        <Explore />
      </Suspense>
    </ToolBoundary>
  );

  // Keep the scene above the only route-dependent boundary. Query parameters
  // and history state stay on the original router entry for each workflow.
  const routeTool = Tool ? (
    <div className={`spark-tool ${colors.background}`}>
      <ToolBoundary key={path} fromWalk={state?.fromWalk === true}>
        <Suspense fallback={<p role="status" className="spark-tool-message">Opening {station.name}…</p>}>
          <DispatchTicket />
          <Tool key={entry} />
        </Suspense>
      </ToolBoundary>
    </div>
  ) : null;

  return (
    <div className="app-landing">
      {legacyInsights && <Navigate replace to={{ pathname: '/insights', search, hash }} state={state} />}
      <a href="#main-content" className="spark-skip">Skip to content</a>
      <Landing routeTool={routeTool} notFound={notFound} />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <Railway />
    </ThemeProvider>
  );
}
