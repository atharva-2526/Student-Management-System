import React, { useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck,
  LayoutDashboard,
  LogIn,
  LogOut,
  Users,
  Compass,
  FileSpreadsheet,
  UserPlus,
  Search,
  CheckCircle2,
  AlertCircle,
  Clock,
  ArrowRight,
  Check,
  RotateCcw,
} from 'lucide-react';
import { HOSTEL_BLOCKS, INITIAL_STUDENTS, INITIAL_LOGS, createStudent } from './data/seedData';
import { checkCurfew, getNowTimeString, CURFEW_LABEL } from './lib/curfew';
import { loadStudents, saveStudents, loadLogs, saveLogs, clearHostelData } from './lib/storage';

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'entry', label: 'Gate In/Out', icon: LogIn },
  { id: 'outside', label: 'Who is Outside', icon: Compass },
  { id: 'students', label: 'All Students', icon: Users },
  { id: 'logs', label: 'Gate Logs', icon: FileSpreadsheet },
  { id: 'register', label: 'Register Student', icon: UserPlus },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');

  // Application data, lazily hydrated from localStorage so a page refresh
  // doesn't wipe out the day's gate activity.
  const [students, setStudents] = useState(() => loadStudents(INITIAL_STUDENTS));
  const [logs, setLogs] = useState(() => loadLogs(INITIAL_LOGS));

  useEffect(() => saveStudents(students), [students]);
  useEffect(() => saveLogs(logs), [logs]);

  // Form State: Gate In/Out
  const [entryRoll, setEntryRoll] = useState('');
  const [entryAction, setEntryAction] = useState('IN');
  const [entryTime, setEntryTime] = useState(getNowTimeString());

  // Form State: Register Student
  const [regRoll, setRegRoll] = useState('');
  const [regName, setRegName] = useState('');
  const [regRoom, setRegRoom] = useState('');
  const [regBlock, setRegBlock] = useState('A-Block');

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBlock, setSelectedBlock] = useState('ALL');

  // Notification toast. Storing an incrementing id (rather than just message
  // + type) guarantees the auto-dismiss effect below always resets its timer,
  // even if the same message fires twice in a row.
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const notify = (msg, type = 'success') => {
    setToast({ msg, type, id: Date.now() });
  };

  const studentList = useMemo(() => Object.values(students), [students]);
  const studentsOut = useMemo(() => studentList.filter((s) => s.status === 'OUT'), [studentList]);
  const lateLogsToday = useMemo(() => logs.filter((l) => l.remark === 'LATE').length, [logs]);

  const blockSummary = useMemo(() => {
    return HOSTEL_BLOCKS.map((block) => {
      const residents = studentList.filter((s) => s.block === block);
      return {
        block,
        total: residents.length,
        out: residents.filter((s) => s.status === 'OUT').length,
      };
    });
  }, [studentList]);

  // Real-time student lookup when typing roll number
  const matchedStudent = useMemo(() => {
    const r = entryRoll.trim().toUpperCase();
    return students[r] || null;
  }, [entryRoll, students]);

  // Directory filter
  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return studentList.filter((s) => {
      const matchText =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.rollNo.toLowerCase().includes(q) ||
        s.roomNo.toLowerCase().includes(q);
      const matchBlock = selectedBlock === 'ALL' || s.block === selectedBlock;
      return matchText && matchBlock;
    });
  }, [studentList, searchQuery, selectedBlock]);

  const goToEntry = (roll, action) => {
    setEntryRoll(roll);
    setEntryAction(action);
    setEntryTime(getNowTimeString());
    setActiveTab('entry');
  };

  const handleGateEntrySubmit = (e) => {
    e.preventDefault();
    const roll = entryRoll.trim().toUpperCase();

    if (!roll) {
      notify('Please enter a Roll Number.', 'error');
      return;
    }

    const student = students[roll];
    if (!student) {
      notify(`Roll "${roll}" not registered. Please register the student first.`, 'error');
      return;
    }

    if (!entryTime) {
      notify('Please set a movement time.', 'error');
      return;
    }

    let remark = 'NORMAL';

    if (entryAction === 'OUT') {
      if (student.status === 'OUT') {
        notify(`${student.name} is already marked as OUT.`, 'warning');
        return;
      }
      setStudents((prev) => ({ ...prev, [roll]: { ...prev[roll], status: 'OUT' } }));
      notify(`${student.name} went OUT at ${entryTime}.`, 'info');
    } else {
      if (student.status === 'IN') {
        notify(`${student.name} is already marked as IN.`, 'warning');
        return;
      }
      remark = checkCurfew(entryTime);
      setStudents((prev) => ({ ...prev, [roll]: { ...prev[roll], status: 'IN' } }));

      if (remark === 'LATE') {
        notify(`WARNING: ${student.name} entered LATE at ${entryTime} (after ${CURFEW_LABEL}).`, 'warning');
      } else {
        notify(`${student.name} entered IN on time (${entryTime}).`, 'success');
      }
    }

    setLogs((prev) => [{ roll, name: student.name, action: entryAction, time: entryTime, remark }, ...prev]);

    setEntryRoll('');
    setEntryTime(getNowTimeString());
  };

  const handleRegisterSubmit = (e) => {
    e.preventDefault();
    const roll = regRoll.trim().toUpperCase();
    const name = regName.trim();
    const room = regRoom.trim();

    if (!roll || !name || !room) {
      notify('All registration fields are required.', 'error');
      return;
    }

    if (students[roll]) {
      notify(`Student with Roll "${roll}" is already registered.`, 'error');
      return;
    }

    setStudents((prev) => ({ ...prev, [roll]: createStudent(roll, name, room, regBlock) }));

    notify(`Student ${name} (Roll ${roll}) registered successfully!`, 'success');
    setRegRoll('');
    setRegName('');
    setRegRoom('');
    setActiveTab('students');
  };

  const handleResetDemoData = () => {
    if (!window.confirm('Reset all gate data back to the demo dataset? This cannot be undone.')) return;
    clearHostelData();
    setStudents(INITIAL_STUDENTS);
    setLogs(INITIAL_LOGS);
    notify('Demo dataset restored.', 'info');
  };

  return (
    <div className="min-h-screen bg-[#F8FAF9] text-slate-800 font-sans flex flex-col">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-emerald-100 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shadow-sm">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 tracking-tight text-base">HostelSentinel</span>
                <span className="text-[10px] uppercase font-semibold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                  Gate Ops
                </span>
              </div>
              <p className="text-xs text-slate-400">Campus In/Out Management</p>
            </div>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>{studentsOut.length} Outside</span>
          </div>
        </div>

        <div className="max-w-5xl mx-auto px-4 sm:px-6 flex gap-1 overflow-x-auto border-t border-slate-100 scrollbar-none">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-xs font-medium transition border-b-2 whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'border-emerald-600 text-emerald-800 bg-emerald-50/50 font-semibold'
                    : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4 h-4 text-emerald-600" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-20 flex-1 w-full">
        {/* Toast Feedback */}
        {toast && (
          <div
            role="status"
            className={`mb-5 p-3.5 rounded-xl border text-xs flex items-center gap-2.5 transition ${
              toast.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : toast.type === 'warning'
                ? 'bg-amber-50 border-amber-200 text-amber-900 font-medium'
                : toast.type === 'info'
                ? 'bg-sky-50 border-sky-200 text-sky-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800 font-medium'
            }`}
          >
            {toast.type === 'error' || toast.type === 'warning' ? (
              <AlertCircle className="w-4 h-4 shrink-0 text-current" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-current" />
            )}
            <span>{toast.msg}</span>
          </div>
        )}

        {/* 0. DASHBOARD */}
        {activeTab === 'dashboard' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <StatCard label="Total Residents" value={studentList.length} />
              <StatCard label="Currently Outside" value={studentsOut.length} tone="amber" />
              <StatCard label="Currently Inside" value={studentList.length - studentsOut.length} tone="emerald" />
              <StatCard label="Late Entries Logged" value={lateLogsToday} tone="rose" />
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-3">Occupancy by Wing</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {blockSummary.map((b) => (
                  <div key={b.block} className="p-3.5 rounded-xl border border-slate-200">
                    <div className="text-xs font-semibold text-slate-900">{b.block}</div>
                    <div className="mt-1 text-xs text-slate-500">
                      {b.total} residents &bull; {b.out} outside
                    </div>
                    <div className="mt-2 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-amber-400"
                        style={{ width: b.total ? `${(b.out / b.total) * 100}%` : '0%' }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-3">Recent Gate Activity</h2>
              {logs.length === 0 ? (
                <p className="text-xs text-slate-400">No movements recorded yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {logs.slice(0, 5).map((item, idx) => (
                    <li key={idx} className="py-2.5 flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800">
                        {item.name} <span className="text-slate-400 font-mono">#{item.roll}</span>
                      </span>
                      <span className="flex items-center gap-2">
                        <span className="text-slate-400">{item.time}</span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                            item.action === 'IN'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          {item.action}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex justify-end">
              <button
                onClick={handleResetDemoData}
                className="flex items-center gap-1.5 text-[11px] text-slate-400 hover:text-slate-600 transition cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset demo data
              </button>
            </div>
          </div>
        )}

        {/* 1. GATE IN/OUT ENTRY */}
        {activeTab === 'entry' && (
          <div className="max-w-md mx-auto space-y-4">
            <div className="p-6 rounded-2xl bg-white border border-emerald-100 shadow-sm space-y-5">
              <div>
                <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <LogIn className="w-4 h-4 text-emerald-600" />
                  Gate In / Out Entry
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Direct Roll Number lookup without popups. Auto-matches registered students.
                </p>
              </div>

              <form onSubmit={handleGateEntrySubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block font-medium text-slate-700 mb-1.5">Student Roll Number</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter Roll (e.g. 101, 102)"
                    value={entryRoll}
                    onChange={(e) => setEntryRoll(e.target.value.toUpperCase())}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-xs uppercase focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                    autoFocus
                  />

                  {matchedStudent ? (
                    <div className="mt-2.5 p-3 rounded-xl bg-emerald-50/80 border border-emerald-200 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-semibold text-slate-900">{matchedStudent.name}</div>
                        <div className="text-[11px] text-slate-500">
                          Room {matchedStudent.roomNo} &bull; {matchedStudent.block}
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                          matchedStudent.status === 'IN'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        Currently {matchedStudent.status}
                      </span>
                    </div>
                  ) : entryRoll.trim() ? (
                    <p className="mt-1.5 text-[11px] text-rose-500">
                      Roll "{entryRoll}" not found in registered records.
                    </p>
                  ) : null}
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1.5">Action Direction</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setEntryAction('IN')}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-2 transition cursor-pointer ${
                        entryAction === 'IN'
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-800 font-semibold shadow-sm'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <LogIn className="w-4 h-4 text-emerald-600" />
                      IN (Return)
                    </button>
                    <button
                      type="button"
                      onClick={() => setEntryAction('OUT')}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-medium flex items-center justify-center gap-2 transition cursor-pointer ${
                        entryAction === 'OUT'
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-800 font-semibold shadow-sm'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <LogOut className="w-4 h-4 text-emerald-600" />
                      OUT (Exit)
                    </button>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="font-medium text-slate-700">Movement Time</label>
                    <button
                      type="button"
                      onClick={() => setEntryTime(getNowTimeString())}
                      className="text-[11px] text-emerald-700 hover:underline flex items-center gap-1 font-medium cursor-pointer"
                    >
                      <Clock className="w-3 h-3" />
                      Current Time
                    </button>
                  </div>
                  <input
                    type="time"
                    required
                    value={entryTime}
                    onChange={(e) => setEntryTime(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Curfew rule: after {CURFEW_LABEL}, IN entries are marked LATE.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={!matchedStudent}
                  className={`w-full py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                    matchedStudent
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm cursor-pointer'
                      : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <Check className="w-4 h-4" />
                  Record Movement
                </button>
              </form>
            </div>

            <div className="p-3.5 rounded-xl bg-white border border-emerald-100 text-xs flex items-center justify-between text-slate-500 shadow-sm">
              <span>Quick curfew test preset:</span>
              <button
                onClick={() => setEntryTime('21:45')}
                className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-medium transition cursor-pointer"
              >
                Set 21:45 (Late)
              </button>
            </div>
          </div>
        )}

        {/* 2. WHO IS OUTSIDE */}
        {activeTab === 'outside' && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-white border border-emerald-100 flex items-center justify-between shadow-sm">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Students Currently Outside</h2>
                <p className="text-xs text-slate-400">Residents whose current recorded status is OUT</p>
              </div>
              <span className="text-xs font-semibold text-amber-700 px-3 py-1 bg-amber-50 rounded-lg border border-amber-200">
                {studentsOut.length} Outside
              </span>
            </div>

            {studentsOut.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-2xl border border-emerald-100 text-slate-400 text-xs shadow-sm">
                <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-500 mb-2 opacity-80" />
                <p className="font-medium text-slate-600">Everyone is inside the hostel.</p>
                <p className="text-[11px] text-slate-400 mt-0.5">No students are currently marked OUT.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {studentsOut.map((s) => (
                  <div
                    key={s.rollNo}
                    className="p-4 rounded-xl bg-white border border-slate-200 hover:border-emerald-300 transition shadow-sm flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-emerald-800">Roll: {s.rollNo}</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                          OUT
                        </span>
                      </div>
                      <p className="font-semibold text-slate-900 text-sm mt-1.5">{s.name}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Room {s.roomNo} &bull; {s.block}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-[11px] text-slate-400">Awaiting return</span>
                      <button
                        onClick={() => goToEntry(s.rollNo, 'IN')}
                        className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-medium transition flex items-center gap-1 cursor-pointer"
                      >
                        Check In
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 3. ALL STUDENTS DIRECTORY */}
        {activeTab === 'students' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">All Registered Residents</h2>
                <p className="text-xs text-slate-400">Roll Number, Name, Room, Block, and Live Presence Status</p>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative w-full sm:w-60">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    placeholder="Search name, roll, room..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
                <select
                  value={selectedBlock}
                  onChange={(e) => setSelectedBlock(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
                >
                  <option value="ALL">All Wings</option>
                  {HOSTEL_BLOCKS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                  <tr>
                    <th className="px-4 py-3">Roll No</th>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Room</th>
                    <th className="px-4 py-3">Block</th>
                    <th className="px-4 py-3">Current Status</th>
                    <th className="px-4 py-3 text-right">Quick Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                        No students matching the criteria found.
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((s) => (
                      <tr key={s.rollNo} className="hover:bg-slate-50/70 transition">
                        <td className="px-4 py-3 font-mono font-bold text-emerald-800">{s.rollNo}</td>
                        <td className="px-4 py-3 font-medium text-slate-900">{s.name}</td>
                        <td className="px-4 py-3 text-slate-600">{s.roomNo}</td>
                        <td className="px-4 py-3 text-slate-500">{s.block}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                              s.status === 'IN'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}
                          >
                            {s.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => goToEntry(s.rollNo, s.status === 'IN' ? 'OUT' : 'IN')}
                            className="text-emerald-700 hover:text-emerald-900 hover:underline font-medium text-xs cursor-pointer"
                          >
                            Log {s.status === 'IN' ? 'Exit' : 'Entry'}
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 4. GATE MOVEMENT LOGS */}
        {activeTab === 'logs' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Gate Movement Logs</h2>
                <p className="text-xs text-slate-400">Full chronological audit trail of all gate crossings</p>
              </div>
              <span className="text-xs font-mono text-slate-500 bg-white px-3 py-1 rounded-lg border border-slate-200">
                {logs.length} Total Logs
              </span>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-sans font-medium">
                  <tr>
                    <th className="px-4 py-3">Roll</th>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Time</th>
                    <th className="px-4 py-3">Curfew Remark</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-400 font-sans">
                        No logs recorded yet.
                      </td>
                    </tr>
                  ) : (
                    logs.map((item, idx) => {
                      const isLate = item.remark === 'LATE';
                      return (
                        <tr key={idx} className="hover:bg-slate-50/70 transition">
                          <td className="px-4 py-3 font-bold text-emerald-800">{item.roll}</td>
                          <td className="px-4 py-3 font-sans font-medium text-slate-900">{item.name}</td>
                          <td className="px-4 py-3 font-sans">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                                item.action === 'IN'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-slate-100 text-slate-700 border-slate-200'
                              }`}
                            >
                              {item.action}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-slate-600">{item.time}</td>
                          <td className="px-4 py-3 font-sans">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                                isLate
                                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              }`}
                            >
                              {item.remark}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 5. REGISTER STUDENT */}
        {activeTab === 'register' && (
          <div className="max-w-md mx-auto space-y-4">
            <div className="p-6 rounded-2xl bg-white border border-emerald-100 shadow-sm space-y-5">
              <div>
                <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-emerald-600" />
                  Register New Student
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Add a new resident to the directory with initial status set to IN.
                </p>
              </div>

              <form onSubmit={handleRegisterSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Roll Number</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 107"
                    value={regRoll}
                    onChange={(e) => setRegRoll(e.target.value.toUpperCase())}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-xs uppercase focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Vikrant Joshi"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Room No</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. B-204"
                      value={regRoom}
                      onChange={(e) => setRegRoom(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Hostel Wing</label>
                    <select
                      value={regBlock}
                      onChange={(e) => setRegBlock(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      {HOSTEL_BLOCKS.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  Add Resident to Hostel
                </button>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function StatCard({ label, value, tone = 'slate' }) {
  const toneClasses = {
    slate: 'text-slate-900',
    emerald: 'text-emerald-700',
    amber: 'text-amber-700',
    rose: 'text-rose-700',
  };
  return (
    <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
      <div className={`text-2xl font-bold ${toneClasses[tone]}`}>{value}</div>
      <div className="text-[11px] text-slate-500 mt-0.5">{label}</div>
    </div>
  );
}
