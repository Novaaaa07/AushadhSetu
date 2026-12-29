export function computeSaltHighlights(items = []) {
  const saltMap = {};

  items.forEach((item, idx) => {
    const brand = item.matched_name || item.raw_name || `Medicine ${idx + 1}`;
    const dosesPerDay =
      item.schedule?.daily_doses ||
      (item.frequency === "1-1-1"
        ? 3
        : item.frequency === "1-0-1"
        ? 2
        : 1);

    (item.salts || []).forEach((s) => {
      const key = s.salt;
      if (!key) return;
      if (!saltMap[key]) {
        saltMap[key] = {
          salt: key,
          totalMg: 0,
          occurrences: [],
        };
      }
      const dailyMg = Number(s.mg || 0) * dosesPerDay;
      saltMap[key].totalMg += dailyMg;
      saltMap[key].occurrences.push({
        itemId: item.id,
        brand,
        mgPerDose: Number(s.mg || 0),
        dailyMg,
        dosesPerDay,
      });
    });
  });

  const repeatedList = Object.values(saltMap)
    .filter((entry) => entry.occurrences.length >= 2)
    .sort((a, b) => b.occurrences.length - a.occurrences.length || b.totalMg - a.totalMg);

  const repeatedSaltNames = new Set(repeatedList.map((entry) => entry.salt));

  return {
    saltMap,
    repeatedList,
    repeatedSaltNames,
  };
}
