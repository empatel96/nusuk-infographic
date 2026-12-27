import { useEffect, useRef } from 'react';

export default function HelpModal({ open, onClose }) {
  const ref = useRef(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className='help-dialog'
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className='help-body'>
        <div className='help-head'>
          <h2>How this works</h2>
          <button
            type='button'
            className='help-close'
            onClick={onClose}
            aria-label='Close'
          >
            ×
          </button>
        </div>

        <p className='help-note'>
          Use this on a desktop or laptop. Mobile browsers won't let you grab
          the Nusuk page the same way.
        </p>

        <p className='help-intro'>
          Grab your Nusuk booking with a button. Paste it in. Tweak rooms and
          flights. Download an image.
        </p>

        <details name='help' open>
          <summary>1. Set up the Grab button (one time)</summary>
          <ol>
            <li>
              Make sure your bookmarks bar is showing at the top of your
              browser.
            </li>
            <li>
              Drag the green <b>Grab Nusuk HTML</b> button on the left up onto
              it.
            </li>
            <li>
              You only do this <b>once</b>.
            </li>
          </ol>
        </details>

        <details name='help'>
          <summary>2. Grab the Booking Checkout page</summary>
          <ol>
            <li>
              Open the booking on Nusuk and go to the <b>Checkout page</b>.
            </li>
            <li>
              Click the <b>Grab Nusuk HTML</b> button in your bookmarks bar.
            </li>
            <li>Come back here and paste into the big box.</li>
            <li>
              Click <b>Generate</b>.
            </li>
          </ol>
        </details>

        <details name='help'>
          <summary>3. Add rooming and flights (optional)</summary>
          <ol>
            <li>
              Open <b>Advanced controls</b> under the paste box.
            </li>
            <li>
              Go to the Rooming page on Nusuk, grab it, paste it in to pick room
              types and sizes.
            </li>
            <li>Do the same for the Flight page to pick different flights (custom flights aren't supported).</li>
            <li>You can skip this — the Checkout page alone works.</li>
          </ol>
        </details>

        <details name='help'>
          <summary>4. Edit rooms and flights (step 3 required)</summary>
          <ol>
            <li>Use the panels on the left to change room types.</li>
            <li>Pick a different flight if you want.</li>
            <li>Prices update as you change things.</li>
          </ol>
        </details>

        <details name='help'>
          <summary>5. Multiple bookings and compare</summary>
          <ol>
            <li>The tabs above the preview hold separate bookings.</li>
            <li>
              Hit <b>+</b> to add one.
            </li>
            <li>Double-click a tab name to rename it.</li>
            <li>
              Use <b>Compare</b> to see them side-by-side.
            </li>
          </ol>
        </details>

        <details name='help'>
          <summary>6. Download and share</summary>
          <ol>
            <li>
              <b>Download image</b> saves the infographic as an image (PNG).
            </li>
            <li>
              <b>Copy text summary</b> copies a short text block for WhatsApp or
              email.
            </li>
            <li>
              <b>Export this booking</b> saves the current booking to a file.
            </li>
            <li>
              <b>Export all</b> saves every booking to one file.
            </li>
            <li>
              <b>Import Data</b> (top right) loads a saved file back in.
            </li>
            <li>
              <b>Copy share link</b> gives you a short link that opens the same setup on another device or for someone else.
            </li>
            <li>
              <b>Clear all</b> wipes everything and starts fresh.
            </li>
          </ol>
        </details>

        <details name='help'>
          <summary>FX rate</summary>
          <ol>
            <li>SAR → GBP rate is refreshed daily.</li>
            <li>Edit the field if you want to override it.</li>
          </ol>
        </details>
      </div>
    </dialog>
  );
}
