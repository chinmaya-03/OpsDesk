// pagination comes straight from the API: { page, limit, total, totalPages }
function Pagination({ pagination, onPageChange }) {
  const { page, limit, total, totalPages } = pagination;

  const firstItem = (page - 1) * limit + 1;
  const lastItem = Math.min(page * limit, total);
  const isFirstPage = page <= 1;
  const isLastPage = page >= totalPages;

  return (
    <div className="flex items-center justify-between text-sm text-slate-600">
      <p>
        Showing {firstItem}-{lastItem} of {total}
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={isFirstPage}
          onClick={() => onPageChange(page - 1)}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 hover:bg-slate-100 disabled:opacity-40"
        >
          Previous
        </button>
        <span>
          Page {page} of {totalPages}
        </span>
        <button
          type="button"
          disabled={isLastPage}
          onClick={() => onPageChange(page + 1)}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 hover:bg-slate-100 disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}

export default Pagination;
