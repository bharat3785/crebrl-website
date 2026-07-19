import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import EnterpriseLandingPage from './pages/EnterpriseLandingPage';
import HardwareArchitectureSpecs from './pages/HardwareArchitectureSpecs';

export default function App() {
  return (
    <BrowserRouter>
      <nav className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b border-border">
        <div className="flex items-center gap-1 px-4 h-12">
        <NavLink to="/" className={({ isActive }) => isActive ? 'px-4 py-2 text-sm font-medium text-primary border-b-2 border-primary' : 'px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground'}>Home</NavLink>
        <NavLink to="/hardware-architecture-specs" className={({ isActive }) => isActive ? 'px-4 py-2 text-sm font-medium text-primary border-b-2 border-primary' : 'px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground'}>Architecture Specs</NavLink>
        </div>
      </nav>
      <Routes>
        <Route path="/" element={<EnterpriseLandingPage />} />
        <Route path="/hardware-architecture-specs" element={<HardwareArchitectureSpecs />} />
        <Route path="/" element={<EnterpriseLandingPage />} />
      </Routes>
    </BrowserRouter>
  );
}
