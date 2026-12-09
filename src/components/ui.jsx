import { NavLink, Outlet } from 'react-router-dom';

export const input = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500';
export const Card = ({ className = '', ...p }) => (
  <div className={`rounded-2xl border border-teal-50 bg-white p-4 shadow-sm ${className}`} {...p} />
);
export const Btn = ({ variant = 'primary', className = '', ...p }) => (
  <button
    className={`rounded-xl px-4 py-2 font-medium transition disabled:opacity-50 ${
      variant === 'primary' ? 'bg-teal-600 text-white hover:bg-teal-700' : 'bg-teal-50 text-teal-800 hover:bg-teal-100'
    } ${className}`}
    {...p}
  />
);
export const Spinner = () => (
  <div role="status" className="flex justify-center p-8">
    <div className="h-8 w-8 animate-spin rounded-full border-4 border-teal-200 border-t-teal-600" />
  </div>
);
export const ErrorBox = ({ message, onRetry }) => (
  <Card className="border-red-200 bg-red-50 text-red-800">
    <p>{message}</p>
    {onRetry && <Btn variant="ghost" className="mt-2" onClick={onRetry}>Retry</Btn>}
  </Card>
);
export const Empty = ({ children }) => <Card className="text-center text-slate-500">{children}</Card>;

// Renders loading / error / data for a useAsync state.
export const Async = ({ state, children }) =>
  state.loading ? <Spinner /> : state.error ? <ErrorBox message={state.error} onRetry={state.reload} /> : children(state.data);

const links = [['/', 'Home'], ['/card', 'Card'], ['/share', 'Share'], ['/records', 'Records'], ['/hospitals', 'Hospitals'],
  ['/book', 'Book'], ['/appointments', 'My bookings'], ['/dashboard', 'Dashboard'], ['/admin', 'Admin'], ['/tourism', 'Tourism']];

export function Layout() {
  return (
    <div className="mx-auto min-h-screen max-w-md pb-10 md:max-w-3xl">
      <header className="rounded-b-3xl bg-teal-600 p-4 text-white">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xl font-bold">HealthID</span>
          <span className="rounded-full bg-white/20 px-2 py-1 text-xs">Demo patient: synthetic data</span>
        </div>
        <nav className="mt-3 flex gap-2 overflow-x-auto text-sm">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end
              className={({ isActive }) => `whitespace-nowrap rounded-full px-3 py-1 ${isActive ? 'bg-white text-teal-700' : 'bg-teal-700/50'}`}>
              {label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="space-y-4 p-4"><Outlet /></main>
    </div>
  );
}
