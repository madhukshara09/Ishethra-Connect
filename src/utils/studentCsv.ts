import { NewStudentInput, ResidencyType, VanRouteId } from '../types';
import { VAN_ROUTES } from '../data/initialState';

export const SAMPLE_STUDENTS_CSV = `FullName,AdmissionNo,RollNo,GradeSection,StudentType,HouseOrRoute,RoomNo,Attendance,ParentName,ParentEmail,ParentPhone,Pin,Strengths
Kavya M.,ISH202603,ISH202603,Grade 7 · Section A (ICSE),Hosteller,Vayu House,Room 204,97,Lakshmi & Mohan M.,kavya.parent@gmail.com,+91 98422 55103,1234,Expressive Bharatanatyam rhythm and keen curiosity in ICSE Biology experiments.
Vikram S.,ISH202604,ISH202604,Grade 7 · Section A (ICSE),Day Scholar,Pallapatti,,95,Anitha & Suresh S.,vikram.parent@gmail.com,+91 98422 55104,1234,Strong mental arithmetic and leadership during afternoon athletics & skating.`;

export const HOUSE_OPTIONS = [
  'Agni House',
  'Vayu House',
  'Prithvi House',
  'Akash House',
] as const;

export function getInitialsFromName(name: string): string {
  const parts = name
    .replace(/^(Sri|Smt\.|Ms\.|Mr\.)\s+/i, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'IS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function suggestNextAdmissionNo(existingIds: string[]): string {
  let maxNum = 2;
  for (const id of existingIds) {
    const match = /^ISH2026(\d+)$/i.exec(id.trim());
    if (match) {
      const n = Number(match[1]);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }
  const next = String(maxNum + 1).padStart(2, '0');
  return `ISH2026${next}`;
}

export function compressPhotoToDataUrl(file: File, maxDim = 160): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const rawUrl = String(reader.result ?? '');
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        try {
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.78));
        } catch {
          resolve(rawUrl);
        }
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function resolveVanRouteId(raw: string): VanRouteId {
  const norm = raw.trim().toLowerCase();
  const found = VAN_ROUTES.find(
    (r) =>
      r.id === norm ||
      r.name.toLowerCase() === norm ||
      norm.includes(r.name.toLowerCase())
  );
  return found ? found.id : 'karur';
}

function resolveHouseName(raw: string): string {
  const norm = raw.trim().toLowerCase();
  if (norm.includes('vayu')) return 'Vayu House';
  if (norm.includes('prithvi')) return 'Prithvi House';
  if (norm.includes('akash')) return 'Akash House';
  return 'Agni House';
}

export interface ParsedCsvRow {
  input: NewStudentInput;
  isDuplicate: boolean;
  validationError?: string;
}

export function parseStudentsCsv(
  csvText: string,
  existingAdmissionNos: Set<string>
): ParsedCsvRow[] {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) return [];

  const headers = splitCsvLine(lines[0]).map((h) =>
    h.toLowerCase().replace(/[^a-z0-9]/g, '')
  );

  const getCol = (cols: string[], aliases: string[]): string => {
    for (const alias of aliases) {
      const idx = headers.findIndex((h) => h === alias || h.includes(alias));
      if (idx !== -1 && cols[idx] !== undefined) {
        return cols[idx].trim();
      }
    }
    return '';
  };

  const seenInBatch = new Set<string>();
  const rows: ParsedCsvRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    if (cols.every((c) => !c)) continue;

    const fullName = getCol(cols, ['fullname', 'studentname', 'name']);
    const rawAdm = getCol(cols, ['admissionno', 'admissionnumber', 'admno', 'id']).toUpperCase();
    const rollNo = getCol(cols, ['rollno', 'roll']) || rawAdm;
    const gradeSection =
      getCol(cols, ['gradesection', 'grade', 'class']) ||
      'Grade 7 · Section A (ICSE)';
    const typeRaw = getCol(cols, ['studenttype', 'residency', 'type']).toLowerCase();
    const residencyType: ResidencyType =
      typeRaw.includes('day') ? 'day-scholar' : 'hosteller';
    const houseOrRoute = getCol(cols, ['houseorroute', 'house', 'vanroute', 'route']);
    const dormRoom = getCol(cols, ['roomno', 'dormroom', 'room']) || 'Room 108';
    const attendanceRaw = Number(getCol(cols, ['attendance', 'attendancepercent']));
    const attendancePercent = Number.isFinite(attendanceRaw) && attendanceRaw > 0
      ? Math.max(0, Math.min(100, Math.round(attendanceRaw)))
      : 95;
    const parentName = getCol(cols, ['parentname', 'guardian']);
    const parentEmail = getCol(cols, ['parentemail', 'email']).toLowerCase();
    const parentPhone = getCol(cols, ['parentphone', 'phone', 'mobile']);
    const studentPin = getCol(cols, ['pin', 'password', 'studentpin']) || '1234';
    const learningStrengths = getCol(cols, ['strengths', 'learningstrengths', 'remarks']);

    const isDuplicate =
      Boolean(rawAdm) &&
      (existingAdmissionNos.has(rawAdm) || seenInBatch.has(rawAdm));
    if (rawAdm) seenInBatch.add(rawAdm);

    let validationError: string | undefined;
    if (!fullName) validationError = 'Missing student name';
    else if (!rawAdm) validationError = 'Missing Admission No';
    else if (!parentEmail || !parentEmail.includes('@'))
      validationError = 'Invalid Parent Email';

    rows.push({
      isDuplicate,
      validationError,
      input: {
        fullName,
        admissionNo: rawAdm,
        rollNo,
        gradeSection,
        attendancePercent,
        residencyType,
        house: residencyType === 'hosteller' ? resolveHouseName(houseOrRoute) : undefined,
        dormRoom: residencyType === 'hosteller' ? dormRoom : undefined,
        vanRouteId:
          residencyType === 'day-scholar'
            ? resolveVanRouteId(houseOrRoute)
            : undefined,
        parentName: parentName || `Parent of ${fullName}`,
        parentEmail,
        parentPhone,
        studentPin,
        learningStrengths:
          learningStrengths ||
          'Enthusiastic participant in ICSE inquiry classes and holistic campus life.',
      },
    });
  }

  return rows;
}
