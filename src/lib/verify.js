// Cross-check parsed fields against the Nusuk package catalog.
// Returns a short warning string, or null if everything matches.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// "2027-05-04T00:00:00" → "04-May-2027" (matches the format the parser already uses)
function isoToDmy(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}-${MONTHS[parseInt(m, 10) - 1]}-${y}`;
}

let cache = null;
async function loadCatalog() {
  if (!cache) cache = (await import('../../assets/packages-list.json')).default;
  return cache;
}

export async function verifyAgainstCatalog(fields) {
  const catalog = await loadCatalog();
  const match = catalog.find((p) => p.nameEn === fields.packageName);
  if (!match) return `"${fields.packageName}" not found in catalog.`;

  const problems = [];
  const expectStart = isoToDmy(match.startDate);
  const expectEnd = isoToDmy(match.endDate);
  if (expectStart && expectStart !== fields.outbound?.date) {
    problems.push(`outbound ${fields.outbound?.date} vs catalog ${expectStart}`);
  }
  if (expectEnd && expectEnd !== fields.return_?.date) {
    problems.push(`return ${fields.return_?.date} vs catalog ${expectEnd}`);
  }
  return problems.length ? `Dates differ from catalog — ${problems.join(', ')}.` : null;
}
