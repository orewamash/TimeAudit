const entries = [
  { logged_at: '2026-03-21T10:00:00Z' },
  { logged_at: '2026-03-22T10:00:00Z' },
  { logged_at: '2026-03-27T10:00:00Z' },
  { logged_at: '2026-03-28T10:00:00Z' }
];

function test() {
  if (!entries || entries.length === 0) return [];
  
  const sortedEntries = [...entries].sort((a, b) => a.logged_at.localeCompare(b.logged_at));
  const startDateStr = sortedEntries[0].logged_at.split('T')[0];
  const startDate = new Date(startDateStr);
  startDate.setHours(0, 0, 0, 0);

  const weeks = {};

  entries.forEach((entry) => {
    const d = new Date(entry.logged_at);
    d.setHours(0, 0, 0, 0);
    
    const diffTime = d.getTime() - startDate.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    const weekIndex = Math.floor(diffDays / 7);
    
    const weekStart = new Date(startDate);
    weekStart.setDate(weekStart.getDate() + (weekIndex * 7));
    
    const key = weekStart.toISOString().split('T')[0];
    if (!weeks[key]) weeks[key] = [];
    weeks[key].push(entry);
  });

  console.log(Object.keys(weeks));
}

test();
