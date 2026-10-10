import { type ReactNode } from 'react';
import { ErrorBoundary } from '@/components/error-boundary';
import { Redirect, Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { StoreProvider, useStore } from '@/lib/store';
import { PhoneFrame } from '@/components/PhoneFrame';
import { AppShell } from '@/components/AppShell';
import Login from '@/pages/Login';
import Dashboard from '@/pages/Dashboard';
import Changeover from '@/pages/Changeover';
import Analytics from '@/pages/Analytics';
import Config from '@/pages/Config';

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function Routes() {
  const { session } = useStore();
  if (!session) {
    return (
      <Switch>
        <Route path="/" component={Login} />
        <Route><Redirect to="/" /></Route>
      </Switch>
    );
  }
  return (
    <AppShell>
      <RoutedErrorBoundary>
        <Switch>
          <Route path="/dashboard" component={Dashboard} />
          <Route path="/changeover" component={Changeover} />
          <Route path="/analytics" component={Analytics} />
          <Route path="/config">{session.role === 'admin' ? <Config /> : <Redirect to="/dashboard" />}</Route>
          <Route><Redirect to="/dashboard" /></Route>
        </Switch>
      </RoutedErrorBoundary>
    </AppShell>
  );
}

function App() {
  return (
    <StoreProvider>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
        <PhoneFrame>
          <Routes />
        </PhoneFrame>
      </WouterRouter>
    </StoreProvider>
  );
}

export default App;
