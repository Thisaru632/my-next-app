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
    TablePagination,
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
    Add as AddIcon,
    DirectionsCar as CarIcon,
} from '@mui/icons-material';
import { API_ENDPOINTS } from '@/config/api';

interface QuotationVehicleItem {
    vehicle: string;
    description: string;
    extraKm: string;
    extraHrs: string;
    amount: string | number;
}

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
    subtotal?: number;
    amount: number;
    discount?: number;
    termsAndConditions?: string[];
    items?: QuotationVehicleItem[];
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

const createEmptyVehicleRow = (): QuotationVehicleItem => ({
    vehicle: '',
    description: '',
    extraKm: '',
    extraHrs: '',
    amount: '',
});

const getQuotationItems = (q: QuotationRecord): QuotationVehicleItem[] => {
    if (Array.isArray(q.items) && q.items.length > 0) {
        return q.items;
    }
    return [
        {
            vehicle: q.vehicle || '-',
            description: q.description || '',
            extraKm: q.extraKm || '0.00',
            extraHrs: q.extraHrs || '0.00',
            amount: q.amount || 0,
        },
    ];
};

const getQuotationTerms = (q: QuotationRecord): string[] => {
    if (Array.isArray(q.termsAndConditions) && q.termsAndConditions.length > 0) {
        return q.termsAndConditions;
    }
    return TERMS_AND_CONDITIONS;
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
    const [vehicleItems, setVehicleItems] = useState<QuotationVehicleItem[]>([createEmptyVehicleRow()]);
    const [discount, setDiscount] = useState('');
    const [subtotal, setSubtotal] = useState('');
    const [total, setTotal] = useState('');
    const [termsText, setTermsText] = useState(() => TERMS_AND_CONDITIONS.join('\n'));

    // Table & UI state
    const [quotations, setQuotations] = useState<QuotationRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);

    // Preview Modal
    const [previewItem, setPreviewItem] = useState<QuotationRecord | null>(null);
    const printAreaRef = useRef<HTMLDivElement | null>(null);

    const liveDiscountAmount = useMemo(() => {
        const num = Number(String(discount || '').replace(/,/g, ''));
        return isNaN(num) || num < 0 ? 0 : num;
    }, [discount]);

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

    const handleAddVehicleRow = () => {
        setVehicleItems((prev) => [...prev, createEmptyVehicleRow()]);
    };

    const handleRemoveVehicleRow = (index: number) => {
        setVehicleItems((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)));
    };

    const handleVehicleItemChange = (index: number, field: keyof QuotationVehicleItem, value: string) => {
        setVehicleItems((prev) =>
            prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
        );
    };

    const resetForm = (nextList?: QuotationRecord[]) => {
        setEditingId(null);
        setDate(today);
        setDueDate(defaultDue);
        setQuotationNo(suggestNextQuotationNo(nextList ?? quotations));
        setCustomerId('');
        setBillTo('');
        setFromLocation('');
        setToLocation('');
        setVehicleItems([createEmptyVehicleRow()]);
        setDiscount('');
        setSubtotal('');
        setTotal('');
        setTermsText(TERMS_AND_CONDITIONS.join('\n'));
        setErrorMsg('');
    };

    const handleGenerate = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg('');

        if (!quotationNo.trim() || !date || !billTo.trim()) {
            setErrorMsg('Please fill in Quotation No, Date, and Bill To.');
            return;
        }

        const cleanedItems = vehicleItems.map((it) => ({
            vehicle: String(it.vehicle || '').trim(),
            description: String(it.description || '').trim(),
            extraKm: formatRate(it.extraKm),
            extraHrs: formatRate(it.extraHrs),
            amount: Number(String(it.amount || '').replace(/,/g, '')),
        }));

        if (cleanedItems.length === 0 || cleanedItems.some((it) => !it.vehicle)) {
            setErrorMsg('Please enter a Vehicle name for every row (or remove empty rows).');
            return;
        }

        if (cleanedItems.some((it) => isNaN(it.amount) || it.amount < 0)) {
            setErrorMsg('Please enter a valid numeric Amount for every vehicle.');
            return;
        }

        const subtotalNum = Number(String(subtotal || '').replace(/,/g, ''));
        const safeSubtotal = isNaN(subtotalNum) || subtotalNum < 0 ? 0 : subtotalNum;
        const discountNum = Number(String(discount || '').replace(/,/g, ''));
        const safeDiscount = isNaN(discountNum) || discountNum < 0 ? 0 : discountNum;
        const totalNum = Number(String(total || '').replace(/,/g, ''));
        const finalTotal = isNaN(totalNum) || totalNum < 0 ? 0 : totalNum;
        const parsedTerms = termsText
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean);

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
                description: cleanedItems[0].description,
                vehicle: cleanedItems.map((it) => it.vehicle).join(', '),
                extraKm: cleanedItems[0].extraKm,
                extraHrs: cleanedItems[0].extraHrs,
                subtotal: safeSubtotal,
                amount: finalTotal,
                discount: safeDiscount,
                termsAndConditions: parsedTerms.length > 0 ? parsedTerms : TERMS_AND_CONDITIONS,
                items: cleanedItems,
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

            const savedRaw: QuotationRecord = await res.json();
            const saved: QuotationRecord = {
                ...savedRaw,
                subtotal: savedRaw.subtotal !== undefined ? savedRaw.subtotal : safeSubtotal,
                amount: savedRaw.amount !== undefined ? savedRaw.amount : finalTotal,
                discount: savedRaw.discount !== undefined ? savedRaw.discount : safeDiscount,
                termsAndConditions:
                    Array.isArray(savedRaw.termsAndConditions) && savedRaw.termsAndConditions.length > 0
                        ? savedRaw.termsAndConditions
                        : payload.termsAndConditions,
                items:
                    Array.isArray(savedRaw.items) && savedRaw.items.length > 0
                        ? savedRaw.items
                        : cleanedItems,
            };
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
        const existingItems = getQuotationItems(item).map((it) => ({
            vehicle: it.vehicle || '',
            description: it.description || '',
            extraKm: String(it.extraKm ?? ''),
            extraHrs: String(it.extraHrs ?? ''),
            amount: String(it.amount ?? ''),
        }));
        setVehicleItems(existingItems.length > 0 ? existingItems : [createEmptyVehicleRow()]);
        setDiscount(item.discount && item.discount > 0 ? String(item.discount) : '');
        setSubtotal(item.subtotal !== undefined && item.subtotal !== null ? String(item.subtotal) : '');
        setTotal(item.amount !== undefined && item.amount !== null ? String(item.amount) : '');
        setTermsText(getQuotationTerms(item).join('\n'));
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

    // Vector PDF generator matching the exact uploaded Quotation template (dynamically loads jsPDF on click)
    const handleDownloadPDF = async (q: QuotationRecord) => {
        const { default: jsPDF } = await import('jspdf');
        const items = getQuotationItems(q);
        const subtotalAmount =
            q.subtotal !== undefined && q.subtotal !== null
                ? Number(q.subtotal) || 0
                : items.reduce((sum, it) => sum + (Number(it.amount) || 0), 0);
        const discountAmount = Math.max(0, Number(q.discount) || 0);
        const totalAmount = Math.max(0, Number(q.amount) || 0);
        const termsList = getQuotationTerms(q);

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
        let curY = tblY + 14;
        doc.setTextColor(15, 23, 42);
        doc.setFont('helvetica', 'bolditalic');
        doc.setFontSize(10.5);
        if (q.fromLocation) {
            doc.text(`From : ${q.fromLocation}`, leftX + 2, curY);
            curY += 6;
        }
        if (q.toLocation) {
            doc.text(`To     : ${q.toLocation}`, leftX + 2, curY);
            curY += 4.5;
        }
        if (!q.fromLocation && !q.toLocation) {
            curY += 6;
        }

        // Divider above Vehicle rows
        doc.setDrawColor(30, 41, 59);
        doc.setLineWidth(0.35);
        doc.line(leftX, curY, leftX + contentW, curY);

        const vehBoxTop = curY;
        const perVehicleH = items.length > 3 ? 16 : 19;
        const vehBoxH = perVehicleH * items.length;

        items.forEach((item, idx) => {
            const rowTop = vehBoxTop + idx * perVehicleH;
            if (idx > 0) {
                doc.setDrawColor(...borderGray);
                doc.setLineWidth(0.25);
                doc.line(leftX, rowTop, leftX + contentW, rowTop);
            }

            // Vehicle header line
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(9.5);
            doc.setTextColor(15, 23, 42);
            doc.text(item.vehicle || '-', leftX + 2, rowTop + 6.5);
            doc.text('Extra Km', leftX + 74, rowTop + 6.5, { align: 'center' });
            doc.text('Extra Hrs', leftX + 108, rowTop + 6.5, { align: 'center' });

            // Light gray bar for sub-row (description + extra rates + amount)
            doc.setFillColor(244, 246, 250);
            doc.rect(leftX + 0.3, rowTop + 9.2, descW - 0.6, perVehicleH - 10.5, 'F');
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(9.5);
            doc.text(item.description || '-', leftX + 2, rowTop + perVehicleH - 3.2);
            doc.text(formatRate(item.extraKm), leftX + 74, rowTop + perVehicleH - 3.2, { align: 'center' });
            doc.text(formatRate(item.extraHrs), leftX + 108, rowTop + perVehicleH - 3.2, { align: 'center' });

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(10.5);
            doc.text(formatCurrency(item.amount), leftX + contentW - 2, rowTop + perVehicleH - 3.2, { align: 'right' });
        });

        // Vertical separators & bottom border for Vehicle box
        doc.setDrawColor(30, 41, 59);
        doc.setLineWidth(0.35);
        doc.line(leftX + descW, vehBoxTop, leftX + descW, vehBoxTop + vehBoxH);
        doc.line(leftX + descW + taxedW, vehBoxTop, leftX + descW + taxedW, vehBoxTop + vehBoxH);
        doc.line(leftX, vehBoxTop + vehBoxH, leftX + contentW, vehBoxTop + vehBoxH);

        // Totals Block (Right side)
        const totX = leftX + descW;
        const totW = taxedW + amtW;
        let totY = vehBoxTop + vehBoxH + 6;
        const totalsRows: [string, string][] = [
            ['Subtotal', formatCurrency(subtotalAmount)],
            ...(discountAmount > 0 ? [['Discount', `- ${formatCurrency(discountAmount)}`] as [string, string]] : []),
            ['Taxable', '0.00'],
            ['Tax rate', '0.00%'],
            ['Tax due', '0.00'],
        ];
        doc.setFontSize(9.5);
        totalsRows.forEach(([label, val]) => {
            if (label === 'Discount') {
                doc.setFont('helvetica', 'bold');
                doc.setTextColor(185, 28, 28);
            } else {
                doc.setFont('helvetica', 'normal');
                doc.setTextColor(30, 41, 59);
            }
            doc.text(label, totX + 2, totY);
            doc.text(val, totX + totW - 2, totY, { align: 'right' });
            totY += 5.6;
        });

        // TOTAL Navy Bar
        totY += 1.5;
        doc.setFillColor(...navy);
        doc.rect(totX, totY - 4.3, totW, 7.2, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10.5);
        doc.text('TOTAL', totX + 2, totY + 0.8);
        doc.text(formatCurrency(totalAmount), totX + totW - 2, totY + 0.8, { align: 'right' });

        // Fixed Terms and Conditions
        const termsY = Math.max(totY + 10, 178);
        doc.setFillColor(...navy);
        doc.rect(leftX, termsY, contentW, 7.2, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont('times', 'bold');
        doc.setFontSize(11.5);
        doc.text('Terms and Conditions', leftX + contentW / 2, termsY + 5, { align: 'center' });

        doc.setTextColor(25, 25, 25);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        let ty = termsY + 13;
        termsList.forEach((line) => {
            const wrapped = doc.splitTextToSize(line, contentW - 4);
            doc.text(wrapped, leftX + 1.5, ty);
            ty += wrapped.length * 4.8 + 2;
        });

        // Fixed Footer Box
        const footY = Math.min(ty + 4, pageH - 40);
        doc.setFillColor(...lightGray);
        doc.setDrawColor(...navy);
        doc.setLineWidth(0.5);
        doc.rect(leftX, footY, contentW, 23, 'FD');

        doc.setTextColor(30, 41, 59);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.2);
        doc.text('If you have any questions about this Quotation, please contact', leftX + contentW / 2, footY + 6.2, { align: 'center' });

        doc.setTextColor(...navy);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.text('Raveesha 0705361361/user20.senucabs@gmail.com', leftX + contentW / 2, footY + 12.2, { align: 'center' });

        doc.setFont('times', 'bold');
        doc.setFontSize(13);
        doc.text('Thank You For Your Business!', leftX + contentW / 2, footY + 19.5, { align: 'center' });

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
        return quotations.filter((item) => {
            const itemVehicles = getQuotationItems(item)
                .map((it) => `${it.vehicle} ${it.description}`)
                .join(' ')
                .toLowerCase();
            return (
                (item.quotationNo || '').toLowerCase().includes(q) ||
                (item.billTo || '').toLowerCase().includes(q) ||
                (item.vehicle || '').toLowerCase().includes(q) ||
                itemVehicles.includes(q) ||
                (item.fromLocation || '').toLowerCase().includes(q) ||
                (item.toLocation || '').toLowerCase().includes(q) ||
                (item.date || '').toLowerCase().includes(q)
            );
        });
    }, [quotations, search]);

    const paginatedQuotations = useMemo(() => {
        const start = page * rowsPerPage;
        return filteredQuotations.slice(start, start + rowsPerPage);
    }, [filteredQuotations, page, rowsPerPage]);

    useEffect(() => {
        setPage(0);
    }, [search]);

    useEffect(() => {
        const maxPage = Math.max(0, Math.ceil(filteredQuotations.length / rowsPerPage) - 1);
        if (page > maxPage) setPage(maxPage);
    }, [filteredQuotations.length, rowsPerPage, page]);

    const previewItems = previewItem ? getQuotationItems(previewItem) : [];
    const previewSubtotal =
        previewItem && previewItem.subtotal !== undefined && previewItem.subtotal !== null
            ? Number(previewItem.subtotal) || 0
            : previewItems.reduce((sum, it) => sum + (Number(it.amount) || 0), 0);
    const previewDiscount = Math.max(0, Number(previewItem?.discount) || 0);
    const previewTotal = Math.max(0, Number(previewItem?.amount) || 0);
    const previewTerms = previewItem ? getQuotationTerms(previewItem) : TERMS_AND_CONDITIONS;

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
                    {/* Customer & Trip Info */}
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
                            sx={{ gridColumn: { md: 'span 2' } }}
                        />
                        <TextField
                            label="To (Destination / Tour)"
                            size="small"
                            value={toLocation}
                            onChange={(e) => setToLocation(e.target.value)}
                            placeholder="e.g. Sri lanka Tour"
                        />
                    </Box>

                    {/* Multi-Vehicle Pricing Section */}
                    <Box
                        sx={{
                            mt: 3,
                            p: 2.5,
                            borderRadius: 2.5,
                            border: '1px solid',
                            borderColor: 'divider',
                            bgcolor: 'action.hover',
                        }}
                    >
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1.5, mb: 2 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                <CarIcon sx={{ color: '#0b2e59', fontSize: 22 }} />
                                <Typography variant="subtitle1" fontWeight={700}>
                                    Vehicles &amp; Pricing ({vehicleItems.length})
                                </Typography>
                            </Box>
                            <Button
                                type="button"
                                size="small"
                                variant="outlined"
                                startIcon={<AddIcon />}
                                onClick={handleAddVehicleRow}
                                sx={{
                                    textTransform: 'none',
                                    fontWeight: 700,
                                    borderRadius: 2,
                                    borderColor: '#0b2e59',
                                    color: '#0b2e59',
                                    '&:hover': { borderColor: '#082344', bgcolor: 'rgba(11,46,89,0.06)' },
                                }}
                            >
                                Add Another Vehicle
                            </Button>
                        </Box>

                        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                            {vehicleItems.map((item, idx) => (
                                <Paper
                                    key={idx}
                                    elevation={0}
                                    sx={{
                                        p: 1.75,
                                        borderRadius: 2,
                                        border: '1px solid',
                                        borderColor: 'divider',
                                        bgcolor: 'background.paper',
                                    }}
                                >
                                    <Box
                                        sx={{
                                            display: 'grid',
                                            gridTemplateColumns: {
                                                xs: '1fr',
                                                sm: 'repeat(2, 1fr)',
                                                md: '1.6fr 1.4fr 0.85fr 0.85fr 1fr auto',
                                            },
                                            gap: 1.5,
                                            alignItems: 'center',
                                        }}
                                    >
                                        <TextField
                                            label={`Vehicle ${idx + 1}`}
                                            size="small"
                                            required
                                            value={item.vehicle}
                                            onChange={(e) => handleVehicleItemChange(idx, 'vehicle', e.target.value)}
                                            placeholder="e.g. KDH HIGH ROOF VAN | 14 Seater"
                                        />
                                        <TextField
                                            label="Description (Km & Hrs)"
                                            size="small"
                                            value={item.description}
                                            onChange={(e) => handleVehicleItemChange(idx, 'description', e.target.value)}
                                            placeholder="e.g. 1200 Km & 187Hr"
                                        />
                                        <TextField
                                            label="Extra Km"
                                            size="small"
                                            value={item.extraKm}
                                            onChange={(e) => handleVehicleItemChange(idx, 'extraKm', e.target.value)}
                                            placeholder="148.00"
                                        />
                                        <TextField
                                            label="Extra Hrs"
                                            size="small"
                                            value={item.extraHrs}
                                            onChange={(e) => handleVehicleItemChange(idx, 'extraHrs', e.target.value)}
                                            placeholder="540.00"
                                        />
                                        <TextField
                                            label="Amount"
                                            type="number"
                                            size="small"
                                            required
                                            value={item.amount}
                                            onChange={(e) => handleVehicleItemChange(idx, 'amount', e.target.value)}
                                            placeholder="189600"
                                            inputProps={{ step: '0.01', min: '0' }}
                                        />
                                        <Tooltip title={vehicleItems.length <= 1 ? 'At least one vehicle required' : 'Remove Vehicle'}>
                                            <span>
                                                <IconButton
                                                    size="small"
                                                    color="error"
                                                    disabled={vehicleItems.length <= 1}
                                                    onClick={() => handleRemoveVehicleRow(idx)}
                                                >
                                                    <DeleteIcon fontSize="small" />
                                                </IconButton>
                                            </span>
                                        </Tooltip>
                                    </Box>
                                </Paper>
                            ))}
                        </Box>

                        {/* Discount & Live Total Bar */}
                        <Box
                            sx={{
                                mt: 2,
                                pt: 2,
                                borderTop: '1px dashed',
                                borderColor: 'divider',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                gap: 2,
                            }}
                        >
                            <TextField
                                label="Discount (Optional)"
                                type="number"
                                size="small"
                                value={discount}
                                onChange={(e) => setDiscount(e.target.value)}
                                placeholder="e.g. 5000"
                                inputProps={{ step: '0.01', min: '0' }}
                                sx={{ width: { xs: '100%', sm: 220 }, bgcolor: 'background.paper' }}
                            />

                            <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
                                <TextField
                                    label="Subtotal"
                                    type="number"
                                    size="small"
                                    value={subtotal}
                                    onChange={(e) => setSubtotal(e.target.value)}
                                    placeholder="0.00"
                                    inputProps={{ step: '0.01', min: '0' }}
                                    sx={{ width: { xs: '100%', sm: 170 }, bgcolor: 'background.paper' }}
                                />
                                {liveDiscountAmount > 0 && (
                                    <Typography variant="body2" fontWeight={600} sx={{ color: '#dc2626' }}>
                                        Discount: <strong>- {formatCurrency(liveDiscountAmount)}</strong>
                                    </Typography>
                                )}
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <Typography variant="body2" fontWeight={700} color="text.secondary">
                                        Total:
                                    </Typography>
                                    <TextField
                                        type="number"
                                        size="small"
                                        value={total}
                                        onChange={(e) => setTotal(e.target.value)}
                                        placeholder="0.00"
                                        inputProps={{ step: '0.01', min: '0' }}
                                        sx={{
                                            width: { xs: '100%', sm: 160 },
                                            '& .MuiOutlinedInput-root': {
                                                bgcolor: '#0b2e59',
                                                color: '#ffffff',
                                                fontWeight: 800,
                                                fontSize: '0.95rem',
                                                borderRadius: '9999px',
                                                px: 1,
                                                '& fieldset': { borderColor: '#0b2e59' },
                                                '&:hover fieldset': { borderColor: '#082344' },
                                                '&.Mui-focused fieldset': { borderColor: '#0b2e59' },
                                                '& input': {
                                                    textAlign: 'center',
                                                    py: 0.75,
                                                    color: '#ffffff',
                                                    fontWeight: 800,
                                                },
                                                '& input::placeholder': {
                                                    color: 'rgba(255,255,255,0.65)',
                                                    opacity: 1,
                                                },
                                            },
                                        }}
                                    />
                                </Box>
                            </Box>
                        </Box>
                    </Box>

                    {/* Editable Terms and Conditions */}
                    <Box sx={{ mt: 3 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                            <Typography variant="subtitle2" fontWeight={700}>
                                Terms and Conditions (one per line)
                            </Typography>
                            <Button
                                type="button"
                                size="small"
                                onClick={() => setTermsText(TERMS_AND_CONDITIONS.join('\n'))}
                                sx={{ textTransform: 'none', fontSize: '0.78rem', fontWeight: 600 }}
                            >
                                Reset Default Terms
                            </Button>
                        </Box>
                        <TextField
                            multiline
                            minRows={4}
                            maxRows={10}
                            fullWidth
                            size="small"
                            value={termsText}
                            onChange={(e) => setTermsText(e.target.value)}
                            placeholder="Enter each term or condition on a new line..."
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
                    <>
                    <TableContainer>
                        <Table size="small">
                            <TableHead>
                                <TableRow sx={{ bgcolor: 'action.hover' }}>
                                    <TableCell sx={{ fontWeight: 700, py: 1.5 }}>Quotation #</TableCell>
                                    <TableCell sx={{ fontWeight: 700, py: 1.5 }}>Date / Due Date</TableCell>
                                    <TableCell sx={{ fontWeight: 700, py: 1.5 }}>Bill To (Customer)</TableCell>
                                    <TableCell sx={{ fontWeight: 700, py: 1.5 }}>Vehicle(s)</TableCell>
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
                                    paginatedQuotations.map((q) => {
                                        const qItems = getQuotationItems(q);
                                        const qSubtotal = qItems.reduce((sum, it) => sum + (Number(it.amount) || 0), 0);
                                        const qDiscount = Math.max(0, Number(q.discount) || 0);
                                        const qTotal = Math.max(0, qSubtotal - qDiscount);
                                        return (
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
                                                <TableCell>
                                                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.4 }}>
                                                        {qItems.map((it, idx) => (
                                                            <Typography key={idx} variant="body2" fontWeight={600} sx={{ lineHeight: 1.3 }}>
                                                                {it.vehicle}
                                                            </Typography>
                                                        ))}
                                                    </Box>
                                                </TableCell>
                                                <TableCell sx={{ maxWidth: 260 }}>
                                                    {(q.fromLocation || q.toLocation) && (
                                                        <Typography variant="caption" display="block" fontWeight={600}>
                                                            {q.fromLocation || '-'} → {q.toLocation || '-'}
                                                        </Typography>
                                                    )}
                                                    {qItems.map((it, idx) =>
                                                        it.description ? (
                                                            <Typography key={idx} variant="caption" color="text.secondary" display="block">
                                                                {qItems.length > 1 ? `${it.vehicle}: ` : ''}{it.description}
                                                            </Typography>
                                                        ) : null
                                                    )}
                                                </TableCell>
                                                <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                                    {qItems.map((it, idx) => (
                                                        <Typography key={idx} variant="caption" display="block">
                                                            Km: <strong>{formatRate(it.extraKm)}</strong> | Hrs: <strong>{formatRate(it.extraHrs)}</strong>
                                                        </Typography>
                                                    ))}
                                                </TableCell>
                                                <TableCell align="right" sx={{ fontWeight: 800, whiteSpace: 'nowrap' }}>
                                                    <Typography variant="body2" fontWeight={800}>
                                                        {formatCurrency(qTotal)}
                                                    </Typography>
                                                    {qDiscount > 0 && (
                                                        <Typography variant="caption" sx={{ color: '#dc2626', display: 'block' }}>
                                                            Disc: -{formatCurrency(qDiscount)}
                                                        </Typography>
                                                    )}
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
                                        );
                                    })
                                )}
                            </TableBody>
                        </Table>
                    </TableContainer>
                    <TablePagination
                        component="div"
                        count={filteredQuotations.length}
                        page={page}
                        onPageChange={(_, newPage) => setPage(newPage)}
                        rowsPerPage={rowsPerPage}
                        onRowsPerPageChange={(e) => {
                            setRowsPerPage(parseInt(e.target.value, 10));
                            setPage(0);
                        }}
                        rowsPerPageOptions={[5, 10, 25, 50]}
                    />
                    </>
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

                                {/* Main Description / Taxed / Amount Table (Supports Multiple Vehicles) */}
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

                                        {previewItems.map((it, idx) => (
                                            <React.Fragment key={idx}>
                                                <tr style={idx > 0 ? { borderTop: '1px solid #cbd5e1' } : undefined}>
                                                    <td style={{ padding: '10px 8px 6px', borderRight: '1.5px solid #1e293b' }}>
                                                        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', alignItems: 'center', gap: '8px' }}>
                                                            <span>{it.vehicle}</span>
                                                            <span style={{ textAlign: 'center' }}>Extra Km</span>
                                                            <span style={{ textAlign: 'center' }}>Extra Hrs</span>
                                                        </div>
                                                    </td>
                                                    <td style={{ borderRight: '1.5px solid #1e293b' }} />
                                                    <td />
                                                </tr>
                                                <tr style={idx === previewItems.length - 1 ? { borderBottom: '1.5px solid #1e293b' } : undefined}>
                                                    <td style={{ padding: '6px 8px 10px', backgroundColor: '#f4f6fa', borderRight: '1.5px solid #1e293b' }}>
                                                        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', alignItems: 'center', gap: '8px' }}>
                                                            <span>{it.description || '-'}</span>
                                                            <span style={{ textAlign: 'center' }}>{formatRate(it.extraKm)}</span>
                                                            <span style={{ textAlign: 'center' }}>{formatRate(it.extraHrs)}</span>
                                                        </div>
                                                    </td>
                                                    <td style={{ borderRight: '1.5px solid #1e293b' }} />
                                                    <td style={{ padding: '6px 8px 10px', textAlign: 'right', fontWeight: 700, fontSize: '15px' }}>
                                                        {formatCurrency(it.amount)}
                                                    </td>
                                                </tr>
                                            </React.Fragment>
                                        ))}
                                    </tbody>
                                </table>

                                {/* Totals Block */}
                                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '20px' }}>
                                    <table style={{ width: '32%', minWidth: '210px', borderCollapse: 'collapse', fontSize: '12.5px' }}>
                                        <tbody>
                                            <tr>
                                                <td style={{ padding: '3px 6px' }}>Subtotal</td>
                                                <td style={{ padding: '3px 6px', textAlign: 'right' }}>{formatCurrency(previewSubtotal)}</td>
                                            </tr>
                                            {previewDiscount > 0 && (
                                                <tr>
                                                    <td style={{ padding: '3px 6px', color: '#b91c1c', fontWeight: 600 }}>Discount</td>
                                                    <td style={{ padding: '3px 6px', textAlign: 'right', color: '#b91c1c', fontWeight: 600 }}>
                                                        - {formatCurrency(previewDiscount)}
                                                    </td>
                                                </tr>
                                            )}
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
                                                <td style={{ padding: '6px 8px', textAlign: 'right' }}>{formatCurrency(previewTotal)}</td>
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
                                    {previewTerms.map((line, i) => (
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
