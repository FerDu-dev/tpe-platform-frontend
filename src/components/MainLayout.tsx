import React, { useState, useEffect } from 'react';
import logoSvg from '../assets/logo.png';
import { Layout, Menu, Avatar, Dropdown, Typography, Button, Space } from 'antd';
import {
    UserOutlined,
    LogoutOutlined,
    MenuFoldOutlined,
    MenuUnfoldOutlined,
    TeamOutlined,
    UsergroupAddOutlined,
    SafetyCertificateOutlined,
    SettingOutlined,
    BankOutlined,
    MailOutlined
} from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../app/store';
import { setCompanies } from '../store/masterDataSlice';
import { companiesService } from '../services/companiesService';
import { logoutUser, selectCurrentUser } from '../features/auth/store/authSlice';
import '../App.css'; // Ensure CSS is imported

const { Header, Sider, Content } = Layout;
const { Text } = Typography;

interface MainLayoutProps {
    children: React.ReactNode;
}

import { hasPermission } from '../utils/permissions';

const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
    const [collapsed, setCollapsed] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    const dispatch = useAppDispatch();
    const currentUser = useAppSelector(selectCurrentUser);

    const handleLogout = async () => {
        await dispatch(logoutUser());
        navigate('/login', { replace: true });
    };

    useEffect(() => {
        const initGlobalData = async () => {
            try {
                const data = await companiesService.getAll();
                dispatch(setCompanies(data));
            } catch (error) {
                console.error('Error fetching global companies:', error);
            }
        };
        initGlobalData();
    }, [dispatch]);

    const userMenuItems = [
        {
            key: 'profile',
            icon: <UserOutlined />,
            label: 'Mi Perfil',
        },
        {
            type: 'divider' as const,
        },
        {
            key: 'logout',
            icon: <LogoutOutlined />,
            label: 'Cerrar Sesión',
            onClick: handleLogout,
        },
    ];

    const allMenuItems = [
        {
            key: 'vendedores-group',
            icon: <TeamOutlined style={{ fontSize: '18px' }} />,
            label: 'Vendedores',
            module: 'sales-group', // Dummy module for filtering logic
            children: [
                {
                    key: '/sales-candidates',
                    label: 'Candidatos',
                    onClick: () => navigate('/sales-candidates'),
                    module: 'candidates',
                },
                {
                    key: '/sales-requisitions',
                    label: 'Requisiciones',
                    onClick: () => navigate('/sales-requisitions'),
                    module: 'requisitions',
                },
                {
                    key: '/zones',
                    label: 'Zonas',
                    onClick: () => navigate('/zones'),
                    module: 'zones',
                },
                {
                    key: '/sales-reports',
                    label: 'Reportes y Métricas',
                    onClick: () => navigate('/sales-reports'),
                    module: 'salesReports',
                },
            ]
        },
        {
            key: 'administrativos-group',
            icon: <UsergroupAddOutlined style={{ fontSize: '18px' }} />,
            label: 'Administrativo',
            module: 'admin-group',
            children: [
                {
                    key: '/administrative-candidates',
                    label: 'Candidatos',
                    onClick: () => navigate('/administrative-candidates'),
                    module: 'adminCandidates',
                },
                {
                    key: '/administrative-requisitions',
                    label: 'Requisiciones',
                    onClick: () => navigate('/administrative-requisitions'),
                    module: 'adminRequisitions',
                },
                {
                    key: '/administrative-reports',
                    label: 'Reportes y Métricas',
                    onClick: () => navigate('/administrative-reports'),
                    module: 'adminReports',
                }
            ]
        },
        {
            key: 'configuracion-group',
            icon: <SettingOutlined style={{ fontSize: '18px' }} />,
            label: 'Configuración',
            module: 'config', // Basic grouping wrapper, doesn't inherently block unless we want to
            children: [
                {
                    key: '/users',
                    icon: <UserOutlined style={{ fontSize: '18px' }} />,
                    label: 'Usuarios',
                    module: 'users',
                    onClick: () => navigate('/users'),
                },
                {
                    key: '/roles',
                    icon: <SafetyCertificateOutlined style={{ fontSize: '18px' }} />,
                    label: 'Roles y Permisos',
                    module: 'roles',
                    onClick: () => navigate('/roles'),
                },
                {
                    key: '/companies',
                    icon: <BankOutlined style={{ fontSize: '18px' }} />,
                    label: 'Empresas',
                    module: 'companies',
                    onClick: () => navigate('/companies'),
                },
                {
                    key: '/emails-catalog',
                    icon: <MailOutlined style={{ fontSize: '18px' }} />,
                    label: 'Plantillas de Correos',
                    module: 'emails',
                    onClick: () => navigate('/emails-catalog'),
                }
            ]
        },
    ];

    // Filter menu items based on permissions
    const filterMenu = (items: any[]): any[] => {
        return items
            .map(item => {
                if (item.children) {
                    const filteredChildren = filterMenu(item.children);
                    if (filteredChildren.length > 0) {
                        return { ...item, children: filteredChildren };
                    }
                    return null;
                }
                if (hasPermission(currentUser, item.module)) {
                    return item;
                }
                return null;
            })
            .filter(Boolean);
    };

    const menuItems = filterMenu(allMenuItems);

    const getOpenKeys = () => {
        for (const item of allMenuItems) {
            if (item.children) {
                if (item.children.some(child => location.pathname.startsWith(child.key))) {
                    return [item.key];
                }
            }
        }
        return [];
    };

    return (
        <Layout style={{ minHeight: '100vh' }}>
            <Sider
                trigger={null}
                collapsible
                collapsed={collapsed}
                width={260}
                className="premium-sider"
                style={{
                    overflow: 'auto',
                    height: '100vh',
                    position: 'fixed',
                    left: 0,
                    top: 0,
                    bottom: 0,
                    zIndex: 100,
                }}
            >
                <div className="sider-logo" style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: collapsed ? 'center' : 'flex-start',
                    padding: collapsed ? '20px 0' : '16px 20px',
                    transition: 'all 0.2s',
                    overflow: 'hidden',
                }}>
                    {collapsed ? (
                        /* Mini icon when collapsed: blue square with white briefcase */
                        <svg width="36" height="36" viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg">
                            <rect width="36" height="36" rx="6" fill="#2B5BB6" />
                            <rect x="8" y="13" width="20" height="16" rx="2" fill="white" opacity="0.9" />
                            <rect x="13" y="9" width="10" height="6" rx="2" fill="none" stroke="white" strokeWidth="2" />
                            <rect x="10" y="21" width="16" height="1.5" rx="0.75" fill="#2B5BB6" />
                        </svg>
                    ) : (
                        <img
                            src={logoSvg}
                            alt="TuPróximoEmpleo.com"
                            style={{
                                height: '52px',
                                width: 'auto',
                                maxWidth: '210px',
                                filter: 'brightness(0) invert(1)',
                            }}
                        />
                    )}
                </div>
                <Menu
                    theme="dark"
                    mode="inline"
                    defaultOpenKeys={getOpenKeys()}
                    selectedKeys={[location.pathname]}
                    items={menuItems}
                    className="premium-menu"
                />

                {/* User Profile Section at Bottom Sidebar */}
                {!collapsed && (
                    <div style={{
                        position: 'absolute',
                        bottom: 20,
                        left: 0,
                        right: 0,
                        padding: '0 24px',
                        color: 'rgba(255,255,255,0.65)',
                        fontSize: '12px'
                    }}>
                        <div style={{ paddingBottom: '8px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                            TPE Platform v1.0
                        </div>
                    </div>
                )}
            </Sider>
            <Layout
                style={{
                    marginLeft: collapsed ? 80 : 260,
                    transition: 'all 0.2s',
                    background: '#f0f2f5',
                    height: '100vh',
                    display: 'flex',
                    flexDirection: 'column'
                }}
            >
                <Header
                    style={{
                        padding: '0 24px',
                        background: '#fff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
                        height: '64px',
                        zIndex: 1
                    }}
                >
                    <Button
                        type="text"
                        icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
                        onClick={() => setCollapsed(!collapsed)}
                        style={{
                            fontSize: '16px',
                            width: 48,
                            height: 48,
                        }}
                    />
                    <Space size="large">
                        {/* We can add notifications bell here later */}
                        <Dropdown menu={{ items: userMenuItems }} placement="bottomRight" arrow>
                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    cursor: 'pointer',
                                    padding: '4px 12px',
                                    borderRadius: '6px',
                                    transition: 'background 0.3s'
                                }}
                                className="user-dropdown-trigger"
                            >
                                <Avatar
                                    icon={<UserOutlined />}
                                    style={{ backgroundColor: '#1890ff', marginRight: '12px' }}
                                />
                                <div style={{ display: 'flex', flexDirection: 'column', lineHeight: '1.2' }}>
                                    <Text strong style={{ fontSize: '14px' }}>
                                        {currentUser?.firstName && currentUser?.lastName
                                            ? `${currentUser.firstName} ${currentUser.lastName}`
                                            : (currentUser?.fullName || currentUser?.username || 'Usuario')}
                                    </Text>
                                    <Text type="secondary" style={{ fontSize: '11px' }}>
                                        {typeof currentUser?.role === 'object' ? currentUser.role.name : (currentUser?.role || 'Admin')}
                                    </Text>
                                </div>
                            </div>
                        </Dropdown>
                    </Space>

                </Header>
                <Content
                    style={{
                        margin: '24px',
                        background: 'transparent',
                        flex: 1,
                        overflow: 'auto',
                        display: 'flex',
                        flexDirection: 'column',
                        minHeight: 0
                    }}
                >
                    {children}
                </Content>
            </Layout>
        </Layout>
    );
};

export default MainLayout;
