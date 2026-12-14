// A labelled multi-line text box. Extra props (rows, maxLength, required, ...) go to <textarea>.
function TextAreaField({ id, label, value, onChange, ...textAreaProps }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">
        {label}
      </label>
      <textarea
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
        {...textAreaProps}
      />
    </div>
  );
}

export default TextAreaField;
