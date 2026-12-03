'use client';

import React, { useState, useEffect } from 'react';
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
    Chip,
    Divider,
    CircularProgress,
    Grid,
    Tooltip,
    Alert,
} from '@mui/material';
import {
    AccessTime as ClockIcon,
    CheckCircle as CheckCircleIcon,
    CalendarToday as CalendarIcon,
    LocationOn as LocationIcon,
    ShowChart as ShowChartIcon,
    TrendingDown as TrendingDownIcon,
    WarningAmber as WarningAmberIcon,
} from '@mui/icons-material';
import { useThemeContext } from '@/context/ThemeContext';
import { API_ENDPOINTS } from '@/config/api';
import { checkIfUserIsOnLeave, getMonthlyLeaveDaysForUser, getDailyRowHours, getSessionMinutes } from '../attendance-sheet/page';

interface AttendanceRecord {
    id: string;
    eNo: string;
    name: string;
    email: string;
    date: string;
    clockInDate?: string;
    clockOutDate?: string;
    clockInTime: string;
    clockOutTime: string;
    clockInLocation?: string;
    clockOutLocation?: string;
    status: 'Clocked In' | 'Clocked Out';
    approvedBySuperAdmin?: boolean;
}

interface MonthlySummary {
    daysPresent: number;
    daysAbsent: number;
    leaveDays: number;
    totalHours: string;
    otHours: string;
    lessHours: string;
}

const getCurrentYearMonth = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
};

const calculateHourCount = (clockInStr: string, clockOutStr: string) => {
    if (!clockInStr || !clockOutStr || clockOutStr === 'Active Session' || clockOutStr === '-') {
        return '-';
    }

    try {
        const parseTime = (timeStr: string) => {
            const date = new Date();
            const match = timeStr.match(/(\d+):(\d+)(?::(\d+))?\s*(AM|PM)?/i);
            if (!match) return null;
            let hours = parseInt(match[1], 10);
            const minutes = parseInt(match[2], 10);
            const seconds = match[3] ? parseInt(match[3], 10) : 0;
            const ampm = match[4] ? match[4].toUpperCase() : null;

            if (ampm === 'PM' && hours < 12) hours += 12;
            if (ampm === 'AM' && hours === 12) hours = 0;

            date.setHours(hours, minutes, seconds, 0);
            return date;
        };

        const inTime = parseTime(clockInStr);
        const outTime = parseTime(clockOutStr);

        if (!inTime || !outTime) return '-';

        let diffMs = outTime.getTime() - inTime.getTime();
        if (diffMs < 0) diffMs += 24 * 60 * 60 * 1000;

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

const calculateOtHours = (clockInStr: string, clockOutStr: string) => {
    if (!clockInStr || !clockOutStr || clockOutStr === 'Active Session' || clockOutStr === '-') {
        return '-';
    }

    try {
        const parseTime = (timeStr: string) => {
            const date = new Date();
            const match = timeStr.match(/(\d+):(\d+)(?::(\d+))?\s*(AM|PM)?/i);
            if (!match) return null;
            let hours = parseInt(match[1], 10);
            const minutes = parseInt(match[2], 10);
            const seconds = match[3] ? parseInt(match[3], 10) : 0;
            const ampm = match[4] ? match[4].toUpperCase() : null;

            if (ampm === 'PM' && hours < 12) hours += 12;
            if (ampm === 'AM' && hours === 12) hours = 0;

            date.setHours(hours, minutes, seconds, 0);
            return date;
        };

        const inTime = parseTime(clockInStr);
        const outTime = parseTime(clockOutStr);

        if (!inTime || !outTime) return '-';

        let diffMs = outTime.getTime() - inTime.getTime();
        if (diffMs < 0) diffMs += 24 * 60 * 60 * 1000;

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

const calculateLessHours = (clockInStr: string, clockOutStr: string) => {
    if (!clockInStr || !clockOutStr || clockOutStr === 'Active Session' || clockOutStr === '-') {
        return '-';
    }

    try {
        const parseTime = (timeStr: string) => {
            const date = new Date();
            const match = timeStr.match(/(\d+):(\d+)(?::(\d+))?\s*(AM|PM)?/i);
            if (!match) return null;
            let hours = parseInt(match[1], 10);
            const minutes = parseInt(match[2], 10);
            const seconds = match[3] ? parseInt(match[3], 10) : 0;
            const ampm = match[4] ? match[4].toUpperCase() : null;

            if (ampm === 'PM' && hours < 12) hours += 12;
            if (ampm === 'AM' && hours === 12) hours = 0;

            date.setHours(hours, minutes, seconds, 0);
            return date;
        };

        const inTime = parseTime(clockInStr);
        const outTime = parseTime(clockOutStr);

        if (!inTime || !outTime) return '-';

        let diffMs = outTime.getTime() - inTime.getTime();
        if (diffMs < 0) diffMs += 24 * 60 * 60 * 1000;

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

const formatShortLocation = (loc?: string) => {
    if (!loc) return '';
    const words = loc.trim().split(/\s+/);
    if (words.length <= 3) return loc;
    return words.slice(0, 3).join(' ') + '...';
};

export default function ViewMyAttendancePage() {
    const { mode } = useThemeContext();
    const [selectedMonth, setSelectedMonth] = useState(getCurrentYearMonth);
    const [myRecords, setMyRecords] = useState<AttendanceRecord[]>([]);
    const [summary, setSummary] = useState<MonthlySummary>({
        daysPresent: 0,
        daysAbsent: 0,
        leaveDays: 0,
        totalHours: '0 hrs',
        otHours: '0 hrs',
        lessHours: '0 hrs',
    });
    const [loading, setLoading] = useState(true);
    const [userInfo, setUserInfo] = useState<{ name: string; eNo: string; email: string } | null>(null);

    useEffect(() => {
        try {
            const userStr = localStorage.getItem('staffUser');
            if (userStr) {
                const user = JSON.parse(userStr);
                setUserInfo({
                    name: user.fullName || user.username || 'Staff Member',
                    eNo: user.eNo || 'N/A',
                    email: user.email || '',
                });
            }
        } catch (e) {
            console.error('Error reading staffUser from localStorage:', e);
        }
    }, []);

    useEffect(() => {
        if (userInfo) {
            fetchMyAttendance();
        }
    }, [selectedMonth, userInfo]);

    const fetchMyAttendance = async () => {
        if (!userInfo) return;
        setLoading(true);
        try {
            const token = localStorage.getItem('staffToken');
            const targetENo = userInfo.eNo.toLowerCase().trim();
            const targetEmail = userInfo.email.toLowerCase().trim();

            // 1. Fetch Daily Logs
            const response = await fetch(`${API_ENDPOINTS.AUTH}/attendance?month=${selectedMonth}`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            let userDailyLogs: AttendanceRecord[] = [];
            if (response.ok) {
                const allLogs: AttendanceRecord[] = await response.json();
                userDailyLogs = allLogs.filter((r) => {
                    const matchENo = r.eNo && targetENo && r.eNo.toLowerCase().trim() === targetENo;
                    const matchEmail = r.email && targetEmail && r.email.toLowerCase().trim() === targetEmail;
                    return matchENo || matchEmail;
                });
                setMyRecords(userDailyLogs);
            }

            // 2. Fetch Monthly Summary
            const monthlyRes = await fetch(`${API_ENDPOINTS.AUTH}/monthly-attendance?month=${selectedMonth}`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            if (monthlyRes.ok) {
                const monthlyData = await monthlyRes.json();
                const myMonthlyRow = monthlyData.find((m: any) => {
                    const matchENo = m.eNo && targetENo && m.eNo.toLowerCase().trim() === targetENo;
                    const matchEmail = m.email && targetEmail && m.email.toLowerCase().trim() === targetEmail;
                    return matchENo || matchEmail;
                });

                let totalFallbackLessMinutes = 0;
                const dailyFallbackMinutesMap = new Map<string, number>();
                userDailyLogs.forEach((l) => {
                    if (!l.clockInTime || !l.clockOutTime || l.clockOutTime === 'Active Session' || l.clockOutTime === '-') return;
                    const mins = getSessionMinutes(l.clockInTime, l.clockOutTime, l.clockInDate || l.date, l.clockOutDate);
                    const dateKey = (l.clockInDate && l.clockInDate !== '-' ? l.clockInDate : l.date || '').trim();
                    if (dateKey) {
                        dailyFallbackMinutesMap.set(dateKey, (dailyFallbackMinutesMap.get(dateKey) || 0) + mins);
                    }
                });

                dailyFallbackMinutesMap.forEach((dayMins) => {
                    if (dayMins > 0 && dayMins < 540) {
                        totalFallbackLessMinutes += (540 - dayMins);
                    }
                });

                const formatFallbackMinutes = (mins: number) => {
                    if (mins <= 0) return '0 hrs';
                    const hrs = Math.floor(mins / 60);
                    const m = mins % 60;
                    if (hrs === 0) return `${m}m`;
                    if (m === 0) return `${hrs}h`;
                    return `${hrs}h ${m}m`;
                };

                const resolvedLessHours = myMonthlyRow?.lessHours || formatFallbackMinutes(totalFallbackLessMinutes);
                const calculatedLeaveDays = getMonthlyLeaveDaysForUser(userInfo.eNo, selectedMonth, userInfo.email, userInfo.name);

                if (myMonthlyRow) {
                    setSummary({
                        daysPresent: myMonthlyRow.daysPresent || 0,
                        daysAbsent: myMonthlyRow.daysAbsent || 0,
                        leaveDays: calculatedLeaveDays,
                        totalHours: myMonthlyRow.totalHours || '0 hrs',
                        otHours: myMonthlyRow.otHours || '0 hrs',
                        lessHours: resolvedLessHours,
                    });
                } else {
                    const uniqueDates = new Set(userDailyLogs.map((l) => l.date));
                    setSummary({
                        daysPresent: uniqueDates.size,
                        daysAbsent: Math.max(0, 22 - uniqueDates.size),
                        leaveDays: calculatedLeaveDays,
                        totalHours: `${userDailyLogs.length * 8} hrs`,
                        otHours: '0 hrs',
                        lessHours: formatFallbackMinutes(totalFallbackLessMinutes),
                    });
                }
            }
        } catch (err) {
            console.error('Error fetching my attendance:', err);
        } finally {
            setLoading(false);
        }
    };

    const myDailyStatsMap = React.useMemo(() => {
        const stats = new Map<string, { totalMinutes: number; sessionCount: number; hasActiveSession: boolean }>();

        myRecords.forEach((r) => {
            if (!r.clockInTime || r.clockInTime === '-' || (r.status as string) === 'Not Clocked In' || (r.status as string) === 'Leave') return;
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
    }, [myRecords]);

    const todayStr = new Date().toISOString().split('T')[0];
    const todayIsLeave = userInfo ? checkIfUserIsOnLeave(userInfo.eNo, todayStr, userInfo.email, userInfo.name) : false;
    const isCurrentlyClockedIn = myRecords.some((r) => r.status === 'Clocked In');
    const displayStatus = isCurrentlyClockedIn ? 'Clocked In' : (todayIsLeave ? 'On Leave (Day Off)' : 'Clocked Out');
    const displayStatusColor = isCurrentlyClockedIn ? '#10b981' : (todayIsLeave ? '#f59e0b' : '#64748b');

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
                        background:
                            mode === 'light'
                                ? 'linear-gradient(135deg, #1e293b 0%, #475569 100%)'
                                : 'linear-gradient(135deg, #f8fafc 0%, #cbd5e1 100%)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        letterSpacing: '-0.02em',
                    }}
                >
                    View My Attendance
                </Typography>
                <Typography variant="body2" sx={{ color: 'text.secondary', mt: 1, fontWeight: 500 }}>
                    Track your personal attendance records, clock in/out times, and monthly work hours.
                </Typography>
            </Box>

            {/* Filter Bar */}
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
                    <Grid size={{ xs: 12, sm: 6, md: 4 }}>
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
                </Grid>
            </Paper>

            {/* Stats Cards Row */}
            <Grid container spacing={2} columns={{ xs: 12, sm: 12, md: 12 }} sx={{ mb: 4 }}>
                {[
                    {
                        label: 'Status',
                        value: displayStatus,
                        color: displayStatusColor,
                        icon: todayIsLeave && !isCurrentlyClockedIn ? <CalendarIcon /> : <ClockIcon />,
                    },
                    {
                        label: 'Days Present',
                        value: `${summary.daysPresent} Days`,
                        color: '#3b82f6',
                        icon: <CalendarIcon />,
                    },
                    {
                        label: 'Leave Days',
                        value: '0 Days',
                        color: '#f59e0b',
                        icon: <CalendarIcon />,
                    },
                    {
                        label: 'Total Hours Worked',
                        value: summary.totalHours,
                        color: '#8b5cf6',
                        icon: <ShowChartIcon />,
                    },
                    {
                        label: 'Extra Hours',
                        value: summary.otHours,
                        color: '#10b981',
                        icon: <CheckCircleIcon />,
                    },
                    {
                        label: 'Less Hours',
                        value: summary.lessHours,
                        color: '#ef4444',
                        icon: <TrendingDownIcon />,
                    },
                ].map((stat) => (
                    <Grid size={{ xs: 12, sm: 6, md: 2 }} key={stat.label}>
                        <Paper
                            elevation={0}
                            sx={{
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
                            <Typography variant="h5" sx={{ fontWeight: 700, color: stat.color }}>
                                {stat.value}
                            </Typography>
                        </Paper>
                    </Grid>
                ))}
            </Grid>

            {/* My Daily Attendance Table Card */}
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
                <Box sx={{ p: 3, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Typography variant="h6" fontWeight="bold">
                        My Attendance Logs ({selectedMonth})
                    </Typography>
                    {userInfo && (
                        <Chip
                            label={`${userInfo.name} (${userInfo.eNo})`}
                            size="small"
                            sx={{ fontWeight: 600, bgcolor: '#eff6ff', color: '#1d4ed8' }}
                        />
                    )}
                </Box>

                <Divider sx={{ borderColor: 'divider' }} />

                {/* Notice for >19h Records Pending Super Admin Approval */}
                {(() => {
                    const pendingCount = myRecords.filter(r => getDailyRowHours(r as any, myDailyStatsMap).needsApproval).length;
                    if (pendingCount === 0) return null;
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
                                <strong>Pending Approval:</strong> You have {pendingCount} attendance record{pendingCount === 1 ? '' : 's'} with worked hours exceeding 19 hours. This record must be approved from the Super Admin side before the hours are considered valid.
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
                        <Table sx={{ minWidth: 650 }}>
                            <TableHead>
                                <TableRow>
                                    {['Date', 'Clock In Date', 'Clock In', 'Clock Out Date', 'Clock Out', 'Hours Worked', 'Extra Hours', 'Less Hours', 'Location', 'Status'].map(
                                        (h) => (
                                            <TableCell
                                                key={h}
                                                sx={{
                                                    color: '#475569',
                                                    fontWeight: 700,
                                                    fontSize: '0.875rem',
                                                    textTransform: 'uppercase',
                                                    letterSpacing: '0.05em',
                                                    borderColor: 'divider',
                                                    py: 2,
                                                }}
                                            >
                                                {h}
                                            </TableCell>
                                        )
                                    )}
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {myRecords.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={10} align="center" sx={{ color: '#94a3b8', py: 6 }}>
                                            No attendance logs found for this month.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    myRecords.map((row) => (
                                        <TableRow
                                            key={row.id}
                                            sx={{
                                                '&:hover': { backgroundColor: 'action.hover' },
                                                '& td': { borderColor: 'divider' },
                                                transition: 'background 0.15s',
                                            }}
                                        >
                                            {/* Date */}
                                            <TableCell sx={{ color: 'text.primary', fontWeight: 600, fontSize: 13 }}>
                                                {row.date}
                                            </TableCell>

                                            {/* Clock In Date */}
                                            <TableCell sx={{ color: 'text.secondary', fontSize: 13 }}>
                                                {row.clockInDate || row.date}
                                            </TableCell>

                                            {/* Clock In */}
                                            <TableCell sx={{ color: '#10b981', fontWeight: 600, fontSize: 13 }}>
                                                {row.clockInTime}
                                            </TableCell>

                                            {/* Clock Out Date */}
                                            <TableCell sx={{ color: 'text.secondary', fontSize: 13 }}>
                                                {row.clockOutDate || (row.status === 'Clocked Out' ? row.date : '-')}
                                            </TableCell>

                                            {/* Clock Out */}
                                            <TableCell
                                                sx={{
                                                    color: row.clockOutTime === 'Active Session' ? '#3b82f6' : 'text.secondary',
                                                    fontSize: 13,
                                                    fontWeight: row.clockOutTime === 'Active Session' ? 600 : 400,
                                                }}
                                            >
                                                {row.clockOutTime}
                                            </TableCell>

                                            {/* Hours Worked, OT Hours, Less Hours */}
                                            {(() => {
                                                const rowHours = getDailyRowHours(row as any, myDailyStatsMap);
                                                const isZeroOrDash = rowHours.lessHours === '0 hrs' || rowHours.lessHours === '-' || rowHours.lessHours === 'Active Session';
                                                return (
                                                    <>
                                                        <TableCell sx={{ fontWeight: 600, color: 'text.primary', fontSize: 13 }}>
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
                                                                        Must approve from Super Admin
                                                                    </Typography>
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
                                                                </Box>
                                                            ) : rowHours.isMultiSession ? (
                                                                <Box>
                                                                    <Typography sx={{ fontWeight: 700, fontSize: 13, color: 'text.primary' }}>
                                                                        {rowHours.dayTotalHrs}
                                                                    </Typography>
                                                                    <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block', fontSize: '0.72rem' }}>
                                                                        Session: {rowHours.sessionHrs}
                                                                    </Typography>
                                                                </Box>
                                                            ) : (
                                                                rowHours.dayTotalHrs
                                                            )}
                                                        </TableCell>

                                                        {/* OT Hours */}
                                                        <TableCell sx={{ fontWeight: 600, color: rowHours.needsApproval ? '#d97706' : 'text.primary', fontSize: 13 }}>
                                                            {rowHours.needsApproval ? (
                                                                <Typography component="span" sx={{ fontSize: 12, fontWeight: 700, color: '#d97706' }}>
                                                                    Pending Approval
                                                                </Typography>
                                                            ) : (
                                                                rowHours.otHours
                                                            )}
                                                        </TableCell>

                                                        {/* Less Hours */}
                                                        <TableCell sx={{ fontWeight: 600, color: rowHours.needsApproval ? 'text.secondary' : (!isZeroOrDash ? '#dc2626' : 'text.secondary'), fontSize: 13 }}>
                                                            {rowHours.needsApproval ? '-' : rowHours.lessHours}
                                                        </TableCell>
                                                    </>
                                                );
                                            })()}

                                            {/* Location */}
                                            <TableCell sx={{ fontSize: 12, maxWidth: 220 }}>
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
                                                                    color: '#dc2626',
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
                                                                <LocationIcon sx={{ fontSize: 13, color: '#ef4444', flexShrink: 0 }} />
                                                                <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                                    <strong>Out:</strong> {formatShortLocation(row.clockOutLocation)}
                                                                </span>
                                                            </Typography>
                                                        </Tooltip>
                                                    ) : null}
                                                    {!row.clockInLocation && !row.clockOutLocation && (
                                                        <Typography variant="caption" sx={{ color: '#94a3b8' }}>
                                                            N/A
                                                        </Typography>
                                                    )}
                                                </Box>
                                            </TableCell>

                                            {/* Status */}
                                            <TableCell>
                                                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, alignItems: 'flex-start' }}>
                                                    <Chip
                                                        label={row.status}
                                                        size="small"
                                                        sx={{
                                                            fontSize: '0.75rem',
                                                            fontWeight: 700,
                                                            backgroundColor: row.status === 'Clocked In' ? '#ecfdf5' : '#f1f5f9',
                                                            color: row.status === 'Clocked In' ? '#047857' : '#475569',
                                                            border: '1px solid',
                                                            borderColor: row.status === 'Clocked In' ? '#a7f3d0' : '#cbd5e1',
                                                        }}
                                                    />
                                                    {(() => {
                                                        const rowHours = getDailyRowHours(row as any, myDailyStatsMap);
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
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </TableContainer>
                )}
            </Paper>
        </Box>
    );
}
