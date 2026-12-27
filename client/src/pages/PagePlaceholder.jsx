import PropTypes from 'prop-types';

export default function PagePlaceholder({ title }) {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-2xl font-bold">{title || 'Coming soon'}</h1>
        <p className="mt-2 text-slate-600">This page is being built.</p>
      </div>
    </div>
  );
}

PagePlaceholder.propTypes = {
  title: PropTypes.string,
};