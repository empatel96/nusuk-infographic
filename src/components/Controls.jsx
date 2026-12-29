const BOOKMARKLET = `javascript:(async()=>{try{document.querySelectorAll('.loading-overlay.d-flex').forEach(el=>el.remove());await navigator.clipboard.writeText(document.documentElement.outerHTML);alert('Nusuk HTML copied — paste into the app');}catch(e){alert('Copy failed: '+e.message);}})();`;
const SPINNER_REMOVER = `javascript:(()=>{document.querySelectorAll('.loading-overlay.d-flex').forEach(el=>el.remove());})();`;

const ICON_PATHS = {
  image:
    'M3 5h14v10H3zM3 12l4-4 4 4 3-3 3 3v2H3zM12 7a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4z',
  text: 'M4 5h12M4 9h12M4 13h8',
  code: 'M7 6L3 10l4 4M13 6l4 4-4 4',
  copy: 'M6 6h8v10H6zM4 4h8v2M4 4v10h2',
  link: 'M8 12a3 3 0 0 1 0-4l2-2a3 3 0 0 1 4 4l-1 1M12 8a3 3 0 0 1 0 4l-2 2a3 3 0 0 1-4-4l1-1',
  save: 'M4 4h10l2 2v10H4zM7 4v4h6V4M7 12h6v4H7z',
  share: 'M5 10v6h10v-6M10 3v10M6 7l4-4 4 4',
  trash: 'M4 6h12M8 6V4h4v2M6 6l1 10h6l1-10',
};

function Icon({ name }) {
  return (
    <svg
      width='14'
      height='14'
      viewBox='0 0 20 20'
      fill='none'
      stroke='currentColor'
      strokeWidth='1.8'
      strokeLinecap='round'
      strokeLinejoin='round'
      aria-hidden='true'
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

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
  onCopyAllSummaries,
  multiBookingCount,
  onExportAllJson,
  onExportActiveJson,
  onCopyShareLink,
  onClearAll,
  hasActiveData,
  hasData,
}) {
  return (
    <div className='controls'>
      <p className='bookmarklet-intro'>Drag these to your bookmarks bar.</p>
      <div className='bookmarklet'>
        <a href={BOOKMARKLET} onClick={(e) => e.preventDefault()} draggable>
          Grab Nusuk HTML
        </a>
        <span>On any Nusuk page, click it, then paste below.</span>
      </div>
      <div className='bookmarklet bookmarklet-alt'>
        <a href={SPINNER_REMOVER} onClick={(e) => e.preventDefault()} draggable>
          Spinner Remover
        </a>
        <span>Click it to remove the spinner whenever it appears on Nusuk.</span>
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
        <section className='btn-group'>
          <h4 className='btn-group-title'>Share this booking</h4>
          <div className='btn-row'>
            <button
              type='button'
              className='btn btn-primary'
              onClick={onDownloadPng}
            >
              <Icon name='image' /> Download image
            </button>
            <button
              type='button'
              className='btn btn-secondary'
              onClick={onCopySummary}
            >
              <Icon name='text' /> Copy text summary
            </button>
            {multiBookingCount > 1 && (
              <button
                type='button'
                className='btn btn-secondary'
                onClick={onCopyAllSummaries}
                title='Copy text summaries for every booking as one block'
              >
                <Icon name='text' /> Copy all summaries ({multiBookingCount})
              </button>
            )}
            {showSvg && (
              <button
                type='button'
                className='btn btn-secondary'
                onClick={onDownloadSvg}
              >
                <Icon name='code' /> Download SVG
              </button>
            )}
          </div>
        </section>
      )}

      {hasData && (
        <section className='btn-group'>
          <h4 className='btn-group-title'>Save or send to another device</h4>
          <div className='btn-row'>
            <button
              type='button'
              className='btn btn-primary'
              onClick={onCopyShareLink}
              title='Copy a short link that opens this setup on another device'
            >
              <Icon name='link' /> Copy share link
            </button>
            {hasActiveData && (
              <button
                type='button'
                className='btn btn-secondary'
                onClick={onExportActiveJson}
              >
                <Icon name='save' /> Export this booking
              </button>
            )}
            <button
              type='button'
              className='btn btn-secondary'
              onClick={onExportAllJson}
            >
              <Icon name='share' /> Export all
            </button>
          </div>
        </section>
      )}

      {hasData && (
        <section className='btn-group'>
          <div className='btn-row'>
            <button
              type='button'
              className='btn btn-danger'
              onClick={onClearAll}
            >
              <Icon name='trash' /> Clear all
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
