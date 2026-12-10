import { useState, useRef, useEffect } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';

export default function MultiSelectDropdown({
  options = [],
  values = [],
  onChange,
  placeholder = 'Select multiple...',
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const toggleValue = (val) => {
    if (values.includes(val)) {
      onChange(values.filter((v) => v !== val));
    } else {
      onChange([...values, val]);
    }
  };

  const filtered = options.filter((opt) =>
    `${opt.label} ${opt.sublabel || ''}`
      .toLowerCase()
      .includes(query.toLowerCase().trim())
  );

  return (
    <div className="relative" ref={containerRef}>
      <div
        onClick={() => {
          if (!disabled) setOpen((prev) => !prev);
        }}
        className={`min-h-[42px] w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-sm flex items-center justify-between gap-2 ${
          disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:bg-white'
        }`}
      >
        <div className="flex flex-wrap gap-1.5 flex-1">
          {values.length === 0 ? (
            <span className="text-gray-400 text-sm py-0.5">{placeholder}</span>
          ) : (
            values.map((val) => (
              <span
                key={val}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-100 text-[#5b189b] text-xs font-semibold"
              >
                {val}
                {!disabled && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleValue(val);
                    }}
                    className="hover:text-rose-600 cursor-pointer"
                    aria-label={`Remove ${val}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </span>
            ))
          )}
        </div>
        <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0" />
      </div>

      {open && !disabled && (
        <div className="absolute z-40 mt-1 w-full bg-white rounded-xl border border-gray-200 shadow-lg overflow-hidden">
          <div className="p-2 border-b border-gray-100 bg-gray-50/70">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search options..."
                className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-white border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#4d55f5]"
              />
            </div>
          </div>

          <ul className="max-h-52 overflow-y-auto py-1">
            {filtered.length === 0 ? (
              <li className="px-3 py-2 text-xs text-gray-400 text-center">
                No matching options
              </li>
            ) : (
              filtered.map((opt) => {
                const selected = values.includes(opt.value);
                return (
                  <li key={opt.value}>
                    <button
                      type="button"
                      onClick={() => toggleValue(opt.value)}
                      className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 hover:bg-purple-50 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-purple-50/70 text-[#5b189b] font-semibold'
                          : 'text-gray-700'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 ${
                            selected
                              ? 'bg-[#5b189b] border-[#5b189b] text-white'
                              : 'border-gray-300 bg-white'
                          }`}
                        >
                          {selected && <Check className="w-3 h-3" />}
                        </span>
                        <span className="truncate">{opt.label}</span>
                      </div>
                      {opt.sublabel && (
                        <span className="text-[11px] text-gray-400 font-mono flex-shrink-0">
                          {opt.sublabel}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
