'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
    Box,
    Typography,
    Paper,
    TextField,
    Button,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    IconButton,
    Tooltip,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Chip,
    InputAdornment,
    CircularProgress,
    Divider,
    Alert,
} from '@mui/material';
import {
    Description as DescriptionIcon,
    Visibility as ViewIcon,
    PictureAsPdf as PdfIcon,
    Print as PrintIcon,
    Edit as EditIcon,
    Delete as DeleteIcon,
    Search as SearchIcon,
    Close as CloseIcon,
    Refresh as RefreshIcon,
} from '@mui/icons-material';
import jsPDF from 'jspdf';
import { API_ENDPOINTS } from '@/config/api';

interface QuotationRecord {
    _id: string;
    quotationNo: string;
    date: string;
    dueDate: string;
    customerId?: string;
    billTo: string;
    fromLocation?: string;
    toLocation?: string;
    description?: string;
    vehicle: string;
    extraKm: string;
    extraHrs: string;
    amount: number;
    createdBy?: string;
    createdAt?: string;
}

const TERMS_AND_CONDITIONS = [
    '1. If the included package hours in the package are exceeded, additional waiting charges will apply.',
    '2. If exceeding allocated kilometers, extra kilometer charges will be added.',
    '3. The dashboard meter will always be used to calculate distance.',
    '4. Package prices will change if fuel prices increase.',
    '5. For overnight trips, driver accommodation and daily meals to be provided by customers .',
    '6. Highway tolls and parking fees should be borne by the Customer at all times as they are NOT included in this package.',
];

const formatDateYMD = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
};

const formatCurrency = (val: number | string) => {
    const num = Number(val);
    if (isNaN(num)) return '0.00';
    return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const formatRate = (val: string | number) => {
    const raw = String(val ?? '').trim();
    if (!raw) return '0.00';
    const num = Number(raw);
    return isNaN(num) ? raw : num.toFixed(2);
};

export default function QuotationsPage() {
    const today = useMemo(() => formatDateYMD(new Date()), []);
    const defaultDue = useMemo(() => {
        const d = new Date();
        d.setDate(d.getDate() + 13);
        return formatDateYMD(d);
    }, []);

    // Form state
    const [editingId, setEditingId] = useState<string | null>(null);
    const [date, setDate] = useState(today);
    const [dueDate, setDueDate] = useState(defaultDue);
    const [quotationNo, setQuotationNo] = useState('QT-0001');
    const [customerId, setCustomerId] = useState('');
    const [billTo, setBillTo] = useState('');
    const [fromLocation, setFromLocation] = useState('');
    const [toLocation, setToLocation] = useState('');
    const [description, setDescription] = useState('');
    const [vehicle, setVehicle] = useState('');
    const [extraKm, setExtraKm] = useState('');
    const [extraHrs, setExtraHrs] = useState('');
    const [amount, setAmount] = useState('');

    // Table & UI state
    const [quotations, setQuotations] = useState<QuotationRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [search, setSearch] = useState('');

    // Preview Modal
    const [previewItem, setPreviewItem] = useState<QuotationRecord | null>(null);
    const printAreaRef = useRef<HTMLDivElement | null>(null);

    const suggestNextQuotationNo = (list: QuotationRecord[]) => {
        let maxNum = 0;
        list.forEach((q) => {
            const match = String(q.quotationNo || '').match(/(\d+)/);
            if (match) {
                const n = parseInt(match[1], 10);
                if (!isNaN(n) && n > maxNum) maxNum = n;
            }
        });
        return `QT-${String(maxNum + 1).padStart(4, '0')}`;
    };

    const fetchQuotations = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('staffToken');
            const res = await fetch(API_ENDPOINTS.QUOTATIONS, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            if (res.ok) {
                const data = await res.json();
                const list = Array.isArray(data) ? data : [];
                setQuotations(list);
                if (!editingId) {
                    setQuotationNo(suggestNextQuotationNo(list));
                }
            }
        } catch (err) {
            console.error('Error fetching quotations:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchQuotations();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const resetForm = (nextList?: QuotationRecord[]) => {
        setEditingId(null);
        setDate(today);
        setDueDate(defaultDue);
        setQuotationNo(suggestNextQuotationNo(nextList ?? quotations));
        setCustomerId('');
        setBillTo('');
        setFromLocation('');
        setToLocation('');
        setDescription('');
        setVehicle('');
        setExtraKm('');
        setExtraHrs('');
        setAmount('');
        setErrorMsg('');
    };

    const handleGenerate = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg('');

        if (!quotationNo.trim() || !date || !billTo.trim() || !vehicle.trim() || !amount) {
            setErrorMsg('Please fill in Quotation No, Date, Bill To, Vehicle, and Amount.');
            return;
        }

        const numericAmount = Number(String(amount).replace(/,/g, ''));
        if (isNaN(numericAmount) || numericAmount < 0) {
            setErrorMsg('Please enter a valid numeric Amount.');
            return;
        }

        setSaving(true);
        try {
            const token = localStorage.getItem('staffToken');
            let createdBy = '';
            try {
                const u = JSON.parse(localStorage.getItem('staffUser') || '{}');
                createdBy = u.fullName || u.username || u.email || '';
            } catch (_) {}

            const payload = {
                quotationNo: quotationNo.trim(),
                date,
                dueDate,
                customerId: customerId.trim(),
                billTo: billTo.trim(),
                fromLocation: fromLocation.trim(),
                toLocation: toLocation.trim(),
                description: description.trim(),
                vehicle: vehicle.trim(),
                extraKm: formatRate(extraKm),
                extraHrs: formatRate(extraHrs),
                amount: numericAmount,
                createdBy,
            };

            const url = editingId ? `${API_ENDPOINTS.QUOTATIONS}/${editingId}` : API_ENDPOINTS.QUOTATIONS;
            const method = editingId ? 'PUT' : 'POST';

            const res = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify(payload),
            });

            if (!res.ok) {
                const errData = await res.json().catch(() => ({}));
                setErrorMsg(errData.message || 'Failed to save quotation.');
                return;
            }

            const saved: QuotationRecord = await res.json();
            const nextList = editingId
                ? quotations.map((q) => (q._id === editingId ? saved : q))
                : [saved, ...quotations];

            setQuotations(nextList);
            setPreviewItem(saved);
            resetForm(nextList);
        } catch (err) {
            console.error('Error generating quotation:', err);
            setErrorMsg('Network error. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (item: QuotationRecord) => {
        setEditingId(item._id);
        setDate(item.date || today);
        setDueDate(item.dueDate || '');
        setQuotationNo(item.quotationNo || '');
        setCustomerId(item.customerId || '');
        setBillTo(item.billTo || '');
        setFromLocation(item.fromLocation || '');
        setToLocation(item.toLocation || '');
        setDescription(item.description || '');
        setVehicle(item.vehicle || '');
        setExtraKm(item.extraKm || '');
        setExtraHrs(item.extraHrs || '');
        setAmount(String(item.amount ?? ''));
        setErrorMsg('');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Are you sure you want to delete this quotation?')) return;
        try {
            const token = localStorage.getItem('staffToken');
            const res = await fetch(`${API_ENDPOINTS.QUOTATIONS}/${id}`, {
                method: 'DELETE',
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            if (res.ok) {
                setQuotations((prev) => prev.filter((q) => q._id !== id));
                if (previewItem && previewItem._id === id) setPreviewItem(null);
            }
        } catch (err) {
            console.error('Delete quotation error:', err);
        }
    };

    // Vector PDF generator matching the exact uploaded Quotation template
    const handleDownloadPDF = (q: QuotationRecord) => {
        const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
        const pageW = doc.internal.pageSize.getWidth(); // 210
        const pageH = doc.internal.pageSize.getHeight(); // 297
        const navy: [number, number, number] = [11, 46, 89];
        const lightGray: [number, number, number] = [238, 240, 245];
        const borderGray: [number, number, number] = [203, 213, 225];
        const leftX = 12;
        const contentW = pageW - 28; // leave right navy accent bar

        // Right-side navy vertical strip
        doc.setFillColor(...navy);
        doc.rect(pageW - 12, 8, 8, pageH - 16, 'F');
        // Bottom navy accent border
        doc.rect(leftX, pageH - 12, pageW - leftX - 4, 4, 'F');

        // Top Navy Header Bar
        doc.setFillColor(...navy);
        doc.rect(leftX, 8, contentW + 4, 15, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont('times', 'bold');
        doc.setFontSize(20);
        doc.text('SENU CABS & TOURS', leftX + 6, 18);
        doc.text('QUOTATION', leftX + contentW - 2, 18, { align: 'right' });

        // Fixed Company Address (Left)
        doc.setTextColor(20, 20, 20);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        let y = 29;
        doc.text('No. 167/2/C,', leftX + 1, y); y += 5.5;
        doc.text('Hokandara North, Hokandara', leftX + 1, y); y += 5.5;
        doc.text('Phone: 0112 787 787', leftX + 1, y); y += 5.5;
        doc.text('Mobile: 0702 787 787', leftX + 1, y); y += 5.5;
        doc.text('Website: www.senucabs.com', leftX + 1, y);

        // Top-Right Metadata Box
        const metaX = leftX + contentW - 68;
        const metaY = 27;
        const metaW = 68;
        const rowH = 6.2;
        doc.setDrawColor(30, 41, 59);
        doc.setLineWidth(0.35);
        doc.rect(metaX, metaY, metaW, rowH * 4);
        const metaRows: [string, string][] = [
            ['DATE', q.date || '-'],
            ['Quotation #', q.quotationNo || '#'],
            ['CUSTOMER ID', q.customerId || ''],
            ['DUE DATE', q.dueDate || '-'],
        ];
        metaRows.forEach(([label, val], idx) => {
            const ry = metaY + idx * rowH;
            if (idx > 0) {
                doc.setDrawColor(...borderGray);
                doc.line(metaX, ry, metaX + metaW, ry);
            }
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(...navy);
            doc.setFontSize(8.5);
            doc.text(label, metaX + 2, ry + 4.3);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(20, 20, 20);
            doc.text(String(val), metaX + metaW - 2, ry + 4.3, { align: 'right' });
        });

        // BILL TO Bar
        const billY = 58;
        doc.setFillColor(...navy);
        doc.rect(leftX, billY, 108, 6.5, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.text('BILL TO', leftX + 2, billY + 4.5);

        doc.setTextColor(20, 20, 20);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10.5);
        doc.text(q.billTo || '-', leftX + 2, billY + 12);

        // Main Table Header
        const tblY = 74;
        const descW = 122;
        const taxedW = 24;
        const amtW = contentW - descW - taxedW;
        doc.setFillColor(...navy);
        doc.rect(leftX, tblY, contentW, 7, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.text('DESCRIPTION', leftX + 2, tblY + 4.8);
        doc.text('TAXED', leftX + descW + taxedW / 2, tblY + 4.8, { align: 'center' });
        doc.text('AMOUNT', leftX + descW + taxedW + amtW / 2, tblY + 4.8, { align: 'center' });

        // Route From / To
        let curY = tblY + 15;
        doc.setTextColor(15, 23, 42);
        doc.setFont('helvetica', 'bolditalic');
        doc.setFontSize(10.5);
        if (q.fromLocation) {
            doc.text(`From : ${q.fromLocation}`, leftX + 2, curY);
            curY += 6.5;
        }
        if (q.toLocation) {
            doc.text(`To     : ${q.toLocation}`, leftX + 2, curY);
            curY += 5;
        }
        if (!q.fromLocation && !q.toLocation) {
            curY += 8;
        }

        // Divider above Vehicle & Extra rates
        doc.setDrawColor(30, 41, 59);
        doc.setLineWidth(0.35);
        doc.line(leftX, curY, leftX + contentW, curY);

        const vehBoxTop = curY;
        const vehBoxH = 24;
        // Vertical separators for Taxed & Amount
        doc.line(leftX + descW, vehBoxTop, leftX + descW, vehBoxTop + vehBoxH);
        doc.line(leftX + descW + taxedW, vehBoxTop, leftX + descW + taxedW, vehBoxTop + vehBoxH);
        doc.line(leftX, vehBoxTop + vehBoxH, leftX + contentW, vehBoxTop + vehBoxH);

        // Vehicle Row
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        doc.setTextColor(15, 23, 42);
        doc.text(q.vehicle || '-', leftX + 2, vehBoxTop + 9);
        doc.text('Extra Km', leftX + 74, vehBoxTop + 9, { align: 'center' });
        doc.text('Extra Hrs', leftX + 108, vehBoxTop + 9, { align: 'center' });

        // Light gray bar for sub-row (description + extra rates + amount)
        doc.setFillColor(244, 246, 250);
        doc.rect(leftX + 0.3, vehBoxTop + 13, descW - 0.6, 8, 'F');
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        doc.text(q.description || '-', leftX + 2, vehBoxTop + 18.5);
        doc.text(formatRate(q.extraKm), leftX + 74, vehBoxTop + 18.5, { align: 'center' });
        doc.text(formatRate(q.extraHrs), leftX + 108, vehBoxTop + 18.5, { align: 'center' });

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.text(formatCurrency(q.amount), leftX + contentW - 2, vehBoxTop + 18.5, { align: 'right' });

        // Totals Block (Right side)
        const totX = leftX + descW;
        const totW = taxedW + amtW;
        let totY = vehBoxTop + vehBoxH + 6;
        const totalsRows: [string, string][] = [
            ['Subtotal', formatCurrency(q.amount)],
            ['Taxable', '0.00'],
            ['Tax rate', '0.00%'],
            ['Tax due', '0.00'],
        ];
        doc.setFontSize(9.5);
        totalsRows.forEach(([label, val]) => {
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(30, 41, 59);
            doc.text(label, totX + 2, totY);
            doc.text(val, totX + totW - 2, totY, { align: 'right' });
            totY += 6;
        });

        // TOTAL Navy Bar
        totY += 2;
        doc.setFillColor(...navy);
        doc.rect(totX, totY - 4.5, totW, 7.5, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10.5);
        doc.text('TOTAL', totX + 2, totY + 0.8);
        doc.text(formatCurrency(q.amount), totX + totW - 2, totY + 0.8, { align: 'right' });

        // Fixed Terms and Conditions
        const termsY = Math.max(totY + 14, 178);
        doc.setFillColor(...navy);
        doc.rect(leftX, termsY, contentW, 7.5, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont('times', 'bold');
        doc.setFontSize(12);
        doc.text('Terms and Conditions', leftX + contentW / 2, termsY + 5.2, { align: 'center' });

        doc.setTextColor(25, 25, 25);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.2);
        let ty = termsY + 14;
        TERMS_AND_CONDITIONS.forEach((line) => {
            const wrapped = doc.splitTextToSize(line, contentW - 4);
            doc.text(wrapped, leftX + 1.5, ty);
            ty += wrapped.length * 5.2 + 2.5;
        });

        // Fixed Footer Box
        const footY = Math.min(ty + 6, pageH - 42);
        doc.setFillColor(...lightGray);
        doc.setDrawColor(...navy);
        doc.setLineWidth(0.5);
        doc.rect(leftX, footY, contentW, 24, 'FD');

        doc.setTextColor(30, 41, 59);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        doc.text('If you have any questions about this Quotation, please contact', leftX + contentW / 2, footY + 6.5, { align: 'center' });

        doc.setTextColor(...navy);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.8);
        doc.text('Raveesha 0705361361/user20.senucabs@gmail.com', leftX + contentW / 2, footY + 12.8, { align: 'center' });

        doc.setFont('times', 'bold');
        doc.setFontSize(13.5);
        doc.text('Thank You For Your Business!', leftX + contentW / 2, footY + 20.5, { align: 'center' });

        const safeFileName = `Quotation_${(q.quotationNo || 'Senu').replace(/[^a-zA-Z0-9_-]/g, '_')}_${(q.billTo || 'Customer').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
        doc.save(safeFileName);
    };

    const handlePrint = () => {
        if (!printAreaRef.current) return;
        const win = window.open('', '_blank', 'width=900,height=1050');
        if (!win) return;
        win.document.write(`
            <html>
                <head>
                    <title>Quotation - ${previewItem?.quotationNo || ''}</title>
                    <style>
                        * { box-sizing: border-box; margin: 0; padding: 0; }
                        body { font-family: Arial, Helvetica, sans-serif; padding: 16px; background: #fff; color: #111; }
                        @media print {
                            body { padding: 0; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
                        }
                    </style>
                </head>
                <body>${printAreaRef.current.innerHTML}</body>
            </html>
        `);
        win.document.close();
        win.focus();
        setTimeout(() => {
            win.print();
        }, 250);
    };

    const filteredQuotations = useMemo(() => {
        if (!search.trim()) return quotations;
        const q = search.trim().toLowerCase();
        return quotations.filter(
            (item) =>
                (item.quotationNo || '').toLowerCase().includes(q) ||
                (item.billTo || '').toLowerCase().includes(q) ||
                (item.vehicle || '').toLowerCase().includes(q) ||
                (item.fromLocation || '').toLowerCase().includes(q) ||
                (item.toLocation || '').toLowerCase().includes(q) ||
                (item.description || '').toLowerCase().includes(q) ||
                (item.date || '').toLowerCase().includes(q)
        );
    }, [quotations, search]);

    return (
        <Box sx={{ maxWidth: 1380, mx: 'auto', pb: 6 }}>
            {/* Page Header */}
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2, mb: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <DescriptionIcon sx={{ fontSize: 32, color: '#0b2e59' }} />
                    <Box>
                        <Typography variant="h5" fontWeight={800}>
                            Quotation Generator
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            Generate Senu Cabs &amp; Tours quotations and manage customer quotation records
                        </Typography>
                    </Box>
                </Box>
            </Box>

            {/* Quotation Input Form */}
            <Paper
                elevation={0}
                sx={{
                    p: 3,
                    mb: 4,
                    borderRadius: 3,
                    border: '1px solid',
                    borderColor: 'divider',
                    boxShadow: '0 6px 18px rgba(0,0,0,0.04)',
                }}
            >
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2.5 }}>
                    <Typography variant="h6" fontWeight={700}>
                        {editingId ? `Edit Quotation (${quotationNo})` : 'New Quotation Details'}
                    </Typography>
                    {editingId && (
                        <Button size="small" variant="outlined" onClick={() => resetForm()} sx={{ textTransform: 'none', borderRadius: 2 }}>
                            Cancel Edit
                        </Button>
                    )}
                </Box>

                {errorMsg && (
                    <Alert severity="error" sx={{ mb: 2.5, borderRadius: 2 }}>
                        {errorMsg}
                    </Alert>
                )}

                <Box component="form" onSubmit={handleGenerate}>
                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
                            gap: 2,
                        }}
                    >
                        <TextField
                            label="Date"
                            type="date"
                            size="small"
                            required
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                            InputLabelProps={{ shrink: true }}
                        />
                        <TextField
                            label="Due Date"
                            type="date"
                            size="small"
                            value={dueDate}
                            onChange={(e) => setDueDate(e.target.value)}
                            InputLabelProps={{ shrink: true }}
                        />
                        <TextField
                            label="Quotation No"
                            size="small"
                            required
                            value={quotationNo}
                            onChange={(e) => setQuotationNo(e.target.value)}
                            placeholder="e.g. QT-0001"
                        />
                        <TextField
                            label="Customer ID (Optional)"
                            size="small"
                            value={customerId}
                            onChange={(e) => setCustomerId(e.target.value)}
                            placeholder="Optional"
                        />

                        <TextField
                            label="Bill To (Customer Name)"
                            size="small"
                            required
                            value={billTo}
                            onChange={(e) => setBillTo(e.target.value)}
                            placeholder="e.g. Mr Dipesh"
                        />
                        <TextField
                            label="From (Pickup Location)"
                            size="small"
                            value={fromLocation}
                            onChange={(e) => setFromLocation(e.target.value)}
                            placeholder="e.g. Colombo Bandaranaike International Airport"
                        />
                        <TextField
                            label="To (Destination / Tour)"
                            size="small"
                            value={toLocation}
                            onChange={(e) => setToLocation(e.target.value)}
                            placeholder="e.g. Sri lanka Tour"
                        />
                        <TextField
                            label="Description (Km & Hrs)"
                            size="small"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="e.g. 1200 Km & 187Hr"
                        />

                        <TextField
                            label="Vehicle"
                            size="small"
                            required
                            value={vehicle}
                            onChange={(e) => setVehicle(e.target.value)}
                            placeholder="e.g. KDH HIGH ROOF VAN | 14 Seater"
                        />
                        <TextField
                            label="Extra Km Rate"
                            size="small"
                            value={extraKm}
                            onChange={(e) => setExtraKm(e.target.value)}
                            placeholder="e.g. 148.00"
                        />
                        <TextField
                            label="Extra Hrs Rate"
                            size="small"
                            value={extraHrs}
                            onChange={(e) => setExtraHrs(e.target.value)}
                            placeholder="e.g. 540.00"
                        />
                        <TextField
                            label="Amount"
                            type="number"
                            size="small"
                            required
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            placeholder="e.g. 189600"
                            inputProps={{ step: '0.01', min: '0' }}
                        />
                    </Box>

                    <Box sx={{ mt: 3, display: 'flex', gap: 1.5, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                        <Button
                            type="button"
                            variant="outlined"
                            onClick={() => resetForm()}
                            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2 }}
                        >
                            Clear Form
                        </Button>
                        <Button
                            type="submit"
                            variant="contained"
                            disabled={saving}
                            startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <DescriptionIcon />}
                            sx={{
                                textTransform: 'none',
                                fontWeight: 700,
                                borderRadius: 2,
                                px: 3.5,
                                bgcolor: '#0b2e59',
                                '&:hover': { bgcolor: '#082344' },
                            }}
                        >
                            {saving ? 'Generating...' : editingId ? 'Update & Generate Quotation' : 'Generate Quotation'}
                        </Button>
                    </Box>
                </Box>
            </Paper>

            {/* Customer Quotations List Table */}
            <Paper
                elevation={0}
                sx={{
                    borderRadius: 3,
                    border: '1px solid',
                    borderColor: 'divider',
                    overflow: 'hidden',
                    boxShadow: '0 6px 18px rgba(0,0,0,0.04)',
                }}
            >
                <Box
                    sx={{
                        p: 2.5,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: 2,
                    }}
                >
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Typography variant="h6" fontWeight={700}>
                            Customer Quotations List
                        </Typography>
                        <Chip
                            label={`${filteredQuotations.length} Records`}
                            size="small"
                            sx={{
                                bgcolor: '#eff6ff',
                                color: '#0b2e59',
                                fontWeight: 700,
                                border: '1px solid #bfdbfe',
                            }}
                        />
                    </Box>

                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <TextField
                            size="small"
                            placeholder="Search customer, quotation #, vehicle..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            InputProps={{
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <SearchIcon fontSize="small" color="action" />
                                    </InputAdornment>
                                ),
                            }}
                            sx={{ width: { xs: '100%', sm: 280 }, '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                        />
                        <Tooltip title="Refresh List">
                            <IconButton onClick={fetchQuotations} disabled={loading}>
                                <RefreshIcon fontSize="small" />
                            </IconButton>
                        </Tooltip>
                    </Box>
                </Box>

                <Divider />

                {loading ? (
                    <Box sx={{ display: 'flex', justifyContent: 'center', p: 5 }}>
                        <CircularProgress />
                    </Box>
                ) : (
                    <TableContainer>
                        <Table size="small">
                            <TableHead>
                                <TableRow sx={{ bgcolor: 'action.hover' }}>
                                    <TableCell sx={{ fontWeight: 700, py: 1.5 }}>Quotation #</TableCell>
                                    <TableCell sx={{ fontWeight: 700, py: 1.5 }}>Date / Due Date</TableCell>
                                    <TableCell sx={{ fontWeight: 700, py: 1.5 }}>Bill To (Customer)</TableCell>
                                    <TableCell sx={{ fontWeight: 700, py: 1.5 }}>Vehicle</TableCell>
                                    <TableCell sx={{ fontWeight: 700, py: 1.5 }}>Route / Description</TableCell>
                                    <TableCell sx={{ fontWeight: 700, py: 1.5 }}>Extra Km / Hrs</TableCell>
                                    <TableCell sx={{ fontWeight: 700, py: 1.5 }} align="right">Amount</TableCell>
                                    <TableCell sx={{ fontWeight: 700, py: 1.5 }} align="center">Actions</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {filteredQuotations.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={8} align="center" sx={{ py: 5, color: 'text.secondary' }}>
                                            No quotations generated yet. Fill the form above and click &quot;Generate Quotation&quot;.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredQuotations.map((q) => (
                                        <TableRow key={q._id} hover>
                                            <TableCell sx={{ fontWeight: 700, color: '#0b2e59', whiteSpace: 'nowrap' }}>
                                                {q.quotationNo}
                                            </TableCell>
                                            <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                                <Typography variant="body2" fontWeight={600}>{q.date}</Typography>
                                                {q.dueDate && (
                                                    <Typography variant="caption" color="text.secondary">
                                                        Due: {q.dueDate}
                                                    </Typography>
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <Typography variant="body2" fontWeight={700}>{q.billTo}</Typography>
                                                {q.customerId && (
                                                    <Typography variant="caption" color="text.secondary">
                                                        ID: {q.customerId}
                                                    </Typography>
                                                )}
                                            </TableCell>
                                            <TableCell sx={{ fontWeight: 600 }}>{q.vehicle}</TableCell>
                                            <TableCell sx={{ maxWidth: 260 }}>
                                                {(q.fromLocation || q.toLocation) && (
                                                    <Typography variant="caption" display="block" fontWeight={600}>
                                                        {q.fromLocation || '-'} → {q.toLocation || '-'}
                                                    </Typography>
                                                )}
                                                {q.description && (
                                                    <Typography variant="caption" color="text.secondary" display="block">
                                                        {q.description}
                                                    </Typography>
                                                )}
                                            </TableCell>
                                            <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                                <Typography variant="caption" display="block">
                                                    Km: <strong>{formatRate(q.extraKm)}</strong>
                                                </Typography>
                                                <Typography variant="caption" display="block">
                                                    Hrs: <strong>{formatRate(q.extraHrs)}</strong>
                                                </Typography>
                                            </TableCell>
                                            <TableCell align="right" sx={{ fontWeight: 800, whiteSpace: 'nowrap' }}>
                                                {formatCurrency(q.amount)}
                                            </TableCell>
                                            <TableCell align="center" sx={{ whiteSpace: 'nowrap' }}>
                                                <Tooltip title="View Quotation Template">
                                                    <IconButton size="small" color="primary" onClick={() => setPreviewItem(q)}>
                                                        <ViewIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                                <Tooltip title="Download PDF">
                                                    <IconButton size="small" sx={{ color: '#dc2626' }} onClick={() => handleDownloadPDF(q)}>
                                                        <PdfIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                                <Tooltip title="Edit Quotation">
                                                    <IconButton size="small" color="info" onClick={() => handleEdit(q)}>
                                                        <EditIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                                <Tooltip title="Delete Quotation">
                                                    <IconButton size="small" color="error" onClick={() => handleDelete(q._id)}>
                                                        <DeleteIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </TableContainer>
                )}
            </Paper>

            {/* Generated Quotation Template Preview Dialog */}
            <Dialog
                open={!!previewItem}
                onClose={() => setPreviewItem(null)}
                maxWidth="md"
                fullWidth
            >
                <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pb: 1.5 }}>
                    <Typography variant="h6" component="span" fontWeight={700}>
                        Quotation Preview — {previewItem?.quotationNo}
                    </Typography>
                    <IconButton size="small" onClick={() => setPreviewItem(null)}>
                        <CloseIcon fontSize="small" />
                    </IconButton>
                </DialogTitle>

                <DialogContent dividers sx={{ bgcolor: '#f1f5f9', p: { xs: 1.5, sm: 3 } }}>
                    {previewItem && (
                        <div
                            ref={printAreaRef}
                            style={{
                                maxWidth: '760px',
                                margin: '0 auto',
                                background: '#ffffff',
                                color: '#111827',
                                borderRight: '26px solid #0b2e59',
                                borderBottom: '10px solid #0b2e59',
                                boxShadow: '0 8px 28px rgba(0,0,0,0.12)',
                                fontFamily: 'Arial, Helvetica, sans-serif',
                            }}
                        >
                            {/* Top Navy Header */}
                            <div
                                style={{
                                    backgroundColor: '#0b2e59',
                                    color: '#ffffff',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    padding: '12px 20px',
                                    fontFamily: 'Georgia, "Times New Roman", serif',
                                    fontWeight: 700,
                                    letterSpacing: '0.5px',
                                }}
                            >
                                <span style={{ fontSize: '26px' }}>SENU CABS &amp; TOURS</span>
                                <span style={{ fontSize: '26px' }}>QUOTATION</span>
                            </div>

                            {/* Body Container */}
                            <div style={{ padding: '14px 18px 18px' }}>
                                {/* Company Address (Fixed) + Metadata Box */}
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '16px', flexWrap: 'wrap', marginBottom: '16px' }}>
                                    <div style={{ fontSize: '12.5px', lineHeight: 1.7, color: '#111827' }}>
                                        <div>No. 167/2/C,</div>
                                        <div>Hokandara North, Hokandara</div>
                                        <div>Phone: 0112 787 787</div>
                                        <div>Mobile: 0702 787 787</div>
                                        <div>Website: www.senucabs.com</div>
                                    </div>

                                    <table
                                        style={{
                                            borderCollapse: 'collapse',
                                            width: '235px',
                                            border: '1.5px solid #1e293b',
                                            fontSize: '12px',
                                        }}
                                    >
                                        <tbody>
                                            <tr style={{ borderBottom: '1px solid #cbd5e1' }}>
                                                <td style={{ padding: '4px 8px', fontWeight: 700, color: '#0b2e59' }}>DATE</td>
                                                <td style={{ padding: '4px 8px', textAlign: 'right' }}>{previewItem.date}</td>
                                            </tr>
                                            <tr style={{ borderBottom: '1px solid #cbd5e1' }}>
                                                <td style={{ padding: '4px 8px', fontWeight: 700, color: '#0b2e59' }}>Quotation #</td>
                                                <td style={{ padding: '4px 8px', textAlign: 'right' }}>{previewItem.quotationNo}</td>
                                            </tr>
                                            <tr style={{ borderBottom: '1px solid #cbd5e1' }}>
                                                <td style={{ padding: '4px 8px', fontWeight: 700, color: '#0b2e59' }}>CUSTOMER ID</td>
                                                <td style={{ padding: '4px 8px', textAlign: 'right' }}>{previewItem.customerId || ''}</td>
                                            </tr>
                                            <tr>
                                                <td style={{ padding: '4px 8px', fontWeight: 700, color: '#0b2e59' }}>DUE DATE</td>
                                                <td style={{ padding: '4px 8px', textAlign: 'right' }}>{previewItem.dueDate || '-'}</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>

                                {/* BILL TO */}
                                <div style={{ marginBottom: '12px' }}>
                                    <div
                                        style={{
                                            backgroundColor: '#0b2e59',
                                            color: '#ffffff',
                                            fontWeight: 700,
                                            fontSize: '12.5px',
                                            padding: '4px 8px',
                                            width: '62%',
                                        }}
                                    >
                                        BILL TO
                                    </div>
                                    <div style={{ padding: '6px 4px', fontSize: '14px', fontWeight: 500 }}>
                                        {previewItem.billTo}
                                    </div>
                                </div>

                                {/* Main Description / Taxed / Amount Table */}
                                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', marginBottom: '8px' }}>
                                    <thead>
                                        <tr style={{ backgroundColor: '#0b2e59', color: '#ffffff' }}>
                                            <th style={{ textAlign: 'left', padding: '5px 8px', width: '68%' }}>DESCRIPTION</th>
                                            <th style={{ textAlign: 'center', padding: '5px 8px', width: '13%' }}>TAXED</th>
                                            <th style={{ textAlign: 'center', padding: '5px 8px', width: '19%' }}>AMOUNT</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr>
                                            <td style={{ padding: '16px 8px 10px', borderBottom: '1.5px solid #1e293b' }} colSpan={3}>
                                                {previewItem.fromLocation && (
                                                    <div style={{ fontWeight: 700, fontStyle: 'italic', marginBottom: '4px', fontSize: '14px' }}>
                                                        From : {previewItem.fromLocation}
                                                    </div>
                                                )}
                                                {previewItem.toLocation && (
                                                    <div style={{ fontWeight: 700, fontStyle: 'italic', fontSize: '14px' }}>
                                                        To &nbsp;&nbsp;&nbsp;: {previewItem.toLocation}
                                                    </div>
                                                )}
                                            </td>
                                        </tr>
                                        <tr>
                                            <td style={{ padding: '10px 8px 6px', borderRight: '1.5px solid #1e293b' }}>
                                                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', alignItems: 'center', gap: '8px' }}>
                                                    <span>{previewItem.vehicle}</span>
                                                    <span style={{ textAlign: 'center' }}>Extra Km</span>
                                                    <span style={{ textAlign: 'center' }}>Extra Hrs</span>
                                                </div>
                                            </td>
                                            <td style={{ borderRight: '1.5px solid #1e293b' }} />
                                            <td />
                                        </tr>
                                        <tr style={{ borderBottom: '1.5px solid #1e293b' }}>
                                            <td style={{ padding: '6px 8px 10px', backgroundColor: '#f4f6fa', borderRight: '1.5px solid #1e293b' }}>
                                                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', alignItems: 'center', gap: '8px' }}>
                                                    <span>{previewItem.description || '-'}</span>
                                                    <span style={{ textAlign: 'center' }}>{formatRate(previewItem.extraKm)}</span>
                                                    <span style={{ textAlign: 'center' }}>{formatRate(previewItem.extraHrs)}</span>
                                                </div>
                                            </td>
                                            <td style={{ borderRight: '1.5px solid #1e293b' }} />
                                            <td style={{ padding: '6px 8px 10px', textAlign: 'right', fontWeight: 700, fontSize: '15px' }}>
                                                {formatCurrency(previewItem.amount)}
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>

                                {/* Totals Block */}
                                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '20px' }}>
                                    <table style={{ width: '32%', minWidth: '210px', borderCollapse: 'collapse', fontSize: '12.5px' }}>
                                        <tbody>
                                            <tr>
                                                <td style={{ padding: '3px 6px' }}>Subtotal</td>
                                                <td style={{ padding: '3px 6px', textAlign: 'right' }}>{formatCurrency(previewItem.amount)}</td>
                                            </tr>
                                            <tr>
                                                <td style={{ padding: '3px 6px' }}>Taxable</td>
                                                <td style={{ padding: '3px 6px', textAlign: 'right' }}>0.00</td>
                                            </tr>
                                            <tr>
                                                <td style={{ padding: '3px 6px' }}>Tax rate</td>
                                                <td style={{ padding: '3px 6px', textAlign: 'right' }}>0.00%</td>
                                            </tr>
                                            <tr>
                                                <td style={{ padding: '3px 6px' }}>Tax due</td>
                                                <td style={{ padding: '3px 6px', textAlign: 'right' }}>0.00</td>
                                            </tr>
                                            <tr style={{ backgroundColor: '#0b2e59', color: '#ffffff', fontWeight: 700, fontSize: '14px' }}>
                                                <td style={{ padding: '6px 8px' }}>TOTAL</td>
                                                <td style={{ padding: '6px 8px', textAlign: 'right' }}>{formatCurrency(previewItem.amount)}</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>

                                {/* Fixed Terms and Conditions */}
                                <div
                                    style={{
                                        backgroundColor: '#0b2e59',
                                        color: '#ffffff',
                                        textAlign: 'center',
                                        fontFamily: 'Georgia, "Times New Roman", serif',
                                        fontWeight: 700,
                                        fontSize: '15px',
                                        padding: '5px 10px',
                                        marginBottom: '12px',
                                    }}
                                >
                                    Terms and Conditions
                                </div>
                                <div style={{ fontSize: '12.5px', lineHeight: 1.85, color: '#111827', marginBottom: '18px' }}>
                                    {TERMS_AND_CONDITIONS.map((line, i) => (
                                        <div key={i}>{line}</div>
                                    ))}
                                </div>

                                {/* Fixed Footer */}
                                <div
                                    style={{
                                        backgroundColor: '#eef0f5',
                                        borderTop: '2px solid #0b2e59',
                                        borderBottom: '1px solid #cbd5e1',
                                        textAlign: 'center',
                                        padding: '10px 14px',
                                    }}
                                >
                                    <div style={{ fontSize: '12.5px', color: '#1e293b', marginBottom: '4px' }}>
                                        If you have any questions about this Quotation, please contact
                                    </div>
                                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#0b2e59', marginBottom: '6px' }}>
                                        Raveesha 0705361361/user20.senucabs@gmail.com
                                    </div>
                                    <div
                                        style={{
                                            fontFamily: 'Georgia, "Times New Roman", serif',
                                            fontSize: '18px',
                                            fontWeight: 700,
                                            color: '#0b2e59',
                                        }}
                                    >
                                        Thank You For Your Business!
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </DialogContent>

                <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
                    <Button variant="outlined" onClick={() => setPreviewItem(null)} sx={{ textTransform: 'none', borderRadius: 2 }}>
                        Close
                    </Button>
                    <Button
                        variant="outlined"
                        startIcon={<PrintIcon />}
                        onClick={handlePrint}
                        sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2 }}
                    >
                        Print
                    </Button>
                    {previewItem && (
                        <Button
                            variant="contained"
                            startIcon={<PdfIcon />}
                            onClick={() => handleDownloadPDF(previewItem)}
                            sx={{
                                textTransform: 'none',
                                fontWeight: 700,
                                borderRadius: 2,
                                bgcolor: '#0b2e59',
                                '&:hover': { bgcolor: '#082344' },
                            }}
                        >
                            Download PDF
                        </Button>
                    )}
                </DialogActions>
            </Dialog>
        </Box>
    );
}
