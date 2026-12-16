export const HOSTEL_BLOCKS = ['A-Block', 'B-Block', 'C-Block'];

export function createStudent(rollNo, name, roomNo, block, status = 'IN') {
  return { rollNo, name, roomNo, block, status };
}

export const INITIAL_STUDENTS = {
  '101': createStudent('101', 'Aarav Sharma', 'A-204', 'A-Block'),
  '102': createStudent('102', 'Rohan Deshmukh', 'B-112', 'B-Block', 'OUT'),
  '103': createStudent('103', 'Ananya Verma', 'A-305', 'A-Block'),
  '104': createStudent('104', 'Devansh Kulkarni', 'C-415', 'C-Block', 'OUT'),
  '105': createStudent('105', 'Sneha Patel', 'B-201', 'B-Block'),
  '106': createStudent('106', 'Kabir Singhania', 'C-108', 'C-Block', 'OUT'),
};

export const INITIAL_LOGS = [
  { roll: '104', name: 'Devansh Kulkarni', action: 'OUT', time: '16:30', remark: 'NORMAL' },
  { roll: '102', name: 'Rohan Deshmukh', action: 'OUT', time: '17:15', remark: 'NORMAL' },
  { roll: '106', name: 'Kabir Singhania', action: 'OUT', time: '18:45', remark: 'NORMAL' },
  { roll: '103', name: 'Ananya Verma', action: 'IN', time: '21:35', remark: 'LATE' },
  { roll: '101', name: 'Aarav Sharma', action: 'IN', time: '19:20', remark: 'ON-TIME' },
  { roll: '105', name: 'Sneha Patel', action: 'IN', time: '20:45', remark: 'ON-TIME' },
];
