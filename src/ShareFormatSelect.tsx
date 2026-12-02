import { shareFormats, type ShareFormat } from "./share";

export function ShareFormatSelect({
  value,
  onChange,
}: {
  value: ShareFormat;
  onChange: (format: ShareFormat) => void;
}) {
  return (
    <label className="lc-share-format">
      <span>Image format</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value as ShareFormat)}
      >
        {Object.entries(shareFormats).map(([format, { label }]) => (
          <option key={format} value={format}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}
