'use client';
import React from 'react';
import {
    Drawer,
    List,
    ListItem,
    ListItemButton,
    ListItemIcon,
    ListItemText,
    Box,
    Divider,
    Typography,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogContentText,
    DialogActions,
    Button,
    Badge,
    Collapse,
    Tooltip,
    IconButton,
} from '@mui/material';
import {
    ChevronLeft as ChevronLeftIcon,
    ChevronRight as ChevronRightIcon,
    Dashboard as DashboardIcon,
    People as PeopleIcon,
    Article as ArticleIcon,
    Logout as LogoutIcon,
    ManageAccounts as ManageAccountsIcon,
    Payments as PaymentsIcon,
    LocalOffer as LocalOfferIcon,
    MenuBook as MenuBookIcon,
    FileUpload as FileUploadIcon,
    LocationCity as LocationCityIcon,
    LocalTaxi as LocalTaxiIcon,
    DirectionsBus as DirectionsBusIcon,
    ExpandLess,
    ExpandMore,
    Link as LinkIcon,
    Gavel as GavelIcon,
    AccessTime as AccessTimeIcon,
    Assignment as AssignmentIcon,
    CalendarMonth as CalendarMonthIcon,
    EventNote as EventNoteIcon,
    Inventory as InventoryIcon,
    LocalShipping as LocalShippingIcon,
    ContactSupport as ContactSupportIcon,
} from '@mui/icons-material';
import { useRouter, usePathname } from 'next/navigation';

import { API_ENDPOINTS } from '@/config/api';

const DRAWER_WIDTH = 260;
const COLLAPSED_DRAWER_WIDTH = 72;

interface MenuItem {
    text: string;
    icon: React.ReactNode;
    path: string;
    key?: string;
}

interface AdminSidebarProps {
    mobileOpen?: boolean;
    onClose?: () => void;
    isMobile?: boolean;
    collapsed?: boolean;
    onToggleCollapse?: () => void;
}

const AdminSidebar: React.FC<AdminSidebarProps> = ({
    mobileOpen,
    onClose,
    isMobile,
    collapsed = false,
    onToggleCollapse,
}) => {
    const isCollapsedDesktop = !isMobile && collapsed;
    const currentWidth = isCollapsedDesktop ? COLLAPSED_DRAWER_WIDTH : DRAWER_WIDTH;
    const router = useRouter();
    const pathname = usePathname();

    const menuItems: MenuItem[] = [
        { text: 'Dashboard', icon: <DashboardIcon />, path: '/staff', key: 'dashboard' },
        { text: 'Dispatch View', icon: <LocalShippingIcon />, path: '/staff/dispatch-view', key: 'dashboard' },
        { text: 'Driver Database', icon: <ContactSupportIcon />, path: '/staff/inquiry-view', key: 'dashboard' },
        { text: 'Clock in /out', icon: <AccessTimeIcon />, path: '/staff/clock-in-out', key: 'dashboard' },
        { text: 'View My Attendance', icon: <AssignmentIcon />, path: '/staff/my-attendance', key: 'dashboard' },
        { text: 'Lead Info', icon: <PeopleIcon />, path: '/staff/leads', key: 'leads' },
        { text: 'CMS', icon: <ArticleIcon />, path: '/staff/cms', key: 'cms' },
        { text: 'User Manage', icon: <ManageAccountsIcon />, path: '/staff/user_manage', key: 'userManagement' },
        { text: 'Web Users', icon: <PeopleIcon />, path: '/staff/web_users', key: 'userManagement' }, // Share permission with user management
        { text: 'Rate Card Manage', icon: <PaymentsIcon />, path: '/staff/rate_card_manage', key: 'rateCardManage' },
        { text: 'Staff Guide', icon: <MenuBookIcon />, path: '/staff/staff-guide', key: 'dashboard' }, // Always allow if they have dashboard access
        { text: 'Manage Guides', icon: <FileUploadIcon />, path: '/staff/staff-guide/manage', key: 'staffGuideManage' },
        { text: 'Vehicle Registrations', icon: <DirectionsBusIcon />, path: '/staff/vehicle-registrations', key: 'vehicleRegistration' },
        { text: 'Super Team', icon: <DirectionsBusIcon />, path: '/staff/super-team', key: 'dashboard' },
        { text: 'Cab Service', icon: <LocalTaxiIcon />, path: '/staff/cab-service', key: 'cabService' },
        { text: 'Office Assets Manage', icon: <InventoryIcon />, path: '/staff/office-assets-manage', key: 'dashboard' },
        { text: 'Attendance Sheet', icon: <AssignmentIcon />, path: '/staff/attendance-sheet', key: 'hrSection' },
        { text: 'Staff Working Schedule', icon: <CalendarMonthIcon />, path: '/staff/working-schedule', key: 'hrSection' },
        { text: 'Leave Management', icon: <EventNoteIcon />, path: '/staff/leave-management', key: 'hrSection' },
        { text: 'Links', icon: <LinkIcon />, path: '/staff/links', key: 'dashboard' },
        { text: 'Tenders', icon: <GavelIcon />, path: 'https://tender-monitoring-tau.vercel.app/', key: 'dashboard' },
    ];


    const [allowedItems, setAllowedItems] = React.useState<MenuItem[]>([]);
    const [logoutDialogOpen, setLogoutDialogOpen] = React.useState(false);
    const [pendingRegCount, setPendingRegCount] = React.useState(0);
    const [unpickedLeadsCount, setUnpickedLeadsCount] = React.useState(0);
    const [webPortalOpen, setWebPortalOpen] = React.useState(true);
    const [adminPortalOpen, setAdminPortalOpen] = React.useState(true);
    const [myAttendanceOpen, setMyAttendanceOpen] = React.useState(true);
    const [hrOpen, setHrOpen] = React.useState(true);
    const [assetManagementOpen, setAssetManagementOpen] = React.useState(true);

    const fetchPendingCount = async () => {
        try {
            const response = await fetch(`${API_ENDPOINTS.VEHICLE_REGISTRATIONS}/pending-count`);
            if (response.ok) {
                const data = await response.json();
                setPendingRegCount(data.count || 0);
            }
        } catch (error) {}
    };

    const fetchUnpickedCount = async () => {
        try {
            const response = await fetch(`${API_ENDPOINTS.BOOKINGS}/unpicked-count`);
            if (response.ok) {
                const data = await response.json();
                setUnpickedLeadsCount(data.count || 0);
            }
        } catch (error) {}
    };

    React.useEffect(() => {
        const canSeeVehicleReg = allowedItems.some((i) => i.text === 'Vehicle Registrations');
        const canSeeLeadInfo = allowedItems.some((i) => i.text === 'Lead Info');
        if (!canSeeVehicleReg && !canSeeLeadInfo) return;

        const pollCounts = () => {
            if (typeof document !== 'undefined' && document.hidden) return;
            if (canSeeVehicleReg) fetchPendingCount();
            if (canSeeLeadInfo) fetchUnpickedCount();
        };

        const handleVisibilityChange = () => {
            if (!document.hidden) {
                pollCounts();
            }
        };

        pollCounts();
        document.addEventListener('visibilitychange', handleVisibilityChange);
        const interval = setInterval(pollCounts, 60000);
        return () => {
            clearInterval(interval);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, [allowedItems]);

    React.useEffect(() => {
        const userStr = localStorage.getItem('staffUser');
        if (userStr) {
            try {
                const user = JSON.parse(userStr);
                const role = (user.role || '').toLowerCase();
                const isSuperAdmin = role === 'superadmin';
                const isAdmin = role === 'admin';
                const isAdminUser = isSuperAdmin || isAdmin;
                const userEmail = (user.email || '').toLowerCase().trim();
                const userUsername = (user.username || '').toLowerCase().trim();
                const isCallCenterScheduleUser = userEmail === 'user05.senucabs@gmail.com' || userUsername === 'user05.senucabs@gmail.com';

                if (isSuperAdmin) {
                    setAllowedItems(menuItems);
                } else if (user.permissions) {
                    const filtered = menuItems.filter(item => {
                        // Attendance Sheet (Daily Attendance): only admin users can view, and admin users must be able to view
                        if (item.text === 'Attendance Sheet') {
                            return isAdminUser;
                        }
                        // Leave Management: all staff users must be able to view and request leaves
                        if (item.text === 'Leave Management') {
                            return true;
                        }
                        // Staff Working Schedule (Call Center Schedule section): allow user05.senucabs@gmail.com
                        if (item.text === 'Staff Working Schedule' && isCallCenterScheduleUser) {
                            return true;
                        }
                        return user.permissions[item.key as keyof typeof user.permissions];
                    });
                    // Ensure Attendance Sheet is included for admin users even if hrSection is not set
                    if (isAdminUser && !filtered.some(i => i.text === 'Attendance Sheet')) {
                        const attItem = menuItems.find(i => i.text === 'Attendance Sheet');
                        if (attItem) filtered.push(attItem);
                    }
                    // Ensure Leave Management is included for all staff users
                    if (!filtered.some(i => i.text === 'Leave Management')) {
                        const leaveItem = menuItems.find(i => i.text === 'Leave Management');
                        if (leaveItem) filtered.push(leaveItem);
                    }
                    // Ensure Staff Working Schedule is included for user05.senucabs@gmail.com
                    if (isCallCenterScheduleUser && !filtered.some(i => i.text === 'Staff Working Schedule')) {
                        const schedItem = menuItems.find(i => i.text === 'Staff Working Schedule');
                        if (schedItem) filtered.push(schedItem);
                    }
                    setAllowedItems(filtered);
                } else {
                    // Fallback for older users without permissions object
                    const fallback = menuItems.filter(i => i.key === 'dashboard');
                    if (isAdminUser) {
                        const attItem = menuItems.find(i => i.text === 'Attendance Sheet');
                        if (attItem) fallback.push(attItem);
                    }
                    const leaveItem = menuItems.find(i => i.text === 'Leave Management');
                    if (leaveItem && !fallback.some(i => i.text === 'Leave Management')) fallback.push(leaveItem);
                    if (isCallCenterScheduleUser) {
                        const schedItem = menuItems.find(i => i.text === 'Staff Working Schedule');
                        if (schedItem && !fallback.some(i => i.text === 'Staff Working Schedule')) fallback.push(schedItem);
                    }
                    setAllowedItems(fallback);
                }
            } catch (e) {
                console.error('Error parsing user for sidebar:', e);
            }
        }
    }, []);

    const handleNavigation = (path: string) => {
        if (path.startsWith('http')) {
            window.open(path, '_blank');
        } else {
            router.push(path);
        }
        if (isMobile && onClose) onClose();
    };

    const webPortalItems = ['Dashboard', 'Dispatch View', 'Driver Database', 'Lead Info', 'CMS', 'Web Users', 'Rate Card Manage', 'Super Team'];
    const myAttendanceItems = ['Clock in /out', 'View My Attendance', 'My Attendance'];
    const hrItems = ['Attendance Sheet', 'Staff Working Schedule', 'Leave Management'];
    const assetManagementItems = ['Vehicle Registrations', 'Cab Service', 'Office Assets Manage'];

    const renderMenuItem = (item: MenuItem) => {
        const isActive = pathname === item.path;
        const button = (
            <ListItemButton
                onClick={() => handleNavigation(item.path)}
                sx={{
                    borderRadius: '8px',
                    py: 0.75,
                    px: isCollapsedDesktop ? 1 : 1.5,
                    justifyContent: isCollapsedDesktop ? 'center' : 'flex-start',
                    backgroundColor: isActive ? 'action.selected' : 'transparent',
                    '&:hover': {
                        backgroundColor: isActive ? 'action.selected' : 'action.hover',
                    },
                    transition: 'all 0.15s ease-in-out',
                }}
            >
                <ListItemIcon
                    sx={{
                        color: isActive ? 'primary.main' : 'text.secondary',
                        minWidth: isCollapsedDesktop ? 0 : 32,
                        justifyContent: 'center',
                        '& .MuiSvgIcon-root': { fontSize: 18 }
                    }}
                >
                    {item.text === 'Vehicle Registrations' ? (
                        <Badge badgeContent={pendingRegCount} color="error" sx={{ '& .MuiBadge-badge': { fontSize: 10, height: 16, minWidth: 16, px: 0.5 } }}>
                            {item.icon}
                        </Badge>
                    ) : item.text === 'Lead Info' ? (
                        <Badge badgeContent={unpickedLeadsCount} color="error" sx={{ '& .MuiBadge-badge': { fontSize: 10, height: 16, minWidth: 16, px: 0.5 } }}>
                            {item.icon}
                        </Badge>
                    ) : (
                        item.icon
                    )}
                </ListItemIcon>
                {!isCollapsedDesktop && (
                    <ListItemText
                        primary={item.text}
                        primaryTypographyProps={{
                            fontSize: '13.5px',
                            fontWeight: isActive ? 600 : 450,
                            color: isActive ? 'primary.main' : 'text.primary',
                            letterSpacing: '-0.01em',
                            whiteSpace: 'nowrap',
                        }}
                    />
                )}
            </ListItemButton>
        );

        return (
            <ListItem key={item.text} disablePadding sx={{ mb: 0.25, display: 'block' }}>
                {isCollapsedDesktop ? (
                    <Tooltip title={item.text} placement="right" arrow>
                        {button}
                    </Tooltip>
                ) : (
                    button
                )}
            </ListItem>
        );
    };

    const drawerContent = (
        <>
            {/* Header/Logo Section */}
            <Box sx={{
                p: isCollapsedDesktop ? 1.5 : 2,
                display: 'flex',
                alignItems: 'center',
                justifyContent: isCollapsedDesktop ? 'center' : 'space-between',
                borderBottom: '1px solid',
                borderColor: 'divider',
                minHeight: 56,
            }}>
                {!isCollapsedDesktop && (
                    <Typography variant="h6" fontWeight="700" color="inherit" sx={{ fontSize: '0.95rem', letterSpacing: '0.02em', whiteSpace: 'nowrap' }}>
                        Admin Portal
                    </Typography>
                )}
                {onToggleCollapse && (
                    <Tooltip title={isCollapsedDesktop ? "Expand sidebar" : "Compress sidebar"} placement={isCollapsedDesktop ? "right" : "bottom"}>
                        <IconButton
                            onClick={onToggleCollapse}
                            size="small"
                            sx={{
                                color: 'text.secondary',
                                '&:hover': { color: 'primary.main', bgcolor: 'action.hover' }
                            }}
                        >
                            {isCollapsedDesktop ? <ChevronRightIcon fontSize="small" /> : <ChevronLeftIcon fontSize="small" />}
                        </IconButton>
                    </Tooltip>
                )}
            </Box>

            {/* Main Menu Items */}
            {isCollapsedDesktop ? (
                <Box sx={{ flexGrow: 1, overflowY: 'auto', py: 1, px: 1 }}>
                    <List disablePadding>
                        {allowedItems
                            .filter(item => webPortalItems.includes(item.text))
                            .map(renderMenuItem)}
                    </List>
                    <Divider sx={{ my: 1, mx: 0.5 }} />
                    <List disablePadding>
                        {allowedItems
                            .filter(item => !webPortalItems.includes(item.text))
                            .map(renderMenuItem)}
                    </List>
                </Box>
            ) : (
                <Box sx={{ flexGrow: 1, overflowY: 'auto', py: 1 }}>
                    <ListItemButton onClick={() => setWebPortalOpen(!webPortalOpen)} sx={{ py: 0.75, px: 2, borderRadius: '8px', mx: 1, mb: 0.25, justifyContent: 'space-between' }}>
                        <ListItemText 
                            primary="Web Portal" 
                            primaryTypographyProps={{ fontSize: '13.5px', color: 'text.primary', fontWeight: 600, letterSpacing: '-0.01em' }} 
                        />
                        {webPortalOpen ? <ExpandLess sx={{ color: 'text.secondary', fontSize: 18 }} /> : <ExpandMore sx={{ color: 'text.secondary', fontSize: 18 }} />}
                    </ListItemButton>
                    <Collapse in={webPortalOpen} timeout="auto" unmountOnExit>
                        <List sx={{ px: 1.5, pt: 0, pb: 0.5 }}>
                            {allowedItems
                                .filter(item => webPortalItems.includes(item.text))
                                .map(renderMenuItem)}
                        </List>
                    </Collapse>

                    <Divider sx={{ my: 1, mx: 2 }} />

                    <ListItemButton onClick={() => setAdminPortalOpen(!adminPortalOpen)} sx={{ py: 0.75, px: 2, borderRadius: '8px', mx: 1, mb: 0.25, justifyContent: 'space-between' }}>
                        <ListItemText 
                            primary="Admin Portal" 
                            primaryTypographyProps={{ fontSize: '13.5px', color: 'text.primary', fontWeight: 600, letterSpacing: '-0.01em' }} 
                        />
                        {adminPortalOpen ? <ExpandLess sx={{ color: 'text.secondary', fontSize: 18 }} /> : <ExpandMore sx={{ color: 'text.secondary', fontSize: 18 }} />}
                    </ListItemButton>
                    <Collapse in={adminPortalOpen} timeout="auto" unmountOnExit>
                        <List sx={{ px: 1.5, pt: 0, pb: 0.5 }}>
                            {allowedItems
                                .filter(item => !webPortalItems.includes(item.text) && !hrItems.includes(item.text) && !myAttendanceItems.includes(item.text) && !assetManagementItems.includes(item.text))
                                .map(renderMenuItem)}

                            {/* Asset Management Dropdown Section inside Admin Portal */}
                            {allowedItems.some(item => assetManagementItems.includes(item.text)) && (
                                <>
                                    <ListItemButton onClick={() => setAssetManagementOpen(!assetManagementOpen)} sx={{ py: 0.5, px: 1.5, borderRadius: '8px', mt: 0.5, mb: 0.25, backgroundColor: 'action.hover' }}>
                                        <ListItemText 
                                            primary="Asset Management" 
                                            primaryTypographyProps={{ fontSize: '13px', color: 'primary.main', fontWeight: 600 }} 
                                        />
                                        {assetManagementOpen ? <ExpandLess sx={{ color: 'primary.main', fontSize: 18 }} /> : <ExpandMore sx={{ color: 'primary.main', fontSize: 18 }} />}
                                    </ListItemButton>
                                    <Collapse in={assetManagementOpen} timeout="auto" unmountOnExit>
                                        <List sx={{ pl: 1, pt: 0, pb: 0 }}>
                                            {allowedItems
                                                .filter(item => assetManagementItems.includes(item.text))
                                                .map(renderMenuItem)}
                                        </List>
                                    </Collapse>
                                </>
                            )}

                            {/* My Attendance Dropdown Section inside Admin Portal */}
                            {allowedItems.some(item => myAttendanceItems.includes(item.text)) && (
                                <>
                                    <ListItemButton onClick={() => setMyAttendanceOpen(!myAttendanceOpen)} sx={{ py: 0.5, px: 1.5, borderRadius: '8px', mt: 0.5, mb: 0.25, backgroundColor: 'action.hover' }}>
                                        <ListItemText 
                                            primary="My Attendance" 
                                            primaryTypographyProps={{ fontSize: '13px', color: 'primary.main', fontWeight: 600 }} 
                                        />
                                        {myAttendanceOpen ? <ExpandLess sx={{ color: 'primary.main', fontSize: 18 }} /> : <ExpandMore sx={{ color: 'primary.main', fontSize: 18 }} />}
                                    </ListItemButton>
                                    <Collapse in={myAttendanceOpen} timeout="auto" unmountOnExit>
                                        <List sx={{ pl: 1, pt: 0, pb: 0 }}>
                                            {allowedItems
                                                .filter(item => myAttendanceItems.includes(item.text))
                                                .map(renderMenuItem)}
                                        </List>
                                    </Collapse>
                                </>
                            )}

                            {/* HR Dropdown Section inside Admin Portal */}
                            {allowedItems.some(item => hrItems.includes(item.text)) && (
                                <>
                                    <ListItemButton onClick={() => setHrOpen(!hrOpen)} sx={{ py: 0.5, px: 1.5, borderRadius: '8px', mt: 0.5, mb: 0.25, backgroundColor: 'action.hover' }}>
                                        <ListItemText 
                                            primary="HR Section" 
                                            primaryTypographyProps={{ fontSize: '13px', color: 'primary.main', fontWeight: 600 }} 
                                        />
                                        {hrOpen ? <ExpandLess sx={{ color: 'primary.main', fontSize: 18 }} /> : <ExpandMore sx={{ color: 'primary.main', fontSize: 18 }} />}
                                    </ListItemButton>
                                    <Collapse in={hrOpen} timeout="auto" unmountOnExit>
                                        <List sx={{ pl: 1, pt: 0, pb: 0 }}>
                                            {allowedItems
                                                .filter(item => hrItems.includes(item.text))
                                                .map(renderMenuItem)}
                                        </List>
                                    </Collapse>
                                </>
                            )}
                        </List>
                    </Collapse>
                </Box>
            )}

            {/* Logout Section at Bottom */}
            <Divider sx={{ borderColor: 'divider' }} />
            <List sx={{ px: isCollapsedDesktop ? 1 : 1.5, py: 1 }}>
                <ListItem disablePadding sx={{ display: 'block' }}>
                    {isCollapsedDesktop ? (
                        <Tooltip title="Logout" placement="right" arrow>
                            <ListItemButton
                                onClick={() => setLogoutDialogOpen(true)}
                                sx={{
                                    borderRadius: '8px',
                                    py: 0.75,
                                    px: 1,
                                    justifyContent: 'center',
                                    '&:hover': { backgroundColor: 'action.hover' },
                                    transition: 'all 0.2s',
                                }}
                            >
                                <ListItemIcon sx={{ color: 'text.secondary', minWidth: 0, justifyContent: 'center', '& .MuiSvgIcon-root': { fontSize: 18 } }}>
                                    <LogoutIcon />
                                </ListItemIcon>
                            </ListItemButton>
                        </Tooltip>
                    ) : (
                        <ListItemButton
                            onClick={() => setLogoutDialogOpen(true)}
                            sx={{
                                borderRadius: '8px',
                                py: 0.75,
                                px: 1.5,
                                '&:hover': { backgroundColor: 'action.hover' },
                                transition: 'all 0.2s',
                            }}
                        >
                            <ListItemIcon sx={{ color: 'text.secondary', minWidth: 32, '& .MuiSvgIcon-root': { fontSize: 18 } }}>
                                <LogoutIcon />
                            </ListItemIcon>
                            <ListItemText
                                primary="Logout"
                                primaryTypographyProps={{ fontSize: '13.5px', fontWeight: 500, color: 'text.primary' }}
                            />
                        </ListItemButton>
                    )}
                </ListItem>
            </List>

            {/* Logout Confirmation Dialog */}
            <Dialog
                open={logoutDialogOpen}
                onClose={() => setLogoutDialogOpen(false)}
                PaperProps={{
                    sx: {
                        borderRadius: 3,
                        padding: 1,
                        backgroundColor: 'background.paper',
                    }
                }}
            >
                <DialogTitle sx={{ fontWeight: 'bold' }}>Confirm Logout</DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        Are you sure you want to log out of your account?
                    </DialogContentText>
                </DialogContent>
                <DialogActions sx={{ padding: 2 }}>
                    <Button onClick={() => setLogoutDialogOpen(false)} color="inherit" sx={{ textTransform: 'none' }}>
                        Cancel
                    </Button>
                    <Button
                        onClick={async () => {
                            try {
                                const userStr = localStorage.getItem('staffUser');
                                if (userStr) {
                                    const user = JSON.parse(userStr);
                                    await fetch(`${API_ENDPOINTS.AUTH}/logout`, {
                                        method: 'POST',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({ email: user.email, username: user.username }),
                                    });
                                }
                            } catch (e) { }
                            localStorage.removeItem('staffToken');
                            localStorage.removeItem('staffUser');
                            router.push('/staff/login');
                            setLogoutDialogOpen(false);
                        }}
                        variant="contained"
                        color="error"
                        sx={{
                            borderRadius: 2,
                            textTransform: 'none',
                            bgcolor: '#ef4444',
                            '&:hover': { bgcolor: '#dc2626' }
                        }}
                    >
                        Logout
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );

    return (
        <Box
            component="nav"
            sx={{
                width: { md: currentWidth },
                flexShrink: { md: 0 },
                transition: 'width 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
            }}
        >
            {/* Mobile Drawer */}
            <Drawer
                variant="temporary"
                open={mobileOpen}
                onClose={onClose}
                ModalProps={{ keepMounted: true }}
                sx={{
                    display: { xs: 'block', md: 'none' },
                    '& .MuiDrawer-paper': {
                        width: DRAWER_WIDTH,
                        boxSizing: 'border-box',
                        backgroundColor: 'background.paper',
                        color: 'text.primary',
                    },
                }}
            >
                {drawerContent}
            </Drawer>

            {/* Desktop Drawer */}
            <Drawer
                variant="permanent"
                sx={{
                    display: { xs: 'none', md: 'block' },
                    '& .MuiDrawer-paper': {
                        width: currentWidth,
                        boxSizing: 'border-box',
                        backgroundColor: 'background.paper',
                        color: 'text.primary',
                        borderRight: '1px solid',
                        borderColor: 'divider',
                        transition: 'width 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
                        overflowX: 'hidden',
                    },
                }}
                open
            >
                {drawerContent}
            </Drawer>
        </Box>
    );
};

export default AdminSidebar;