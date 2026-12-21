import { createRoot } from 'react-dom/client';
import App, { seedFromSearch } from './ui/App.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(<App seed={seedFromSearch(window.location.search)} />);
