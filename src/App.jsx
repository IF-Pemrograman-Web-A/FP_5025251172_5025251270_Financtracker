import Login from './Login.jsx';
import Dashboard from './Dashboard.jsx';
import { useSession } from './useSession.js';
import { Loading } from './Feedback.jsx';

function App() {
  const { user, loading, logout } = useSession();

  if (loading) {
    return <Loading message="Checking your session..." />;
  }

  if (!user) {
    return <Login />;
  }

  return (
    <Dashboard
      key={user.id}
      user={user}
      logout={logout}
    />
  );
}

export default App;
