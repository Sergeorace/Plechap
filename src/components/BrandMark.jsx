import { Link } from 'react-router-dom';

export default function BrandMark({ to = '/', light = false }) {
  return (
    <Link to={to} className="group inline-flex items-center" aria-label="Pléchap — accueil">
      <img
        src={light ? '/logo-horizontal-sombre.svg' : '/logo-horizontal.svg'}
        alt="Pléchap"
        className="h-9 w-auto sm:h-10"
      />
    </Link>
  );
}
