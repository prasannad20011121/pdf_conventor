import { Link, Route, Routes } from 'react-router-dom';
import Home from './pages/Home';
import ToolPage from './pages/ToolPage';

export default function App() {
  return (
    <div className="app">
      <header className="header">
        <Link to="/" className="logo">
          File<span>Tools</span>
        </Link>
      </header>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/tool/:toolId" element={<ToolPage />} />
      </Routes>
      <footer className="footer">
        Browser tools process files locally — they never leave your device.
      </footer>
    </div>
  );
}
