'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
    Box,
    Paper,
    Typography,
    TextField,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TableFooter,
    Chip,
    Avatar,
    InputAdornment,
    Divider,
    CircularProgress,
    Tabs,
    Tab,
    Select,
    MenuItem,
    FormControl,
    InputLabel,
    Grid,
    IconButton,
    Tooltip,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    Alert,
    FormControlLabel,
    Checkbox,
} from '@mui/material';
import {
    Search as SearchIcon,
    AccessTime as ClockIcon,
    CheckCircle as CheckCircleIcon,
    Group as GroupIcon,
    CalendarToday as CalendarIcon,
    ShowChart as ShowChartIcon,
    Edit as EditIcon,
    Delete as DeleteIcon,
    LocationOn as LocationIcon,
    Visibility as ViewIcon,
    FileDownload as DownloadIcon,
    PictureAsPdf as PictureAsPdfIcon,
    WarningAmber as WarningAmberIcon,
    DateRange as DateRangeIcon,
    TableChart as TableChartIcon,
    Close as CloseIcon,
    History as HistoryIcon,
    Refresh as RefreshIcon,
} from '@mui/icons-material';
import { useThemeContext } from '@/context/ThemeContext';
import { API_ENDPOINTS } from '@/config/api';

interface AttendanceRecord {
    id: string;
    eNo: string;
    name: string;
    email: string;
    role: string;
    avatar: string;
    date: string;
    clockInDate?: string;
    clockOutDate?: string;
    clockInTime: string;
    clockOutTime: string;
    clockInLocation?: string;
    clockOutLocation?: string;
    status: 'Clocked In' | 'Clocked Out' | 'Not Clocked In' | 'Leave';
    sessions?: AttendanceRecord[];
    approvedBySuperAdmin?: boolean;
}

interface MonthlyAttendanceRecord {
    id: string;
    eNo: string;
    name: string;
    email: string;
    avatar: string;
    month: string;
    totalDays: number;
    daysPresent: number;
    daysAbsent: number;
    shortLeaves: number;
    leaves: number;
    totalHours: number | string;
    otHours: number | string;
    lessHours?: number | string;
    actualOtOrLossHours?: number | string;
}

interface AttendanceChangeLogEntry {
    _id: string;
    action: 'Time Edited' | 'Record Created' | 'Approved' | 'Approval Revoked' | 'Record Deleted';
    changedBy?: {
        name?: string;
        eNo?: string;
        email?: string;
        role?: string;
    };
    targetUser?: {
        name?: string;
        eNo?: string;
        email?: string;
    };
    attendanceId?: string;
    attendanceDate: string;
    changes?: { field: string; oldValue: string; newValue: string }[];
    summary?: string;
    createdAt: string;
}

const parseHoursToMinutes = (str: string | number | undefined | null): number => {
    if (str === undefined || str === null || str === '0 hrs' || str === '0' || str === '-' || str === '') return 0;
    if (typeof str === 'number') return Math.round(str * 60);

    const raw = String(str).trim();
    if (!isNaN(Number(raw))) return Math.round(Number(raw) * 60);

    const isNegative = raw.startsWith('-');
    const cleanStr = raw.replace(/^[+-]/, '');

    let totalMins = 0;
    const hoursMatch = cleanStr.match(/(\d+)\s*h/i);
    const minutesMatch = cleanStr.match(/(\d+)\s*m/i);
    const hrsOnlyMatch = cleanStr.match(/(\d+)\s*hrs/i);

    if (hoursMatch) totalMins += parseInt(hoursMatch[1], 10) * 60;
    if (minutesMatch) totalMins += parseInt(minutesMatch[1], 10);
    if (!hoursMatch && !minutesMatch && hrsOnlyMatch) totalMins += parseInt(hrsOnlyMatch[1], 10) * 60;

    return isNegative ? -totalMins : totalMins;
};

export const formatMinutesToHHMM = (totalMinutes: number, showSign: boolean = false): string => {
    if (totalMinutes === 0) return '00:00';
    const isNeg = totalMinutes < 0;
    const abs = Math.abs(Math.round(totalMinutes));
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    const hStr = String(h).padStart(2, '0');
    const mStr = String(m).padStart(2, '0');
    const timeStr = `${hStr}:${mStr}`;
    if (showSign) {
        return isNeg ? ` -${timeStr}` : `+${timeStr}`;
    }
    return isNeg ? ` -${timeStr}` : timeStr;
};

export const formatMinutesToDecimalHours = (totalMinutes: number): string => {
    if (totalMinutes === 0) return '0.00';
    return (totalMinutes / 60).toFixed(2);
};

const calculateActualOtOrLoss = (otHours: string | number | undefined, lessHours: string | number | undefined): string => {
    const otMins = parseHoursToMinutes(otHours);
    const lessMins = parseHoursToMinutes(lessHours);
    const netMins = otMins - lessMins;

    if (netMins === 0) return '0 hrs';

    const absMins = Math.abs(netMins);
    const hrs = Math.floor(absMins / 60);
    const mins = Math.round(absMins % 60);

    let res = '';
    if (hrs > 0 && mins > 0) res = `${hrs}h ${mins}m`;
    else if (hrs > 0) res = `${hrs}h`;
    else res = `${mins}m`;

    return netMins > 0 ? `+${res}` : `-${res}`;
};

const time12To24 = (time12?: string): string => {
    if (!time12 || time12 === '-' || time12 === 'Active Session') return '';
    const match = String(time12).match(/(\d+):(\d+)(?::(\d+))?\s*(AM|PM)?/i);
    if (!match) {
        if (/^\d{2}:\d{2}(?::\d{2})?$/.test(String(time12).trim())) return String(time12).trim();
        return '';
    }
    let h = parseInt(match[1], 10);
    const m = match[2].padStart(2, '0');
    const s = match[3] ? match[3].padStart(2, '0') : '00';
    const ampm = match[4] ? match[4].toUpperCase() : null;

    if (ampm === 'PM' && h < 12) h += 12;
    if (ampm === 'AM' && h === 12) h = 0;

    const hh = String(h).padStart(2, '0');
    return `${hh}:${m}:${s}`;
};

const time24To12 = (time24?: string): string => {
    if (!time24) return '';
    const parts = String(time24).split(':');
    if (parts.length < 2) return time24;
    let h = parseInt(parts[0], 10);
    const m = parts[1].padStart(2, '0');
    const s = parts[2] ? parts[2].padStart(2, '0') : '00';
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12;
    if (h === 0) h = 12;
    const hh = String(h).padStart(2, '0');
    return `${hh}:${m}:${s} ${ampm}`;
};

const compareENo = (a?: string, b?: string): number => {
    const cleanA = (a || '').trim();
    const cleanB = (b || '').trim();
    const isInvalidA = !cleanA || cleanA.toLowerCase() === 'n/a' || cleanA === '-';
    const isInvalidB = !cleanB || cleanB.toLowerCase() === 'n/a' || cleanB === '-';
    if (isInvalidA && isInvalidB) return 0;
    if (isInvalidA) return 1;
    if (isInvalidB) return -1;
    return cleanA.localeCompare(cleanB, undefined, { numeric: true, sensitivity: 'base' });
};

const parseDateTimeHelper = (timeStr: string, dateStr?: string) => {
    const match = timeStr.match(/(\d+):(\d+)(?::(\d+))?\s*(AM|PM)?/i);
    if (!match) return null;
    let hours = parseInt(match[1], 10);
    const minutes = parseInt(match[2], 10);
    const seconds = match[3] ? parseInt(match[3], 10) : 0;
    const ampm = match[4] ? match[4].toUpperCase() : null;

    if (ampm === 'PM' && hours < 12) hours += 12;
    if (ampm === 'AM' && hours === 12) hours = 0;

    let date = new Date();
    if (dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) {
        const [y, m, d] = dateStr.trim().split('-').map(Number);
        date = new Date(y, m - 1, d);
    }
    date.setHours(hours, minutes, seconds, 0);
    return date;
};

const calculateHourCount = (clockInStr: string, clockOutStr: string, clockInDateStr?: string, clockOutDateStr?: string) => {
    if (!clockInStr || !clockOutStr || clockOutStr === 'Active Session' || clockOutStr === '-') {
        return '-';
    }

    try {
        const inTime = parseDateTimeHelper(clockInStr, clockInDateStr);
        const outTime = parseDateTimeHelper(clockOutStr, clockOutDateStr);

        if (!inTime || !outTime) return '-';

        let diffMs = outTime.getTime() - inTime.getTime();
        if (diffMs < 0 && (!clockInDateStr || !clockOutDateStr || clockInDateStr === clockOutDateStr || clockOutDateStr === '-')) {
            diffMs += 24 * 60 * 60 * 1000;
        }
        if (diffMs < 0) return '-';

        const totalMinutes = Math.floor(diffMs / (1000 * 60));
        const hrs = Math.floor(totalMinutes / 60);
        const mins = totalMinutes % 60;

        if (hrs === 0 && mins === 0) return '0h 1m';
        if (hrs === 0) return `${mins}m`;
        if (mins === 0) return `${hrs}h`;
        return `${hrs}h ${mins}m`;
    } catch (e) {
        return '-';
    }
};

const calculateOtHours = (clockInStr: string, clockOutStr: string, clockInDateStr?: string, clockOutDateStr?: string) => {
    if (!clockInStr || !clockOutStr || clockOutStr === 'Active Session' || clockOutStr === '-') {
        return '-';
    }

    try {
        const inTime = parseDateTimeHelper(clockInStr, clockInDateStr);
        const outTime = parseDateTimeHelper(clockOutStr, clockOutDateStr);

        if (!inTime || !outTime) return '-';

        let diffMs = outTime.getTime() - inTime.getTime();
        if (diffMs < 0 && (!clockInDateStr || !clockOutDateStr || clockInDateStr === clockOutDateStr || clockOutDateStr === '-')) {
            diffMs += 24 * 60 * 60 * 1000;
        }
        if (diffMs < 0) return '-';

        const totalMinutes = Math.floor(diffMs / (1000 * 60));
        if (totalMinutes <= 540) {
            return '0 hrs';
        }

        const otMins = totalMinutes - 540;
        const hrs = Math.floor(otMins / 60);
        const mins = otMins % 60;

        if (hrs === 0) return `${mins}m`;
        if (mins === 0) return `${hrs}h`;
        return `${hrs}h ${mins}m`;
    } catch (e) {
        return '-';
    }
};

const calculateLessHours = (clockInStr: string, clockOutStr: string, clockInDateStr?: string, clockOutDateStr?: string) => {
    if (!clockInStr || !clockOutStr || clockOutStr === 'Active Session' || clockOutStr === '-') {
        return '-';
    }

    try {
        const inTime = parseDateTimeHelper(clockInStr, clockInDateStr);
        const outTime = parseDateTimeHelper(clockOutStr, clockOutDateStr);

        if (!inTime || !outTime) return '-';

        let diffMs = outTime.getTime() - inTime.getTime();
        if (diffMs < 0 && (!clockInDateStr || !clockOutDateStr || clockInDateStr === clockOutDateStr || clockOutDateStr === '-')) {
            diffMs += 24 * 60 * 60 * 1000;
        }
        if (diffMs < 0) return '-';

        const totalMinutes = Math.floor(diffMs / (1000 * 60));
        if (totalMinutes >= 540) {
            return '0 hrs';
        }

        const lessMins = 540 - totalMinutes;
        const hrs = Math.floor(lessMins / 60);
        const mins = lessMins % 60;

        if (hrs === 0) return `${mins}m`;
        if (mins === 0) return `${hrs}h`;
        return `${hrs}h ${mins}m`;
    } catch (e) {
        return '-';
    }
};

export const getSessionMinutes = (clockInStr?: string, clockOutStr?: string, clockInDateStr?: string, clockOutDateStr?: string): number => {
    if (!clockInStr || !clockOutStr || clockOutStr === 'Active Session' || clockOutStr === '-' || clockInStr === '-') {
        return 0;
    }
    try {
        const inTime = parseDateTimeHelper(clockInStr, clockInDateStr);
        const outTime = parseDateTimeHelper(clockOutStr, clockOutDateStr);
        if (!inTime || !outTime) return 0;
        let diffMs = outTime.getTime() - inTime.getTime();
        if (diffMs < 0 && (!clockInDateStr || !clockOutDateStr || clockInDateStr === clockOutDateStr || clockOutDateStr === '-')) {
            diffMs += 24 * 60 * 60 * 1000;
        }
        if (diffMs < 0) return 0;
        return Math.floor(diffMs / (1000 * 60));
    } catch (e) {
        return 0;
    }
};

export const formatMinutesToHoursAndMins = (totalMinutes: number): string => {
    if (totalMinutes <= 0) return '0 hrs';
    const hrs = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    if (hrs === 0 && mins === 0) return '0 hrs';
    if (hrs === 0) return `${mins}m`;
    if (mins === 0) return `${hrs}h`;
    return `${hrs}h ${mins}m`;
};

export interface DailyRowHoursResult {
    sessionHrs: string;
    dayTotalHrs: string;
    otHours: string;
    lessHours: string;
    isMultiSession: boolean;
    sessionCount: number;
    exceeds19h?: boolean;
    isApproved?: boolean;
    needsApproval?: boolean;
    totalDayMins?: number;
}

export const getDailyRowHours = (
    row: AttendanceRecord,
    statsMap: Map<string, { totalMinutes: number; sessionCount: number; hasActiveSession: boolean }>
): DailyRowHoursResult => {
    const userKey = (row.eNo && row.eNo !== 'N/A' && !row.eNo.includes('@') ? row.eNo : row.email || row.name || '').toLowerCase().trim();
    const dateKey = (row.clockInDate && row.clockInDate !== '-' ? row.clockInDate : row.date || '').trim();
    const mapKey = `${userKey}_${dateKey}`;
    const userStat = statsMap.get(mapKey);

    if (!row.clockInTime || row.clockInTime === '-' || row.status === 'Not Clocked In' || row.status === 'Leave') {
        return {
            sessionHrs: '-',
            dayTotalHrs: '-',
            otHours: '-',
            lessHours: '-',
            isMultiSession: false,
            sessionCount: 0,
            exceeds19h: false,
            isApproved: false,
            needsApproval: false,
            totalDayMins: 0,
        };
    }

    const sessionHrs = calculateHourCount(row.clockInTime, row.clockOutTime, row.clockInDate || row.date, row.clockOutDate);

    // If only 1 session on this day for this user
    if (!userStat || userStat.sessionCount <= 1) {
        const singleMins = getSessionMinutes(row.clockInTime, row.clockOutTime, row.clockInDate || row.date, row.clockOutDate);
        const exceeds19h = singleMins > 1140; // > 19 hours
        const isApproved = !!row.approvedBySuperAdmin;
        const needsApproval = exceeds19h && !isApproved;

        if (needsApproval) {
            return {
                sessionHrs,
                dayTotalHrs: sessionHrs,
                otHours: 'Pending Approval',
                lessHours: '-',
                isMultiSession: false,
                sessionCount: userStat ? userStat.sessionCount : 1,
                exceeds19h: true,
                isApproved: false,
                needsApproval: true,
                totalDayMins: singleMins,
            };
        }

        const otHrs = calculateOtHours(row.clockInTime, row.clockOutTime, row.clockInDate || row.date, row.clockOutDate);
        const lessHrs = calculateLessHours(row.clockInTime, row.clockOutTime, row.clockInDate || row.date, row.clockOutDate);
        return {
            sessionHrs,
            dayTotalHrs: sessionHrs,
            otHours: otHrs,
            lessHours: lessHrs,
            isMultiSession: false,
            sessionCount: userStat ? userStat.sessionCount : 1,
            exceeds19h,
            isApproved,
            needsApproval: false,
            totalDayMins: singleMins,
        };
    }

    // Multiple sessions on the same day for this user:
    const totalDayMins = userStat.totalMinutes;
    const dayTotalHrs = formatMinutesToHoursAndMins(totalDayMins);
    const exceeds19h = totalDayMins > 1140; // > 19 hours
    const isApproved = !!row.approvedBySuperAdmin;
    const needsApproval = exceeds19h && !isApproved;

    if (needsApproval) {
        return {
            sessionHrs,
            dayTotalHrs,
            otHours: 'Pending Approval',
            lessHours: '-',
            isMultiSession: true,
            sessionCount: userStat.sessionCount,
            exceeds19h: true,
            isApproved: false,
            needsApproval: true,
            totalDayMins,
        };
    }

    let otHours = '0 hrs';
    let lessHours = '0 hrs';

    if (totalDayMins >= 540) {
        const otMins = totalDayMins - 540;
        otHours = formatMinutesToHoursAndMins(otMins);
        lessHours = '0 hrs';
    } else {
        otHours = '0 hrs';
        if (userStat.hasActiveSession) {
            lessHours = 'Active Session';
        } else if (totalDayMins > 0) {
            const lessMins = 540 - totalDayMins;
            lessHours = formatMinutesToHoursAndMins(lessMins);
        } else {
            lessHours = '9h';
        }
    }

    return {
        sessionHrs,
        dayTotalHrs,
        otHours,
        lessHours,
        isMultiSession: true,
        sessionCount: userStat.sessionCount,
        exceeds19h,
        isApproved,
        needsApproval: false,
        totalDayMins,
    };
};

const formatShortLocation = (loc?: string) => {
    if (!loc) return '';
    const words = loc.trim().split(/\s+/);
    if (words.length <= 3) return loc;
    return words.slice(0, 3).join(' ') + '...';
};

const getCurrentYearMonth = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
};

const getMonthOptions = () => {
    const options = [];
    const d = new Date();
    for (let i = 0; i < 12; i++) {
        const date = new Date(d.getFullYear(), d.getMonth() - i, 1);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const val = `${year}-${month}`;
        const label = date.toLocaleString('en-US', { month: 'long', year: 'numeric' });
        options.push({ value: val, label });
    }
    return options;
};

// Designated Call Center staff E NOs
const CALL_CENTER_ENOS = new Set([
    'e113', 'e129', 'e134', 'e114', 'e118', 'e139',
    'e141', 'e123', 'e155', 'e156', 'e158', 'e157'
]);

const CALL_CENTER_EMAILS = new Set([
    'user05.senucabs@gmail.com', // Sasanka (E113)
    'user01.senucabs@gmail.com', // Dilshan (E129)
    'user03senucabs@gmail.com',  // Vihanga (E134)
    'user06.senucabs@gmail.com', // Ayesh (E114)
    'user10.senucabs@gmail.com', // Chamod/Ushan (E118)
    'user20.senucabs@gmail.com', // Rashee (E139)
    'user02.senucabs@gmail.com', // Niduka (E141)
    'user21.senucabs@gmail.com', // Vishwa (E123)
    'user13.senucabs@gmail.com', // Kumudu (E155)
    'user19.senucabs@gmail.com', // Nimsara/Chamath (E156)
    'user04.senucabs@gmail.com', // Senith (E158)
    'user16.senucabs@gmail.com', // Hiranya (E157)
]);

export const isCallCenterEmployee = (eNo?: string, email?: string, name?: string): boolean => {
    const cleanE = (eNo || '').toLowerCase().trim();
    const normE = cleanE.replace(/^e/, '');
    const cleanEmail = (email || '').toLowerCase().trim();
    const cleanName = (name || '').toLowerCase().trim();

    if (cleanE && (CALL_CENTER_ENOS.has(cleanE) || CALL_CENTER_ENOS.has(`e${normE}`))) return true;
    if (cleanEmail && CALL_CENTER_EMAILS.has(cleanEmail)) return true;
    if (cleanName) {
        const ccNames = ['sasanka', 'dilshan', 'vihanga', 'vishmika', 'ayesh', 'weerasinghe', 'chamod', 'ushan', 'rashee', 'niduka', 'vishwa', 'wishwa', 'kumudu', 'nimsara', 'chamath', 'senith', 'hiranya'];
        if (ccNames.some(n => cleanName.includes(n))) return true;
    }
    return false;
};

// Map employee identifiers to their official Call Center daily roster key (e113 - e158)
const resolveCallCenterKey = (eNo?: string, email?: string, name?: string): string | null => {
    const cleanE = (eNo || '').toLowerCase().trim();
    const normE = cleanE.replace(/^e/, '');

    if (OFFICIAL_CALL_CENTER_ROSTER[cleanE]) return cleanE;
    if (OFFICIAL_CALL_CENTER_ROSTER[`e${normE}`]) return `e${normE}`;

    const cleanEmail = (email || '').toLowerCase().trim();
    const cleanName = (name || '').toLowerCase().trim();

    if (cleanEmail.includes('user05') || cleanName.includes('sasanka')) return 'e113';
    if (cleanEmail.includes('user01') || cleanName.includes('dilshan')) return 'e129';
    if (cleanEmail.includes('user03') || cleanName.includes('vihanga') || cleanName.includes('vishmika')) return 'e134';
    if (cleanEmail.includes('user06') || cleanName.includes('ayesh') || cleanName.includes('weerasinghe')) return 'e114';
    if (cleanEmail.includes('user10') || cleanName.includes('chamod') || cleanName.includes('ushan')) return 'e118';
    if (cleanEmail.includes('user20') || cleanName.includes('rashee')) return 'e139';
    if (cleanEmail.includes('user02') || cleanName.includes('niduka')) return 'e141';
    if (cleanEmail.includes('user21') || cleanName.includes('vishwa') || cleanName.includes('wishwa')) return 'e123';
    if (cleanEmail.includes('user13') || cleanName.includes('kumudu')) return 'e155';
    if (cleanEmail.includes('user19') || cleanName.includes('nimsara') || cleanName.includes('chamath')) return 'e156';
    if (cleanEmail.includes('user04') || cleanName.includes('senith')) return 'e158';
    if (cleanEmail.includes('user16') || cleanName.includes('hiranya') || cleanName.includes('dewlini')) return 'e157';

    return null;
};

// Normalize E NO for flexible cross-system matching (e.g. "E113", "e113", "113")
const normalizeStaffENo = (val?: string): string => {
    if (!val) return '';
    const clean = val.toLowerCase().trim();
    if (clean === 'n/a' || clean === '-') return '';
    return clean.replace(/^e/, '');
};

// Fuzzy word-level name matching
const matchStaffNames = (name1?: string, name2?: string): boolean => {
    if (!name1 || !name2) return false;
    const n1 = name1.toLowerCase().trim();
    const n2 = name2.toLowerCase().trim();
    if (!n1 || !n2) return false;
    if (n1 === n2) return true;
    if (n1.includes(n2) || n2.includes(n1)) return true;

    const words1 = n1.split(/[\s._-]+/).filter(w => w.length > 2);
    const words2 = n2.split(/[\s._-]+/).filter(w => w.length > 2);
    return words1.some(w => words2.includes(w));
};

// Matches schedule entry with attendance record identifiers
const matchesStaffEntry = (
    entry: any,
    eNo?: string,
    email?: string,
    name?: string
): boolean => {
    if (!entry) return false;

    const cleanE = (eNo || '').toLowerCase().trim();
    const cleanEmail = (email || '').toLowerCase().trim();
    const cleanName = (name || '').toLowerCase().trim();

    const entryENo = (entry.eNo || '').toLowerCase().trim();
    const entryEmail = (entry.staffEmail || entry.email || '').toLowerCase().trim();
    const entryName = (entry.staffName || entry.name || '').toLowerCase().trim();

    // 1. Exact Email match (highest confidence)
    if (cleanEmail && entryEmail && cleanEmail === entryEmail) {
        return true;
    }

    // 2. E NO match (ignoring case and 'E' prefix)
    const normUserE = normalizeStaffENo(cleanE);
    const normEntryE = normalizeStaffENo(entryENo);

    // If both have valid eNo and it's not '0' (since '0' is shared by multiple admin users like Sampath & Udara)
    if (normUserE && normEntryE && normUserE !== '0' && normUserE === normEntryE) {
        return true;
    }

    // If eNo is '0', verify by email or name to prevent cross-matching
    if (normUserE === '0' && normEntryE === '0') {
        if (cleanEmail && entryEmail && cleanEmail === entryEmail) return true;
        if (matchStaffNames(cleanName, entryName)) return true;
        return false;
    }

    // 3. Name match
    if (matchStaffNames(cleanName, entryName)) {
        return true;
    }

    return false;
};

// Official Call Center Daily Roster baseline (Mon=0, Tue=1, Wed=2, Thu=3, Fri=4, Sat=5, Sun=6)
const OFFICIAL_CALL_CENTER_ROSTER: Record<string, { shiftType: string }[]> = {
    e113: [{ shiftType: 'FullDay' }, { shiftType: 'Morning' }, { shiftType: 'FullDay' }, { shiftType: 'Morning' }, { shiftType: 'FullDay' }, { shiftType: 'Morning' }, { shiftType: 'Off' }],
    e129: [{ shiftType: 'Morning' }, { shiftType: 'Morning' }, { shiftType: 'Morning' }, { shiftType: 'Morning' }, { shiftType: 'Off' }, { shiftType: 'Evening' }, { shiftType: 'Morning' }],
    e134: [{ shiftType: 'Morning' }, { shiftType: 'Off' }, { shiftType: 'Evening' }, { shiftType: 'Evening' }, { shiftType: 'Evening' }, { shiftType: 'Evening' }, { shiftType: 'FullDay' }],
    e114: [{ shiftType: 'Evening' }, { shiftType: 'Morning' }, { shiftType: 'Evening' }, { shiftType: 'Evening' }, { shiftType: 'Evening' }, { shiftType: 'Off' }, { shiftType: 'Evening' }],
    e118: [{ shiftType: 'Evening' }, { shiftType: 'Evening' }, { shiftType: 'Morning' }, { shiftType: 'Morning' }, { shiftType: 'Morning' }, { shiftType: 'Morning' }, { shiftType: 'Off' }],
    e139: [{ shiftType: 'Morning' }, { shiftType: 'Morning' }, { shiftType: 'Morning' }, { shiftType: 'Morning' }, { shiftType: 'Off' }, { shiftType: 'Morning' }, { shiftType: 'Morning' }],
    e141: [{ shiftType: 'Morning' }, { shiftType: 'Morning' }, { shiftType: 'Off' }, { shiftType: 'Morning' }, { shiftType: 'Morning' }, { shiftType: 'Morning' }, { shiftType: 'Morning' }],
    e123: [{ shiftType: 'Evening' }, { shiftType: 'Morning' }, { shiftType: 'Evening' }, { shiftType: 'Evening' }, { shiftType: 'Evening' }, { shiftType: 'Off' }, { shiftType: 'Evening' }],
    e155: [{ shiftType: 'Morning' }, { shiftType: 'Morning' }, { shiftType: 'Morning' }, { shiftType: 'Off' }, { shiftType: 'Morning' }, { shiftType: 'Morning' }, { shiftType: 'Morning' }],
    e156: [{ shiftType: 'Off' }, { shiftType: 'Morning' }, { shiftType: 'Morning' }, { shiftType: 'Morning' }, { shiftType: 'Morning' }, { shiftType: 'Morning' }, { shiftType: 'Morning' }],
    e158: [{ shiftType: 'Evening' }, { shiftType: 'Evening' }, { shiftType: 'Evening' }, { shiftType: 'Off' }, { shiftType: 'Evening' }, { shiftType: 'Evening' }, { shiftType: 'Evening' }],
    e157: [{ shiftType: 'Morning' }, { shiftType: 'Morning' }, { shiftType: 'Off' }, { shiftType: 'Morning' }, { shiftType: 'Morning' }, { shiftType: 'Morning' }, { shiftType: 'Morning' }],
};

/**
 * Checks if a specific staff member is scheduled on Leave (Off Duty) for a specific date (YYYY-MM-DD)
 * based strictly on their respective staff working schedules (Admin schedule vs Call Center schedule).
 */
export const checkIfUserIsOnLeave = (
    eNo?: string,
    dateStr?: string,
    email?: string,
    name?: string
): boolean => {
    if (!dateStr) return false;

    // 0. Check Approved Leave Requests from localStorage ('staff_leave_requests')
    try {
        const leaveStr = typeof window !== 'undefined' ? localStorage.getItem('staff_leave_requests') : null;
        if (leaveStr) {
            const leaveList = JSON.parse(leaveStr);
            if (Array.isArray(leaveList)) {
                const hasApprovedLeave = leaveList.some((l: any) => {
                    if (l.status !== 'Approved') return false;
                    if (!matchesStaffEntry(l, eNo, email, name)) return false;
                    const from = l.fromDate || '';
                    const to = l.toDate || l.fromDate || '';
                    if (from && to) {
                        return dateStr >= from && dateStr <= to;
                    }
                    if (from) {
                        return dateStr === from;
                    }
                    return false;
                });
                if (hasApprovedLeave) {
                    return true;
                }
            }
        }
    } catch (_) { }

    const isCC = isCallCenterEmployee(eNo, email, name);

    if (isCC) {
        // === CALL CENTER WORKING SCHEDULE ===
        // 1. Temporarily customized schedules ('staff_callcenter_future_schedules')
        try {
            const futureStr = typeof window !== 'undefined' ? localStorage.getItem('staff_callcenter_future_schedules') : null;
            if (futureStr) {
                const futureList = JSON.parse(futureStr);
                if (Array.isArray(futureList)) {
                    const entry = futureList.find(
                        (s: any) => s.date === dateStr && matchesStaffEntry(s, eNo, email, name)
                    );
                    if (entry) {
                        return entry.shiftType === 'Off';
                    }
                }
            }
        } catch (_) { }

        // 2. Live Call Center schedules ('staff_callcenter_schedules')
        try {
            const liveStr = typeof window !== 'undefined' ? localStorage.getItem('staff_callcenter_schedules') : null;
            if (liveStr) {
                const liveList = JSON.parse(liveStr);
                if (Array.isArray(liveList)) {
                    const entry = liveList.find(
                        (s: any) => s.date === dateStr && matchesStaffEntry(s, eNo, email, name)
                    );
                    if (entry) {
                        return entry.shiftType === 'Off';
                    }
                }
            }
        } catch (_) { }

        // 3. Fallback to Official Call Center Daily Roster baseline
        const ccKey = resolveCallCenterKey(eNo, email, name);
        if (ccKey && OFFICIAL_CALL_CENTER_ROSTER[ccKey]) {
            const officialShifts = OFFICIAL_CALL_CENTER_ROSTER[ccKey];
            const d = new Date(dateStr + 'T00:00:00');
            const dayOfWeek = (d.getDay() + 6) % 7; // Mon=0, ..., Sun=6
            const def = officialShifts[dayOfWeek];
            if (def) {
                return def.shiftType === 'Off';
            }
        }

        return false;
    } else {
        // === ADMIN WORKING SCHEDULE ===
        // 1. Live Admin schedules ('staff_admin_schedules')
        try {
            const adminStr = typeof window !== 'undefined' ? localStorage.getItem('staff_admin_schedules') : null;
            if (adminStr) {
                const adminList = JSON.parse(adminStr);
                if (Array.isArray(adminList)) {
                    const entry = adminList.find(
                        (s: any) => s.date === dateStr && matchesStaffEntry(s, eNo, email, name)
                    );
                    if (entry) {
                        return entry.shiftType === 'Off';
                    }
                }
            }
        } catch (_) { }

        // 2. Admin staff baseline working schedule:
        // Mon-Fri: Standard Day shift (Working day -> not on leave)
        // Sat-Sun: Weekend Rest Day ('Off' shift -> on leave/off)
        const d = new Date(dateStr + 'T00:00:00');
        const dayOfWeek = (d.getDay() + 6) % 7; // Mon=0, ..., Sun=6
        return dayOfWeek >= 5;
    }
};

const MONTHLY_OFF_SNAPSHOT_KEY = 'staff_monthly_off_weekdays_snapshots_v2';

/**
 * Returns the deletion date ('YYYY-MM-DD') if a staff member was deleted in User Manage,
 * or null if the staff member is still active.
 */
const getDeletedUserDate = (eNo?: string, email?: string, name?: string): string | null => {
    if (typeof window === 'undefined') return null;
    try {
        const raw = localStorage.getItem('staff_deleted_users');
        if (!raw) return null;
        const list = JSON.parse(raw);
        if (!Array.isArray(list) || list.length === 0) return null;

        const cENo = (eNo || '').toLowerCase().trim();
        const cEmail = (email || '').toLowerCase().trim();
        const cName = (name || '').toLowerCase().trim();

        const found = list.find((d: any) => {
            if (!d || !d.deletedAt) return false;
            const dENo = (d.eNo || '').toLowerCase().trim();
            const dEmail = (d.email || '').toLowerCase().trim();
            const dName = (d.name || '').toLowerCase().trim();
            if (cEmail && dEmail && cEmail === dEmail) return true;
            if (cENo && cENo !== '0' && cENo !== 'n/a' && dENo === cENo) return true;
            if (cName && dName && cName === dName) return true;
            return false;
        });

        return found ? String(found.deletedAt).slice(0, 10) : null;
    } catch (_) {
        return null;
    }
};

/**
 * Determines a staff member's weekly Off weekday(s) (Mon=0 ... Sun=6)
 * for a specific month (YYYY-MM).
 * - Past months (< current month) initialize once from the current full 7-day
 *   Staff Working Schedule (Call Center / Admin) and lock into a per-month
 *   snapshot so subsequent schedule changes will not alter past months.
 * - Current/future months read from the live Staff Working Schedule and update
 *   that month's snapshot.
 */
const getUserOffWeekdays = (
    eNo?: string,
    email?: string,
    name?: string,
    yearMonth?: string
): Set<number> => {
    const isCC = isCallCenterEmployee(eNo, email, name);
    const storageKey = isCC ? 'staff_callcenter_schedules' : 'staff_admin_schedules';
    const userSnapshotKey = (
        (eNo && eNo !== 'N/A' && eNo !== '0' && !eNo.includes('@'))
            ? eNo
            : (email || name || '')
    ).toLowerCase().trim();

    const now = new Date();
    const currentYearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const isPastMonth = !!yearMonth && yearMonth < currentYearMonth;

    const loadSnapshots = (): Record<string, Record<string, number[]>> => {
        try {
            const raw = typeof window !== 'undefined' ? localStorage.getItem(MONTHLY_OFF_SNAPSHOT_KEY) : null;
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') return parsed;
            }
        } catch (_) { }
        return {};
    };

    const saveSnapshot = (days: Set<number>) => {
        if (!yearMonth || !userSnapshotKey || typeof window === 'undefined') return;
        try {
            const snapshots = loadSnapshots();
            if (!snapshots[yearMonth]) snapshots[yearMonth] = {};
            snapshots[yearMonth][userSnapshotKey] = Array.from(days).sort((a, b) => a - b);
            localStorage.setItem(MONTHLY_OFF_SNAPSHOT_KEY, JSON.stringify(snapshots));
        } catch (_) { }
    };

    // 1. For past months, always use the locked monthly snapshot (or frozen pre-edit baseline) if it exists
    if (isPastMonth && yearMonth && userSnapshotKey) {
        const snapshots = loadSnapshots();
        const saved = snapshots[yearMonth]?.[userSnapshotKey];
        if (Array.isArray(saved)) {
            return new Set<number>(saved);
        }
        try {
            const baselineRaw = typeof window !== 'undefined' ? localStorage.getItem('staff_past_months_baseline_off_weekdays') : null;
            if (baselineRaw) {
                const baseline = JSON.parse(baselineRaw);
                if (baseline && Array.isArray(baseline[userSnapshotKey])) {
                    const baselineSet = new Set<number>(baseline[userSnapshotKey]);
                    saveSnapshot(baselineSet);
                    return baselineSet;
                }
            }
        } catch (_) {}
    }

    // 2. Read the full 7-day weekly Off pattern from the current Staff Working Schedule
    try {
        const raw = typeof window !== 'undefined' ? localStorage.getItem(storageKey) : null;
        if (raw) {
            const list = JSON.parse(raw);
            if (Array.isArray(list)) {
                const userEntries = list.filter(
                    (s: any) => s && s.date && matchesStaffEntry(s, eNo, email, name)
                );
                if (userEntries.length > 0) {
                    // Keep the latest entry for each weekday (Mon=0 ... Sun=6)
                    const latestByWeekday = new Map<number, { date: string; shiftType: string }>();
                    userEntries.forEach((s: any) => {
                        const d = new Date(s.date + 'T00:00:00');
                        if (isNaN(d.getTime())) return;
                        const weekday = (d.getDay() + 6) % 7;
                        const existing = latestByWeekday.get(weekday);
                        if (!existing || s.date >= existing.date) {
                            latestByWeekday.set(weekday, { date: s.date, shiftType: s.shiftType });
                        }
                    });
                    const offDays = new Set<number>();
                    latestByWeekday.forEach((val, weekday) => {
                        if (val.shiftType === 'Off') {
                            offDays.add(weekday);
                        }
                    });
                    saveSnapshot(offDays);
                    return offDays;
                }
            }
        }
    } catch (_) { }

    // 3. Fallback to baseline roster / weekend off days
    if (isCC) {
        const ccKey = resolveCallCenterKey(eNo, email, name);
        const offDays = new Set<number>();
        if (ccKey && OFFICIAL_CALL_CENTER_ROSTER[ccKey]) {
            OFFICIAL_CALL_CENTER_ROSTER[ccKey].forEach((def, weekday) => {
                if (def && def.shiftType === 'Off') {
                    offDays.add(weekday);
                }
            });
        }
        saveSnapshot(offDays);
        return offDays;
    }

    // Admin staff baseline: Saturday (5) and Sunday (6) are Off days
    const defaultAdminOff = new Set<number>([5, 6]);
    saveSnapshot(defaultAdminOff);
    return defaultAdminOff;
};

// Hardcoded Leave Days for November 2026 (2026-11)
const NOVEMBER_2026_LEAVE_DAYS_BY_ENO: Record<string, number> = {
    e111: 9,
    e113: 5,
    e114: 4,
    e118: 5,
    e120: 5,
    e123: 4,
    e128: 5,
    e134: 4,
    e139: 4,
    e141: 4,
    e150: 9,
    e152: 5,
    e155: 4,
    e156: 5,
    e157: 4,
    e158: 4,
    e159: 5,
    e160: 5,
};

/**
 * Calculates total leave (scheduled off) days for a user in a given month (YYYY-MM)
 * by counting how many times their scheduled Off weekday(s) occur in that month.
 */
export const getMonthlyLeaveDaysForUser = (
    eNo?: string,
    yearMonth?: string,
    email?: string,
    name?: string
): number => {
    if (!yearMonth) return 0;

    if (yearMonth === '2026-11') {
        const cleanENo = (eNo || '').toLowerCase().trim();
        const cleanName = (name || '').toLowerCase().trim();
        const cleanEmail = (email || '').toLowerCase().trim();
        if (cleanENo && cleanENo in NOVEMBER_2026_LEAVE_DAYS_BY_ENO) {
            return NOVEMBER_2026_LEAVE_DAYS_BY_ENO[cleanENo];
        }
        if (cleanName.includes('sampath') || cleanEmail.includes('sampath') || cleanEmail.includes('skaluarachchi')) {
            return 5;
        }
    }

    const [yearStr, monthStr] = yearMonth.split('-');
    const year = parseInt(yearStr, 10);
    const month = parseInt(monthStr, 10);
    if (isNaN(year) || isNaN(month)) return 0;

    const offWeekdays = getUserOffWeekdays(eNo, email, name, yearMonth);
    if (offWeekdays.size === 0) return 0;

    const daysInMonth = new Date(year, month, 0).getDate();
    let leaveCount = 0;

    for (let day = 1; day <= daysInMonth; day++) {
        const d = new Date(year, month - 1, day);
        const dayOfWeek = (d.getDay() + 6) % 7; // Mon=0, ..., Sun=6
        if (offWeekdays.has(dayOfWeek)) {
            leaveCount++;
        }
    }

    return leaveCount;
};

/**
 * Counts approved leave days from Leave Management ('staff_leave_requests')
 * for a specific staff member within a given month (YYYY-MM).
 */
const getMonthlyApprovedLeavesForUser = (
    eNo?: string,
    yearMonth?: string,
    email?: string,
    name?: string
): number => {
    if (!yearMonth || typeof window === 'undefined') return 0;

    const [yearStr, monthStr] = yearMonth.split('-');
    const year = parseInt(yearStr, 10);
    const month = parseInt(monthStr, 10);
    if (isNaN(year) || isNaN(month)) return 0;

    try {
        const leaveStr = localStorage.getItem('staff_leave_requests');
        if (!leaveStr) return 0;
        const leaveList = JSON.parse(leaveStr);
        if (!Array.isArray(leaveList)) return 0;

        const approvedForUser = leaveList.filter(
            (l: any) => l && l.status === 'Approved' && matchesStaffEntry(l, eNo, email, name)
        );
        if (approvedForUser.length === 0) return 0;

        const daysInMonth = new Date(year, month, 0).getDate();
        let count = 0;

        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const matchingLeave = approvedForUser.find((l: any) => {
                const from = l.fromDate || '';
                const to = l.toDate || l.fromDate || '';
                if (from && to) return dateStr >= from && dateStr <= to;
                if (from) return dateStr === from;
                return false;
            });
            if (matchingLeave) {
                const isHalfDay = (matchingLeave.period && matchingLeave.period !== 'Full Day') || matchingLeave.daysCount === 0.5;
                count += isHalfDay ? 0.5 : 1;
            }
        }

        return count;
    } catch (_) {
        return 0;
    }
};

/**
 * Computes monthly worked/OT/less minutes applying the rule:
 * Any worked day beyond `requiredWorkingDays` counts ALL of its worked hours
 * as Extra Hours and 0 as Less Hours.
 */
const computeMonthlyExtraDayRule = (
    userMonthLogs: AttendanceRecord[],
    requiredWorkingDays: number
) => {
    const dailyMap = new Map<string, { mins: number; isApproved: boolean; hasActiveSession: boolean }>();

    userMonthLogs.forEach(log => {
        if (!log.clockInTime || log.clockInTime === '-' || log.status === 'Not Clocked In' || log.status === 'Leave') {
            return;
        }
        const dateKey = (log.clockInDate && log.clockInDate !== '-' ? log.clockInDate : log.date || '').trim();
        if (!dateKey) return;

        const mins = getSessionMinutes(log.clockInTime, log.clockOutTime, log.clockInDate || log.date, log.clockOutDate);
        const isActive = log.clockOutTime === 'Active Session' || (!log.clockOutTime && log.status === 'Clocked In');
        const prev = dailyMap.get(dateKey) || { mins: 0, isApproved: false, hasActiveSession: false };
        prev.mins += mins;
        if (log.approvedBySuperAdmin) prev.isApproved = true;
        if (isActive) prev.hasActiveSession = true;
        dailyMap.set(dateKey, prev);
    });

    const sortedDates = Array.from(dailyMap.keys()).sort((a, b) => a.localeCompare(b));
    let totalWorkedMins = 0;
    let totalOtMins = 0;
    let totalLessMins = 0;
    let validWorkedDays = 0;
    const extraWorkedDates = new Set<string>();

    sortedDates.forEach(dateKey => {
        const dayObj = dailyMap.get(dateKey)!;
        const dayMins = dayObj.mins;
        if (dayMins > 1140 && !dayObj.isApproved) return;
        if (dayMins <= 0) return;

        validWorkedDays += 1;
        totalWorkedMins += dayMins;

        if (validWorkedDays > requiredWorkingDays) {
            // Extra working day beyond required working days: all hours count as Extra Hours, no Less Hours
            extraWorkedDates.add(dateKey);
            totalOtMins += dayMins;
        } else {
            if (dayMins >= 540) {
                totalOtMins += (dayMins - 540);
            } else if (!dayObj.hasActiveSession) {
                totalLessMins += (540 - dayMins);
            }
        }
    });

    return {
        totalWorkedMins,
        totalOtMins,
        totalLessMins,
        validWorkedDays,
        extraWorkedDates,
    };
};


export default function AttendanceSheetPage() {
    const router = useRouter();
    const { mode } = useThemeContext();
    const [tabValue, setTabValue] = useState(0);
    const [records, setRecords] = useState<AttendanceRecord[]>([]);
    const [monthlyRecords, setMonthlyRecords] = useState<MonthlyAttendanceRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [pendingSearch, setPendingSearch] = useState('');
    const [pendingStartDate, setPendingStartDate] = useState(() => {
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        return `${y}-${m}-01`;
    });
    const [pendingEndDate, setPendingEndDate] = useState(() => {
        const now = new Date();
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const lastDay = String(new Date(y, now.getMonth() + 1, 0).getDate()).padStart(2, '0');
        return `${y}-${m}-${lastDay}`;
    });
    const [selectedMonth, setSelectedMonth] = useState(getCurrentYearMonth);
    const monthOptions = React.useMemo(() => getMonthOptions(), []);
    const [selectedDailyDate, setSelectedDailyDate] = useState(() => {
        const d = new Date();
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    });
    const [selectedUserFilter, setSelectedUserFilter] = useState('ALL');

    const [isSuperAdmin, setIsSuperAdmin] = useState(false);
    const [isAdmin, setIsAdmin] = useState(false);
    const [isSasanka, setIsSasanka] = useState(false);

    // Change Log States
    const [changeLogs, setChangeLogs] = useState<AttendanceChangeLogEntry[]>([]);
    const [changeLogsLoading, setChangeLogsLoading] = useState(false);
    const [changeLogSearch, setChangeLogSearch] = useState('');
    const [changeLogActionFilter, setChangeLogActionFilter] = useState('all');
    const [changeLogStartDate, setChangeLogStartDate] = useState('');
    const [changeLogEndDate, setChangeLogEndDate] = useState('');

    const fetchChangeLogs = React.useCallback(async () => {
        setChangeLogsLoading(true);
        try {
            const token = localStorage.getItem('staffToken');
            const params = new URLSearchParams();
            if (changeLogStartDate) params.set('startDate', changeLogStartDate);
            if (changeLogEndDate) params.set('endDate', changeLogEndDate);
            if (changeLogActionFilter && changeLogActionFilter !== 'all') params.set('action', changeLogActionFilter);
            const qs = params.toString();
            const res = await fetch(`${API_ENDPOINTS.AUTH}/attendance-change-logs${qs ? `?${qs}` : ''}`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            if (res.ok) {
                const data = await res.json();
                setChangeLogs(Array.isArray(data) ? data : []);
            }
        } catch (err) {
            console.error('Error fetching attendance change logs:', err);
        } finally {
            setChangeLogsLoading(false);
        }
    }, [changeLogStartDate, changeLogEndDate, changeLogActionFilter]);

    useEffect(() => {
        if (tabValue === 3) {
            fetchChangeLogs();
        }
    }, [tabValue, fetchChangeLogs]);

    // Edit Dialog States
    const [editDialogOpen, setEditDialogOpen] = useState(false);
    const [selectedRecord, setSelectedRecord] = useState<AttendanceRecord | null>(null);
    const [selectedSessionIndex, setSelectedSessionIndex] = useState(0);
    const [editClockInDate, setEditClockInDate] = useState('');
    const [editClockIn, setEditClockIn] = useState('');
    const [editClockOutDate, setEditClockOutDate] = useState('');
    const [editClockOut, setEditClockOut] = useState('');
    const [editStatus, setEditStatus] = useState<'Clocked In' | 'Clocked Out'>('Clocked In');
    const [savingEdit, setSavingEdit] = useState(false);

    // Delete Confirmation States
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [recordToDelete, setRecordToDelete] = useState<AttendanceRecord | null>(null);
    const [deleteSessionIndex, setDeleteSessionIndex] = useState(0);
    const [deletingRecord, setDeletingRecord] = useState(false);
    const [approvingId, setApprovingId] = useState<string | null>(null);
    const [editApprovedBySuperAdmin, setEditApprovedBySuperAdmin] = useState(false);

    // Date Range Download States
    const [downloadRangeDialogOpen, setDownloadRangeDialogOpen] = useState(false);
    const [rangeStartDate, setRangeStartDate] = useState(() => {
        const today = new Date();
        const y = today.getFullYear();
        const m = String(today.getMonth() + 1).padStart(2, '0');
        return `${y}-${m}-01`;
    });
    const [rangeEndDate, setRangeEndDate] = useState(() => {
        const today = new Date();
        const y = today.getFullYear();
        const m = String(today.getMonth() + 1).padStart(2, '0');
        const d = String(today.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    });
    const [rangeSelectedStaff, setRangeSelectedStaff] = useState('ALL');
    const [rangeFormat, setRangeFormat] = useState<'detailed' | 'matrix'>('detailed');
    const [downloadingRange, setDownloadingRange] = useState(false);
    const [rangeErrorMessage, setRangeErrorMessage] = useState('');

    useEffect(() => {
        const userStr = localStorage.getItem('staffUser');
        if (userStr) {
            try {
                const user = JSON.parse(userStr);
                const role = (user.role || '').toLowerCase();
                const superAdmin = role === 'superadmin';
                const admin = role === 'admin';
                setIsSuperAdmin(superAdmin);
                setIsAdmin(admin);

                const uEmail = (user.email || '').toLowerCase().trim();
                const uUsername = (user.username || '').toLowerCase().trim();
                const uFullName = (user.fullName || '').toLowerCase().trim();
                const uENo = (user.eNo || '').toLowerCase().trim();

                const sasanka = uUsername === 'sasanka' ||
                    uFullName === 'sasanka' ||
                    uEmail === 'user05.senucabs@gmail.com' ||
                    uENo === 'e113';
                setIsSasanka(sasanka);

                // Admin users can view must be this daily attendance section, and only admin users can view
                if (!superAdmin && !admin) {
                    router.push('/staff');
                    return;
                }
            } catch (e) {
                router.push('/staff');
            }
        } else {
            router.push('/staff/login');
        }
    }, [router]);

    const recordsRef = React.useRef<AttendanceRecord[]>([]);

    useEffect(() => {
        fetchAttendanceData(selectedMonth, recordsRef.current.length === 0);
    }, [selectedMonth]);

    const fetchAttendanceData = async (targetMonth = selectedMonth, refreshDaily = true) => {
        setLoading(true);
        let dailyData: any[] = recordsRef.current;
        try {
            const token = localStorage.getItem('staffToken');

            const dailyPromise = refreshDaily
                ? fetch(`${API_ENDPOINTS.AUTH}/attendance?all=true`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                }).then(async (res) => (res.ok ? await res.json() : null)).catch((err) => {
                    console.warn('Daily attendance fetch network error:', err);
                    return null;
                })
                : Promise.resolve(null);

            const monthlyPromise = fetch(`${API_ENDPOINTS.AUTH}/monthly-attendance?month=${targetMonth}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            }).then(async (res) => (res.ok ? await res.json() : null)).catch((err) => {
                console.warn('Error fetching monthly attendance endpoint:', err);
                return null;
            });

            const leavesPromise = fetch(`${API_ENDPOINTS.AUTH}/leave-requests`, {
                headers: { 'Authorization': `Bearer ${token}` }
            }).then(async (res) => (res.ok ? await res.json() : null)).catch(() => null);

            const [fetchedDaily, monthlyList, fetchedLeaves] = await Promise.all([dailyPromise, monthlyPromise, leavesPromise]);

            if (Array.isArray(fetchedLeaves)) {
                try {
                    localStorage.setItem('staff_leave_requests', JSON.stringify(fetchedLeaves));
                } catch (_) { }
            }

            if (Array.isArray(fetchedDaily)) {
                dailyData = fetchedDaily;
                recordsRef.current = fetchedDaily;
                setRecords(fetchedDaily);
            }

            // 2. Process User-Wise Monthly Attendance (Tab 1: User Wise Monthly Attendance)
            let monthlyLoaded = false;
            try {
                if (Array.isArray(monthlyList) && monthlyList.length > 0) {
                        const [yStr, mStr] = targetMonth.split('-');
                        const yNum = parseInt(yStr, 10);
                        const mNum = parseInt(mStr, 10);
                        const daysInTargetMonth = (!isNaN(yNum) && !isNaN(mNum)) ? new Date(yNum, mNum, 0).getDate() : 30;
                        const monthDailyLogs = dailyData.filter((l: any) => {
                            const d = (l.clockInDate && l.clockInDate !== '-' ? l.clockInDate : l.date || '').trim();
                            return d.startsWith(targetMonth);
                        });

                        const enrichedMonthly = monthlyList.map((m: any) => {
                            const leaves = getMonthlyLeaveDaysForUser(m.eNo, targetMonth, m.email, m.name);
                            const requiredWorkingDays = Math.max(0, daysInTargetMonth - leaves);

                            const mENo = (m.eNo || '').toLowerCase().trim();
                            const mEmail = (m.email || '').toLowerCase().trim();
                            const mName = (m.name || '').toLowerCase().trim();

                            const userMonthLogs = monthDailyLogs.filter((l: any) => {
                                const lENo = (l.eNo || '').toLowerCase().trim();
                                const lEmail = (l.email || '').toLowerCase().trim();
                                const lName = (l.name || '').toLowerCase().trim();
                                return (mENo && mENo !== 'n/a' && mENo !== '0' && lENo === mENo) ||
                                    (mEmail && lEmail === mEmail) ||
                                    (mName && lName === mName);
                            });

                            if (userMonthLogs.length > 0) {
                                const calc = computeMonthlyExtraDayRule(userMonthLogs, requiredWorkingDays);
                                if (calc.validWorkedDays > requiredWorkingDays) {
                                    const otStr = formatMinutesToHoursAndMins(calc.totalOtMins);
                                    const lessStr = formatMinutesToHoursAndMins(calc.totalLessMins);
                                    return {
                                        ...m,
                                        leaves,
                                        totalHours: formatMinutesToHoursAndMins(calc.totalWorkedMins),
                                        otHours: otStr,
                                        lessHours: lessStr,
                                        actualOtOrLossHours: calculateActualOtOrLoss(otStr, lessStr),
                                    };
                                }
                            }

                            return {
                                ...m,
                                leaves,
                            };
                        });
                        setMonthlyRecords(enrichedMonthly);
                        monthlyLoaded = true;
                    }
            } catch (err) {
                console.warn('Error fetching monthly attendance endpoint:', err);
            }

            // Fallback: If monthly endpoint fails or is not available, deduplicate dailyData so each user has ONLY 1 row
            if (!monthlyLoaded && dailyData.length > 0) {
                const uniqueMap = new Map();
                dailyData.forEach((r: any, i: number) => {
                    const key = (r.eNo || r.email || r.name || '').toLowerCase().trim();
                    if (!uniqueMap.has(key)) {
                        const userDailyLogs = dailyData.filter((log: any) => {
                            const logKey = (log.eNo || log.email || log.name || '').toLowerCase().trim();
                            return logKey === key && log.status !== 'Not Clocked In' && log.clockInTime && log.clockInTime !== '-';
                        });
                        const uniqueDates = new Set(userDailyLogs.map((log: any) => log.date || log.clockInDate));
                        const daysPresent = uniqueDates.size;
                        const daysAbsent = Math.max(0, 22 - daysPresent);
                        const shortLeaves = i % 2;
                        const leaves = getMonthlyLeaveDaysForUser(r.eNo, targetMonth, r.email, r.name);
                        const hrs = calculateHourCount(r.clockInTime, r.clockOutTime);
                        const totalHours = hrs === '-' ? '0 hrs' : hrs;
                        const otHours = '0 hrs';
                        uniqueMap.set(key, {
                            id: r.id,
                            eNo: r.eNo,
                            name: r.name,
                            email: r.email,
                            avatar: r.avatar,
                            month: new Date(targetMonth + '-01').toLocaleString('en-US', { month: 'long', year: 'numeric' }),
                            totalDays: 22,
                            daysPresent,
                            daysAbsent,
                            shortLeaves,
                            leaves,
                            totalHours,
                            otHours,
                        });
                    }
                });
                setMonthlyRecords(Array.from(uniqueMap.values()));
            }
        } catch (error) {
            console.error('Error loading attendance data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleOpenEdit = (record: AttendanceRecord, sessionIndex = 0) => {
        if (!isSuperAdmin && !isAdmin) return;
        setSelectedRecord(record);
        setSelectedSessionIndex(sessionIndex);
        const target = (record.sessions && record.sessions.length > sessionIndex) ? record.sessions[sessionIndex] : record;
        setEditClockInDate(target.clockInDate && target.clockInDate !== '-' ? target.clockInDate : (target.date && target.date !== '-' ? target.date : selectedDailyDate));
        setEditClockIn(target.clockInTime && target.clockInTime !== '-' ? target.clockInTime : '08:30 AM');
        setEditClockOutDate(target.clockOutDate && target.clockOutDate !== '-' ? target.clockOutDate : selectedDailyDate);
        setEditClockOut(target.clockOutTime && target.clockOutTime !== '-' ? target.clockOutTime : '05:30 PM');
        setEditStatus(target.status === 'Clocked Out' ? 'Clocked Out' : 'Clocked In');
        setEditApprovedBySuperAdmin(!!record.approvedBySuperAdmin);
        setEditDialogOpen(true);
    };

    const handleSaveEdit = async () => {
        if ((!isSuperAdmin && !isAdmin) || !selectedRecord) return;
        setSavingEdit(true);
        try {
            const token = localStorage.getItem('staffToken');
            const targetRecord = (selectedRecord.sessions && selectedRecord.sessions.length > selectedSessionIndex)
                ? selectedRecord.sessions[selectedSessionIndex]
                : selectedRecord;
            const response = await fetch(`${API_ENDPOINTS.AUTH}/attendance/${targetRecord.id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    eNo: selectedRecord.eNo,
                    fullName: selectedRecord.name,
                    email: selectedRecord.email,
                    date: editClockInDate,
                    clockInDate: editClockInDate,
                    clockInTime: editClockIn,
                    clockOutDate: editClockOutDate,
                    clockOutTime: editClockOut,
                    status: editStatus,
                    approvedBySuperAdmin: isSuperAdmin ? editApprovedBySuperAdmin : selectedRecord.approvedBySuperAdmin,
                }),
            });

            if (response.ok) {
                setEditDialogOpen(false);
                fetchAttendanceData();
            } else {
                const data = await response.json();
                alert(data.message || 'Failed to update attendance record');
            }
        } finally {
            setSavingEdit(false);
        }
    };

    const handleApproveRecord = async (record: AttendanceRecord) => {
        if (!isSuperAdmin) return;
        setApprovingId(record.id);
        try {
            const token = localStorage.getItem('staffToken');
            const targetDate = record.clockInDate && record.clockInDate !== '-' ? record.clockInDate : record.date;

            const idsToApprove: string[] = [];
            if (record.sessions && record.sessions.length > 0) {
                record.sessions.forEach(s => {
                    if (s.id && !s.id.startsWith('staff_')) idsToApprove.push(s.id);
                });
            } else if (record.id && !record.id.startsWith('staff_')) {
                idsToApprove.push(record.id);
            }

            const res = await fetch(`${API_ENDPOINTS.AUTH}/attendance/approve-day`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    eNo: record.eNo,
                    email: record.email,
                    date: targetDate,
                    ids: idsToApprove,
                    approved: true
                })
            });

            if (res.ok) {
                fetchAttendanceData();
            } else {
                for (const id of idsToApprove) {
                    await fetch(`${API_ENDPOINTS.AUTH}/attendance/${id}`, {
                        method: 'PUT',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${token}`
                        },
                        body: JSON.stringify({ approvedBySuperAdmin: true })
                    });
                }
                fetchAttendanceData();
            }
        } catch (err) {
            console.error('Error approving record:', err);
            alert('Failed to approve attendance record');
        } finally {
            setApprovingId(null);
        }
    };

    const handleRevokeApproval = async (record: AttendanceRecord) => {
        if (!isSuperAdmin) return;
        setApprovingId(record.id);
        try {
            const token = localStorage.getItem('staffToken');
            const targetDate = record.clockInDate && record.clockInDate !== '-' ? record.clockInDate : record.date;

            const idsToApprove: string[] = [];
            if (record.sessions && record.sessions.length > 0) {
                record.sessions.forEach(s => {
                    if (s.id && !s.id.startsWith('staff_')) idsToApprove.push(s.id);
                });
            } else if (record.id && !record.id.startsWith('staff_')) {
                idsToApprove.push(record.id);
            }

            await fetch(`${API_ENDPOINTS.AUTH}/attendance/approve-day`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    eNo: record.eNo,
                    email: record.email,
                    date: targetDate,
                    ids: idsToApprove,
                    approved: false
                })
            });
            fetchAttendanceData();
        } catch (err) {
            console.error('Error revoking approval:', err);
        } finally {
            setApprovingId(null);
        }
    };

    const handleOpenDelete = (record: AttendanceRecord, sessionIndex = 0) => {
        if (!isSuperAdmin) return;
        setRecordToDelete(record);
        setDeleteSessionIndex(sessionIndex);
        setDeleteDialogOpen(true);
    };

    const handleDeleteConfirm = async () => {
        if (!isSuperAdmin || !recordToDelete) return;
        const targetToDelete = (recordToDelete.sessions && recordToDelete.sessions.length > deleteSessionIndex)
            ? recordToDelete.sessions[deleteSessionIndex]
            : recordToDelete;

        if (targetToDelete.id.startsWith('staff_') || targetToDelete.status === 'Not Clocked In') {
            alert('No attendance record exists to delete for this staff member.');
            setDeleteDialogOpen(false);
            return;
        }

        setDeletingRecord(true);
        try {
            const token = localStorage.getItem('staffToken');
            let response = await fetch(`${API_ENDPOINTS.AUTH}/attendance/${targetToDelete.id}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });

            // If DELETE is blocked by host/proxy or returns 404, try POST fallback route
            if (response.status === 404) {
                response = await fetch(`${API_ENDPOINTS.AUTH}/attendance/${targetToDelete.id}/delete`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });
            }

            if (response.ok) {
                setDeleteDialogOpen(false);
                setRecordToDelete(null);
                fetchAttendanceData();
            } else {
                const data = await response.json();
                alert(data.message || 'Failed to delete attendance record');
            }
        } catch (error) {
            console.error('Error deleting attendance record:', error);
            alert('Failed to delete attendance record. Please try again.');
        } finally {
            setDeletingRecord(false);
        }
    };

    // View User Monthly Logs States
    const [viewLogsOpen, setViewLogsOpen] = useState(false);
    const [selectedUserLogs, setSelectedUserLogs] = useState<MonthlyAttendanceRecord | null>(null);
    const [userLogs, setUserLogs] = useState<AttendanceRecord[]>([]);
    const [loadingUserLogs, setLoadingUserLogs] = useState(false);
    const [downloadingUserPDF, setDownloadingUserPDF] = useState(false);

    const handleOpenViewLogs = async (userRow: MonthlyAttendanceRecord) => {
        setSelectedUserLogs(userRow);
        setViewLogsOpen(true);
        setLoadingUserLogs(true);
        try {
            const token = localStorage.getItem('staffToken');
            const response = await fetch(`${API_ENDPOINTS.AUTH}/attendance?month=${selectedMonth}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const allLogs: AttendanceRecord[] = await response.json();
                const filtered = allLogs.filter(r => {
                    const sameUser = (r.eNo && userRow.eNo && r.eNo.toLowerCase() === userRow.eNo.toLowerCase()) ||
                        (r.email && userRow.email && r.email.toLowerCase() === userRow.email.toLowerCase()) ||
                        (r.name && userRow.name && r.name.toLowerCase() === userRow.name.toLowerCase());
                    return sameUser;
                });
                setUserLogs(filtered);
            } else {
                const filtered = records.filter(r => {
                    const sameUser = (r.eNo && userRow.eNo && r.eNo.toLowerCase() === userRow.eNo.toLowerCase()) ||
                        (r.email && userRow.email && r.email.toLowerCase() === userRow.email.toLowerCase()) ||
                        (r.name && userRow.name && r.name.toLowerCase() === userRow.name.toLowerCase());
                    const matchesMonth = !selectedMonth || !r.date || r.date.startsWith(selectedMonth);
                    return sameUser && matchesMonth;
                });
                setUserLogs(filtered);
            }
        } catch (err) {
            console.error('Error fetching user monthly logs:', err);
        } finally {
            setLoadingUserLogs(false);
        }
    };

    const allStaffList = React.useMemo(() => {
        const staffMap = new Map<string, { id: string; eNo: string; name: string; email: string; avatar?: string }>();

        const findStaffInMap = (eNo?: string, email?: string) => {
            const cleanE = (eNo || '').toLowerCase().trim();
            const cleanEm = (email || '').toLowerCase().trim();
            for (const [_, s] of staffMap.entries()) {
                const sE = (s.eNo || '').toLowerCase().trim();
                const sEm = (s.email || '').toLowerCase().trim();
                if ((cleanE && cleanE !== 'n/a' && sE && sE !== 'n/a' && sE === cleanE) ||
                    (cleanEm && sEm && sEm === cleanEm)) {
                    return s;
                }
            }
            return null;
        };

        monthlyRecords.forEach(m => {
            const cleanE = (m.eNo || '').toLowerCase().trim();
            const cleanEm = (m.email || '').toLowerCase().trim();
            const key = cleanE && cleanE !== 'n/a' ? cleanE : (cleanEm || m.name || '').toLowerCase().trim();
            if (key && !findStaffInMap(m.eNo, m.email)) {
                staffMap.set(key, {
                    id: m.id,
                    eNo: m.eNo || 'N/A',
                    name: m.name || 'Staff Member',
                    email: m.email || '',
                    avatar: m.avatar || '',
                });
            }
        });

        records.forEach(r => {
            const cleanE = (r.eNo || '').toLowerCase().trim();
            const cleanEm = (r.email || '').toLowerCase().trim();
            const key = cleanE && cleanE !== 'n/a' ? cleanE : (cleanEm || r.name || '').toLowerCase().trim();
            const existing = findStaffInMap(r.eNo, r.email);
            if (key && !existing) {
                staffMap.set(key, {
                    id: r.id,
                    eNo: r.eNo || 'N/A',
                    name: r.name || 'Staff Member',
                    email: r.email || '',
                    avatar: r.avatar || '',
                });
            } else if (existing && (existing.eNo === 'N/A' || existing.eNo.includes('@')) && cleanE && cleanE !== 'n/a' && !cleanE.includes('@')) {
                existing.eNo = r.eNo;
            }
        });

        const list = Array.from(staffMap.values());
        list.sort((a, b) => compareENo(a.eNo, b.eNo));
        return list;
    }, [monthlyRecords, records]);

    const dailyDisplayRecords = React.useMemo(() => {
        const logsForSelectedDate = records.filter(r => r.date && r.date.startsWith(selectedDailyDate));

        const matchedLogIds = new Set<string>();
        const resultList: AttendanceRecord[] = [];

        allStaffList.forEach(staff => {
            const staffENo = (staff.eNo || '').toLowerCase().trim();
            const staffEmail = (staff.email || '').toLowerCase().trim();
            const staffName = (staff.name || '').toLowerCase().trim();

            const deletedAt = getDeletedUserDate(staff.eNo, staff.email, staff.name);
            if (deletedAt && selectedDailyDate > deletedAt) {
                return;
            }

            const matchedLogs = logsForSelectedDate.filter(r => {
                const rENo = (r.eNo || '').toLowerCase().trim();
                const rEmail = (r.email || '').toLowerCase().trim();
                const rName = (r.name || '').toLowerCase().trim();

                return (staffENo && staffENo !== 'n/a' && rENo === staffENo) ||
                    (staffEmail && rEmail === staffEmail) ||
                    (staffName && rName === staffName);
            });

            if (deletedAt && selectedDailyDate === deletedAt && matchedLogs.length === 0) {
                return;
            }

            const isLeave = checkIfUserIsOnLeave(staff.eNo, selectedDailyDate, staff.email, staff.name);

            if (matchedLogs.length > 0) {
                matchedLogs.forEach(log => matchedLogIds.add(log.id));

                // Sort multiple logs chronologically by clockInTime
                matchedLogs.sort((a, b) => {
                    const timeA = time12To24(a.clockInTime);
                    const timeB = time12To24(b.clockInTime);
                    return timeA.localeCompare(timeB);
                });

                if (matchedLogs.length === 1) {
                    const log = matchedLogs[0];
                    const notClockedIn = !log.clockInTime || log.clockInTime === '-' || log.status === 'Not Clocked In';
                    const userIsLeave = notClockedIn && (isLeave || checkIfUserIsOnLeave(log.eNo, selectedDailyDate, log.email, log.name));
                    resultList.push({
                        ...log,
                        name: log.name || staff.name,
                        eNo: (log.eNo && log.eNo !== 'N/A' && !log.eNo.includes('@')) ? log.eNo : staff.eNo,
                        email: log.email || staff.email,
                        avatar: log.avatar || staff.avatar || '',
                        status: (userIsLeave ? 'Leave' : (notClockedIn ? 'Not Clocked In' : (log.status || 'Clocked In'))) as any,
                        approvedBySuperAdmin: !!log.approvedBySuperAdmin,
                    });
                } else {
                    // Combine multiple sessions into a SINGLE row
                    const enrichedSessions: AttendanceRecord[] = matchedLogs.map(log => {
                        const notClockedIn = !log.clockInTime || log.clockInTime === '-' || log.status === 'Not Clocked In';
                        const userIsLeave = notClockedIn && (isLeave || checkIfUserIsOnLeave(log.eNo, selectedDailyDate, log.email, log.name));
                        return {
                            ...log,
                            name: log.name || staff.name,
                            eNo: (log.eNo && log.eNo !== 'N/A' && !log.eNo.includes('@')) ? log.eNo : staff.eNo,
                            email: log.email || staff.email,
                            avatar: log.avatar || staff.avatar || '',
                            status: (userIsLeave ? 'Leave' : (notClockedIn ? 'Not Clocked In' : (log.status || 'Clocked In'))) as any,
                        };
                    });

                    const hasActive = enrichedSessions.some(s => s.status === 'Clocked In' || s.clockOutTime === 'Active Session' || (!s.clockOutTime && s.clockInTime && s.clockInTime !== '-'));
                    const overallStatus = hasActive ? 'Clocked In' : 'Clocked Out';
                    const firstSession = enrichedSessions[0];
                    const lastSession = enrichedSessions[enrichedSessions.length - 1];

                    const isAnyApproved = matchedLogs.some(l => l.approvedBySuperAdmin);
                    resultList.push({
                        ...firstSession,
                        id: `group_${staff.id || staff.eNo}_${selectedDailyDate}`,
                        clockInDate: firstSession.clockInDate || firstSession.date,
                        clockInTime: firstSession.clockInTime,
                        clockInLocation: firstSession.clockInLocation,
                        clockOutDate: lastSession.clockOutDate || lastSession.date,
                        clockOutTime: lastSession.clockOutTime,
                        clockOutLocation: lastSession.clockOutLocation,
                        status: overallStatus as any,
                        sessions: enrichedSessions,
                        approvedBySuperAdmin: isAnyApproved,
                    });
                }
            } else {
                resultList.push({
                    id: `staff_${staff.id || staff.eNo}_${selectedDailyDate}`,
                    eNo: staff.eNo || 'N/A',
                    name: staff.name || 'Staff Member',
                    email: staff.email || '',
                    role: 'staff',
                    avatar: staff.avatar || '',
                    date: selectedDailyDate,
                    clockInDate: '-',
                    clockOutDate: '-',
                    clockInTime: '-',
                    clockOutTime: '-',
                    clockInLocation: '',
                    clockOutLocation: '',
                    status: (isLeave ? 'Leave' : 'Not Clocked In') as any,
                });
            }
        });

        // Group remaining unmatched logs by staff identifier into single rows if multi-session
        const unmatchedLogs = logsForSelectedDate.filter(log => {
            if (matchedLogIds.has(log.id)) return false;
            const deletedAt = getDeletedUserDate(log.eNo, log.email, log.name);
            if (deletedAt && selectedDailyDate > deletedAt) return false;
            return true;
        });
        const unmatchedMap = new Map<string, AttendanceRecord[]>();
        unmatchedLogs.forEach(log => {
            const key = (log.eNo && log.eNo !== 'N/A' && !log.eNo.includes('@') ? log.eNo : log.email || log.name || log.id).toLowerCase().trim();
            if (!unmatchedMap.has(key)) {
                unmatchedMap.set(key, []);
            }
            unmatchedMap.get(key)!.push(log);
        });

        unmatchedMap.forEach((groupLogs) => {
            groupLogs.sort((a, b) => {
                const timeA = time12To24(a.clockInTime);
                const timeB = time12To24(b.clockInTime);
                return timeA.localeCompare(timeB);
            });

            if (groupLogs.length === 1) {
                const log = groupLogs[0];
                const notClockedIn = !log.clockInTime || log.clockInTime === '-' || log.status === 'Not Clocked In';
                const userIsLeave = notClockedIn && checkIfUserIsOnLeave(log.eNo, selectedDailyDate, log.email, log.name);
                resultList.push({
                    ...log,
                    status: (userIsLeave ? 'Leave' : log.status) as any,
                });
            } else {
                const enrichedSessions: AttendanceRecord[] = groupLogs.map(log => {
                    const notClockedIn = !log.clockInTime || log.clockInTime === '-' || log.status === 'Not Clocked In';
                    const userIsLeave = notClockedIn && checkIfUserIsOnLeave(log.eNo, selectedDailyDate, log.email, log.name);
                    return {
                        ...log,
                        status: (userIsLeave ? 'Leave' : log.status) as any,
                    };
                });
                const hasActive = enrichedSessions.some(s => s.status === 'Clocked In' || s.clockOutTime === 'Active Session' || (!s.clockOutTime && s.clockInTime && s.clockInTime !== '-'));
                const overallStatus = hasActive ? 'Clocked In' : 'Clocked Out';
                const firstSession = enrichedSessions[0];
                const lastSession = enrichedSessions[enrichedSessions.length - 1];

                const isAnyApprovedUnmatched = groupLogs.some(l => l.approvedBySuperAdmin);
                resultList.push({
                    ...firstSession,
                    id: `group_unmatched_${firstSession.id}`,
                    clockInDate: firstSession.clockInDate || firstSession.date,
                    clockInTime: firstSession.clockInTime,
                    clockInLocation: firstSession.clockInLocation,
                    clockOutDate: lastSession.clockOutDate || lastSession.date,
                    clockOutTime: lastSession.clockOutTime,
                    clockOutLocation: lastSession.clockOutLocation,
                    status: overallStatus as any,
                    sessions: enrichedSessions,
                    approvedBySuperAdmin: isAnyApprovedUnmatched,
                });
            }
        });

        // Sort by eNo first, then chronologically by 24h clockInTime
        resultList.sort((a, b) => {
            const cmp = compareENo(a.eNo, b.eNo);
            if (cmp !== 0) return cmp;
            const timeA = time12To24(a.clockInTime);
            const timeB = time12To24(b.clockInTime);
            return timeA.localeCompare(timeB);
        });

        return resultList;
    }, [records, monthlyRecords, selectedDailyDate, allStaffList]);

    const filteredDailyRecords = React.useMemo(() => {
        return dailyDisplayRecords.filter(r => {
            const matchesSearch = r.name.toLowerCase().includes(search.toLowerCase()) ||
                r.email.toLowerCase().includes(search.toLowerCase()) ||
                r.eNo.toLowerCase().includes(search.toLowerCase());
            return matchesSearch;
        });
    }, [dailyDisplayRecords, search]);

    const filteredMonthlyRecords = React.useMemo(() => {
        return monthlyRecords
            .filter(r => {
                const deletedAt = getDeletedUserDate(r.eNo, r.email, r.name);
                if (deletedAt) {
                    const deletedMonth = deletedAt.slice(0, 7);
                    if (selectedMonth > deletedMonth) return false;
                    if (selectedMonth === deletedMonth && (r.daysPresent || 0) === 0) return false;
                }
                if (isSasanka && !isCallCenterEmployee(r.eNo, r.email, r.name)) {
                    return false;
                }
                const matchesSearch = r.name.toLowerCase().includes(search.toLowerCase()) ||
                    r.email.toLowerCase().includes(search.toLowerCase()) ||
                    r.eNo.toLowerCase().includes(search.toLowerCase());
                const matchesUser = selectedUserFilter === 'ALL' || r.id === selectedUserFilter;
                return matchesSearch && matchesUser;
            })
            .sort((a, b) => compareENo(a.eNo, b.eNo));
    }, [monthlyRecords, search, selectedUserFilter, isSasanka, selectedMonth]);

    const dailyUserStatsMap = React.useMemo(() => {
        const stats = new Map<string, { totalMinutes: number; sessionCount: number; hasActiveSession: boolean }>();

        dailyDisplayRecords.forEach(r => {
            if (!r.clockInTime || r.clockInTime === '-' || r.status === 'Not Clocked In' || r.status === 'Leave') {
                return;
            }
            const userKey = (r.eNo && r.eNo !== 'N/A' && !r.eNo.includes('@') ? r.eNo : r.email || r.name || '').toLowerCase().trim();
            const dateKey = (r.clockInDate && r.clockInDate !== '-' ? r.clockInDate : r.date || '').trim();
            if (!userKey || !dateKey) return;
            const mapKey = `${userKey}_${dateKey}`;

            if (r.sessions && r.sessions.length > 0) {
                let totalMins = 0;
                let hasActive = false;
                r.sessions.forEach(s => {
                    const mins = getSessionMinutes(s.clockInTime, s.clockOutTime, s.clockInDate || s.date, s.clockOutDate);
                    totalMins += mins;
                    if (s.clockOutTime === 'Active Session' || (!s.clockOutTime && s.status === 'Clocked In')) {
                        hasActive = true;
                    }
                });
                stats.set(mapKey, {
                    totalMinutes: totalMins,
                    sessionCount: r.sessions.length,
                    hasActiveSession: hasActive,
                });
            } else {
                const mins = getSessionMinutes(r.clockInTime, r.clockOutTime, r.clockInDate || r.date, r.clockOutDate);
                const isActive = r.clockOutTime === 'Active Session' || (!r.clockOutTime && r.status === 'Clocked In');

                const existing = stats.get(mapKey) || { totalMinutes: 0, sessionCount: 0, hasActiveSession: false };
                stats.set(mapKey, {
                    totalMinutes: existing.totalMinutes + mins,
                    sessionCount: existing.sessionCount + 1,
                    hasActiveSession: existing.hasActiveSession || isActive,
                });
            }
        });

        return stats;
    }, [dailyDisplayRecords]);

    // All approval-pending records (>19h and not yet approved by Super Admin) across all dates
    const pendingApprovalData = React.useMemo(() => {
        const grouped = new Map<string, AttendanceRecord[]>();

        records.forEach(r => {
            if (!r.clockInTime || r.clockInTime === '-' || r.status === 'Not Clocked In' || r.status === 'Leave') {
                return;
            }
            const dateKey = (r.clockInDate && r.clockInDate !== '-' ? r.clockInDate : r.date || '').trim();
            if (!dateKey) return;

            const rENo = (r.eNo || '').toLowerCase().trim();
            const rEmail = (r.email || '').toLowerCase().trim();
            const rName = (r.name || '').toLowerCase().trim();

            const matchedStaff = allStaffList.find(s => {
                const sENo = (s.eNo || '').toLowerCase().trim();
                const sEmail = (s.email || '').toLowerCase().trim();
                const sName = (s.name || '').toLowerCase().trim();
                return (sENo && sENo !== 'n/a' && rENo === sENo) ||
                    (sEmail && rEmail === sEmail) ||
                    (sName && rName === sName);
            });

            const resolvedENo = (r.eNo && r.eNo !== 'N/A' && !r.eNo.includes('@')) ? r.eNo : (matchedStaff?.eNo || r.eNo || 'N/A');
            const resolvedEmail = r.email || matchedStaff?.email || '';
            const resolvedName = r.name || matchedStaff?.name || 'Staff Member';
            const resolvedAvatar = r.avatar || matchedStaff?.avatar || '';

            const deletedAt = getDeletedUserDate(resolvedENo, resolvedEmail, resolvedName);
            if (deletedAt && dateKey.slice(0, 10) > deletedAt) return;

            const userKey = (resolvedENo && resolvedENo !== 'N/A' && !resolvedENo.includes('@') ? resolvedENo : resolvedEmail || resolvedName || r.id).toLowerCase().trim();
            const mapKey = `${userKey}_${dateKey}`;

            if (!grouped.has(mapKey)) {
                grouped.set(mapKey, []);
            }
            grouped.get(mapKey)!.push({
                ...r,
                eNo: resolvedENo,
                email: resolvedEmail,
                name: resolvedName,
                avatar: resolvedAvatar,
            });
        });

        const pendingList: AttendanceRecord[] = [];
        const statsMap = new Map<string, { totalMinutes: number; sessionCount: number; hasActiveSession: boolean }>();

        grouped.forEach((groupLogs, mapKey) => {
            groupLogs.sort((a, b) => time12To24(a.clockInTime).localeCompare(time12To24(b.clockInTime)));

            let totalMinutes = 0;
            let hasActiveSession = false;
            groupLogs.forEach(s => {
                totalMinutes += getSessionMinutes(s.clockInTime, s.clockOutTime, s.clockInDate || s.date, s.clockOutDate);
                if (s.clockOutTime === 'Active Session' || (!s.clockOutTime && s.status === 'Clocked In')) {
                    hasActiveSession = true;
                }
            });

            const isAnyApproved = groupLogs.some(l => !!l.approvedBySuperAdmin);
            if (totalMinutes > 1140 && !isAnyApproved) {
                statsMap.set(mapKey, {
                    totalMinutes,
                    sessionCount: groupLogs.length,
                    hasActiveSession,
                });

                if (groupLogs.length === 1) {
                    const log = groupLogs[0];
                    pendingList.push({
                        ...log,
                        approvedBySuperAdmin: false,
                    });
                } else {
                    const firstSession = groupLogs[0];
                    const lastSession = groupLogs[groupLogs.length - 1];
                    const overallStatus = hasActiveSession ? 'Clocked In' : 'Clocked Out';
                    pendingList.push({
                        ...firstSession,
                        id: `pending_group_${mapKey}`,
                        clockInDate: firstSession.clockInDate || firstSession.date,
                        clockInTime: firstSession.clockInTime,
                        clockInLocation: firstSession.clockInLocation,
                        clockOutDate: lastSession.clockOutDate || lastSession.date,
                        clockOutTime: lastSession.clockOutTime,
                        clockOutLocation: lastSession.clockOutLocation,
                        status: overallStatus as any,
                        sessions: groupLogs,
                        approvedBySuperAdmin: false,
                    });
                }
            }
        });

        pendingList.sort((a, b) => {
            const dateA = a.clockInDate && a.clockInDate !== '-' ? a.clockInDate : a.date || '';
            const dateB = b.clockInDate && b.clockInDate !== '-' ? b.clockInDate : b.date || '';
            if (dateA !== dateB) return dateB.localeCompare(dateA);
            return compareENo(a.eNo, b.eNo);
        });

        const q = pendingSearch.toLowerCase().trim();
        const filtered = pendingList.filter(r => {
            const rowDate = (r.clockInDate && r.clockInDate !== '-' ? r.clockInDate : r.date || '').slice(0, 10);
            if (pendingStartDate && (!rowDate || rowDate < pendingStartDate)) return false;
            if (pendingEndDate && (!rowDate || rowDate > pendingEndDate)) return false;
            if (q) {
                const matchesSearch = r.name.toLowerCase().includes(q) ||
                    r.email.toLowerCase().includes(q) ||
                    r.eNo.toLowerCase().includes(q) ||
                    (r.clockInDate || r.date || '').toLowerCase().includes(q);
                if (!matchesSearch) return false;
            }
            return true;
        });

        return {
            records: filtered,
            totalCount: pendingList.length,
            statsMap,
        };
    }, [records, allStaffList, pendingSearch, pendingStartDate, pendingEndDate]);

    const userLogsStatsMap = React.useMemo(() => {
        const stats = new Map<string, { totalMinutes: number; sessionCount: number; hasActiveSession: boolean }>();

        userLogs.forEach(r => {
            if (!r.clockInTime || r.clockInTime === '-' || r.status === 'Not Clocked In' || r.status === 'Leave') {
                return;
            }
            const userKey = (r.eNo && r.eNo !== 'N/A' && !r.eNo.includes('@') ? r.eNo : r.email || r.name || '').toLowerCase().trim();
            const dateKey = (r.clockInDate && r.clockInDate !== '-' ? r.clockInDate : r.date || '').trim();
            if (!userKey || !dateKey) return;
            const mapKey = `${userKey}_${dateKey}`;

            const mins = getSessionMinutes(r.clockInTime, r.clockOutTime, r.clockInDate || r.date, r.clockOutDate);
            const isActive = r.clockOutTime === 'Active Session' || (!r.clockOutTime && r.status === 'Clocked In');

            const existing = stats.get(mapKey) || { totalMinutes: 0, sessionCount: 0, hasActiveSession: false };
            stats.set(mapKey, {
                totalMinutes: existing.totalMinutes + mins,
                sessionCount: existing.sessionCount + 1,
                hasActiveSession: existing.hasActiveSession || isActive,
            });
        });

        return stats;
    }, [userLogs]);

    const modalSummary = React.useMemo(() => {
        const baseDaysPresent = typeof selectedUserLogs?.daysPresent === 'number'
            ? selectedUserLogs.daysPresent
            : (userLogs.length > 0 ? new Set(userLogs.filter(l => l.status !== 'Not Clocked In' && l.clockInTime && l.clockInTime !== '-').map(l => l.clockInDate || l.date)).size : 0);

        const baseLeaves = typeof selectedUserLogs?.leaves === 'number' && selectedUserLogs.leaves > 0
            ? selectedUserLogs.leaves
            : getMonthlyLeaveDaysForUser(selectedUserLogs?.eNo, selectedMonth, selectedUserLogs?.email, selectedUserLogs?.name);
        const totalRecordsCount = userLogs.length;

        const formatHrsStr = (val: string | number | undefined, fallback = '0 hrs') => {
            if (val === undefined || val === null || val === '' || val === '-') return fallback;
            const str = String(val).trim();
            if (str.includes('h') || str.includes('m') || str.includes('hrs')) return str;
            return `${str} hrs`;
        };

        let workedHours = formatHrsStr(selectedUserLogs?.totalHours);
        let extraHours = formatHrsStr(selectedUserLogs?.otHours);
        let lessHours = formatHrsStr(selectedUserLogs?.lessHours);
        let actualOtOrLoss = selectedUserLogs?.actualOtOrLossHours
            ? String(selectedUserLogs.actualOtOrLossHours)
            : calculateActualOtOrLoss(selectedUserLogs?.otHours, selectedUserLogs?.lessHours);

        const [yStr, mStr] = selectedMonth.split('-');
        const yNum = parseInt(yStr, 10);
        const mNum = parseInt(mStr, 10);
        const daysInSelectedMonth = (!isNaN(yNum) && !isNaN(mNum)) ? new Date(yNum, mNum, 0).getDate() : 30;
        const requiredWorkingDays = Math.max(0, daysInSelectedMonth - baseLeaves);
        let extraWorkedDates = new Set<string>();

        if (userLogs.length > 0) {
            const calc = computeMonthlyExtraDayRule(userLogs, requiredWorkingDays);
            extraWorkedDates = calc.extraWorkedDates;

            if (calc.totalWorkedMins > 0 || calc.totalOtMins > 0 || calc.totalLessMins > 0) {
                workedHours = formatMinutesToHoursAndMins(calc.totalWorkedMins);
                extraHours = formatMinutesToHoursAndMins(calc.totalOtMins);
                lessHours = formatMinutesToHoursAndMins(calc.totalLessMins);
                actualOtOrLoss = calculateActualOtOrLoss(extraHours, lessHours);
            }
        }

        return {
            daysPresent: baseDaysPresent,
            leaves: baseLeaves,
            totalRecords: totalRecordsCount,
            workedHours,
            extraHours,
            lessHours,
            actualOtOrLoss,
            extraWorkedDates,
        };
    }, [userLogs, selectedUserLogs, userLogsStatsMap, selectedMonth]);

    const clockedInCount = dailyDisplayRecords.filter(r => r.status === 'Clocked In').length;
    const clockedOutCount = dailyDisplayRecords.filter(r => r.status === 'Clocked Out').length;
    const onLeaveCount = dailyDisplayRecords.filter(r => r.status === 'Leave').length;
    const notClockedInCount = dailyDisplayRecords.filter(r => r.status === 'Not Clocked In').length;

    const downloadCSV = (filename: string, csvContent: string) => {
        const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        if (link.download !== undefined) {
            const url = URL.createObjectURL(blob);
            link.setAttribute('href', url);
            link.setAttribute('download', filename);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
        }
    };

    const handleDownloadDailyCSV = () => {
        const headers = [
            'E NO',
            'Staff Member',
            'Clock In Date',
            'Clock In',
            'Clock Out Date',
            'Clock Out',
            'Location In',
            'Location Out',
            'Hour Count (HH:MM)',
            'Extra Hours (HH:MM)',
            'Less Hours (HH:MM)',
            'Status',
            'Notes / Session Details'
        ];

        let totalWorkedMins = 0;
        let totalExtraMins = 0;
        let totalLessMins = 0;

        const rows = filteredDailyRecords.map(r => {
            const rowHours = getDailyRowHours(r, dailyUserStatsMap);
            let inDate = r.clockInDate || r.date || '';
            let inTime = r.clockInTime || '';
            let outDate = r.clockOutDate || '';
            let outTime = r.clockOutTime || '';
            let inLoc = r.clockInLocation ? r.clockInLocation.replace(/"/g, '""') : '';
            let outLoc = r.clockOutLocation ? r.clockOutLocation.replace(/"/g, '""') : '';
            let notes = '';

            if (r.sessions && r.sessions.length > 1) {
                inDate = r.sessions.map((s, idx) => `Session ${idx + 1}: ${s.clockInDate || s.date || '-'}`).join(' | ');
                inTime = r.sessions.map((s, idx) => `Session ${idx + 1}: ${s.clockInTime || '-'}`).join(' | ');
                outDate = r.sessions.map((s, idx) => `Session ${idx + 1}: ${s.clockOutDate || (s.status === 'Clocked Out' ? (s.date || '-') : '-')}`).join(' | ');
                outTime = r.sessions.map((s, idx) => `Session ${idx + 1}: ${s.clockOutTime || '-'}`).join(' | ');
                inLoc = r.sessions.map((s, idx) => `Session ${idx + 1}: ${s.clockInLocation ? s.clockInLocation.replace(/"/g, '""') : '-'}`).join(' | ');
                outLoc = r.sessions.map((s, idx) => `Session ${idx + 1}: ${s.clockOutLocation ? s.clockOutLocation.replace(/"/g, '""') : '-'}`).join(' | ');
                const sessionBreakdowns = r.sessions.map((s, idx) => `S${idx + 1}: ${calculateHourCount(s.clockInTime, s.clockOutTime, s.clockInDate || s.date, s.clockOutDate)}`).join(' | ');
                notes = `Multi-Session (${sessionBreakdowns})`;
            } else if (rowHours.isMultiSession) {
                notes = `Session: ${rowHours.sessionHrs}`;
            }

            if (rowHours.needsApproval) {
                notes = notes ? `${notes} | Pending Super Admin Approval` : 'Pending Super Admin Approval (Invalid)';
            }

            const rawWorkedMins = rowHours.needsApproval ? 0 : (typeof rowHours.totalDayMins === 'number' ? rowHours.totalDayMins : parseHoursToMinutes(rowHours.dayTotalHrs));
            const rawExtraMins = rowHours.needsApproval ? 0 : parseHoursToMinutes(rowHours.otHours);
            const rawLessMins = rowHours.needsApproval ? 0 : parseHoursToMinutes(rowHours.lessHours);

            totalWorkedMins += rawWorkedMins;
            totalExtraMins += rawExtraMins;
            totalLessMins += rawLessMins;

            return [
                `"${r.eNo || ''}"`,
                `"${(r.name || '').replace(/"/g, '""')}"`,
                `"${inDate}"`,
                `"${inTime}"`,
                `"${outDate}"`,
                `"${outTime}"`,
                `"${inLoc}"`,
                `"${outLoc}"`,
                `"${formatMinutesToHHMM(rawWorkedMins)}"`,
                `"${formatMinutesToHHMM(rawExtraMins)}"`,
                `"${formatMinutesToHHMM(rawLessMins)}"`,
                `"${r.status || ''}"`,
                `"${notes.replace(/"/g, '""')}"`
            ].join(',');
        });

        const summaryRow = [
            `"Total / Summary"`,
            `"${filteredDailyRecords.length} Records"`,
            `"${selectedDailyDate || ''}"`,
            '""',
            '""',
            '""',
            '""',
            '""',
            `"${formatMinutesToHHMM(totalWorkedMins)}"`,
            `"${formatMinutesToHHMM(totalExtraMins)}"`,
            `"${formatMinutesToHHMM(totalLessMins)}"`,
            '""',
            '""'
        ].join(',');

        const csvContent = [headers.join(','), ...rows, summaryRow].join('\n');
        downloadCSV(`Daily_Staff_Attendance_${selectedDailyDate || 'sheet'}.csv`, csvContent);
    };

    const handleSetPresetRange = (type: 'thisMonth' | 'prevMonth' | 'last30' | 'last7') => {
        const now = new Date();
        const pad = (n: number) => String(n).padStart(2, '0');
        const formatYMD = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

        if (type === 'thisMonth') {
            const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
            const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
            setRangeStartDate(formatYMD(firstDay));
            setRangeEndDate(formatYMD(lastDay));
        } else if (type === 'prevMonth') {
            const firstDay = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            const lastDay = new Date(now.getFullYear(), now.getMonth(), 0);
            setRangeStartDate(formatYMD(firstDay));
            setRangeEndDate(formatYMD(lastDay));
        } else if (type === 'last30') {
            const past = new Date(now);
            past.setDate(past.getDate() - 29);
            setRangeStartDate(formatYMD(past));
            setRangeEndDate(formatYMD(now));
        } else if (type === 'last7') {
            const past = new Date(now);
            past.setDate(past.getDate() - 6);
            setRangeStartDate(formatYMD(past));
            setRangeEndDate(formatYMD(now));
        }
    };

    const handleDownloadDateRangeCSV = async (format: 'detailed' | 'matrix' = rangeFormat) => {
        if (!rangeStartDate || !rangeEndDate) {
            setRangeErrorMessage('Please select both a start date and an end date.');
            return;
        }

        if (rangeStartDate > rangeEndDate) {
            setRangeErrorMessage('Start date cannot be after end date.');
            return;
        }

        setRangeErrorMessage('');
        setDownloadingRange(true);

        try {
            // 1. Fetch latest attendance records
            const token = localStorage.getItem('staffToken');
            let allRangeRecords = records;
            try {
                const res = await fetch(`${API_ENDPOINTS.AUTH}/attendance?all=true`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (res.ok) {
                    const fetchedData = await res.json();
                    if (Array.isArray(fetchedData) && fetchedData.length > 0) {
                        allRangeRecords = fetchedData;
                    }
                }
            } catch (err) {
                console.warn('Using records in memory for date range export:', err);
            }

            // 2. Generate list of dates in the range
            const dateList: string[] = [];
            const [sY, sM, sD] = rangeStartDate.split('-').map(Number);
            const [eY, eM, eD] = rangeEndDate.split('-').map(Number);
            const curDate = new Date(sY, sM - 1, sD);
            const stopDate = new Date(eY, eM - 1, eD);

            let safetyLimit = 0;
            while (curDate <= stopDate && safetyLimit < 370) {
                const y = curDate.getFullYear();
                const m = String(curDate.getMonth() + 1).padStart(2, '0');
                const d = String(curDate.getDate()).padStart(2, '0');
                dateList.push(`${y}-${m}-${d}`);
                curDate.setDate(curDate.getDate() + 1);
                safetyLimit++;
            }

            if (dateList.length === 0) {
                setRangeErrorMessage('Invalid date range specified.');
                setDownloadingRange(false);
                return;
            }

            // 3. Precalculate rangeStatsMap for accurate session & OT calculations
            const rangeStatsMap = new Map<string, { totalMinutes: number; sessionCount: number; hasActiveSession: boolean }>();
            allRangeRecords.forEach(r => {
                if (!r.clockInTime || r.clockInTime === '-' || r.status === 'Not Clocked In' || r.status === 'Leave') {
                    return;
                }
                const userKey = (r.eNo && r.eNo !== 'N/A' && !r.eNo.includes('@') ? r.eNo : r.email || r.name || '').toLowerCase().trim();
                const dateKey = (r.clockInDate && r.clockInDate !== '-' ? r.clockInDate : r.date || '').trim();
                if (!userKey || !dateKey) return;
                const mapKey = `${userKey}_${dateKey}`;

                const mins = getSessionMinutes(r.clockInTime, r.clockOutTime, r.clockInDate || r.date, r.clockOutDate);
                const isActive = r.clockOutTime === 'Active Session' || (!r.clockOutTime && r.status === 'Clocked In');

                const existing = rangeStatsMap.get(mapKey) || { totalMinutes: 0, sessionCount: 0, hasActiveSession: false };
                rangeStatsMap.set(mapKey, {
                    totalMinutes: existing.totalMinutes + mins,
                    sessionCount: existing.sessionCount + 1,
                    hasActiveSession: existing.hasActiveSession || isActive,
                });
            });

            // 4. Target staff members filter
            const targetStaffList = rangeSelectedStaff === 'ALL'
                ? allStaffList
                : allStaffList.filter(s => {
                    const matchKey = (s.eNo && s.eNo !== 'N/A' ? s.eNo : s.email || s.id);
                    return matchKey === rangeSelectedStaff || s.eNo === rangeSelectedStaff || s.email === rangeSelectedStaff || s.id === rangeSelectedStaff;
                });

            const staffToIterate = targetStaffList.length > 0 ? targetStaffList : allStaffList;
            const escapeCsv = (str: any) => `"${String(str ?? '').replace(/"/g, '""')}"`;

            if (format === 'detailed') {
                // FORMAT 1: Detailed Daily Sheet (One row per staff per date)
                const headers = [
                    'E NO',
                    'Staff Member',
                    'Email',
                    'Attendance Date',
                    'Day of Week',
                    'Clock In Date',
                    'Clock In Time',
                    'Clock Out Date',
                    'Clock Out Time',
                    'Location In',
                    'Location Out',
                    'Total Hours Worked (HH:MM)',
                    'Extra Hours (OT) (HH:MM)',
                    'Less Hours (HH:MM)',
                    'Status',
                    'SuperAdmin Approval',
                    'Session Details'
                ];

                const rows: string[] = [];

                staffToIterate.forEach(staff => {
                    const staffENo = (staff.eNo || '').toLowerCase().trim();
                    const staffEmail = (staff.email || '').toLowerCase().trim();
                    const staffName = (staff.name || '').toLowerCase().trim();

                    dateList.forEach(dateStr => {
                        const logsForDate = allRangeRecords.filter(r => r.date && r.date.startsWith(dateStr));
                        const matchedLogs = logsForDate.filter(r => {
                            const rENo = (r.eNo || '').toLowerCase().trim();
                            const rEmail = (r.email || '').toLowerCase().trim();
                            const rName = (r.name || '').toLowerCase().trim();

                            return (staffENo && staffENo !== 'n/a' && rENo === staffENo) ||
                                (staffEmail && rEmail === staffEmail) ||
                                (staffName && rName === staffName);
                        });

                        const isLeave = checkIfUserIsOnLeave(staff.eNo, dateStr, staff.email, staff.name);
                        const dayOfWeek = new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long' });

                        let status = 'Not Clocked In';
                        let clockInDate = '-';
                        let clockInTime = '-';
                        let clockOutDate = '-';
                        let clockOutTime = '-';
                        let clockInLoc = '-';
                        let clockOutLoc = '-';
                        let totalHoursWorked = '-';
                        let extraHours = '0 hrs';
                        let lessHours = '-';
                        let approvalStatus = 'Standard';
                        let sessionDetails = '';

                        if (matchedLogs.length === 0) {
                            if (isLeave) {
                                status = 'Leave';
                                lessHours = '-';
                            } else {
                                status = 'Not Clocked In';
                                lessHours = '9h';
                            }
                        } else {
                            matchedLogs.sort((a, b) => {
                                const timeA = time12To24(a.clockInTime);
                                const timeB = time12To24(b.clockInTime);
                                return timeA.localeCompare(timeB);
                            });

                            const notClockedInAll = matchedLogs.every(l => !l.clockInTime || l.clockInTime === '-' || l.status === 'Not Clocked In');
                            const userIsLeave = notClockedInAll && (isLeave || matchedLogs.some(l => checkIfUserIsOnLeave(l.eNo, dateStr, l.email, l.name)));

                            if (userIsLeave) {
                                status = 'Leave';
                                lessHours = '-';
                            } else if (notClockedInAll) {
                                status = 'Not Clocked In';
                                lessHours = '9h';
                            } else if (matchedLogs.length === 1) {
                                const log = matchedLogs[0];
                                const rowHours = getDailyRowHours(log, rangeStatsMap);
                                clockInDate = log.clockInDate || log.date || '-';
                                clockInTime = log.clockInTime || '-';
                                clockOutDate = log.clockOutDate || (log.status === 'Clocked Out' ? (log.date || '-') : '-');
                                clockOutTime = log.clockOutTime || '-';
                                clockInLoc = log.clockInLocation || '-';
                                clockOutLoc = log.clockOutLocation || '-';
                                status = log.status || 'Clocked Out';

                                totalHoursWorked = rowHours.dayTotalHrs;
                                extraHours = rowHours.needsApproval ? '0 hrs' : rowHours.otHours;
                                lessHours = rowHours.needsApproval ? '-' : rowHours.lessHours;
                                approvalStatus = log.approvedBySuperAdmin ? 'Approved' : (rowHours.needsApproval ? 'Pending Super Admin Approval' : 'Standard');
                            } else {
                                // Multi session day
                                const enrichedSessions = matchedLogs;
                                const hasActive = enrichedSessions.some(s => s.status === 'Clocked In' || s.clockOutTime === 'Active Session' || (!s.clockOutTime && s.clockInTime && s.clockInTime !== '-'));
                                status = hasActive ? 'Clocked In' : 'Clocked Out';
                                const firstSession = enrichedSessions[0];
                                const lastSession = enrichedSessions[enrichedSessions.length - 1];
                                clockInDate = firstSession.clockInDate || firstSession.date || '-';
                                clockInTime = firstSession.clockInTime || '-';
                                clockOutDate = lastSession.clockOutDate || lastSession.date || '-';
                                clockOutTime = lastSession.clockOutTime || '-';
                                clockInLoc = enrichedSessions.map((s, idx) => `S${idx + 1}: ${s.clockInLocation || '-'}`).join(' | ');
                                clockOutLoc = enrichedSessions.map((s, idx) => `S${idx + 1}: ${s.clockOutLocation || '-'}`).join(' | ');

                                const isAnyApproved = matchedLogs.some(l => l.approvedBySuperAdmin);
                                const dummyMulti: AttendanceRecord = {
                                    ...firstSession,
                                    sessions: enrichedSessions,
                                    approvedBySuperAdmin: isAnyApproved,
                                };
                                const rowHours = getDailyRowHours(dummyMulti, rangeStatsMap);
                                const sessionBreakdowns = enrichedSessions.map((s, idx) => `S${idx + 1}: ${calculateHourCount(s.clockInTime, s.clockOutTime, s.clockInDate || s.date, s.clockOutDate)}`).join(' | ');
                                totalHoursWorked = rowHours.dayTotalHrs;
                                sessionDetails = `Multi-Session (${sessionBreakdowns})`;
                                extraHours = rowHours.needsApproval ? '0 hrs' : rowHours.otHours;
                                lessHours = rowHours.needsApproval ? '-' : rowHours.lessHours;
                                approvalStatus = isAnyApproved ? 'Approved' : (rowHours.needsApproval ? 'Pending Super Admin Approval' : 'Standard');
                            }
                        }

                        const rawWorkedMins = approvalStatus === 'Pending Super Admin Approval' ? 0 : parseHoursToMinutes(totalHoursWorked);
                        const rawExtraMins = approvalStatus === 'Pending Super Admin Approval' ? 0 : parseHoursToMinutes(extraHours);
                        const rawLessMins = approvalStatus === 'Pending Super Admin Approval' ? 0 : parseHoursToMinutes(lessHours);

                        rows.push([
                            escapeCsv(staff.eNo || 'N/A'),
                            escapeCsv(staff.name || 'Staff Member'),
                            escapeCsv(staff.email || ''),
                            escapeCsv(dateStr),
                            escapeCsv(dayOfWeek),
                            escapeCsv(clockInDate),
                            escapeCsv(clockInTime),
                            escapeCsv(clockOutDate),
                            escapeCsv(clockOutTime),
                            escapeCsv(clockInLoc),
                            escapeCsv(clockOutLoc),
                            escapeCsv(formatMinutesToHHMM(rawWorkedMins)),
                            escapeCsv(formatMinutesToHHMM(rawExtraMins)),
                            escapeCsv(formatMinutesToHHMM(rawLessMins)),
                            escapeCsv(status),
                            escapeCsv(approvalStatus),
                            escapeCsv(sessionDetails)
                        ].join(','));
                    });
                });

                const csvContent = [headers.join(','), ...rows].join('\n');
                const staffSuffix = rangeSelectedStaff !== 'ALL' ? `_${rangeSelectedStaff.replace(/[^a-zA-Z0-9]/g, '_')}` : '';
                downloadCSV(`Detailed_Daily_Staff_Attendance_${rangeStartDate}_to_${rangeEndDate}${staffSuffix}.csv`, csvContent);
            } else {
                // FORMAT 2: Attendance Matrix Register (1 row per staff, dates as columns)
                const dateHeaders = dateList.map(d => {
                    const dObj = new Date(d + 'T00:00:00');
                    const shortDay = dObj.toLocaleDateString('en-US', { weekday: 'short' });
                    return `${d} (${shortDay})`;
                });

                const headers = [
                    'E NO',
                    'Staff Member',
                    'Email',
                    'Days Present',
                    'Days Leave',
                    'Days Absent',
                    'Total Hours Worked (HH:MM)',
                    'Total OT Hours (HH:MM)',
                    ...dateHeaders
                ];

                const rows: string[] = [];

                staffToIterate.forEach(staff => {
                    const staffENo = (staff.eNo || '').toLowerCase().trim();
                    const staffEmail = (staff.email || '').toLowerCase().trim();
                    const staffName = (staff.name || '').toLowerCase().trim();

                    let daysPresent = 0;
                    let daysLeave = 0;
                    let daysAbsent = 0;
                    let totalWorkedMinutes = 0;
                    let totalOtMinutes = 0;
                    const dailyCells: string[] = [];

                    dateList.forEach(dateStr => {
                        const logsForDate = allRangeRecords.filter(r => r.date && r.date.startsWith(dateStr));
                        const matchedLogs = logsForDate.filter(r => {
                            const rENo = (r.eNo || '').toLowerCase().trim();
                            const rEmail = (r.email || '').toLowerCase().trim();
                            const rName = (r.name || '').toLowerCase().trim();

                            return (staffENo && staffENo !== 'n/a' && rENo === staffENo) ||
                                (staffEmail && rEmail === staffEmail) ||
                                (staffName && rName === staffName);
                        });

                        const isLeave = checkIfUserIsOnLeave(staff.eNo, dateStr, staff.email, staff.name);

                        if (matchedLogs.length === 0) {
                            if (isLeave) {
                                daysLeave++;
                                dailyCells.push('Leave');
                            } else {
                                daysAbsent++;
                                dailyCells.push('Not Clocked In');
                            }
                        } else {
                            const notClockedInAll = matchedLogs.every(l => !l.clockInTime || l.clockInTime === '-' || l.status === 'Not Clocked In');
                            const userIsLeave = notClockedInAll && (isLeave || matchedLogs.some(l => checkIfUserIsOnLeave(l.eNo, dateStr, l.email, l.name)));

                            if (userIsLeave) {
                                daysLeave++;
                                dailyCells.push('Leave');
                            } else if (notClockedInAll) {
                                daysAbsent++;
                                dailyCells.push('Not Clocked In');
                            } else {
                                daysPresent++;
                                let dayMins = 0;
                                matchedLogs.forEach(l => {
                                    dayMins += getSessionMinutes(l.clockInTime, l.clockOutTime, l.clockInDate || l.date, l.clockOutDate);
                                });
                                totalWorkedMinutes += dayMins;
                                if (dayMins > 540) {
                                    totalOtMinutes += (dayMins - 540);
                                }
                                const hrsFormatted = formatMinutesToHoursAndMins(dayMins);
                                const hasActive = matchedLogs.some(l => l.clockOutTime === 'Active Session' || (!l.clockOutTime && l.status === 'Clocked In'));
                                const statusLabel = hasActive ? 'Clocked In' : 'Clocked Out';
                                dailyCells.push(`${statusLabel} (${hrsFormatted})`);
                            }
                        }
                    });

                    rows.push([
                        escapeCsv(staff.eNo || 'N/A'),
                        escapeCsv(staff.name || 'Staff Member'),
                        escapeCsv(staff.email || ''),
                        escapeCsv(daysPresent),
                        escapeCsv(daysLeave),
                        escapeCsv(daysAbsent),
                        escapeCsv(formatMinutesToHHMM(totalWorkedMinutes)),
                        escapeCsv(formatMinutesToHHMM(totalOtMinutes)),
                        ...dailyCells.map(escapeCsv)
                    ].join(','));
                });

                const csvContent = [headers.join(','), ...rows].join('\n');
                const staffSuffix = rangeSelectedStaff !== 'ALL' ? `_${rangeSelectedStaff.replace(/[^a-zA-Z0-9]/g, '_')}` : '';
                downloadCSV(`Matrix_Daily_Staff_Attendance_${rangeStartDate}_to_${rangeEndDate}${staffSuffix}.csv`, csvContent);
            }

            setDownloadRangeDialogOpen(false);
        } catch (error: any) {
            console.error('Error generating date range CSV:', error);
            setRangeErrorMessage(error?.message || 'Failed to generate attendance sheet. Please try again.');
        } finally {
            setDownloadingRange(false);
        }
    };

    const handleDownloadMonthlyCSV = () => {
        const headers = [
            'E NO',
            'Staff Member',
            'Month',
            'Days Present',
            'Leave Days',
            'Total Hours (HH:MM)',
            'Total Hours (Decimal)',
            'Worked Hours (HH:MM)',
            'Extra Hours (HH:MM)',
            'Less Hours (HH:MM)',
            'Actual OT or Loss Hours (HH:MM)'
        ];

        let totalDaysPresentSum = 0;
        let totalLeaveDaysSum = 0;
        let totalTargetMinutesSum = 0;
        let totalWorkedMinutesSum = 0;
        let totalExtraMinutesSum = 0;
        let totalLessMinutesSum = 0;
        let totalNetMinutesSum = 0;

        const rows = filteredMonthlyRecords.map(r => {
            const daysPresent = typeof r.daysPresent === 'number' ? r.daysPresent : 0;
            const leaves = typeof r.leaves === 'number' ? r.leaves : 0;
            const totalTargetDays = typeof r.totalDays === 'number' ? r.totalDays : 22;
            const targetHoursMins = totalTargetDays * 9 * 60;
            const workedMins = parseHoursToMinutes(r.totalHours);
            const extraMins = parseHoursToMinutes(r.otHours);
            const lessMins = parseHoursToMinutes(r.lessHours);
            const netMins = extraMins - lessMins;

            totalDaysPresentSum += daysPresent;
            totalLeaveDaysSum += leaves;
            totalTargetMinutesSum += targetHoursMins;
            totalWorkedMinutesSum += workedMins;
            totalExtraMinutesSum += extraMins;
            totalLessMinutesSum += lessMins;
            totalNetMinutesSum += netMins;

            return [
                `"${r.eNo || ''}"`,
                `"${(r.name || '').replace(/"/g, '""')}"`,
                `"${r.month || ''}"`,
                `"${daysPresent}"`,
                `"${leaves}"`,
                `"${formatMinutesToHHMM(targetHoursMins)}"`,
                `"${formatMinutesToDecimalHours(targetHoursMins)}"`,
                `"${formatMinutesToHHMM(workedMins)}"`,
                `"${formatMinutesToHHMM(extraMins)}"`,
                `"${formatMinutesToHHMM(lessMins)}"`,
                `"${formatMinutesToHHMM(netMins)}"`
            ].join(',');
        });

        const summaryRow = [
            `"Total / Summary"`,
            `"${filteredMonthlyRecords.length} Staff Members"`,
            `"${selectedMonth || ''}"`,
            `"${totalDaysPresentSum}"`,
            `"${totalLeaveDaysSum}"`,
            `"${formatMinutesToHHMM(totalTargetMinutesSum)}"`,
            `"${formatMinutesToDecimalHours(totalTargetMinutesSum)}"`,
            `"${formatMinutesToHHMM(totalWorkedMinutesSum)}"`,
            `"${formatMinutesToHHMM(totalExtraMinutesSum)}"`,
            `"${formatMinutesToHHMM(totalLessMinutesSum)}"`,
            `"${formatMinutesToHHMM(totalNetMinutesSum)}"`
        ].join(',');

        const csvContent = [headers.join(','), ...rows, summaryRow].join('\n');
        const filenamePrefix = isSasanka ? 'Call_Center_Monthly_Attendance' : 'Monthly_Staff_Attendance';
        downloadCSV(`${filenamePrefix}_${selectedMonth || 'summary'}.csv`, csvContent);
    };

    const handleDownloadUserAttendanceSheet = () => {
        if (!selectedUserLogs) return;

        const userName = selectedUserLogs.name || 'Staff';
        const userENo = selectedUserLogs.eNo || 'N/A';
        const monthLabel = selectedUserLogs.month || selectedMonth || '';

        const metaLine1 = `"Monthly Attendance Sheet: ${userName} (${userENo}) - ${monthLabel}"`;
        const metaLine2 = `"Days Present: ${modalSummary.daysPresent} days","Leave Days: ${modalSummary.leaves} days","Total Worked: ${modalSummary.workedHours}","Extra Hours: ${modalSummary.extraHours}","Less Hours: ${modalSummary.lessHours}","Net OT/Loss: ${modalSummary.actualOtOrLoss}"`;
        const emptyLine = '""';

        const headers = [
            'Clock In Date',
            'Clock In',
            'Clock Out Date',
            'Clock Out',
            'Location',
            'Hour Count (HH:MM)',
            'Extra Hours (HH:MM)',
            'Less Hours (HH:MM)',
            'Status',
            'Notes'
        ];

        // 1. Group records by unique date to ensure exactly 1 row per date
        const dateMap = new Map<string, AttendanceRecord[]>();
        userLogs.forEach(log => {
            const dateKey = (log.clockInDate && log.clockInDate !== '-' ? log.clockInDate : log.date || '').trim();
            if (!dateKey) return;
            const list = dateMap.get(dateKey) || [];
            list.push(log);
            dateMap.set(dateKey, list);
        });

        // 2. Sort dates in descending order (latest date first, matching table view)
        const dateKeys = Array.from(dateMap.keys()).sort((a, b) => b.localeCompare(a));

        let totalWorkedMins = 0;
        let totalExtraMins = 0;
        let totalLessMins = 0;

        const rows = dateKeys.map(dateKey => {
            const sessions = dateMap.get(dateKey) || [];

            // Sort sessions chronologically (earliest clock-in first)
            sessions.sort((a, b) => {
                const timeA = time12To24(a.clockInTime);
                const timeB = time12To24(b.clockInTime);
                return timeA.localeCompare(timeB);
            });

            const firstSession = sessions[0];
            const lastSession = sessions[sessions.length - 1];

            const inDate = firstSession.clockInDate || firstSession.date || dateKey;
            const inTime = firstSession.clockInTime || '-';
            const outDate = lastSession.clockOutDate || (lastSession.status === 'Clocked Out' ? (lastSession.date || dateKey) : '-');
            const outTime = lastSession.clockOutTime || '-';

            // Collect unique locations across sessions
            const uniqueLocations = Array.from(new Set(
                sessions
                    .map(s => s.clockInLocation || s.clockOutLocation || '')
                    .filter(loc => loc && loc !== '-')
            ));
            const loc = (uniqueLocations.length > 0 ? uniqueLocations.join(' | ') : (firstSession.clockInLocation || firstSession.clockOutLocation || '-')).replace(/"/g, '""');

            // Overall status for the day: active if any session is clocked in / active
            const hasActiveSession = sessions.some(s => s.status === 'Clocked In' || s.clockOutTime === 'Active Session' || (!s.clockOutTime && s.clockInTime && s.clockInTime !== '-'));
            const status = hasActiveSession ? 'Clocked In' : (sessions.some(s => s.status === 'Leave') ? 'Leave' : (sessions.some(s => s.status === 'Clocked Out') ? 'Clocked Out' : (firstSession.status || '')));

            // Calculate day total minutes and OT/Less hours
            const userKey = (firstSession.eNo && firstSession.eNo !== 'N/A' && !firstSession.eNo.includes('@') ? firstSession.eNo : firstSession.email || firstSession.name || '').toLowerCase().trim();
            const mapKey = `${userKey}_${dateKey}`;
            const userStat = userLogsStatsMap.get(mapKey);

            let dayMins = 0;
            if (userStat && typeof userStat.totalMinutes === 'number' && userStat.totalMinutes > 0) {
                dayMins = userStat.totalMinutes;
            } else {
                sessions.forEach(s => {
                    dayMins += getSessionMinutes(s.clockInTime, s.clockOutTime, s.clockInDate || s.date, s.clockOutDate);
                });
            }

            let extraMins = 0;
            let lessMins = 0;

            if (dayMins >= 540) {
                extraMins = dayMins - 540;
                lessMins = 0;
            } else if (hasActiveSession) {
                extraMins = 0;
                lessMins = 0;
            } else if (dayMins > 0) {
                extraMins = 0;
                lessMins = 540 - dayMins;
            } else {
                extraMins = 0;
                lessMins = 540; // 9 hours
            }

            totalWorkedMins += dayMins;
            totalExtraMins += extraMins;
            totalLessMins += lessMins;

            let notes = '';
            if (sessions.length > 1) {
                const sessionBreakdowns = sessions.map((s, idx) => {
                    const dur = calculateHourCount(s.clockInTime, s.clockOutTime, s.clockInDate || s.date, s.clockOutDate);
                    return `S${idx + 1}: ${s.clockInTime || '-'} to ${s.clockOutTime || '-'} (${dur})`;
                }).join(' | ');
                notes = `${sessions.length} Sessions (${sessionBreakdowns})`;
            }

            return [
                `"${inDate}"`,
                `"${inTime}"`,
                `"${outDate}"`,
                `"${outTime}"`,
                `"${loc}"`,
                `"${formatMinutesToHHMM(dayMins)}"`,
                `"${formatMinutesToHHMM(extraMins)}"`,
                `"${formatMinutesToHHMM(lessMins)}"`,
                `"${status}"`,
                `"${notes.replace(/"/g, '""')}"`
            ].join(',');
        });

        const totalRow = [
            `"Total (${dateKeys.length} days present / ${userLogs.length} records)"`,
            '""',
            '""',
            '""',
            '""',
            `"${formatMinutesToHHMM(totalWorkedMins)}"`,
            `"${formatMinutesToHHMM(totalExtraMins)}"`,
            `"${formatMinutesToHHMM(totalLessMins)}"`,
            '""',
            '""'
        ].join(',');

        const csvContent = [
            metaLine1,
            metaLine2,
            emptyLine,
            headers.map(h => `"${h}"`).join(','),
            ...rows,
            totalRow
        ].join('\n');

        const safeENo = (userENo || 'staff').replace(/[^a-zA-Z0-9_-]/g, '_');
        const safeName = userName.replace(/[^a-zA-Z0-9_-]/g, '_');
        const safeMonth = monthLabel.replace(/[^a-zA-Z0-9_-]/g, '_');
        downloadCSV(`Attendance_${safeENo}_${safeName}_${safeMonth}.csv`, csvContent);
    };

    const handleDownloadUserAttendancePDF = async () => {
        if (!selectedUserLogs || downloadingUserPDF) return;

        setDownloadingUserPDF(true);
        try {
            const jsPDFModule: any = await import('jspdf');
            const autoTableModule: any = await import('jspdf-autotable');
            const jsPDF = jsPDFModule.jsPDF || jsPDFModule.default?.jsPDF || jsPDFModule.default || jsPDFModule;
            const autoTable = autoTableModule.default || autoTableModule.autoTable || autoTableModule;

            const doc = new jsPDF({
                orientation: 'landscape',
                unit: 'mm',
                format: 'a4',
            });

            const userName = selectedUserLogs.name || 'Staff Member';
            const userENo = selectedUserLogs.eNo || 'N/A';
            const monthLabel = selectedUserLogs.month || selectedMonth || '';
            const isCC = isCallCenterEmployee(selectedUserLogs.eNo, selectedUserLogs.email, selectedUserLogs.name);
            const department = isCC ? 'Call Center Department' : 'Administration & Operations';

            // --- 1. Top Decorative Bar ---
            doc.setFillColor(37, 99, 235); // Blue 600
            doc.rect(0, 0, 297, 5, 'F');

            // --- 2. Company & Document Header ---
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(18);
            doc.setTextColor(30, 41, 59); // Slate 800
            doc.text('SENU CABS & TOURS', 14, 18);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(10);
            doc.setTextColor(100, 116, 139); // Slate 500
            doc.text('Staff Monthly Attendance Sheet', 14, 24);

            // Right side info (Timestamp)
            const printedAt = new Date().toLocaleString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
            });
            doc.setFontSize(8);
            doc.text(`Generated: ${printedAt}`, 283, 18, { align: 'right' });
            doc.text(`System Record: Confidential`, 283, 23, { align: 'right' });

            // Divider
            doc.setDrawColor(226, 232, 240); // Slate 200
            doc.setLineWidth(0.5);
            doc.line(14, 27, 283, 27);

            // --- 3. Staff Info Banner ---
            doc.setFillColor(248, 250, 252); // Slate 50
            doc.roundedRect(14, 30, 269, 16, 2, 2, 'F');
            doc.setDrawColor(203, 213, 225); // Slate 300
            doc.roundedRect(14, 30, 269, 16, 2, 2, 'S');

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(11);
            doc.setTextColor(15, 23, 42); // Slate 900
            doc.text(`Employee: ${userENo ? `${userENo} - ` : ''}${userName}`, 18, 37);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(9);
            doc.setTextColor(71, 85, 105); // Slate 600
            doc.text(`Department: ${department}`, 18, 42);

            doc.setFont('helvetica', 'bold');
            doc.text(`Period: ${monthLabel}`, 280, 37, { align: 'right' });
            doc.setFont('helvetica', 'normal');
            doc.text(`Total Records: ${userLogs.length} sessions`, 280, 42, { align: 'right' });

            // --- 4. Summary KPI Cards (Horizontal Strip) ---
            const startY = 49;
            const cardH = 14;
            const cardW = 42.5;
            const gap = 2.8;

            const kpis = [
                { label: 'DAYS PRESENT', value: `${modalSummary.daysPresent} days`, bg: [240, 253, 244], border: [187, 247, 208], text: [21, 128, 61] },
                { label: 'LEAVE DAYS', value: `${modalSummary.leaves} days`, bg: [254, 243, 199], border: [253, 230, 138], text: [146, 64, 14] },
                { label: 'TOTAL WORKED', value: modalSummary.workedHours, bg: [239, 246, 255], border: [191, 219, 254], text: [30, 64, 175] },
                { label: 'EXTRA HOURS (OT)', value: modalSummary.extraHours, bg: [239, 246, 255], border: [191, 219, 254], text: [37, 99, 235] },
                { label: 'LESS HOURS', value: modalSummary.lessHours, bg: modalSummary.lessHours !== '0 hrs' && modalSummary.lessHours !== '0' && modalSummary.lessHours !== '-' ? [254, 242, 242] : [248, 250, 252], border: modalSummary.lessHours !== '0 hrs' && modalSummary.lessHours !== '0' && modalSummary.lessHours !== '-' ? [254, 202, 202] : [226, 232, 240], text: modalSummary.lessHours !== '0 hrs' && modalSummary.lessHours !== '0' && modalSummary.lessHours !== '-' ? [220, 38, 38] : [100, 116, 139] },
                { label: 'NET OT / LOSS', value: modalSummary.actualOtOrLoss, bg: modalSummary.actualOtOrLoss.startsWith('+') ? [240, 253, 244] : modalSummary.actualOtOrLoss.startsWith('-') ? [255, 241, 242] : [248, 250, 252], border: modalSummary.actualOtOrLoss.startsWith('+') ? [187, 247, 208] : modalSummary.actualOtOrLoss.startsWith('-') ? [254, 205, 211] : [226, 232, 240], text: modalSummary.actualOtOrLoss.startsWith('+') ? [21, 128, 61] : modalSummary.actualOtOrLoss.startsWith('-') ? [225, 29, 72] : [100, 116, 139] },
            ];

            kpis.forEach((k, idx) => {
                const x = 14 + idx * (cardW + gap);
                doc.setFillColor(k.bg[0], k.bg[1], k.bg[2]);
                doc.roundedRect(x, startY, cardW, cardH, 1.5, 1.5, 'F');
                doc.setDrawColor(k.border[0], k.border[1], k.border[2]);
                doc.roundedRect(x, startY, cardW, cardH, 1.5, 1.5, 'S');

                doc.setFont('helvetica', 'bold');
                doc.setFontSize(6.5);
                doc.setTextColor(100, 116, 139);
                doc.text(k.label, x + cardW / 2, startY + 4.5, { align: 'center' });

                doc.setFont('helvetica', 'bold');
                doc.setFontSize(9.5);
                doc.setTextColor(k.text[0], k.text[1], k.text[2]);
                doc.text(k.value, x + cardW / 2, startY + 10.5, { align: 'center' });
            });

            // --- 5. Table of Attendance Records ---
            const tableStartY = startY + cardH + 5;

            const tableHeaders = [
                ['Clock In Date', 'Clock In', 'Clock Out Date', 'Clock Out', 'Location', 'Hour Count', 'Extra Hours', 'Less Hours', 'Status']
            ];

            const tableBody = userLogs.map(log => {
                const rowHours = getDailyRowHours(log, userLogsStatsMap);
                const inDate = log.clockInDate || log.date || '-';
                const inTime = log.clockInTime || '-';
                const outDate = log.clockOutDate || (log.status === 'Clocked Out' ? (log.date || '-') : '-');
                const outTime = log.clockOutTime || '-';
                const loc = formatShortLocation(log.clockInLocation || log.clockOutLocation) || '-';

                let hrs = rowHours.dayTotalHrs;
                if (rowHours.isMultiSession) {
                    hrs = `${rowHours.dayTotalHrs} (S: ${rowHours.sessionHrs})`;
                } else if (hrs === '-') {
                    hrs = '0 hrs';
                }

                const extra = rowHours.otHours;
                const less = rowHours.lessHours;
                const status = log.status || '-';

                return [inDate, inTime, outDate, outTime, loc, hrs, extra, less, status];
            });

            const tableFooter = [
                [
                    `Total (${modalSummary.daysPresent} days present / ${userLogs.length} records)`,
                    '',
                    '',
                    '',
                    '',
                    modalSummary.workedHours,
                    modalSummary.extraHours,
                    modalSummary.lessHours,
                    modalSummary.actualOtOrLoss
                ]
            ];

            const tableOptions = {
                startY: tableStartY,
                head: tableHeaders,
                body: tableBody.length > 0 ? tableBody : [['-', '-', '-', '-', 'No records found for this user in this month.', '-', '-', '-', '-']],
                foot: tableFooter,
                theme: 'grid',
                headStyles: {
                    fillColor: [30, 41, 59], // Slate 800
                    textColor: 255,
                    fontStyle: 'bold',
                    fontSize: 8.5,
                    halign: 'center',
                },
                bodyStyles: {
                    fontSize: 8,
                    textColor: [30, 41, 59],
                    cellPadding: 2,
                },
                alternateRowStyles: {
                    fillColor: [248, 250, 252], // Slate 50
                },
                footStyles: {
                    fillColor: [241, 245, 249], // Slate 100
                    textColor: [15, 23, 42],
                    fontStyle: 'bold',
                    fontSize: 8.5,
                },
                columnStyles: {
                    0: { cellWidth: 26, halign: 'center' }, // Clock In Date
                    1: { cellWidth: 24, halign: 'center', textColor: [22, 163, 74], fontStyle: 'bold' }, // Clock In (green)
                    2: { cellWidth: 26, halign: 'center' }, // Clock Out Date
                    3: { cellWidth: 24, halign: 'center', textColor: [220, 38, 38], fontStyle: 'bold' }, // Clock Out (red)
                    4: { cellWidth: 65, halign: 'left' },   // Location
                    5: { cellWidth: 28, halign: 'center', fontStyle: 'bold' }, // Hour Count
                    6: { cellWidth: 25, halign: 'center', fontStyle: 'bold', textColor: [37, 99, 235] }, // Extra Hours
                    7: { cellWidth: 25, halign: 'center', fontStyle: 'bold' }, // Less Hours
                    8: { cellWidth: 26, halign: 'center' }, // Status
                },
                didParseCell: (data: any) => {
                    if (data.section === 'foot') {
                        if (data.column.index === 0) {
                            data.cell.colSpan = 5;
                            data.cell.styles.halign = 'left';
                        }
                        if (data.column.index === 5) {
                            data.cell.styles.textColor = [30, 64, 175];
                            data.cell.styles.halign = 'center';
                        }
                        if (data.column.index === 6) {
                            data.cell.styles.textColor = [37, 99, 235];
                            data.cell.styles.halign = 'center';
                        }
                        if (data.column.index === 7) {
                            data.cell.styles.textColor = modalSummary.lessHours !== '0 hrs' && modalSummary.lessHours !== '0' && modalSummary.lessHours !== '-' ? [220, 38, 38] : [100, 116, 139];
                            data.cell.styles.halign = 'center';
                        }
                        if (data.column.index === 8) {
                            data.cell.styles.textColor = modalSummary.actualOtOrLoss.startsWith('+') ? [21, 128, 61] : modalSummary.actualOtOrLoss.startsWith('-') ? [225, 29, 72] : [100, 116, 139];
                            data.cell.styles.halign = 'center';
                        }
                    }
                },
                margin: { left: 14, right: 14, bottom: 12 },
            };

            if (typeof autoTable === 'function') {
                autoTable(doc, tableOptions);
            } else if (typeof (doc as any).autoTable === 'function') {
                (doc as any).autoTable(tableOptions);
            }

            // Add page numbers
            const pageCount = (doc as any).internal.getNumberOfPages();
            for (let i = 1; i <= pageCount; i++) {
                doc.setPage(i);
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(7.5);
                doc.setTextColor(148, 163, 184); // Slate 400
                doc.text(`Senu Cabs & Tours • Staff Attendance Record • Page ${i} of ${pageCount}`, 148.5, 205, { align: 'center' });
            }

            const safeENo = (userENo || 'Staff').replace(/[^a-zA-Z0-9_-]/g, '_');
            const safeName = userName.replace(/[^a-zA-Z0-9_-]/g, '_');
            const safeMonth = monthLabel.replace(/[^a-zA-Z0-9_-]/g, '_');
            doc.save(`Attendance_${safeENo}_${safeName}_${safeMonth}.pdf`);
        } catch (error) {
            console.error('Error generating attendance PDF:', error);
        } finally {
            setDownloadingUserPDF(false);
        }
    };

    return (
        <Box
            sx={{
                minHeight: '100vh',
                backgroundColor: 'background.default',
                color: 'text.primary',
                p: { xs: 2, md: 4, lg: 6 },
            }}
        >
            {/* Header */}
            <Box
                sx={{
                    mb: 4,
                    pb: 3,
                    borderBottom: '2px solid',
                    borderImage: 'linear-gradient(90deg, #3b82f6 0%, #8b5cf6 50%, #ec4899 100%)',
                    borderImageSlice: 1,
                }}
            >
                <Typography
                    variant="h4"
                    sx={{
                        fontWeight: 800,
                        fontSize: '2rem',
                        background: mode === 'light'
                            ? 'linear-gradient(135deg, #1e293b 0%, #475569 100%)'
                            : 'linear-gradient(135deg, #f8fafc 0%, #cbd5e1 100%)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        letterSpacing: '-0.02em',
                    }}
                >
                    Attendance Sheet
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1, fontWeight: 500 }}>
                    Monitor daily staff attendance logs and user-wise monthly attendance performance.
                </Typography>
            </Box>

            {/* Navigation Tabs - SuperAdmin and Sasanka can switch between Daily and Monthly */}
            {(isSuperAdmin || isSasanka) && (
                <Paper
                    elevation={0}
                    sx={{
                        mb: 3,
                        borderRadius: 3,
                        bgcolor: 'background.paper',
                        border: '1px solid',
                        borderColor: 'divider',
                        px: 2,
                        pt: 1,
                    }}
                >
                    <Tabs
                        value={tabValue}
                        onChange={(e, val) => setTabValue(val)}
                        textColor="primary"
                        indicatorColor="primary"
                        sx={{
                            '& .MuiTab-root': {
                                textTransform: 'none',
                                fontWeight: 700,
                                fontSize: '0.95rem',
                                py: 1.5,
                                mr: 2,
                            },
                        }}
                    >
                        <Tab icon={<CalendarIcon sx={{ fontSize: 18, mr: 1 }} />} iconPosition="start" label="Daily Staff Attendance" />
                        <Tab icon={<ShowChartIcon sx={{ fontSize: 18, mr: 1 }} />} iconPosition="start" label={isSasanka ? "Call Center Monthly Attendance" : "User Wise Monthly Attendance"} />
                        <Tab
                            icon={<WarningAmberIcon sx={{ fontSize: 18, mr: 1, color: '#d97706' }} />}
                            iconPosition="start"
                            label={
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <span>Pending Approvals</span>
                                    {pendingApprovalData.totalCount > 0 && (
                                        <Chip
                                            label={pendingApprovalData.totalCount}
                                            size="small"
                                            sx={{
                                                height: 20,
                                                minWidth: 20,
                                                fontSize: '0.72rem',
                                                fontWeight: 800,
                                                bgcolor: '#fef3c7',
                                                color: '#b45309',
                                                border: '1px solid #fcd34d',
                                                '& .MuiChip-label': { px: 0.75 },
                                            }}
                                        />
                                    )}
                                </Box>
                            }
                        />
                        <Tab
                            icon={<HistoryIcon sx={{ fontSize: 18, mr: 1 }} />}
                            iconPosition="start"
                            label="Change Log"
                        />
                    </Tabs>
                </Paper>
            )}

            {/* Tab 0: Daily Staff Attendance */}
            {(tabValue === 0 || (!isSuperAdmin && !isSasanka)) && (
                <>
                    {/* Stats Row */}
                    <Box sx={{ display: 'flex', gap: 2, mb: 4, flexWrap: 'wrap' }}>
                        {[
                            { label: 'Currently Clocked In', value: clockedInCount, color: '#10b981', icon: <ClockIcon /> },
                            { label: 'Clocked Out', value: clockedOutCount, color: '#3b82f6', icon: <CheckCircleIcon /> },
                            { label: 'On Leave (Scheduled Off)', value: onLeaveCount, color: '#f59e0b', icon: <CalendarIcon /> },
                            { label: 'Not Clocked In', value: notClockedInCount, color: '#ef4444', icon: <ClockIcon /> },
                        ].map((stat) => (
                            <Box
                                key={stat.label}
                                sx={{
                                    flex: '1 1 200px',
                                    background: 'background.paper',
                                    border: '1px solid',
                                    borderColor: 'divider',
                                    borderTop: `3px solid ${stat.color}`,
                                    borderRadius: 2,
                                    p: 2.5,
                                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)',
                                }}
                            >
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                                    <Typography variant="body2" sx={{ color: 'text.secondary', fontWeight: 500 }}>
                                        {stat.label}
                                    </Typography>
                                    <Box sx={{ color: stat.color }}>{stat.icon}</Box>
                                </Box>
                                <Typography variant="h3" sx={{ fontWeight: 700, color: stat.color, fontSize: '1.8rem' }}>
                                    {stat.value}
                                </Typography>
                            </Box>
                        ))}
                    </Box>

                    {/* Daily Table Card */}
                    <Paper
                        elevation={0}
                        sx={{
                            background: 'background.paper',
                            border: '1px solid',
                            borderColor: 'divider',
                            borderRadius: 3,
                            overflow: 'hidden',
                            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.05)',
                        }}
                    >
                        {/* Search Bar */}
                        <Box
                            sx={{
                                p: 3,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                flexWrap: 'wrap',
                                gap: 2,
                            }}
                        >
                            <Typography variant="h6" fontWeight="bold">
                                Daily Staff Logs
                            </Typography>

                            <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
                                <Button
                                    variant="contained"
                                    size="small"
                                    startIcon={<DateRangeIcon sx={{ fontSize: 18 }} />}
                                    onClick={() => {
                                        setRangeErrorMessage('');
                                        setDownloadRangeDialogOpen(true);
                                    }}
                                    sx={{
                                        borderRadius: '8px',
                                        textTransform: 'none',
                                        fontWeight: 600,
                                        backgroundColor: '#2563eb',
                                        color: '#ffffff',
                                        boxShadow: '0 2px 8px rgba(37, 99, 235, 0.25)',
                                        '&:hover': {
                                            backgroundColor: '#1d4ed8',
                                        },
                                    }}
                                >
                                    Download Date Range
                                </Button>
                                <Button
                                    variant="outlined"
                                    size="small"
                                    startIcon={<DownloadIcon sx={{ fontSize: 18 }} />}
                                    onClick={handleDownloadDailyCSV}
                                    sx={{
                                        borderRadius: '8px',
                                        textTransform: 'none',
                                        fontWeight: 600,
                                        borderColor: '#cbd5e1',
                                        color: '#334155',
                                        '&:hover': {
                                            borderColor: '#3b82f6',
                                            backgroundColor: '#eff6ff',
                                            color: '#2563eb',
                                        },
                                    }}
                                >
                                    Download CSV
                                </Button>
                                <TextField
                                    type="date"
                                    size="small"
                                    label="Select Date"
                                    value={selectedDailyDate}
                                    onChange={(e) => setSelectedDailyDate(e.target.value)}
                                    InputLabelProps={{ shrink: true }}
                                    sx={{ width: 170 }}
                                />
                                <TextField
                                    size="small"
                                    placeholder="Search by name or E NO..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    InputProps={{
                                        startAdornment: (
                                            <InputAdornment position="start">
                                                <SearchIcon sx={{ color: 'text.secondary', fontSize: 18 }} />
                                            </InputAdornment>
                                        ),
                                    }}
                                    sx={{ width: { xs: '100%', sm: 260 } }}
                                />
                            </Box>
                        </Box>

                        <Divider sx={{ borderColor: 'divider' }} />

                        {/* Attention Banner for Over 19h Pending Approvals */}
                        {(() => {
                            const pendingCount = filteredDailyRecords.filter(r => getDailyRowHours(r, dailyUserStatsMap).needsApproval).length;
                            if (pendingCount === 0) return null;
                            if (isSuperAdmin) {
                                return (
                                    <Box sx={{ p: 2, pb: 0 }}>
                                        <Alert
                                            severity="warning"
                                            icon={<WarningAmberIcon />}
                                            sx={{
                                                borderRadius: 2.5,
                                                fontWeight: 500,
                                                border: '1px solid #fde68a',
                                                bgcolor: '#fffbeb',
                                                color: '#92400e',
                                                '& .MuiAlert-icon': { color: '#d97706' },
                                            }}
                                        >
                                            <strong>Attention Super Admin:</strong> {pendingCount} attendance record{pendingCount === 1 ? '' : 's'} on this sheet {pendingCount === 1 ? 'has' : 'have'} worked hours exceeding 19 hours requiring your approval. Until approved, the hour count is invalid and not counted.
                                        </Alert>
                                    </Box>
                                );
                            }
                            return (
                                <Box sx={{ p: 2, pb: 0 }}>
                                    <Alert
                                        severity="info"
                                        icon={<WarningAmberIcon />}
                                        sx={{
                                            borderRadius: 2.5,
                                            fontWeight: 500,
                                            border: '1px solid #bfdbfe',
                                            bgcolor: '#eff6ff',
                                            color: '#1e40af',
                                            '& .MuiAlert-icon': { color: '#3b82f6' },
                                        }}
                                    >
                                        <strong>Notice:</strong> Attendance records with daily worked hours exceeding 19 hours require approval from the Super Admin before hours are considered valid.
                                    </Alert>
                                </Box>
                            );
                        })()}

                        {loading ? (
                            <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                                <CircularProgress sx={{ color: '#3b82f6' }} />
                            </Box>
                        ) : (
                            <TableContainer sx={{ px: 1, overflowX: 'auto' }}>
                                <Table size="small" sx={{ minWidth: 650 }}>
                                    <TableHead>
                                        <TableRow>
                                            {((isSuperAdmin || isAdmin)
                                                ? ['E NO', 'Staff Member', 'Clock In Date', 'Clock In', 'Clock Out Date', 'Clock Out', 'Location', 'Hour Count', 'Extra Hours', 'Less Hours', 'Status', 'Action']
                                                : ['E NO', 'Staff Member', 'Clock In Date', 'Clock In', 'Clock Out Date', 'Clock Out', 'Location', 'Hour Count', 'Extra Hours', 'Less Hours', 'Status']
                                            ).map((h) => (
                                                <TableCell
                                                    key={h}
                                                    align={h === 'Action' ? 'center' : 'left'}
                                                    sx={{
                                                        color: 'text.secondary',
                                                        fontWeight: 700,
                                                        fontSize: '0.8rem',
                                                        bgcolor: mode === 'light' ? '#f8fafc' : '#1e293b',
                                                        whiteSpace: 'nowrap',
                                                        borderBottom: '2px solid',
                                                        borderColor: 'divider',
                                                        py: 1.25,
                                                        px: 1.5,
                                                    }}
                                                >
                                                    {h}
                                                </TableCell>
                                            ))}
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {filteredDailyRecords.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={(isSuperAdmin || isAdmin) ? 12 : 11} align="center" sx={{ color: '#94a3b8', py: 6, borderBottom: '1px solid', borderColor: 'divider' }}>
                                                    No attendance records found.
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            filteredDailyRecords.map((row, idx) => (
                                                <TableRow
                                                    key={`daily_row_${row.id}_${row.eNo}_${idx}`}
                                                    hover
                                                    sx={{
                                                        backgroundColor: row.status === 'Leave'
                                                            ? (mode === 'light' ? 'rgba(254, 243, 199, 0.22)' : 'rgba(245, 158, 11, 0.06)')
                                                            : undefined,
                                                        '&:nth-of-type(even)': {
                                                            bgcolor: row.status === 'Leave'
                                                                ? (mode === 'light' ? 'rgba(254, 243, 199, 0.3)' : 'rgba(245, 158, 11, 0.08)')
                                                                : (mode === 'light' ? 'rgba(0,0,0,0.015)' : 'rgba(255,255,255,0.01)'),
                                                        },
                                                        '&:hover': {
                                                            bgcolor: mode === 'light' ? 'rgba(37, 99, 235, 0.04) !important' : 'rgba(37, 99, 235, 0.1) !important',
                                                        },
                                                        transition: 'background-color 0.15s ease',
                                                    }}
                                                >
                                                    {/* E NO */}
                                                    <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
                                                        <Chip
                                                            label={row.eNo}
                                                            size="small"
                                                            sx={{
                                                                fontWeight: 700,
                                                                fontSize: '0.75rem',
                                                                backgroundColor: '#f1f5f9',
                                                                color: '#334155',
                                                                borderRadius: '6px',
                                                                border: '1px solid #cbd5e1',
                                                            }}
                                                        />
                                                    </TableCell>

                                                    {/* Staff Member */}
                                                    <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider', color: 'text.primary', fontSize: '0.825rem', fontWeight: 600 }}>
                                                        {row.name}
                                                    </TableCell>

                                                    {/* Clock In Date */}
                                                    <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider', color: 'text.secondary', fontSize: '0.8rem', fontWeight: 500 }}>
                                                        {row.sessions && row.sessions.length > 1 ? (
                                                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.6 }}>
                                                                {row.sessions.map((s, sIdx) => (
                                                                    <Box key={s.id || sIdx} sx={{ display: 'flex', alignItems: 'center', gap: 0.5, whiteSpace: 'nowrap' }}>
                                                                        <Typography component="span" sx={{ fontSize: 10, fontWeight: 700, px: 0.6, py: 0.1, bgcolor: '#f1f5f9', color: '#475569', borderRadius: 0.8 }}>
                                                                            S{sIdx + 1}
                                                                        </Typography>
                                                                        <Typography component="span" sx={{ fontSize: 12, fontWeight: 500, color: 'text.secondary' }}>
                                                                            {s.clockInDate || s.date || '-'}
                                                                        </Typography>
                                                                    </Box>
                                                                ))}
                                                            </Box>
                                                        ) : (
                                                            row.clockInDate || row.date
                                                        )}
                                                    </TableCell>

                                                    {/* Clock In */}
                                                    <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider', color: '#10b981', fontWeight: 600, fontSize: '0.8rem' }}>
                                                        {row.sessions && row.sessions.length > 1 ? (
                                                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.6 }}>
                                                                {row.sessions.map((s, sIdx) => (
                                                                    <Box key={s.id || sIdx} sx={{ display: 'flex', alignItems: 'center', gap: 0.5, whiteSpace: 'nowrap' }}>
                                                                        <Typography component="span" sx={{ fontSize: 10, fontWeight: 700, px: 0.6, py: 0.1, bgcolor: '#ecfdf5', color: '#047857', borderRadius: 0.8, border: '1px solid #a7f3d0' }}>
                                                                            Session {sIdx + 1}
                                                                        </Typography>
                                                                        <Typography component="span" sx={{ fontSize: 13, fontWeight: 600, color: '#10b981' }}>
                                                                            {s.clockInTime || '-'}
                                                                        </Typography>
                                                                    </Box>
                                                                ))}
                                                            </Box>
                                                        ) : (
                                                            row.clockInTime
                                                        )}
                                                    </TableCell>

                                                    {/* Clock Out Date */}
                                                    <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider', color: 'text.secondary', fontSize: '0.8rem', fontWeight: 500 }}>
                                                        {row.sessions && row.sessions.length > 1 ? (
                                                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.6 }}>
                                                                {row.sessions.map((s, sIdx) => (
                                                                    <Box key={s.id || sIdx} sx={{ display: 'flex', alignItems: 'center', gap: 0.5, whiteSpace: 'nowrap' }}>
                                                                        <Typography component="span" sx={{ fontSize: 10, fontWeight: 700, px: 0.6, py: 0.1, bgcolor: '#f1f5f9', color: '#475569', borderRadius: 0.8 }}>
                                                                            S{sIdx + 1}
                                                                        </Typography>
                                                                        <Typography component="span" sx={{ fontSize: 12, fontWeight: 500, color: 'text.secondary' }}>
                                                                            {s.clockOutDate || (s.status === 'Clocked Out' ? (s.date || '-') : '-')}
                                                                        </Typography>
                                                                    </Box>
                                                                ))}
                                                            </Box>
                                                        ) : (
                                                            row.clockOutDate || (row.status === 'Clocked Out' ? (row.date || '-') : '-')
                                                        )}
                                                    </TableCell>

                                                    {/* Clock Out */}
                                                    <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider', fontSize: '0.8rem' }}>
                                                        {row.sessions && row.sessions.length > 1 ? (
                                                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.6 }}>
                                                                {row.sessions.map((s, sIdx) => {
                                                                    const isActive = s.clockOutTime === 'Active Session' || (!s.clockOutTime && s.status === 'Clocked In');
                                                                    const outText = isActive ? 'Active Session' : (s.clockOutTime || '-');
                                                                    return (
                                                                        <Box key={s.id || sIdx} sx={{ display: 'flex', alignItems: 'center', gap: 0.5, whiteSpace: 'nowrap' }}>
                                                                            <Typography component="span" sx={{ fontSize: 10, fontWeight: 700, px: 0.6, py: 0.1, bgcolor: '#f1f5f9', color: '#475569', borderRadius: 0.8, border: '1px solid #e2e8f0' }}>
                                                                                Session {sIdx + 1}
                                                                            </Typography>
                                                                            <Typography component="span" sx={{ fontSize: 13, fontWeight: isActive ? 600 : 400, color: isActive ? '#3b82f6' : 'text.secondary' }}>
                                                                                {outText}
                                                                            </Typography>
                                                                        </Box>
                                                                    );
                                                                })}
                                                            </Box>
                                                        ) : (
                                                            <Typography component="span" sx={{ color: row.clockOutTime === 'Active Session' ? '#3b82f6' : 'text.secondary', fontSize: 13, fontWeight: row.clockOutTime === 'Active Session' ? 600 : 400 }}>
                                                                {row.clockOutTime}
                                                            </Typography>
                                                        )}
                                                    </TableCell>

                                                    {/* Location */}
                                                    <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider', fontSize: '0.75rem', maxWidth: 260 }}>
                                                        {row.sessions && row.sessions.length > 1 ? (
                                                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.8 }}>
                                                                {row.sessions.map((s, sIdx) => (
                                                                    <Box key={s.id || sIdx} sx={{ display: 'flex', flexDirection: 'column', gap: 0.2 }}>
                                                                        <Typography variant="caption" sx={{ fontWeight: 700, color: '#64748b', fontSize: '0.7rem' }}>
                                                                            Session {sIdx + 1}:
                                                                        </Typography>
                                                                        {s.clockInLocation ? (
                                                                            <Tooltip title={s.clockInLocation} arrow placement="top">
                                                                                <Typography
                                                                                    variant="caption"
                                                                                    sx={{
                                                                                        color: '#059669',
                                                                                        display: 'flex',
                                                                                        alignItems: 'center',
                                                                                        gap: 0.5,
                                                                                        fontWeight: 500,
                                                                                        fontSize: '0.725rem',
                                                                                        cursor: 'pointer',
                                                                                        whiteSpace: 'nowrap',
                                                                                        overflow: 'hidden',
                                                                                        textOverflow: 'ellipsis',
                                                                                    }}
                                                                                >
                                                                                    <LocationIcon sx={{ fontSize: 13, color: '#10b981', flexShrink: 0 }} />
                                                                                    <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                                                        <strong>In:</strong> {formatShortLocation(s.clockInLocation)}
                                                                                    </span>
                                                                                </Typography>
                                                                            </Tooltip>
                                                                        ) : null}
                                                                        {s.clockOutLocation ? (
                                                                            <Tooltip title={s.clockOutLocation} arrow placement="top">
                                                                                <Typography
                                                                                    variant="caption"
                                                                                    sx={{
                                                                                        color: '#2563eb',
                                                                                        display: 'flex',
                                                                                        alignItems: 'center',
                                                                                        gap: 0.5,
                                                                                        fontWeight: 500,
                                                                                        fontSize: '0.725rem',
                                                                                        cursor: 'pointer',
                                                                                        whiteSpace: 'nowrap',
                                                                                        overflow: 'hidden',
                                                                                        textOverflow: 'ellipsis',
                                                                                    }}
                                                                                >
                                                                                    <LocationIcon sx={{ fontSize: 13, color: '#3b82f6', flexShrink: 0 }} />
                                                                                    <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                                                        <strong>Out:</strong> {formatShortLocation(s.clockOutLocation)}
                                                                                    </span>
                                                                                </Typography>
                                                                            </Tooltip>
                                                                        ) : null}
                                                                        {!s.clockInLocation && !s.clockOutLocation && (
                                                                            <Typography
                                                                                variant="caption"
                                                                                sx={{
                                                                                    color: '#94a3b8',
                                                                                    fontStyle: 'italic',
                                                                                    fontWeight: 400,
                                                                                    fontSize: '0.7rem',
                                                                                }}
                                                                            >
                                                                                Not Recorded
                                                                            </Typography>
                                                                        )}
                                                                    </Box>
                                                                ))}
                                                            </Box>
                                                        ) : (
                                                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.3 }}>
                                                                {row.clockInLocation ? (
                                                                    <Tooltip title={row.clockInLocation} arrow placement="top">
                                                                        <Typography
                                                                            variant="caption"
                                                                            sx={{
                                                                                color: '#059669',
                                                                                display: 'flex',
                                                                                alignItems: 'center',
                                                                                gap: 0.5,
                                                                                fontWeight: 500,
                                                                                fontSize: '0.725rem',
                                                                                cursor: 'pointer',
                                                                                whiteSpace: 'nowrap',
                                                                                overflow: 'hidden',
                                                                                textOverflow: 'ellipsis',
                                                                            }}
                                                                        >
                                                                            <LocationIcon sx={{ fontSize: 13, color: '#10b981', flexShrink: 0 }} />
                                                                            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                                                <strong>In:</strong> {formatShortLocation(row.clockInLocation)}
                                                                            </span>
                                                                        </Typography>
                                                                    </Tooltip>
                                                                ) : null}
                                                                {row.clockOutLocation ? (
                                                                    <Tooltip title={row.clockOutLocation} arrow placement="top">
                                                                        <Typography
                                                                            variant="caption"
                                                                            sx={{
                                                                                color: '#2563eb',
                                                                                display: 'flex',
                                                                                alignItems: 'center',
                                                                                gap: 0.5,
                                                                                fontWeight: 500,
                                                                                fontSize: '0.725rem',
                                                                                cursor: 'pointer',
                                                                                whiteSpace: 'nowrap',
                                                                                overflow: 'hidden',
                                                                                textOverflow: 'ellipsis',
                                                                            }}
                                                                        >
                                                                            <LocationIcon sx={{ fontSize: 13, color: '#3b82f6', flexShrink: 0 }} />
                                                                            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                                                <strong>Out:</strong> {formatShortLocation(row.clockOutLocation)}
                                                                            </span>
                                                                        </Typography>
                                                                    </Tooltip>
                                                                ) : null}
                                                                {!row.clockInLocation && !row.clockOutLocation && (
                                                                    <Typography
                                                                        variant="caption"
                                                                        sx={{
                                                                            color: row.status === 'Leave' ? '#b45309' : '#94a3b8',
                                                                            fontStyle: row.status === 'Leave' ? 'normal' : 'italic',
                                                                            fontWeight: row.status === 'Leave' ? 600 : 400,
                                                                        }}
                                                                    >
                                                                        {row.status === 'Leave' ? 'Scheduled Off Day' : 'Not Recorded'}
                                                                    </Typography>
                                                                )}
                                                            </Box>
                                                        )}
                                                    </TableCell>

                                                    {/* Hour Count, OT Hours, Less Hours */}
                                                    {(() => {
                                                        const rowHours = getDailyRowHours(row, dailyUserStatsMap);
                                                        const isZeroOrDash = rowHours.lessHours === '0 hrs' || rowHours.lessHours === '-' || rowHours.lessHours === 'Active Session';
                                                        return (
                                                            <>
                                                                <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider', color: 'text.primary', fontWeight: 600, fontSize: '0.8rem' }}>
                                                                    {rowHours.needsApproval ? (
                                                                        <Box>
                                                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexWrap: 'wrap' }}>
                                                                                <Typography sx={{ fontWeight: 700, fontSize: 13, color: '#dc2626', textDecoration: 'line-through' }}>
                                                                                    {rowHours.dayTotalHrs}
                                                                                </Typography>
                                                                                <Chip
                                                                                    label="Invalid (>19h)"
                                                                                    size="small"
                                                                                    sx={{
                                                                                        height: 18,
                                                                                        fontSize: '0.65rem',
                                                                                        fontWeight: 700,
                                                                                        bgcolor: '#fef2f2',
                                                                                        color: '#b91c1c',
                                                                                        border: '1px solid #fecaca',
                                                                                    }}
                                                                                />
                                                                            </Box>
                                                                            <Typography variant="caption" sx={{ color: '#d97706', display: 'block', fontSize: '0.7rem', fontWeight: 600, mt: 0.2 }}>
                                                                                Pending Super Admin Approval
                                                                            </Typography>
                                                                            {row.sessions && row.sessions.length > 1 && (
                                                                                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.2, mt: 0.3 }}>
                                                                                    {row.sessions.map((s, sIdx) => {
                                                                                        const sHrs = calculateHourCount(s.clockInTime, s.clockOutTime, s.clockInDate || s.date, s.clockOutDate);
                                                                                        return (
                                                                                            <Typography key={s.id || sIdx} variant="caption" sx={{ color: 'text.secondary', fontSize: '0.72rem', whiteSpace: 'nowrap' }}>
                                                                                                <span style={{ fontWeight: 600, color: '#64748b' }}>S{sIdx + 1}:</span> {sHrs}
                                                                                            </Typography>
                                                                                        );
                                                                                    })}
                                                                                </Box>
                                                                            )}
                                                                        </Box>
                                                                    ) : rowHours.exceeds19h && rowHours.isApproved ? (
                                                                        <Box>
                                                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexWrap: 'wrap' }}>
                                                                                <Typography sx={{ fontWeight: 700, fontSize: 13, color: 'text.primary' }}>
                                                                                    {rowHours.dayTotalHrs}
                                                                                </Typography>
                                                                                <Chip
                                                                                    label="Approved (>19h)"
                                                                                    size="small"
                                                                                    sx={{
                                                                                        height: 18,
                                                                                        fontSize: '0.65rem',
                                                                                        fontWeight: 700,
                                                                                        bgcolor: '#ecfdf5',
                                                                                        color: '#047857',
                                                                                        border: '1px solid #a7f3d0',
                                                                                    }}
                                                                                />
                                                                            </Box>
                                                                            {row.sessions && row.sessions.length > 1 && (
                                                                                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.2, mt: 0.3 }}>
                                                                                    {row.sessions.map((s, sIdx) => {
                                                                                        const sHrs = calculateHourCount(s.clockInTime, s.clockOutTime, s.clockInDate || s.date, s.clockOutDate);
                                                                                        return (
                                                                                            <Typography key={s.id || sIdx} variant="caption" sx={{ color: 'text.secondary', fontSize: '0.72rem', whiteSpace: 'nowrap' }}>
                                                                                                <span style={{ fontWeight: 600, color: '#64748b' }}>S{sIdx + 1}:</span> {sHrs}
                                                                                            </Typography>
                                                                                        );
                                                                                    })}
                                                                                </Box>
                                                                            )}
                                                                        </Box>
                                                                    ) : row.sessions && row.sessions.length > 1 ? (
                                                                        <Box>
                                                                            <Typography sx={{ fontWeight: 700, fontSize: 13, color: 'text.primary' }}>
                                                                                {rowHours.dayTotalHrs}
                                                                            </Typography>
                                                                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.2, mt: 0.3 }}>
                                                                                {row.sessions.map((s, sIdx) => {
                                                                                    const sHrs = calculateHourCount(s.clockInTime, s.clockOutTime, s.clockInDate || s.date, s.clockOutDate);
                                                                                    return (
                                                                                        <Typography key={s.id || sIdx} variant="caption" sx={{ color: 'text.secondary', fontSize: '0.72rem', whiteSpace: 'nowrap' }}>
                                                                                            <span style={{ fontWeight: 600, color: '#64748b' }}>S{sIdx + 1}:</span> {sHrs}
                                                                                        </Typography>
                                                                                    );
                                                                                })}
                                                                            </Box>
                                                                        </Box>
                                                                    ) : (
                                                                        rowHours.dayTotalHrs
                                                                    )}
                                                                </TableCell>

                                                                {/* OT Hours */}
                                                                <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider', color: rowHours.needsApproval ? '#d97706' : 'text.primary', fontWeight: 600, fontSize: '0.8rem' }}>
                                                                    {rowHours.needsApproval ? (
                                                                        <Typography component="span" sx={{ fontSize: 12, fontWeight: 700, color: '#d97706' }}>
                                                                            Pending Approval
                                                                        </Typography>
                                                                    ) : (
                                                                        rowHours.otHours
                                                                    )}
                                                                </TableCell>

                                                                {/* Less Hours */}
                                                                <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider', color: rowHours.needsApproval ? 'text.secondary' : (!isZeroOrDash ? '#dc2626' : 'text.secondary'), fontWeight: 600, fontSize: '0.8rem' }}>
                                                                    {rowHours.needsApproval ? '-' : rowHours.lessHours}
                                                                </TableCell>
                                                            </>
                                                        );
                                                    })()}

                                                    {/* Status */}
                                                    <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
                                                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, alignItems: 'flex-start' }}>
                                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexWrap: 'wrap' }}>
                                                                <Chip
                                                                    label={row.status === 'Leave' ? 'On Leave' : row.status}
                                                                    size="small"
                                                                    icon={row.status === 'Leave' ? <CalendarIcon sx={{ fontSize: '13px !important', color: '#92400e !important' }} /> : undefined}
                                                                    sx={{
                                                                        backgroundColor: row.status === 'Clocked In'
                                                                            ? '#dcfce7'
                                                                            : row.status === 'Clocked Out'
                                                                                ? '#f1f5f9'
                                                                                : row.status === 'Leave'
                                                                                    ? '#fef3c7'
                                                                                    : '#fff7ed',
                                                                        color: row.status === 'Clocked In'
                                                                            ? '#15803d'
                                                                            : row.status === 'Clocked Out'
                                                                                ? '#64748b'
                                                                                : row.status === 'Leave'
                                                                                    ? '#92400e'
                                                                                    : '#c2410c',
                                                                        border: row.status === 'Leave' ? '1px solid #fde68a' : undefined,
                                                                        fontWeight: 700,
                                                                        fontSize: '0.75rem',
                                                                    }}
                                                                />
                                                                {row.sessions && row.sessions.length > 1 && (
                                                                    <Chip
                                                                        label={`${row.sessions.length} Sessions`}
                                                                        size="small"
                                                                        sx={{
                                                                            backgroundColor: '#e0e7ff',
                                                                            color: '#3730a3',
                                                                            border: '1px solid #c7d2fe',
                                                                            fontWeight: 700,
                                                                            fontSize: '0.68rem',
                                                                            height: 20,
                                                                        }}
                                                                    />
                                                                )}
                                                            </Box>

                                                            {/* >19h Approval Badges */}
                                                            {(() => {
                                                                const rowHours = getDailyRowHours(row, dailyUserStatsMap);
                                                                if (rowHours.needsApproval) {
                                                                    return (
                                                                        <Chip
                                                                            icon={<WarningAmberIcon sx={{ fontSize: '13px !important', color: '#b45309 !important' }} />}
                                                                            label="Pending Super Admin Approval (>19h)"
                                                                            size="small"
                                                                            sx={{
                                                                                backgroundColor: '#fef3c7',
                                                                                color: '#92400e',
                                                                                border: '1px solid #fde68a',
                                                                                fontWeight: 700,
                                                                                fontSize: '0.68rem',
                                                                                height: 22,
                                                                            }}
                                                                        />
                                                                    );
                                                                }
                                                                if (rowHours.exceeds19h && rowHours.isApproved) {
                                                                    return (
                                                                        <Chip
                                                                            icon={<CheckCircleIcon sx={{ fontSize: '13px !important', color: '#15803d !important' }} />}
                                                                            label="Approved by Super Admin (>19h)"
                                                                            size="small"
                                                                            sx={{
                                                                                backgroundColor: '#dcfce7',
                                                                                color: '#15803d',
                                                                                border: '1px solid #86efac',
                                                                                fontWeight: 700,
                                                                                fontSize: '0.68rem',
                                                                                height: 22,
                                                                            }}
                                                                        />
                                                                    );
                                                                }
                                                                return null;
                                                            })()}
                                                        </Box>
                                                    </TableCell>

                                                    {/* Action - SuperAdmin and Admin Edit, SuperAdmin Only Delete / Approve */}
                                                    {(isSuperAdmin || isAdmin) && (
                                                        <TableCell align="center" sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
                                                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.6 }}>
                                                                {/* Super Admin Approval for >19h */}
                                                                {isSuperAdmin && (() => {
                                                                    const rowHours = getDailyRowHours(row, dailyUserStatsMap);
                                                                    if (rowHours.needsApproval) {
                                                                        return (
                                                                            <Tooltip title="Approve Worked Hours (>19h)">
                                                                                <Button
                                                                                    size="small"
                                                                                    variant="contained"
                                                                                    disabled={approvingId === row.id}
                                                                                    onClick={() => handleApproveRecord(row)}
                                                                                    sx={{
                                                                                        textTransform: 'none',
                                                                                        fontSize: '0.72rem',
                                                                                        fontWeight: 700,
                                                                                        borderRadius: 1.5,
                                                                                        py: 0.3,
                                                                                        px: 1,
                                                                                        minWidth: 'auto',
                                                                                        boxShadow: 'none',
                                                                                        bgcolor: '#16a34a',
                                                                                        color: '#ffffff',
                                                                                        '&:hover': { bgcolor: '#15803d' },
                                                                                    }}
                                                                                    startIcon={<CheckCircleIcon sx={{ fontSize: '14px !important' }} />}
                                                                                >
                                                                                    {approvingId === row.id ? 'Approving...' : 'Approve'}
                                                                                </Button>
                                                                            </Tooltip>
                                                                        );
                                                                    }
                                                                    if (rowHours.exceeds19h && rowHours.isApproved) {
                                                                        return (
                                                                            <Tooltip title="Approval Granted - Click to Revoke">
                                                                                <Chip
                                                                                    icon={<CheckCircleIcon sx={{ fontSize: '13px !important', color: '#15803d !important' }} />}
                                                                                    label="Approved"
                                                                                    size="small"
                                                                                    clickable
                                                                                    onClick={() => handleRevokeApproval(row)}
                                                                                    sx={{
                                                                                        backgroundColor: '#dcfce7',
                                                                                        color: '#15803d',
                                                                                        border: '1px solid #86efac',
                                                                                        fontWeight: 700,
                                                                                        fontSize: '0.68rem',
                                                                                        height: 22,
                                                                                        cursor: 'pointer',
                                                                                    }}
                                                                                />
                                                                            </Tooltip>
                                                                        );
                                                                    }
                                                                    return null;
                                                                })()}
                                                                <Tooltip title={row.sessions && row.sessions.length > 1 ? "Edit Attendance Sessions" : "Edit Attendance Record"}>
                                                                    <IconButton
                                                                        size="small"
                                                                        color="primary"
                                                                        onClick={() => handleOpenEdit(row)}
                                                                        sx={{
                                                                            borderRadius: 1.5,
                                                                            '&:hover': { backgroundColor: 'rgba(59, 130, 246, 0.1)' },
                                                                        }}
                                                                    >
                                                                        <EditIcon fontSize="small" />
                                                                    </IconButton>
                                                                </Tooltip>
                                                                {isSuperAdmin && (
                                                                    <Tooltip title={row.id?.startsWith('staff_') || row.status === 'Not Clocked In' || row.status === 'Leave' ? "No attendance record to delete" : (row.sessions && row.sessions.length > 1 ? "Delete Attendance Sessions" : "Delete Attendance Record")}>
                                                                        <span>
                                                                            <IconButton
                                                                                size="small"
                                                                                color="error"
                                                                                disabled={row.id?.startsWith('staff_') || row.status === 'Not Clocked In'}
                                                                                onClick={() => handleOpenDelete(row)}
                                                                                sx={{
                                                                                    borderRadius: 1.5,
                                                                                    '&:hover': { backgroundColor: 'rgba(239, 68, 68, 0.1)' },
                                                                                }}
                                                                            >
                                                                                <DeleteIcon fontSize="small" />
                                                                            </IconButton>
                                                                        </span>
                                                                    </Tooltip>
                                                                )}
                                                            </Box>
                                                        </TableCell>
                                                    )}
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        )}
                    </Paper>
                </>
            )}

            {/* Tab 1: User Wise Monthly Attendance */}
            {(isSuperAdmin || isSasanka) && tabValue === 1 && (
                <>
                    {/* Filters Row */}
                    <Paper
                        elevation={0}
                        sx={{
                            p: 3,
                            mb: 4,
                            borderRadius: 3,
                            bgcolor: 'background.paper',
                            border: '1px solid',
                            borderColor: 'divider',
                        }}
                    >
                        <Grid container spacing={2} alignItems="center">
                            <Grid size={{ xs: 12, sm: 4 }}>
                                <TextField
                                    fullWidth
                                    type="month"
                                    size="small"
                                    label="Select Month & Year"
                                    value={selectedMonth}
                                    onChange={(e) => setSelectedMonth(e.target.value)}
                                    InputLabelProps={{ shrink: true }}
                                />
                            </Grid>

                            <Grid size={{ xs: 12, sm: 4 }}>
                                <FormControl fullWidth size="small">
                                    <InputLabel>Select Staff Member</InputLabel>
                                    <Select
                                        value={selectedUserFilter}
                                        label="Select Staff Member"
                                        onChange={(e) => setSelectedUserFilter(e.target.value)}
                                    >
                                        <MenuItem value="ALL">{isSasanka ? 'All Call Center Staff' : 'All Staff Members'}</MenuItem>
                                        {monthlyRecords
                                            .filter(r => !isSasanka || isCallCenterEmployee(r.eNo, r.email, r.name))
                                            .map((r, idx) => (
                                                <MenuItem key={`user_filter_${r.id}_${idx}`} value={r.id}>
                                                    {r.name} ({r.eNo})
                                                </MenuItem>
                                            ))}
                                    </Select>
                                </FormControl>
                            </Grid>

                            <Grid size={{ xs: 12, sm: 4 }}>
                                <TextField
                                    fullWidth
                                    size="small"
                                    placeholder="Filter by name or E NO..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    InputProps={{
                                        startAdornment: (
                                            <InputAdornment position="start">
                                                <SearchIcon sx={{ color: 'text.secondary', fontSize: 18 }} />
                                            </InputAdornment>
                                        ),
                                    }}
                                />
                            </Grid>
                        </Grid>
                    </Paper>

                    {/* Monthly Table Card */}
                    <Paper
                        elevation={0}
                        sx={{
                            background: 'background.paper',
                            border: '1px solid',
                            borderColor: 'divider',
                            borderRadius: 3,
                            overflow: 'hidden',
                            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.05)',
                        }}
                    >
                        <Box sx={{ p: 3, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
                            <Typography variant="h6" fontWeight="bold">
                                {isSasanka ? `Call Center Monthly Attendance Summary (${selectedMonth})` : `Monthly Attendance Summary (${selectedMonth})`}
                            </Typography>
                            <Button
                                variant="outlined"
                                size="small"
                                startIcon={<DownloadIcon sx={{ fontSize: 18 }} />}
                                onClick={handleDownloadMonthlyCSV}
                                sx={{
                                    borderRadius: '8px',
                                    textTransform: 'none',
                                    fontWeight: 600,
                                    borderColor: '#cbd5e1',
                                    color: '#334155',
                                    '&:hover': {
                                        borderColor: '#3b82f6',
                                        backgroundColor: '#eff6ff',
                                        color: '#2563eb',
                                    },
                                }}
                            >
                                Download CSV
                            </Button>
                        </Box>

                        <Divider sx={{ borderColor: 'divider' }} />

                        {loading ? (
                            <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                                <CircularProgress sx={{ color: '#3b82f6' }} />
                            </Box>
                        ) : (
                            <TableContainer sx={{ px: 1, overflowX: 'auto' }}>
                                <Table size="small" sx={{ minWidth: 700 }}>
                                    <TableHead>
                                        <TableRow>
                                            {['E NO', 'Staff Member', 'Month', 'Days Present', 'Off Days', 'Approved Leaves', 'Absent Days', 'Extra Days', 'Total Hours', 'Worked Hours', 'Extra Hours', 'Less Hours', 'Actual OT or Loss Hours', 'Action'].map((h) => (
                                                <TableCell
                                                    key={h}
                                                    align={h === 'Action' ? 'center' : 'left'}
                                                    sx={{
                                                        color: 'text.secondary',
                                                        fontWeight: 700,
                                                        fontSize: '0.8rem',
                                                        bgcolor: mode === 'light' ? '#f8fafc' : '#1e293b',
                                                        whiteSpace: 'nowrap',
                                                        borderBottom: '2px solid',
                                                        borderColor: 'divider',
                                                        py: 1.25,
                                                        px: 1.5,
                                                    }}
                                                >
                                                    {h}
                                                </TableCell>
                                            ))}
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {filteredMonthlyRecords.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={14} align="center" sx={{ color: '#94a3b8', py: 6, borderBottom: '1px solid', borderColor: 'divider' }}>
                                                    No monthly attendance records found.
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            filteredMonthlyRecords.map((row, idx) => (
                                                <TableRow
                                                    key={`monthly_row_${row.id}_${row.eNo}_${idx}`}
                                                    hover
                                                    sx={{
                                                        '&:nth-of-type(even)': {
                                                            bgcolor: mode === 'light' ? 'rgba(0,0,0,0.015)' : 'rgba(255,255,255,0.01)',
                                                        },
                                                        '&:hover': {
                                                            bgcolor: mode === 'light' ? 'rgba(37, 99, 235, 0.04) !important' : 'rgba(37, 99, 235, 0.1) !important',
                                                        },
                                                        transition: 'background-color 0.15s ease',
                                                    }}
                                                >
                                                    {/* E NO */}
                                                    <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
                                                        <Chip
                                                            label={row.eNo}
                                                            size="small"
                                                            sx={{
                                                                fontWeight: 700,
                                                                fontSize: '0.75rem',
                                                                backgroundColor: '#f1f5f9',
                                                                color: '#334155',
                                                                borderRadius: '6px',
                                                                border: '1px solid #cbd5e1',
                                                            }}
                                                        />
                                                    </TableCell>

                                                    {/* Staff Member */}
                                                    <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider', color: 'text.primary', fontSize: '0.825rem', fontWeight: 600 }}>
                                                        {row.name}
                                                    </TableCell>

                                                    {/* Month */}
                                                    <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider', color: 'text.secondary', fontSize: '0.8rem' }}>
                                                        {row.month}
                                                    </TableCell>

                                                    {/* Days Present */}
                                                    <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
                                                        <Chip
                                                            label={`${row.daysPresent || 0} ${row.daysPresent === 1 ? 'day' : 'days'}`}
                                                            size="small"
                                                            sx={{
                                                                fontWeight: 700,
                                                                fontSize: '0.75rem',
                                                                backgroundColor: '#f1f5f9',
                                                                color: '#334155',
                                                                borderRadius: '6px',
                                                                border: '1px solid #cbd5e1',
                                                            }}
                                                        />
                                                    </TableCell>

                                                    {/* Leave Days */}
                                                    <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
                                                        <Chip
                                                            label={`${row.leaves || 0} ${row.leaves === 1 ? 'day' : 'days'}`}
                                                            size="small"
                                                            sx={{
                                                                fontWeight: 700,
                                                                fontSize: '0.75rem',
                                                                backgroundColor: '#fef3c7',
                                                                color: '#92400e',
                                                                borderRadius: '6px',
                                                                border: '1px solid #fde68a',
                                                            }}
                                                        />
                                                    </TableCell>

                                                    {/* Approved Leaves */}
                                                    <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
                                                        {(() => {
                                                            const approvedLeaves = getMonthlyApprovedLeavesForUser(row.eNo, selectedMonth, row.email, row.name);
                                                            return (
                                                                <Chip
                                                                    label={`${approvedLeaves} ${approvedLeaves === 1 ? 'day' : 'days'}`}
                                                                    size="small"
                                                                    sx={{
                                                                        fontWeight: 700,
                                                                        fontSize: '0.75rem',
                                                                        backgroundColor: approvedLeaves > 0 ? '#f0fdf4' : '#f8fafc',
                                                                        color: approvedLeaves > 0 ? '#15803d' : '#64748b',
                                                                        borderRadius: '6px',
                                                                        border: '1px solid',
                                                                        borderColor: approvedLeaves > 0 ? '#bbf7d0' : '#e2e8f0',
                                                                    }}
                                                                />
                                                            );
                                                        })()}
                                                    </TableCell>

                                                    {/* Absent Days & Extra Days (populated on/after month end date) */}
                                                    {(() => {
                                                        const [yStr, mStr] = selectedMonth.split('-');
                                                        const y = parseInt(yStr, 10);
                                                        const m = parseInt(mStr, 10);
                                                        const daysInMonth = (!isNaN(y) && !isNaN(m)) ? new Date(y, m, 0).getDate() : 30;
                                                        const monthEndDateStr = `${y}-${String(m).padStart(2, '0')}-${String(daysInMonth).padStart(2, '0')}`;
                                                        const now = new Date();
                                                        const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
                                                        const isMonthEnded = !isNaN(y) && !isNaN(m) && todayStr >= monthEndDateStr;

                                                        if (!isMonthEnded) {
                                                            return (
                                                                <>
                                                                    <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider' }} />
                                                                    <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider' }} />
                                                                </>
                                                            );
                                                        }

                                                        const approvedLeaves = getMonthlyApprovedLeavesForUser(row.eNo, selectedMonth, row.email, row.name);
                                                        const requiredDays = Math.max(0, daysInMonth - (row.leaves || 0));
                                                        const presentDays = row.daysPresent || 0;
                                                        const absentDays = Math.max(0, (requiredDays - approvedLeaves) - presentDays);
                                                        const extraDays = presentDays > requiredDays ? presentDays - requiredDays : 0;

                                                        return (
                                                            <>
                                                                <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
                                                                    <Chip
                                                                        label={`${absentDays} ${absentDays === 1 ? 'day' : 'days'}`}
                                                                        size="small"
                                                                        sx={{
                                                                            fontWeight: 700,
                                                                            fontSize: '0.75rem',
                                                                            backgroundColor: absentDays > 0 ? '#fef2f2' : '#f8fafc',
                                                                            color: absentDays > 0 ? '#dc2626' : '#64748b',
                                                                            borderRadius: '6px',
                                                                            border: '1px solid',
                                                                            borderColor: absentDays > 0 ? '#fecaca' : '#e2e8f0',
                                                                        }}
                                                                    />
                                                                </TableCell>
                                                                <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
                                                                    <Chip
                                                                        label={`${extraDays} ${extraDays === 1 ? 'day' : 'days'}`}
                                                                        size="small"
                                                                        sx={{
                                                                            fontWeight: 700,
                                                                            fontSize: '0.75rem',
                                                                            backgroundColor: extraDays > 0 ? '#f0fdf4' : '#f8fafc',
                                                                            color: extraDays > 0 ? '#15803d' : '#64748b',
                                                                            borderRadius: '6px',
                                                                            border: '1px solid',
                                                                            borderColor: extraDays > 0 ? '#bbf7d0' : '#e2e8f0',
                                                                        }}
                                                                    />
                                                                </TableCell>
                                                            </>
                                                        );
                                                    })()}

                                                    {/* Total Hours */}
                                                    <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider', color: 'text.secondary', fontWeight: 600, fontSize: '0.8rem' }}>
                                                        {(() => {
                                                            const [yStr, mStr] = selectedMonth.split('-');
                                                            const y = parseInt(yStr, 10);
                                                            const m = parseInt(mStr, 10);
                                                            const daysInMonth = (!isNaN(y) && !isNaN(m)) ? new Date(y, m, 0).getDate() : 30;
                                                            const totalHrs = Math.max(0, daysInMonth - (row.leaves || 0)) * 9;
                                                            return `${totalHrs} hrs`;
                                                        })()}
                                                    </TableCell>

                                                    {/* Worked Hours */}
                                                    <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider', color: 'text.primary', fontWeight: 600, fontSize: '0.8rem' }}>
                                                        {typeof row.totalHours === 'string'
                                                            ? (row.totalHours.includes('h') || row.totalHours.includes('m') || row.totalHours.includes('hrs') ? row.totalHours : `${row.totalHours} hrs`)
                                                            : `${row.totalHours} hrs`}
                                                    </TableCell>

                                                    {/* OT Hours */}
                                                    <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
                                                        <Chip
                                                            label={typeof row.otHours === 'string'
                                                                ? (row.otHours.includes('h') || row.otHours.includes('m') || row.otHours.includes('hrs') ? row.otHours : `${row.otHours} hrs`)
                                                                : `${row.otHours} hrs`}
                                                            size="small"
                                                            sx={{
                                                                backgroundColor: '#eff6ff',
                                                                color: '#2563eb',
                                                                fontWeight: 700,
                                                                fontSize: '0.75rem',
                                                                border: '1px solid #bfdbfe',
                                                            }}
                                                        />
                                                    </TableCell>

                                                    {/* Less Hours & Actual OT or Loss Hours */}
                                                    {(() => {
                                                        const [yStr, mStr] = selectedMonth.split('-');
                                                        const y = parseInt(yStr, 10);
                                                        const m = parseInt(mStr, 10);
                                                        const daysInMonth = (!isNaN(y) && !isNaN(m)) ? new Date(y, m, 0).getDate() : 30;
                                                        const monthEndDateStr = `${y}-${String(m).padStart(2, '0')}-${String(daysInMonth).padStart(2, '0')}`;
                                                        const now = new Date();
                                                        const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
                                                        const isMonthEnded = !isNaN(y) && !isNaN(m) && todayStr >= monthEndDateStr;

                                                        const approvedLeaves = getMonthlyApprovedLeavesForUser(row.eNo, selectedMonth, row.email, row.name);
                                                        const requiredDays = Math.max(0, daysInMonth - (row.leaves || 0));
                                                        const presentDays = row.daysPresent || 0;
                                                        const absentDays = isMonthEnded ? Math.max(0, (requiredDays - approvedLeaves) - presentDays) : 0;

                                                        const baseLessLabel = typeof row.lessHours === 'string'
                                                            ? (row.lessHours.includes('h') || row.lessHours.includes('m') || row.lessHours.includes('hrs') ? row.lessHours : `${row.lessHours} hrs`)
                                                            : `${row.lessHours || '0'} hrs`;
                                                        const effectiveLessLabel = absentDays > 0
                                                            ? formatMinutesToHoursAndMins(parseHoursToMinutes(row.lessHours) + Math.round(absentDays * 540))
                                                            : baseLessLabel;

                                                        const val = calculateActualOtOrLoss(row.otHours, effectiveLessLabel);
                                                        const isPositive = val.startsWith('+');
                                                        const isNegative = val.startsWith('-');

                                                        return (
                                                            <>
                                                                {/* Less Hours */}
                                                                <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
                                                                    <Chip
                                                                        label={effectiveLessLabel}
                                                                        size="small"
                                                                        sx={{
                                                                            backgroundColor: '#fef2f2',
                                                                            color: '#dc2626',
                                                                            fontWeight: 700,
                                                                            fontSize: '0.75rem',
                                                                            border: '1px solid #fecaca',
                                                                        }}
                                                                    />
                                                                </TableCell>

                                                                {/* Actual OT or Loss Hours */}
                                                                <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
                                                                    <Chip
                                                                        label={val}
                                                                        size="small"
                                                                        sx={{
                                                                            backgroundColor: isPositive ? '#f0fdf4' : isNegative ? '#fff1f2' : '#f8fafc',
                                                                            color: isPositive ? '#15803d' : isNegative ? '#e11d48' : '#64748b',
                                                                            fontWeight: 700,
                                                                            fontSize: '0.75rem',
                                                                            border: '1px solid',
                                                                            borderColor: isPositive ? '#bbf7d0' : isNegative ? '#fecdd3' : '#e2e8f0',
                                                                        }}
                                                                    />
                                                                </TableCell>
                                                            </>
                                                        );
                                                    })()}

                                                    {/* Action */}
                                                    <TableCell align="center" sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
                                                        <Button
                                                            variant="outlined"
                                                            size="small"
                                                            startIcon={<ViewIcon sx={{ fontSize: 16 }} />}
                                                            onClick={() => handleOpenViewLogs(row)}
                                                            sx={{
                                                                borderRadius: '8px',
                                                                textTransform: 'none',
                                                                fontSize: '0.75rem',
                                                                fontWeight: 600,
                                                                borderColor: '#cbd5e1',
                                                                color: '#334155',
                                                                py: 0.4,
                                                                px: 1.2,
                                                                '&:hover': {
                                                                    borderColor: '#3b82f6',
                                                                    backgroundColor: '#eff6ff',
                                                                    color: '#2563eb',
                                                                },
                                                            }}
                                                        >
                                                            View
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        )}
                    </Paper>
                </>
            )}

            {/* Tab 2: Pending Approvals */}
            {(isSuperAdmin || isSasanka) && tabValue === 2 && (
                <Paper
                    elevation={0}
                    sx={{
                        background: 'background.paper',
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: 3,
                        overflow: 'hidden',
                        boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.05)',
                    }}
                >
                    {/* Header & Search Bar */}
                    <Box
                        sx={{
                            p: 3,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            flexWrap: 'wrap',
                            gap: 2,
                        }}
                    >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                            <Typography variant="h6" fontWeight="bold">
                                Pending Approvals
                            </Typography>
                            <Chip
                                label={`${pendingApprovalData.records.length} Pending`}
                                size="small"
                                sx={{
                                    backgroundColor: pendingApprovalData.records.length > 0 ? '#fef3c7' : '#f1f5f9',
                                    color: pendingApprovalData.records.length > 0 ? '#b45309' : '#64748b',
                                    border: '1px solid',
                                    borderColor: pendingApprovalData.records.length > 0 ? '#fcd34d' : '#e2e8f0',
                                    fontWeight: 700,
                                    fontSize: '0.75rem',
                                }}
                            />
                        </Box>

                        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
                            <TextField
                                label="From Date"
                                type="date"
                                size="small"
                                value={pendingStartDate}
                                onChange={(e) => setPendingStartDate(e.target.value)}
                                InputLabelProps={{ shrink: true }}
                                sx={{
                                    width: { xs: '100%', sm: 160 },
                                    '& .MuiOutlinedInput-root': { borderRadius: 2 },
                                }}
                            />
                            <TextField
                                label="To Date"
                                type="date"
                                size="small"
                                value={pendingEndDate}
                                onChange={(e) => setPendingEndDate(e.target.value)}
                                InputLabelProps={{ shrink: true }}
                                inputProps={{ min: pendingStartDate || undefined }}
                                sx={{
                                    width: { xs: '100%', sm: 160 },
                                    '& .MuiOutlinedInput-root': { borderRadius: 2 },
                                }}
                            />
                            {(pendingStartDate || pendingEndDate) && (
                                <Button
                                    size="small"
                                    variant="outlined"
                                    onClick={() => {
                                        setPendingStartDate('');
                                        setPendingEndDate('');
                                    }}
                                    sx={{
                                        borderRadius: 2,
                                        textTransform: 'none',
                                        fontWeight: 600,
                                        height: 40,
                                    }}
                                >
                                    Clear Dates
                                </Button>
                            )}
                            <TextField
                                size="small"
                                placeholder="Search by name, E NO, or date..."
                                value={pendingSearch}
                                onChange={(e) => setPendingSearch(e.target.value)}
                                InputProps={{
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <SearchIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                                        </InputAdornment>
                                    ),
                                }}
                                sx={{
                                    minWidth: { xs: '100%', sm: 240 },
                                    '& .MuiOutlinedInput-root': { borderRadius: 2 },
                                }}
                            />
                        </Box>
                    </Box>

                    {/* Notice */}
                    <Box sx={{ px: 3, pb: 2 }}>
                        <Alert
                            severity="warning"
                            icon={<WarningAmberIcon fontSize="inherit" />}
                            sx={{
                                borderRadius: 2,
                                py: 0.5,
                                fontSize: '0.82rem',
                            }}
                        >
                            <strong>Notice:</strong> Attendance records with daily worked hours exceeding 19 hours require approval from the Super Admin before hours are considered valid.
                        </Alert>
                    </Box>

                    <Divider />

                    {loading ? (
                        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                            <CircularProgress sx={{ color: '#3b82f6' }} />
                        </Box>
                    ) : (
                        <TableContainer sx={{ px: 1, overflowX: 'auto' }}>
                            <Table size="small" sx={{ minWidth: 650 }}>
                                <TableHead>
                                    <TableRow>
                                        {((isSuperAdmin || isAdmin)
                                            ? ['E NO', 'Staff Member', 'Clock In Date', 'Clock In', 'Clock Out Date', 'Clock Out', 'Location', 'Hour Count', 'Status', 'Action']
                                            : ['E NO', 'Staff Member', 'Clock In Date', 'Clock In', 'Clock Out Date', 'Clock Out', 'Location', 'Hour Count', 'Status']
                                        ).map((h) => (
                                            <TableCell
                                                key={h}
                                                align={h === 'Action' ? 'center' : 'left'}
                                                sx={{
                                                    color: 'text.secondary',
                                                    fontWeight: 700,
                                                    fontSize: '0.8rem',
                                                    bgcolor: mode === 'light' ? '#f8fafc' : '#1e293b',
                                                    whiteSpace: 'nowrap',
                                                    borderBottom: '2px solid',
                                                    borderColor: 'divider',
                                                    py: 1.25,
                                                    px: 1.5,
                                                }}
                                            >
                                                {h}
                                            </TableCell>
                                        ))}
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {pendingApprovalData.records.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={(isSuperAdmin || isAdmin) ? 10 : 9} align="center" sx={{ color: '#94a3b8', py: 6, borderBottom: '1px solid', borderColor: 'divider' }}>
                                                No approval pending records found.
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        pendingApprovalData.records.map((row, idx) => {
                                            const rowHours = getDailyRowHours(row, pendingApprovalData.statsMap);
                                            const isMulti = row.sessions && row.sessions.length > 1;
                                            return (
                                                <TableRow
                                                    key={`pending_row_${row.id}_${row.eNo}_${idx}`}
                                                    hover
                                                    sx={{
                                                        '&:nth-of-type(even)': {
                                                            bgcolor: mode === 'light' ? 'rgba(0,0,0,0.015)' : 'rgba(255,255,255,0.01)',
                                                        },
                                                        '&:hover': {
                                                            bgcolor: mode === 'light' ? 'rgba(37, 99, 235, 0.04) !important' : 'rgba(37, 99, 235, 0.1) !important',
                                                        },
                                                        transition: 'background-color 0.15s ease',
                                                    }}
                                                >
                                                    {/* E NO */}
                                                    <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
                                                        <Chip
                                                            label={row.eNo}
                                                            size="small"
                                                            sx={{
                                                                fontWeight: 700,
                                                                fontSize: '0.72rem',
                                                                height: 22,
                                                                bgcolor: mode === 'light' ? '#f1f5f9' : '#334155',
                                                                color: mode === 'light' ? '#1e293b' : '#f8fafc',
                                                                borderRadius: '6px',
                                                            }}
                                                        />
                                                    </TableCell>

                                                    {/* Staff Member */}
                                                    <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
                                                        <Typography sx={{ fontWeight: 600, fontSize: '0.82rem', color: 'text.primary', whiteSpace: 'nowrap' }}>
                                                            {row.name}
                                                        </Typography>
                                                    </TableCell>

                                                    {/* Clock In Date */}
                                                    <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                                                        {isMulti ? (
                                                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                                                                {row.sessions!.map((s, sIdx) => (
                                                                    <Typography key={sIdx} sx={{ fontSize: '0.78rem', color: 'text.primary' }}>
                                                                        {s.clockInDate || s.date || '-'}
                                                                    </Typography>
                                                                ))}
                                                            </Box>
                                                        ) : (
                                                            row.clockInDate || row.date || '-'
                                                        )}
                                                    </TableCell>

                                                    {/* Clock In */}
                                                    <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                                                        {isMulti ? (
                                                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                                                                {row.sessions!.map((s, sIdx) => (
                                                                    <Typography key={sIdx} sx={{ fontSize: '0.78rem', fontWeight: 600, color: '#10b981' }}>
                                                                        {s.clockInTime || '-'}
                                                                    </Typography>
                                                                ))}
                                                            </Box>
                                                        ) : (
                                                            <Typography sx={{ fontSize: '0.8rem', fontWeight: 600, color: '#10b981' }}>
                                                                {row.clockInTime || '-'}
                                                            </Typography>
                                                        )}
                                                    </TableCell>

                                                    {/* Clock Out Date */}
                                                    <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                                                        {isMulti ? (
                                                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                                                                {row.sessions!.map((s, sIdx) => (
                                                                    <Typography key={sIdx} sx={{ fontSize: '0.78rem', color: 'text.primary' }}>
                                                                        {s.clockOutDate || '-'}
                                                                    </Typography>
                                                                ))}
                                                            </Box>
                                                        ) : (
                                                            row.clockOutDate || '-'
                                                        )}
                                                    </TableCell>

                                                    {/* Clock Out */}
                                                    <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                                                        {isMulti ? (
                                                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                                                                {row.sessions!.map((s, sIdx) => (
                                                                    <Typography
                                                                        key={sIdx}
                                                                        sx={{
                                                                            fontSize: '0.78rem',
                                                                            fontWeight: 600,
                                                                            color: (!s.clockOutTime || s.clockOutTime === 'Active Session') ? '#3b82f6' : 'text.primary',
                                                                        }}
                                                                    >
                                                                        {s.clockOutTime || 'Active Session'}
                                                                    </Typography>
                                                                ))}
                                                            </Box>
                                                        ) : (
                                                            <Typography
                                                                sx={{
                                                                    fontSize: '0.8rem',
                                                                    fontWeight: 600,
                                                                    color: (!row.clockOutTime || row.clockOutTime === 'Active Session') ? '#3b82f6' : 'text.primary',
                                                                }}
                                                            >
                                                                {row.clockOutTime || 'Active Session'}
                                                            </Typography>
                                                        )}
                                                    </TableCell>

                                                    {/* Location */}
                                                    <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider', fontSize: '0.78rem', maxWidth: 200 }}>
                                                        {row.clockInLocation ? (
                                                            <Tooltip title={row.clockInLocation}>
                                                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.4, color: '#10b981' }}>
                                                                    <LocationIcon sx={{ fontSize: 13 }} />
                                                                    <Typography noWrap sx={{ fontSize: '0.75rem', maxWidth: 160 }}>
                                                                        In: {formatShortLocation(row.clockInLocation)}
                                                                    </Typography>
                                                                </Box>
                                                            </Tooltip>
                                                        ) : (
                                                            <Typography sx={{ fontSize: '0.75rem', color: 'text.disabled', fontStyle: 'italic' }}>
                                                                Not Recorded
                                                            </Typography>
                                                        )}
                                                    </TableCell>

                                                    {/* Hour Count */}
                                                    <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider', whiteSpace: 'nowrap' }}>
                                                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.4 }}>
                                                            <Typography sx={{ fontWeight: 700, fontSize: '0.82rem', color: '#d97706' }}>
                                                                {rowHours.dayTotalHrs}
                                                            </Typography>
                                                            {isMulti && (
                                                                <Typography sx={{ fontSize: '0.68rem', color: 'text.secondary' }}>
                                                                    ({row.sessions!.length} sessions)
                                                                </Typography>
                                                            )}
                                                        </Box>
                                                    </TableCell>

                                                    {/* Status */}
                                                    <TableCell sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider', whiteSpace: 'nowrap' }}>
                                                        <Chip
                                                            icon={<WarningAmberIcon sx={{ fontSize: '14px !important', color: '#b45309 !important' }} />}
                                                            label="Pending Super Admin Approval (>19h)"
                                                            size="small"
                                                            sx={{
                                                                backgroundColor: '#fef3c7',
                                                                color: '#b45309',
                                                                border: '1px solid #fcd34d',
                                                                fontWeight: 700,
                                                                fontSize: '0.7rem',
                                                                height: 24,
                                                            }}
                                                        />
                                                    </TableCell>

                                                    {/* Action */}
                                                    {(isSuperAdmin || isAdmin) && (
                                                        <TableCell align="center" sx={{ py: 1.25, px: 1.5, borderBottom: '1px solid', borderColor: 'divider', whiteSpace: 'nowrap' }}>
                                                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.6 }}>
                                                                {isSuperAdmin && (
                                                                    <Tooltip title="Approve Worked Hours (>19h)">
                                                                        <Button
                                                                            size="small"
                                                                            variant="contained"
                                                                            disabled={approvingId === row.id}
                                                                            onClick={() => handleApproveRecord(row)}
                                                                            sx={{
                                                                                textTransform: 'none',
                                                                                fontSize: '0.72rem',
                                                                                fontWeight: 700,
                                                                                borderRadius: 1.5,
                                                                                py: 0.3,
                                                                                px: 1,
                                                                                minWidth: 'auto',
                                                                                boxShadow: 'none',
                                                                                bgcolor: '#16a34a',
                                                                                color: '#ffffff',
                                                                                '&:hover': { bgcolor: '#15803d' },
                                                                            }}
                                                                            startIcon={<CheckCircleIcon sx={{ fontSize: '14px !important' }} />}
                                                                        >
                                                                            {approvingId === row.id ? 'Approving...' : 'Approve'}
                                                                        </Button>
                                                                    </Tooltip>
                                                                )}
                                                                <Tooltip title={isMulti ? "Edit Attendance Sessions" : "Edit Attendance Record"}>
                                                                    <IconButton
                                                                        size="small"
                                                                        color="primary"
                                                                        onClick={() => handleOpenEdit(row)}
                                                                        sx={{
                                                                            borderRadius: 1.5,
                                                                            '&:hover': { backgroundColor: 'rgba(59, 130, 246, 0.1)' },
                                                                        }}
                                                                    >
                                                                        <EditIcon fontSize="small" />
                                                                    </IconButton>
                                                                </Tooltip>
                                                                {isSuperAdmin && (
                                                                    <Tooltip title="Delete Attendance Record">
                                                                        <IconButton
                                                                            size="small"
                                                                            color="error"
                                                                            onClick={() => handleOpenDelete(row)}
                                                                            sx={{
                                                                                borderRadius: 1.5,
                                                                                '&:hover': { backgroundColor: 'rgba(239, 68, 68, 0.1)' },
                                                                            }}
                                                                        >
                                                                            <DeleteIcon fontSize="small" />
                                                                        </IconButton>
                                                                    </Tooltip>
                                                                )}
                                                            </Box>
                                                        </TableCell>
                                                    )}
                                                </TableRow>
                                            );
                                        })
                                    )}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    )}
                </Paper>
            )}

            {/* Tab 3: Attendance Change Log */}
            {(isSuperAdmin || isSasanka) && tabValue === 3 && (
                <Paper
                    elevation={0}
                    sx={{
                        background: 'background.paper',
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: 3,
                        overflow: 'hidden',
                        boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.05)',
                    }}
                >
                    {/* Header & Filters */}
                    <Box
                        sx={{
                            p: 3,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            flexWrap: 'wrap',
                            gap: 2,
                        }}
                    >
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                            <Typography variant="h6" fontWeight="bold">
                                Attendance Change Log
                            </Typography>
                            <Chip
                                label={`${changeLogs.filter((log) => {
                                    if (!changeLogSearch.trim()) return true;
                                    const q = changeLogSearch.trim().toLowerCase();
                                    return (
                                        (log.changedBy?.name || '').toLowerCase().includes(q) ||
                                        (log.changedBy?.eNo || '').toLowerCase().includes(q) ||
                                        (log.targetUser?.name || '').toLowerCase().includes(q) ||
                                        (log.targetUser?.eNo || '').toLowerCase().includes(q) ||
                                        (log.attendanceDate || '').toLowerCase().includes(q) ||
                                        (log.summary || '').toLowerCase().includes(q) ||
                                        (log.action || '').toLowerCase().includes(q)
                                    );
                                }).length} Logs`}
                                size="small"
                                sx={{
                                    backgroundColor: '#eff6ff',
                                    color: '#1d4ed8',
                                    border: '1px solid #bfdbfe',
                                    fontWeight: 700,
                                    fontSize: '0.75rem',
                                }}
                            />
                        </Box>

                        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
                            <FormControl size="small" sx={{ minWidth: 165 }}>
                                <InputLabel>Action</InputLabel>
                                <Select
                                    value={changeLogActionFilter}
                                    label="Action"
                                    onChange={(e) => setChangeLogActionFilter(e.target.value)}
                                    sx={{ borderRadius: 2 }}
                                >
                                    <MenuItem value="all">All Actions</MenuItem>
                                    <MenuItem value="Time Edited">Time Edited</MenuItem>
                                    <MenuItem value="Approved">Approved</MenuItem>
                                    <MenuItem value="Approval Revoked">Approval Revoked</MenuItem>
                                    <MenuItem value="Record Created">Record Created</MenuItem>
                                    <MenuItem value="Record Deleted">Record Deleted</MenuItem>
                                </Select>
                            </FormControl>

                            <TextField
                                label="Attendance From"
                                type="date"
                                size="small"
                                value={changeLogStartDate}
                                onChange={(e) => setChangeLogStartDate(e.target.value)}
                                InputLabelProps={{ shrink: true }}
                                sx={{
                                    width: { xs: '100%', sm: 160 },
                                    '& .MuiOutlinedInput-root': { borderRadius: 2 },
                                }}
                            />
                            <TextField
                                label="Attendance To"
                                type="date"
                                size="small"
                                value={changeLogEndDate}
                                onChange={(e) => setChangeLogEndDate(e.target.value)}
                                InputLabelProps={{ shrink: true }}
                                inputProps={{ min: changeLogStartDate || undefined }}
                                sx={{
                                    width: { xs: '100%', sm: 160 },
                                    '& .MuiOutlinedInput-root': { borderRadius: 2 },
                                }}
                            />

                            {(changeLogStartDate || changeLogEndDate || changeLogActionFilter !== 'all' || changeLogSearch) && (
                                <Button
                                    size="small"
                                    variant="outlined"
                                    onClick={() => {
                                        setChangeLogStartDate('');
                                        setChangeLogEndDate('');
                                        setChangeLogActionFilter('all');
                                        setChangeLogSearch('');
                                    }}
                                    sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 600, height: 40 }}
                                >
                                    Clear
                                </Button>
                            )}

                            <TextField
                                size="small"
                                placeholder="Search user, changed by, date..."
                                value={changeLogSearch}
                                onChange={(e) => setChangeLogSearch(e.target.value)}
                                InputProps={{
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <SearchIcon fontSize="small" color="action" />
                                        </InputAdornment>
                                    ),
                                }}
                                sx={{
                                    width: { xs: '100%', sm: 240 },
                                    '& .MuiOutlinedInput-root': { borderRadius: 2 },
                                }}
                            />

                            <Tooltip title="Refresh Change Log">
                                <IconButton
                                    onClick={fetchChangeLogs}
                                    disabled={changeLogsLoading}
                                    sx={{
                                        border: '1px solid',
                                        borderColor: 'divider',
                                        borderRadius: 2,
                                        height: 40,
                                        width: 40,
                                    }}
                                >
                                    <RefreshIcon fontSize="small" />
                                </IconButton>
                            </Tooltip>
                        </Box>
                    </Box>

                    <Divider />

                    {changeLogsLoading ? (
                        <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}>
                            <CircularProgress />
                        </Box>
                    ) : (
                        <TableContainer>
                            <Table size="small">
                                <TableHead>
                                    <TableRow sx={{ backgroundColor: mode === 'dark' ? 'rgba(255,255,255,0.03)' : '#f8fafc' }}>
                                        <TableCell sx={{ fontWeight: 700, py: 1.75 }}>Changed At</TableCell>
                                        <TableCell sx={{ fontWeight: 700, py: 1.75 }}>Changed By</TableCell>
                                        <TableCell sx={{ fontWeight: 700, py: 1.75 }}>Action</TableCell>
                                        <TableCell sx={{ fontWeight: 700, py: 1.75 }}>Staff Attendance Changed</TableCell>
                                        <TableCell sx={{ fontWeight: 700, py: 1.75 }}>Attendance Date</TableCell>
                                        <TableCell sx={{ fontWeight: 700, py: 1.75 }}>Details</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {(() => {
                                        const filteredLogs = changeLogs.filter((log) => {
                                            if (!changeLogSearch.trim()) return true;
                                            const q = changeLogSearch.trim().toLowerCase();
                                            return (
                                                (log.changedBy?.name || '').toLowerCase().includes(q) ||
                                                (log.changedBy?.eNo || '').toLowerCase().includes(q) ||
                                                (log.targetUser?.name || '').toLowerCase().includes(q) ||
                                                (log.targetUser?.eNo || '').toLowerCase().includes(q) ||
                                                (log.attendanceDate || '').toLowerCase().includes(q) ||
                                                (log.summary || '').toLowerCase().includes(q) ||
                                                (log.action || '').toLowerCase().includes(q)
                                            );
                                        });

                                        if (filteredLogs.length === 0) {
                                            return (
                                                <TableRow>
                                                    <TableCell colSpan={6} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                                                        No attendance changes recorded yet. Time edits and approvals made from now on will appear here.
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        }

                                        return filteredLogs.map((log) => {
                                            const dt = log.createdAt ? new Date(log.createdAt) : null;
                                            const changedDateStr = dt && !isNaN(dt.getTime())
                                                ? dt.toLocaleDateString('en-CA')
                                                : '-';
                                            const changedTimeStr = dt && !isNaN(dt.getTime())
                                                ? dt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })
                                                : '';

                                            const actionColors: Record<string, { bg: string; color: string; border: string }> = {
                                                'Time Edited': { bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
                                                'Approved': { bg: '#ecfdf5', color: '#047857', border: '#a7f3d0' },
                                                'Approval Revoked': { bg: '#fef3c7', color: '#b45309', border: '#fcd34d' },
                                                'Record Created': { bg: '#f0fdfa', color: '#0f766e', border: '#99f6e4' },
                                                'Record Deleted': { bg: '#fef2f2', color: '#b91c1c', border: '#fecaca' },
                                            };
                                            const badge = actionColors[log.action] || { bg: '#f1f5f9', color: '#334155', border: '#cbd5e1' };

                                            return (
                                                <TableRow key={log._id} hover>
                                                    <TableCell sx={{ whiteSpace: 'nowrap', py: 1.5 }}>
                                                        <Typography variant="body2" fontWeight={700}>
                                                            {changedDateStr}
                                                        </Typography>
                                                        <Typography variant="caption" color="text.secondary">
                                                            {changedTimeStr}
                                                        </Typography>
                                                    </TableCell>
                                                    <TableCell sx={{ py: 1.5 }}>
                                                        <Typography variant="body2" fontWeight={700}>
                                                            {log.changedBy?.name || 'Unknown User'}
                                                        </Typography>
                                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mt: 0.25 }}>
                                                            {log.changedBy?.eNo && (
                                                                <Typography variant="caption" color="text.secondary">
                                                                    {log.changedBy.eNo}
                                                                </Typography>
                                                            )}
                                                            {log.changedBy?.role && (
                                                                <Chip
                                                                    label={log.changedBy.role}
                                                                    size="small"
                                                                    sx={{
                                                                        height: 18,
                                                                        fontSize: '0.68rem',
                                                                        fontWeight: 700,
                                                                        textTransform: 'capitalize',
                                                                    }}
                                                                />
                                                            )}
                                                        </Box>
                                                    </TableCell>
                                                    <TableCell sx={{ whiteSpace: 'nowrap', py: 1.5 }}>
                                                        <Chip
                                                            label={log.action}
                                                            size="small"
                                                            sx={{
                                                                backgroundColor: badge.bg,
                                                                color: badge.color,
                                                                border: `1px solid ${badge.border}`,
                                                                fontWeight: 700,
                                                                fontSize: '0.73rem',
                                                            }}
                                                        />
                                                    </TableCell>
                                                    <TableCell sx={{ py: 1.5 }}>
                                                        <Typography variant="body2" fontWeight={700}>
                                                            {log.targetUser?.name || '-'}
                                                        </Typography>
                                                        {log.targetUser?.eNo && (
                                                            <Typography variant="caption" color="text.secondary">
                                                                {log.targetUser.eNo}
                                                            </Typography>
                                                        )}
                                                    </TableCell>
                                                    <TableCell sx={{ whiteSpace: 'nowrap', py: 1.5 }}>
                                                        <Chip
                                                            label={log.attendanceDate || '-'}
                                                            size="small"
                                                            variant="outlined"
                                                            sx={{ fontWeight: 700, fontSize: '0.75rem' }}
                                                        />
                                                    </TableCell>
                                                    <TableCell sx={{ py: 1.5, minWidth: 260 }}>
                                                        {log.changes && log.changes.length > 0 ? (
                                                            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                                                                {log.changes.map((c, idx) => (
                                                                    <Typography key={idx} variant="caption" sx={{ display: 'block', lineHeight: 1.4 }}>
                                                                        <strong>{c.field}:</strong>{' '}
                                                                        <span style={{ color: '#64748b' }}>{c.oldValue}</span>{' '}
                                                                        →{' '}
                                                                        <span style={{ fontWeight: 700, color: mode === 'dark' ? '#e2e8f0' : '#0f172a' }}>{c.newValue}</span>
                                                                    </Typography>
                                                                ))}
                                                            </Box>
                                                        ) : (
                                                            <Typography variant="caption" color="text.secondary">
                                                                {log.summary || '-'}
                                                            </Typography>
                                                        )}
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        });
                                    })()}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    )}
                </Paper>
            )}

            {/* View User Monthly Clock In/Out Logs Dialog */}
            <Dialog
                open={viewLogsOpen}
                onClose={() => setViewLogsOpen(false)}
                maxWidth="xl"
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: 3,
                        p: 1,
                        width: { xs: '96vw', md: '92vw', lg: '85vw' },
                        maxWidth: '1400px',
                    }
                }}
            >
                <DialogTitle component="div" sx={{ fontWeight: 'bold', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                    <Typography component="span" variant="h6" fontWeight="bold">
                        Monthly Clock In/Out Records ({selectedUserLogs?.eNo ? `${selectedUserLogs?.eNo} - ` : ''}{selectedUserLogs?.name})
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                        <Chip
                            label={`Leave: ${selectedUserLogs?.leaves || 0} days`}
                            size="small"
                            sx={{ fontWeight: 600, backgroundColor: '#fef3c7', color: '#92400e', border: '1px solid #fde68a' }}
                        />
                        <Chip
                            label={selectedUserLogs?.month}
                            size="small"
                            color="primary"
                            variant="outlined"
                            sx={{ fontWeight: 600 }}
                        />
                    </Box>
                </DialogTitle>
                <DialogContent dividers>
                    {loadingUserLogs ? (
                        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                            <CircularProgress sx={{ color: '#3b82f6' }} />
                        </Box>
                    ) : userLogs.length === 0 ? (
                        <Box sx={{ textAlign: 'center', py: 4, color: '#94a3b8' }}>
                            No clock-in/out records found for this user in {selectedUserLogs?.month}.
                        </Box>
                    ) : (
                        <TableContainer sx={{ maxHeight: '65vh' }}>
                            <Table size="small" stickyHeader>
                                <TableHead>
                                    <TableRow>
                                        <TableCell sx={{ fontWeight: 700 }}>Day</TableCell>
                                        <TableCell sx={{ fontWeight: 700 }}>Clock In Date</TableCell>
                                        <TableCell sx={{ fontWeight: 700 }}>Clock In</TableCell>
                                        <TableCell sx={{ fontWeight: 700 }}>Clock Out Date</TableCell>
                                        <TableCell sx={{ fontWeight: 700 }}>Clock Out</TableCell>
                                        <TableCell sx={{ fontWeight: 700 }}>Location</TableCell>
                                        <TableCell sx={{ fontWeight: 700 }}>Hour Count</TableCell>
                                        <TableCell sx={{ fontWeight: 700 }}>Extra Hours</TableCell>
                                        <TableCell sx={{ fontWeight: 700 }}>Less Hours</TableCell>
                                        <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {userLogs.map((log, idx) => {
                                        const hrs = calculateHourCount(log.clockInTime, log.clockOutTime);
                                        const clockInDateVal = log.clockInDate || log.date;
                                        const weekdayName = (() => {
                                            if (!clockInDateVal || clockInDateVal === '-') return '-';
                                            const d = new Date(clockInDateVal.slice(0, 10) + 'T00:00:00');
                                            if (isNaN(d.getTime())) return '-';
                                            return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d.getDay()];
                                        })();
                                        return (
                                            <TableRow key={`user_log_${log.id}_${idx}`} hover>
                                                <TableCell sx={{ fontSize: 13, fontWeight: 600 }}>{weekdayName}</TableCell>
                                                <TableCell sx={{ fontSize: 13, fontWeight: 600 }}>{log.clockInDate || log.date}</TableCell>
                                                <TableCell sx={{ fontSize: 13, color: '#16a34a', fontWeight: 600 }}>
                                                    {log.clockInTime || '-'}
                                                </TableCell>
                                                <TableCell sx={{ fontSize: 13, fontWeight: 600 }}>{log.clockOutDate || (log.status === 'Clocked Out' ? (log.date || '-') : '-')}</TableCell>
                                                <TableCell sx={{ fontSize: 13, color: '#dc2626', fontWeight: 600 }}>
                                                    {log.clockOutTime || '-'}
                                                </TableCell>
                                                <TableCell sx={{ fontSize: 12, color: 'text.secondary', maxWidth: 220, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                    {log.clockInLocation || log.clockOutLocation ? (
                                                        <Tooltip title={log.clockInLocation || log.clockOutLocation} arrow placement="top">
                                                            <span style={{ cursor: 'pointer' }}>
                                                                {formatShortLocation(log.clockInLocation || log.clockOutLocation)}
                                                            </span>
                                                        </Tooltip>
                                                    ) : '-'}
                                                </TableCell>
                                                {(() => {
                                                    const rowHours = getDailyRowHours(log, userLogsStatsMap);
                                                    const logDateKey = (log.clockInDate && log.clockInDate !== '-' ? log.clockInDate : log.date || '').trim();
                                                    const isExtraDay = !rowHours.needsApproval && modalSummary.extraWorkedDates.has(logDateKey);
                                                    const displayOtHours = isExtraDay
                                                        ? (rowHours.dayTotalHrs === '-' ? '0 hrs' : rowHours.dayTotalHrs)
                                                        : rowHours.otHours;
                                                    const displayLessHours = isExtraDay ? '0 hrs' : rowHours.lessHours;
                                                    const isZeroOrDash = displayLessHours === '0 hrs' || displayLessHours === '-' || displayLessHours === 'Active Session';
                                                    return (
                                                        <>
                                                            <TableCell sx={{ fontSize: 13, fontWeight: 600 }}>
                                                                {rowHours.isMultiSession ? (
                                                                    <Box>
                                                                        <Typography sx={{ fontWeight: 700, fontSize: 13, color: 'text.primary' }}>
                                                                            {rowHours.dayTotalHrs}
                                                                        </Typography>
                                                                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', fontSize: '0.72rem' }}>
                                                                            Session: {rowHours.sessionHrs}
                                                                        </Typography>
                                                                    </Box>
                                                                ) : (
                                                                    rowHours.dayTotalHrs === '-' ? '0 hrs' : rowHours.dayTotalHrs
                                                                )}
                                                            </TableCell>
                                                            <TableCell sx={{ fontSize: 13, fontWeight: 600 }}>
                                                                {displayOtHours}
                                                            </TableCell>
                                                            <TableCell sx={{ fontSize: 13, color: !isZeroOrDash ? '#dc2626' : 'text.secondary', fontWeight: 600 }}>
                                                                {displayLessHours}
                                                            </TableCell>
                                                        </>
                                                    );
                                                })()}
                                                <TableCell>
                                                    <Chip
                                                        label={log.status}
                                                        size="small"
                                                        color={log.status === 'Clocked In' ? 'success' : 'default'}
                                                        sx={{ fontSize: '0.7rem', fontWeight: 700 }}
                                                    />
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })}
                                </TableBody>
                                <TableFooter
                                    sx={{
                                        position: 'sticky',
                                        bottom: 0,
                                        zIndex: 2,
                                        backgroundColor: (theme) => theme.palette.mode === 'dark' ? '#1e293b' : '#f8fafc',
                                    }}
                                >
                                    <TableRow sx={{ borderTop: (theme) => `2px solid ${theme.palette.mode === 'dark' ? '#334155' : '#cbd5e1'}` }}>
                                        <TableCell colSpan={6} sx={{ fontWeight: 800, fontSize: 13, color: 'text.primary', py: 1.5 }}>
                                            Total ({modalSummary.daysPresent} {modalSummary.daysPresent === 1 ? 'day' : 'days'} present / {userLogs.length} records)
                                        </TableCell>
                                        <TableCell sx={{ fontWeight: 800, fontSize: 13, color: '#1e40af', py: 1.5 }}>
                                            {modalSummary.workedHours}
                                        </TableCell>
                                        <TableCell sx={{ fontWeight: 800, fontSize: 13, color: '#2563eb', py: 1.5 }}>
                                            {modalSummary.extraHours}
                                        </TableCell>
                                        <TableCell sx={{ fontWeight: 800, fontSize: 13, color: modalSummary.lessHours !== '0 hrs' && modalSummary.lessHours !== '0' && modalSummary.lessHours !== '-' ? '#dc2626' : 'text.secondary', py: 1.5 }}>
                                            {modalSummary.lessHours}
                                        </TableCell>
                                        <TableCell sx={{ py: 1.5 }}>
                                            <Chip
                                                label={modalSummary.actualOtOrLoss}
                                                size="small"
                                                sx={{
                                                    backgroundColor: modalSummary.actualOtOrLoss.startsWith('+') ? '#f0fdf4' : modalSummary.actualOtOrLoss.startsWith('-') ? '#fff1f2' : '#f8fafc',
                                                    color: modalSummary.actualOtOrLoss.startsWith('+') ? '#15803d' : modalSummary.actualOtOrLoss.startsWith('-') ? '#e11d48' : '#64748b',
                                                    fontWeight: 800,
                                                    fontSize: '0.75rem',
                                                    border: '1px solid',
                                                    borderColor: modalSummary.actualOtOrLoss.startsWith('+') ? '#bbf7d0' : modalSummary.actualOtOrLoss.startsWith('-') ? '#fecdd3' : '#e2e8f0',
                                                }}
                                            />
                                        </TableCell>
                                    </TableRow>
                                </TableFooter>
                            </Table>
                        </TableContainer>
                    )}
                </DialogContent>
                <DialogActions
                    sx={{
                        px: { xs: 2, sm: 3 },
                        py: 2,
                        backgroundColor: (theme) => theme.palette.mode === 'dark' ? '#0f172a' : '#f8fafc',
                        borderTop: (theme) => `1px solid ${theme.palette.mode === 'dark' ? '#334155' : '#e2e8f0'}`,
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 1.5,
                    }}
                >
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1.5 }}>
                        <Box
                            sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 1,
                                px: 1.75,
                                py: 0.75,
                                borderRadius: 2,
                                backgroundColor: (theme) => theme.palette.mode === 'dark' ? '#1e293b' : '#ffffff',
                                border: '1px solid',
                                borderColor: (theme) => theme.palette.mode === 'dark' ? '#334155' : '#e2e8f0',
                                boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                            }}
                        >
                            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase', fontSize: '0.68rem', letterSpacing: '0.5px' }}>
                                Days Present:
                            </Typography>
                            <Typography sx={{ fontWeight: 800, fontSize: '0.85rem', color: '#16a34a' }}>
                                {modalSummary.daysPresent} {modalSummary.daysPresent === 1 ? 'day' : 'days'}
                            </Typography>
                        </Box>

                        <Box
                            sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 1,
                                px: 1.75,
                                py: 0.75,
                                borderRadius: 2,
                                backgroundColor: (theme) => theme.palette.mode === 'dark' ? '#1e293b' : '#ffffff',
                                border: '1px solid',
                                borderColor: (theme) => theme.palette.mode === 'dark' ? '#334155' : '#e2e8f0',
                                boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                            }}
                        >
                            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase', fontSize: '0.68rem', letterSpacing: '0.5px' }}>
                                Leave Days:
                            </Typography>
                            <Typography sx={{ fontWeight: 800, fontSize: '0.85rem', color: '#d97706' }}>
                                {modalSummary.leaves} {modalSummary.leaves === 1 ? 'day' : 'days'}
                            </Typography>
                        </Box>

                        <Box
                            sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 1,
                                px: 1.75,
                                py: 0.75,
                                borderRadius: 2,
                                backgroundColor: (theme) => theme.palette.mode === 'dark' ? '#1e293b' : '#ffffff',
                                border: '1px solid',
                                borderColor: (theme) => theme.palette.mode === 'dark' ? '#334155' : '#e2e8f0',
                                boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                            }}
                        >
                            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase', fontSize: '0.68rem', letterSpacing: '0.5px' }}>
                                Total Worked:
                            </Typography>
                            <Typography sx={{ fontWeight: 800, fontSize: '0.85rem', color: '#1e40af' }}>
                                {modalSummary.workedHours}
                            </Typography>
                        </Box>

                        <Box
                            sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 1,
                                px: 1.75,
                                py: 0.75,
                                borderRadius: 2,
                                backgroundColor: (theme) => theme.palette.mode === 'dark' ? '#1e293b' : '#ffffff',
                                border: '1px solid',
                                borderColor: (theme) => theme.palette.mode === 'dark' ? '#334155' : '#e2e8f0',
                                boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                            }}
                        >
                            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase', fontSize: '0.68rem', letterSpacing: '0.5px' }}>
                                Extra Hours:
                            </Typography>
                            <Typography sx={{ fontWeight: 800, fontSize: '0.85rem', color: '#2563eb' }}>
                                {modalSummary.extraHours}
                            </Typography>
                        </Box>

                        <Box
                            sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 1,
                                px: 1.75,
                                py: 0.75,
                                borderRadius: 2,
                                backgroundColor: (theme) => theme.palette.mode === 'dark' ? '#1e293b' : '#ffffff',
                                border: '1px solid',
                                borderColor: (theme) => theme.palette.mode === 'dark' ? '#334155' : '#e2e8f0',
                                boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                            }}
                        >
                            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase', fontSize: '0.68rem', letterSpacing: '0.5px' }}>
                                Less Hours:
                            </Typography>
                            <Typography
                                sx={{
                                    fontWeight: 800,
                                    fontSize: '0.85rem',
                                    color: modalSummary.lessHours !== '0 hrs' && modalSummary.lessHours !== '0' && modalSummary.lessHours !== '-' ? '#dc2626' : 'text.secondary'
                                }}
                            >
                                {modalSummary.lessHours}
                            </Typography>
                        </Box>

                        <Box
                            sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 1,
                                px: 1.75,
                                py: 0.75,
                                borderRadius: 2,
                                backgroundColor: modalSummary.actualOtOrLoss.startsWith('+') ? '#f0fdf4' : modalSummary.actualOtOrLoss.startsWith('-') ? '#fff1f2' : (theme) => theme.palette.mode === 'dark' ? '#1e293b' : '#ffffff',
                                border: '1px solid',
                                borderColor: modalSummary.actualOtOrLoss.startsWith('+') ? '#bbf7d0' : modalSummary.actualOtOrLoss.startsWith('-') ? '#fecdd3' : (theme) => theme.palette.mode === 'dark' ? '#334155' : '#e2e8f0',
                                boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                            }}
                        >
                            <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase', fontSize: '0.68rem', letterSpacing: '0.5px' }}>
                                Net OT / Loss:
                            </Typography>
                            <Typography
                                sx={{
                                    fontWeight: 800,
                                    fontSize: '0.85rem',
                                    color: modalSummary.actualOtOrLoss.startsWith('+') ? '#15803d' : modalSummary.actualOtOrLoss.startsWith('-') ? '#e11d48' : 'text.secondary'
                                }}
                            >
                                {modalSummary.actualOtOrLoss}
                            </Typography>
                        </Box>
                    </Box>

                    <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center', flexWrap: 'wrap' }}>
                        <Button
                            onClick={handleDownloadUserAttendancePDF}
                            variant="contained"
                            disabled={downloadingUserPDF}
                            startIcon={downloadingUserPDF ? <CircularProgress size={16} sx={{ color: '#ffffff' }} /> : <PictureAsPdfIcon sx={{ fontSize: 18 }} />}
                            sx={{
                                textTransform: 'none',
                                borderRadius: 2,
                                px: 2.5,
                                py: 1,
                                fontWeight: 700,
                                backgroundColor: '#dc2626',
                                color: '#ffffff',
                                '&:hover': {
                                    backgroundColor: '#b91c1c',
                                },
                                boxShadow: '0 2px 4px rgba(220, 38, 38, 0.3)',
                            }}
                        >
                            {downloadingUserPDF ? 'Downloading...' : 'Download PDF'}
                        </Button>
                        <Button
                            onClick={handleDownloadUserAttendanceSheet}
                            variant="outlined"
                            startIcon={<DownloadIcon sx={{ fontSize: 18 }} />}
                            sx={{
                                textTransform: 'none',
                                borderRadius: 2,
                                px: 2.5,
                                py: 1,
                                fontWeight: 600,
                                borderColor: '#cbd5e1',
                                color: '#475569',
                                '&:hover': {
                                    borderColor: '#94a3b8',
                                    backgroundColor: '#f1f5f9',
                                },
                            }}
                        >
                            CSV
                        </Button>
                        <Button
                            onClick={() => setViewLogsOpen(false)}
                            variant="contained"
                            sx={{
                                textTransform: 'none',
                                borderRadius: 2,
                                px: 3,
                                py: 1,
                                fontWeight: 600,
                                boxShadow: '0 2px 4px rgba(59, 130, 246, 0.25)',
                            }}
                        >
                            Close
                        </Button>
                    </Box>
                </DialogActions>
            </Dialog>

            {/* Edit Attendance Record Dialog */}
            <Dialog
                open={editDialogOpen}
                onClose={() => setEditDialogOpen(false)}
                maxWidth="xs"
                fullWidth
                PaperProps={{
                    sx: { borderRadius: 3, p: 1 }
                }}
            >
                <DialogTitle sx={{ fontWeight: 'bold' }}>
                    Edit Attendance Record ({selectedRecord?.eNo} - {selectedRecord?.name})
                </DialogTitle>
                <DialogContent>
                    {selectedRecord?.sessions && selectedRecord.sessions.length > 1 && (
                        <Box sx={{ mb: 2, mt: 0.5 }}>
                            <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'block', mb: 0.8 }}>
                                Select Session to Edit:
                            </Typography>
                            <Box sx={{ display: 'flex', gap: 1 }}>
                                {selectedRecord.sessions.map((sess, idx) => (
                                    <Button
                                        key={sess.id || idx}
                                        size="small"
                                        variant={selectedSessionIndex === idx ? 'contained' : 'outlined'}
                                        onClick={() => {
                                            setSelectedSessionIndex(idx);
                                            setEditClockInDate(sess.clockInDate && sess.clockInDate !== '-' ? sess.clockInDate : (sess.date && sess.date !== '-' ? sess.date : selectedDailyDate));
                                            setEditClockIn(sess.clockInTime && sess.clockInTime !== '-' ? sess.clockInTime : '08:30 AM');
                                            setEditClockOutDate(sess.clockOutDate && sess.clockOutDate !== '-' ? sess.clockOutDate : selectedDailyDate);
                                            setEditClockOut(sess.clockOutTime && sess.clockOutTime !== '-' ? sess.clockOutTime : '05:30 PM');
                                            setEditStatus(sess.status === 'Clocked Out' ? 'Clocked Out' : 'Clocked In');
                                        }}
                                        sx={{
                                            textTransform: 'none',
                                            borderRadius: 2,
                                            fontWeight: 600,
                                            fontSize: '0.8rem',
                                            flex: 1,
                                            bgcolor: selectedSessionIndex === idx ? '#3b82f6' : undefined,
                                        }}
                                    >
                                        Session {idx + 1}
                                    </Button>
                                ))}
                            </Box>
                        </Box>
                    )}
                    <Box sx={{ pt: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <TextField
                            fullWidth
                            type="date"
                            label="Clock In Date"
                            value={editClockInDate}
                            onChange={(e) => setEditClockInDate(e.target.value)}
                            InputLabelProps={{ shrink: true }}
                            size="small"
                        />
                        <TextField
                            fullWidth
                            type="time"
                            label="Clock In Time"
                            value={time12To24(editClockIn)}
                            onChange={(e) => setEditClockIn(time24To12(e.target.value))}
                            InputLabelProps={{ shrink: true }}
                            inputProps={{ step: 1 }}
                            onClick={(e) => {
                                try {
                                    (e.target as any).showPicker?.();
                                } catch (err) { }
                            }}
                            sx={{
                                '& input::-webkit-calendar-picker-indicator': {
                                    cursor: 'pointer',
                                },
                            }}
                            size="small"
                        />
                        <TextField
                            fullWidth
                            type="date"
                            label="Clock Out Date"
                            value={editClockOutDate}
                            onChange={(e) => setEditClockOutDate(e.target.value)}
                            InputLabelProps={{ shrink: true }}
                            size="small"
                        />
                        <TextField
                            fullWidth
                            type="time"
                            label="Clock Out Time"
                            value={time12To24(editClockOut)}
                            onChange={(e) => setEditClockOut(time24To12(e.target.value))}
                            InputLabelProps={{ shrink: true }}
                            inputProps={{ step: 1 }}
                            onClick={(e) => {
                                try {
                                    (e.target as any).showPicker?.();
                                } catch (err) { }
                            }}
                            sx={{
                                '& input::-webkit-calendar-picker-indicator': {
                                    cursor: 'pointer',
                                },
                            }}
                            size="small"
                        />
                        <FormControl fullWidth size="small">
                            <InputLabel>Status</InputLabel>
                            <Select
                                value={editStatus}
                                label="Status"
                                onChange={(e) => setEditStatus(e.target.value as 'Clocked In' | 'Clocked Out')}
                            >
                                <MenuItem value="Clocked In">Clocked In</MenuItem>
                                <MenuItem value="Clocked Out">Clocked Out</MenuItem>
                            </Select>
                        </FormControl>

                        {isSuperAdmin && (
                            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', p: 1.5, bgcolor: '#f8fafc', borderRadius: 2, border: '1px solid #e2e8f0' }}>
                                <Box>
                                    <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.primary' }}>
                                        Super Admin Approval
                                    </Typography>
                                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                                        Approve records exceeding 19h
                                    </Typography>
                                </Box>
                                <FormControlLabel
                                    control={
                                        <Checkbox
                                            checked={editApprovedBySuperAdmin}
                                            onChange={(e) => setEditApprovedBySuperAdmin(e.target.checked)}
                                            color="success"
                                        />
                                    }
                                    label={editApprovedBySuperAdmin ? "Approved" : "Pending"}
                                    sx={{ m: 0 }}
                                />
                            </Box>
                        )}
                    </Box>
                </DialogContent>
                <DialogActions sx={{ p: 2, pt: 0 }}>
                    <Button onClick={() => setEditDialogOpen(false)} color="inherit" sx={{ textTransform: 'none' }}>
                        Cancel
                    </Button>
                    <Button
                        onClick={handleSaveEdit}
                        variant="contained"
                        disabled={savingEdit}
                        sx={{
                            borderRadius: 2,
                            textTransform: 'none',
                            background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                        }}
                    >
                        Save Changes
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Delete Attendance Confirmation Dialog */}
            <Dialog
                open={deleteDialogOpen}
                onClose={() => !deletingRecord && setDeleteDialogOpen(false)}
                maxWidth="xs"
                fullWidth
                PaperProps={{
                    sx: { borderRadius: 3, p: 1 }
                }}
            >
                <DialogTitle sx={{ fontWeight: 'bold', color: 'error.main' }}>
                    Delete Attendance Record
                </DialogTitle>
                <DialogContent>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                        Are you sure you want to delete the attendance record for{' '}
                        <strong>{recordToDelete?.name}</strong> ({recordToDelete?.eNo}) on{' '}
                        <strong>{recordToDelete?.clockInDate || recordToDelete?.date}</strong>?
                    </Typography>
                    {recordToDelete?.sessions && recordToDelete.sessions.length > 1 && (
                        <Box sx={{ my: 1.5 }}>
                            <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'block', mb: 0.8 }}>
                                Select Session to Delete:
                            </Typography>
                            <Box sx={{ display: 'flex', gap: 1 }}>
                                {recordToDelete.sessions.map((sess, idx) => (
                                    <Button
                                        key={sess.id || idx}
                                        size="small"
                                        variant={deleteSessionIndex === idx ? 'contained' : 'outlined'}
                                        color="error"
                                        onClick={() => setDeleteSessionIndex(idx)}
                                        sx={{
                                            textTransform: 'none',
                                            borderRadius: 2,
                                            fontWeight: 600,
                                            fontSize: '0.8rem',
                                            flex: 1,
                                        }}
                                    >
                                        Session {idx + 1} ({sess.clockInTime || '-'})
                                    </Button>
                                ))}
                            </Box>
                        </Box>
                    )}
                    <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                        This action cannot be undone. The attendance log will be permanently deleted and the staff member's status for this date will be reset.
                    </Typography>
                </DialogContent>
                <DialogActions sx={{ p: 2, pt: 0 }}>
                    <Button
                        onClick={() => setDeleteDialogOpen(false)}
                        color="inherit"
                        disabled={deletingRecord}
                        sx={{ textTransform: 'none' }}
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={handleDeleteConfirm}
                        variant="contained"
                        color="error"
                        disabled={deletingRecord}
                        sx={{
                            borderRadius: 2,
                            textTransform: 'none',
                        }}
                    >
                        {deletingRecord ? 'Deleting...' : 'Delete Record'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Download Attendance by Date Range Dialog */}
            <Dialog
                open={downloadRangeDialogOpen}
                onClose={() => !downloadingRange && setDownloadRangeDialogOpen(false)}
                maxWidth="sm"
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: 3,
                        p: 1,
                        boxShadow: '0 20px 40px rgba(0, 0, 0, 0.15)',
                    }
                }}
            >
                <DialogTitle sx={{ pb: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Box
                            sx={{
                                width: 40,
                                height: 40,
                                borderRadius: '10px',
                                backgroundColor: '#eff6ff',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: '#2563eb',
                            }}
                        >
                            <DateRangeIcon />
                        </Box>
                        <Box>
                            <Typography variant="h6" fontWeight="bold" sx={{ lineHeight: 1.2 }}>
                                Download Attendance by Date Range
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                                Export daily attendance records for each user in one spreadsheet
                            </Typography>
                        </Box>
                    </Box>
                    <IconButton
                        size="small"
                        disabled={downloadingRange}
                        onClick={() => setDownloadRangeDialogOpen(false)}
                        sx={{ color: 'text.secondary' }}
                    >
                        <CloseIcon fontSize="small" />
                    </IconButton>
                </DialogTitle>

                <DialogContent sx={{ py: 2 }}>
                    {rangeErrorMessage && (
                        <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
                            {rangeErrorMessage}
                        </Alert>
                    )}

                    {/* Quick Presets */}
                    <Box sx={{ mb: 2.5 }}>
                        <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary', display: 'block', mb: 1 }}>
                            Quick Date Presets:
                        </Typography>
                        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                            <Chip
                                label="This Month"
                                size="small"
                                onClick={() => handleSetPresetRange('thisMonth')}
                                variant="outlined"
                                clickable
                                sx={{ borderRadius: 1.5, fontWeight: 500, borderColor: '#cbd5e1' }}
                            />
                            <Chip
                                label="Previous Month"
                                size="small"
                                onClick={() => handleSetPresetRange('prevMonth')}
                                variant="outlined"
                                clickable
                                sx={{ borderRadius: 1.5, fontWeight: 500, borderColor: '#cbd5e1' }}
                            />
                            <Chip
                                label="Last 30 Days"
                                size="small"
                                onClick={() => handleSetPresetRange('last30')}
                                variant="outlined"
                                clickable
                                sx={{ borderRadius: 1.5, fontWeight: 500, borderColor: '#cbd5e1' }}
                            />
                            <Chip
                                label="Last 7 Days"
                                size="small"
                                onClick={() => handleSetPresetRange('last7')}
                                variant="outlined"
                                clickable
                                sx={{ borderRadius: 1.5, fontWeight: 500, borderColor: '#cbd5e1' }}
                            />
                        </Box>
                    </Box>

                    {/* Date Inputs */}
                    <Box sx={{ display: 'flex', gap: 2, mb: 2.5, flexDirection: { xs: 'column', sm: 'row' } }}>
                        <TextField
                            fullWidth
                            type="date"
                            label="Start Date"
                            value={rangeStartDate}
                            onChange={(e) => setRangeStartDate(e.target.value)}
                            InputLabelProps={{ shrink: true }}
                            size="small"
                            disabled={downloadingRange}
                        />
                        <TextField
                            fullWidth
                            type="date"
                            label="End Date"
                            value={rangeEndDate}
                            onChange={(e) => setRangeEndDate(e.target.value)}
                            InputLabelProps={{ shrink: true }}
                            size="small"
                            disabled={downloadingRange}
                        />
                    </Box>

                    {/* Staff Filter */}
                    <FormControl fullWidth size="small" sx={{ mb: 2.5 }}>
                        <InputLabel id="range-staff-filter-label">Filter Staff Member</InputLabel>
                        <Select
                            labelId="range-staff-filter-label"
                            label="Filter Staff Member"
                            value={rangeSelectedStaff}
                            onChange={(e) => setRangeSelectedStaff(e.target.value)}
                            disabled={downloadingRange}
                        >
                            <MenuItem value="ALL">
                                <strong>All Staff Members ({allStaffList.length})</strong>
                            </MenuItem>
                            {allStaffList.map((staff) => (
                                <MenuItem key={staff.id || staff.eNo || staff.email} value={staff.eNo && staff.eNo !== 'N/A' ? staff.eNo : (staff.email || staff.id)}>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                        <Chip
                                            label={staff.eNo || 'N/A'}
                                            size="small"
                                            sx={{ height: 20, fontSize: '0.7rem', fontWeight: 600 }}
                                        />
                                        <span>{staff.name}</span>
                                        {staff.email && (
                                            <Typography variant="caption" color="text.secondary">
                                                ({staff.email})
                                            </Typography>
                                        )}
                                    </Box>
                                </MenuItem>
                            ))}
                        </Select>
                    </FormControl>

                    {/* Info Card */}
                    <Box
                        sx={{
                            p: 2,
                            borderRadius: 2,
                            backgroundColor: '#f8fafc',
                            border: '1px solid #e2e8f0',
                        }}
                    >
                        <Typography variant="caption" sx={{ fontWeight: 700, color: '#334155', display: 'block', mb: 0.5 }}>
                            Report Formats:
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#64748b', display: 'block', lineHeight: 1.5 }}>
                            - <strong>Detailed Daily Sheet:</strong> Exports each staff member's daily attendance records chronologically for every single day in the date range with clock in/out times, locations, total hours, extra hours (OT), less hours, and status in one sheet.
                        </Typography>
                        <Typography variant="caption" sx={{ color: '#64748b', display: 'block', mt: 0.5, lineHeight: 1.5 }}>
                            - <strong>Date Matrix Sheet:</strong> Exports each staff member on 1 row with all dates ({rangeStartDate} to {rangeEndDate}) as columns displaying daily presence and summary totals.
                        </Typography>
                    </Box>
                </DialogContent>

                <DialogActions sx={{ p: 2, pt: 1, gap: 1, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    <Button
                        onClick={() => setDownloadRangeDialogOpen(false)}
                        disabled={downloadingRange}
                        color="inherit"
                        sx={{ textTransform: 'none', borderRadius: 2, px: 2 }}
                    >
                        Cancel
                    </Button>
                    <Button
                        variant="outlined"
                        startIcon={downloadingRange ? <CircularProgress size={16} color="inherit" /> : <DownloadIcon sx={{ fontSize: 18 }} />}
                        disabled={downloadingRange}
                        onClick={() => handleDownloadDateRangeCSV('detailed')}
                        sx={{
                            borderRadius: 2,
                            textTransform: 'none',
                            fontWeight: 600,
                            borderColor: '#2563eb',
                            color: '#2563eb',
                            px: 2,
                            '&:hover': {
                                backgroundColor: '#eff6ff',
                                borderColor: '#1d4ed8',
                            },
                        }}
                    >
                        {downloadingRange ? 'Generating...' : 'Download Detailed Sheet (CSV)'}
                    </Button>
                    <Button
                        variant="contained"
                        startIcon={downloadingRange ? <CircularProgress size={16} color="inherit" /> : <TableChartIcon sx={{ fontSize: 18 }} />}
                        disabled={downloadingRange}
                        onClick={() => handleDownloadDateRangeCSV('matrix')}
                        sx={{
                            borderRadius: 2,
                            textTransform: 'none',
                            fontWeight: 600,
                            backgroundColor: '#2563eb',
                            color: '#ffffff',
                            px: 2,
                            '&:hover': {
                                backgroundColor: '#1d4ed8',
                            },
                        }}
                    >
                        {downloadingRange ? 'Generating...' : 'Download Matrix Sheet (CSV)'}
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}
