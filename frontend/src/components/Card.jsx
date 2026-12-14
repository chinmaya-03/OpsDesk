// A white box with an optional small heading. Used for most page sections.
// min-w-0 lets the card shrink inside a grid on small screens instead of pushing the page wider.
function Card({ title, children, className = '' }) {
  return (
    <section className={`min-w-0 rounded-lg border border-slate-200 bg-white p-5 shadow-sm ${className}`}>
      {title && <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-slate-500">{title}</h2>}
      {children}
    </section>
  );
}

export default Card;
