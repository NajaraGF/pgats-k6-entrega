export function handleSummary(data) {
  const directory = __ENV.OUT_DIR || 'reports';
  return { [`${directory}/summary.json`]: JSON.stringify(data, null, 2) };
}
