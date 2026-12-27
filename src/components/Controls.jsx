const BOOKMARKLET = `javascript:(async()=>{try{document.querySelectorAll('.loading-overlay.d-flex').forEach(el=>el.remove());await navigator.clipboard.writeText(document.documentElement.outerHTML);alert('Nusuk HTML copied — paste into the app');}catch(e){alert('Copy failed: '+e.message);}})();`;

export default function Controls({
  html,
  setHtml,
  roomingHtml,
  setRoomingHtml,
  flightHtml,
  setFlightHtml,
  fx,
  setFx,
  fxDate,
  onGenerate,
  canDownload,
  onDownloadPng,
  onDownloadSvg,
  showSvg,
  onCopySummary,
  onExportAllJson,
  onExportActiveJson,
  onDuplicate,
  onClearAll,
  hasActiveData,
  hasData,
}) {
  return (
    <div className='controls'>
      <div className='bookmarklet'>
        <a href={BOOKMARKLET} onClick={(e) => e.preventDefault()} draggable>
          Grab Nusuk HTML
        </a>
        <span>
          Drag ↑ to your bookmarks bar. On any Nusuk page, click it, then paste
          below.
        </span>
      </div>
      <label>
        <span>Nusuk Checkout page HTML</span>
        <textarea
          value={html}
          onChange={(e) => setHtml(e.target.value)}
          spellCheck='false'
        />
      </label>
      <details className='advanced' open={!!(roomingHtml || flightHtml)}>
        <summary>Advanced controls</summary>
        <p className='advanced-desc'>
          Paste HTML from the Rooming and Flight pages to pick between room
          types and flight options after generating for a detailed breakdown.
        </p>
        <label>
          <span>
            Rooming page HTML (optional)
            <span
              className='hint'
              title='Paste from hajj.nusuk.sa/package/.../booking/rooms/configure/...'
            >
              ?
            </span>
          </span>
          <textarea
            value={roomingHtml}
            onChange={(e) => setRoomingHtml(e.target.value)}
            spellCheck='false'
          />
        </label>
        <label>
          <span>
            Flight options page HTML (optional - custom flights not supported)
            <span
              className='hint'
              title='Paste from hajj.nusuk.sa/package/.../booking/.../flights/configure'
            >
              ?
            </span>
          </span>
          <textarea
            value={flightHtml}
            onChange={(e) => setFlightHtml(e.target.value)}
            spellCheck='false'
          />
        </label>
      </details>

      <div className='row'>
        <label className='rate'>
          <span>GBP per SAR{fxDate && ` · ${fxDate}`}</span>
          <input
            type='number'
            step='0.001'
            value={fx}
            onChange={(e) => setFx(e.target.value)}
          />
        </label>
        <button type='button' onClick={onGenerate}>
          Generate
        </button>
      </div>

      {canDownload && (
        <div className='downloads'>
          {showSvg && (
            <button type='button' onClick={onDownloadSvg}>
              Download SVG
            </button>
          )}
          <button type='button' onClick={onDownloadPng}>
            Download Image
          </button>
          <button type='button' onClick={onCopySummary}>
            Copy text summary
          </button>
          <button type='button' onClick={onDuplicate}>
            Duplicate booking
          </button>
        </div>
      )}

      <hr />
      {hasData && (
        <label>
          <span>Create Backups</span>
        </label>
      )}
      <div className='downloads'>
        {hasActiveData && (
          <button type='button' onClick={onExportActiveJson}>
            Export this booking
          </button>
        )}
        {hasData && (
          <button type='button' onClick={onExportAllJson}>
            Export all
          </button>
        )}
        {hasData && (
          <button type='button' className='clear-all' onClick={onClearAll}>
            Clear all
          </button>
        )}
      </div>
    </div>
  );
}
