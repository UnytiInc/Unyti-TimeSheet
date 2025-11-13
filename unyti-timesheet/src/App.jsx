import { useEffect, useState } from "react";
import "./App.css";

function formatTime(iso) {
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString();
}

function App() {
  const [employee, setEmployee] = useState("");
  const [entries, setEntries] = useState([]);
  const [activeSessions, setActiveSessions] = useState([]); // multiple users

  // Load from localStorage on mount
  useEffect(() => {
    const storedEntries = localStorage.getItem("unyti-timesheet-entries");
    const storedActive = localStorage.getItem("unyti-timesheet-active-sessions");

    if (storedEntries) {
      try {
        const parsed = JSON.parse(storedEntries);
        if (Array.isArray(parsed)) setEntries(parsed);
      } catch {
        // ignore corrupted
      }
    }

    if (storedActive) {
      try {
        const parsed = JSON.parse(storedActive);
        if (Array.isArray(parsed)) setActiveSessions(parsed);
      } catch {
        // ignore corrupted
      }
    }
  }, []);

  // Persist entries
  useEffect(() => {
    localStorage.setItem("unyti-timesheet-entries", JSON.stringify(entries));
  }, [entries]);

  // Persist active sessions
  useEffect(() => {
    localStorage.setItem("unyti-timesheet-active-sessions", JSON.stringify(activeSessions));
  }, [activeSessions]);

  const handleClockIn = () => {
    const name = employee.trim();
    if (!name) {
      alert("Please enter an employee name before clocking in.");
      return;
    }

    // Allow multiple people, but prevent duplicate active session for the same name
    const alreadyActive = activeSessions.some(
      (s) => s.employee.toLowerCase() === name.toLowerCase()
    );
    if (alreadyActive) {
      alert(`${name} already has an active session. Clock out first.`);
      return;
    }

    const now = new Date();
    const newSession = {
      id: crypto.randomUUID?.() || String(Date.now() + Math.random()),
      employee: name,
      clockIn: now.toISOString(),
    };

    setActiveSessions((prev) => [...prev, newSession]);
    setEmployee(""); // clear input if you want
  };

  const handleClockOut = (sessionId) => {
    const session = activeSessions.find((s) => s.id === sessionId);
    if (!session) return;

    const now = new Date();
    const start = new Date(session.clockIn);
    const diffMs = now - start;
    const diffHours = diffMs / 1000 / 60 / 60;

    const newEntry = {
      id: crypto.randomUUID?.() || String(Date.now() + Math.random()),
      employee: session.employee,
      date: start.toISOString(),
      clockIn: session.clockIn,
      clockOut: now.toISOString(),
      durationHours: Number(diffHours.toFixed(2)),
    };

    setEntries((prev) => [newEntry, ...prev]);
    setActiveSessions((prev) => prev.filter((s) => s.id !== sessionId));
  };

  const handleClearAll = () => {
    if (!window.confirm("Clear all saved time entries and active sessions?")) return;
    setEntries([]);
    setActiveSessions([]);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExportCsv = () => {
    if (entries.length === 0) {
      alert("No entries to export.");
      return;
    }

    const header = ["Employee", "Date", "Clock In", "Clock Out", "Hours"];
    const rows = entries.map((e) => [
      e.employee,
      formatDate(e.date),
      formatTime(e.clockIn),
      formatTime(e.clockOut),
      e.durationHours.toFixed(2),
    ]);

    const csvContent =
      [header, ...rows]
        .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
        .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "unyti-timesheet.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalHours = entries
    .reduce((sum, e) => sum + (Number(e.durationHours) || 0), 0)
    .toFixed(2);

  return (
    <div className="app-shell">
      <div className="app-card">
        <header className="header no-print">
          <h1>Unyti Time Sheet</h1>
          <p className="subtitle">Multi-user clock in / clock out tracker</p>
        </header>

        {/* Controls */}
        <section className="controls no-print">
          <div className="field-group">
            <label htmlFor="employee">Employee Name</label>
            <input
              id="employee"
              type="text"
              value={employee}
              onChange={(e) => setEmployee(e.target.value)}
              placeholder="Enter employee name"
            />
          </div>

          <div className="buttons-row">
            <button onClick={handleClockIn}>Clock In</button>
          </div>
        </section>

        {/* Active Sessions */}
        <section className="active-sessions no-print">
          <h2>Active Sessions</h2>
          {activeSessions.length === 0 ? (
            <p className="empty">No one is currently clocked in.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Clock In</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {activeSessions.map((s) => (
                  <tr key={s.id}>
                    <td>{s.employee}</td>
                    <td>
                      {formatDate(s.clockIn)} &nbsp; {formatTime(s.clockIn)}
                    </td>
                    <td>
                      <button onClick={() => handleClockOut(s.id)}>Clock Out</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {/* Timesheet (printable) */}
        <section className="timesheet">
          <div className="timesheet-header">
            <h2>Time Entries</h2>
            <p>
              Total Hours: <strong>{totalHours}</strong>
            </p>
          </div>

          {entries.length === 0 ? (
            <p className="empty">No entries yet. Clock someone in to get started.</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Date</th>
                  <th>Clock In</th>
                  <th>Clock Out</th>
                  <th>Hours</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => (
                  <tr key={e.id}>
                    <td>{e.employee}</td>
                    <td>{formatDate(e.date)}</td>
                    <td>{formatTime(e.clockIn)}</td>
                    <td>{formatTime(e.clockOut)}</td>
                    <td>{Number(e.durationHours).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {/* Screen-only actions */}
        <section className="footer-actions no-print">
          <button onClick={handlePrint}>Print Timesheet</button>
          <button onClick={handleExportCsv}>Export CSV</button>
          <button className="danger" onClick={handleClearAll}>
            Clear All
          </button>
        </section>
      </div>
    </div>
  );
}

export default App;

