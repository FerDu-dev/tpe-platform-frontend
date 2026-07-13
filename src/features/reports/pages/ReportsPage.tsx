import React, { useState, useEffect, useRef } from 'react';
import { Tabs, Card, Collapse, Form, Select, Button, Table, Typography, Space, Row, Col, Statistic } from 'antd';
import { FilterOutlined, DownloadOutlined, BarChartOutlined, TableOutlined, UserOutlined, ClockCircleOutlined } from '@ant-design/icons';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

import { motion } from 'framer-motion';

const { Title, Text } = Typography;


import { useAppSelector } from '../../../app/store';
import { selectCompanies } from '../../../store/masterDataSlice';
import { reportsService, ExecutiveKpis } from '../../../services/reportsService';
import { exportToExcel } from '../../../utils/exportToExcel';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

export interface ReportsPageProps {
  type: 'sales' | 'administrative';
}

export const ReportsPage: React.FC<ReportsPageProps> = ({ type }) => {
  const [form] = Form.useForm();

  const [activeTab, setActiveTab] = useState('metrics');
  const companies = useAppSelector(selectCompanies);
  const [loading, setLoading] = useState(false);
  const [kpis, setKpis] = useState<ExecutiveKpis | null>(null);
  const [tableData, setTableData] = useState<any[]>([]);
  const [reqStatus, setReqStatus] = useState<'OPEN' | 'CLOSED'>('CLOSED');

  const fetchData = async (filters: any = {}) => {
    try {
      setLoading(true);
      // Clean up filters (e.g. format dates)
      const apiFilters: any = {
        companyId: filters.companyId,
        countryId: filters.countryId,
        adminReqType: filters.adminReqType,
        type: type, // Pass the type ('sales' | 'administrative') to the backend
      };
      if (filters.dates && filters.dates.length === 2) {
        apiFilters.startDate = filters.dates[0].toISOString();
        apiFilters.endDate = filters.dates[1].toISOString();
      }

      const [kpisResponse, funnelResponse] = await Promise.all([
        reportsService.getExecutiveKpis(apiFilters),
        reportsService.getRecruiterFunnel({ ...apiFilters, reqStatus })
      ]);
      setKpis(kpisResponse);

      // Filter table data by module type
      const filteredTable = funnelResponse.filter(item =>
        type === 'sales' ? item.type === 'Ventas' : item.type === 'Administrativo'
      );
      setTableData(filteredTable);
    } catch (error) {
      console.error('Error fetching reports:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Initial fetch with default filters
    const currentValues = form.getFieldsValue();
    fetchData({
      ...currentValues,
      adminReqType: currentValues.adminReqType !== undefined ? currentValues.adminReqType : 'Profesional',
      type
    });
  }, [type, reqStatus, form]);

  const debounceTimer = useRef<NodeJS.Timeout | null>(null);

  const onValuesChange = (_changedValues: any, allValues: any) => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {

      fetchData({
        ...allValues,
        adminReqType: allValues.adminReqType !== undefined ? allValues.adminReqType : 'Profesional',
        type
      });
    }, 500);
  };



  const renderAdvancedFilter = () => (
    <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
      <Collapse
        bordered={false}
        defaultActiveKey={['1']}
        expandIcon={({ isActive }) => <FilterOutlined rotate={isActive ? 90 : 0} />}
        style={{ background: 'rgba(255,255,255,0.6)', backdropFilter: 'blur(10px)', marginBottom: 24, borderRadius: 12, border: '1px solid #e2e8f0' }}
        items={[
          {
            key: '1',
            label: <Text strong style={{ fontSize: 16 }}>Filtros Avanzados</Text>,
            children: (
              <Form form={form} layout="vertical" onValuesChange={onValuesChange} initialValues={{ adminReqType: 'Profesional' }}>
                <Row gutter={16}>
                  <Col xs={24} sm={12} md={8} lg={6}>
                    <Form.Item label="Empresa" name="companyId">
                      <Select placeholder="Selecciona una empresa" allowClear>
                        {companies.map(c => (
                          <Select.Option key={c.id} value={c.id}>{c.name}</Select.Option>
                        ))}
                      </Select>
                    </Form.Item>
                  </Col>
                  {type === 'administrative' && (
                    <Col xs={24} sm={12} md={8} lg={6}>
                      <Form.Item label="Tipo de Vacante" name="adminReqType">
                        <Select placeholder="Selecciona" allowClear>
                          <Select.Option value="">Todos</Select.Option>
                          <Select.Option value="Pasantía">Pasantes</Select.Option>
                          <Select.Option value="Profesional">Profesionales</Select.Option>
                        </Select>
                      </Form.Item>
                    </Col>
                  )}
                  <Col xs={24} sm={12} md={8} lg={6} style={{ display: 'flex', alignItems: 'flex-end', marginBottom: 24 }}>
                    <Button onClick={() => { form.resetFields(); fetchData({ type, adminReqType: 'Profesional' }); }}>Limpiar Filtros</Button>
                  </Col>
                </Row>
              </Form>
            )
          }
        ]}
      />
    </motion.div>
  );


  const renderMetricsTab = () => {
    if (!kpis) return null;

    return (
      <div style={{ padding: '0 8px' }}>
        {renderAdvancedFilter()}
        <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
          <Col xs={24} sm={12} md={8}>
            <Card bordered={false} style={{ borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
              <Statistic title="Total Candidatos" value={kpis.totalApplications} prefix={<UserOutlined style={{ color: '#1890ff' }} />} />
            </Card>
          </Col>
          <Col xs={24} sm={12} md={8}>
            <Card bordered={false} style={{ borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
              <Statistic title="Efectividad" value={kpis.effectiveness} precision={1} suffix="%" prefix={<BarChartOutlined style={{ color: '#52c41a' }} />} />
              <Text type="secondary" style={{ fontSize: 12 }}>{kpis.totalFilled} de {kpis.totalVacancies} vacantes</Text>
            </Card>
          </Col>
          <Col xs={24} sm={12} md={8}>
            <Card bordered={false} style={{ borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
              <Statistic title="Tiempo Medio de Cierre" value={kpis.avgTimeToHireDays} precision={0} suffix=" días" prefix={<ClockCircleOutlined style={{ color: '#faad14' }} />} />
            </Card>
          </Col>
        </Row>

        <Card title={`Candidatos Activos en Proceso (${kpis.totalActiveApps})`} bordered={false} style={{ marginBottom: 24, borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '16px' }}>
            {kpis.funnel?.map(item => (
              <div key={item.stageId} style={{ background: '#f5f5f5', padding: '16px', borderRadius: '8px', textAlign: 'center' }}>
                <Text type="secondary" style={{ display: 'block', marginBottom: 8, fontSize: 13, lineHeight: '1.2' }}>{item.name}</Text>
                <Title level={3} style={{ margin: 0, color: '#1890ff' }}>{item.count}</Title>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Estado General (Fuera del Embudo Activo)" bordered={false} style={{ marginBottom: 24, borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '16px' }}>
            <div style={{ background: '#f6ffed', padding: '16px', borderRadius: '8px', textAlign: 'center' }}>
              <Text type="secondary" style={{ display: 'block', marginBottom: 8, fontSize: 13, lineHeight: '1.2' }}>Contratados</Text>
              <Title level={3} style={{ margin: 0, color: '#52c41a' }}>{kpis.totalHired}</Title>
            </div>
            <div style={{ background: '#fff1f0', padding: '16px', borderRadius: '8px', textAlign: 'center' }}>
              <Text type="secondary" style={{ display: 'block', marginBottom: 8, fontSize: 13, lineHeight: '1.2' }}>Rechazados</Text>
              <Title level={3} style={{ margin: 0, color: '#f5222d' }}>{kpis.totalRejected}</Title>
            </div>
            <div style={{ background: '#fffbe6', padding: '16px', borderRadius: '8px', textAlign: 'center' }}>
              <Text type="secondary" style={{ display: 'block', marginBottom: 8, fontSize: 13, lineHeight: '1.2' }}>No Elegibles</Text>
              <Title level={3} style={{ margin: 0, color: '#faad14' }}>{kpis.totalIneligible}</Title>
            </div>
          </div>
        </Card>

        <Row gutter={[16, 16]}>
          <Col xs={24} md={12}>
            <Card title="Candidatos Activos por Etapa" bordered={false} style={{ borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
              <div style={{ height: 300, width: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={kpis.funnel} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
                    <XAxis type="number" />
                    <YAxis dataKey="name" type="category" width={120} tick={{ fontSize: 12 }} />
                    <Tooltip cursor={{ fill: 'rgba(0,0,0,0.05)' }} contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                    <Bar dataKey="count" fill="#1890ff" radius={[0, 4, 4, 0]} barSize={20} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </Col>
          <Col xs={24} md={12}>
            <Card title="Motivos de Rechazo" bordered={false} style={{ borderRadius: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
              <div style={{ height: 300, width: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={kpis.rejections?.length > 0 ? kpis.rejections : [{ name: 'Sin Datos', value: 1 }]}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                    >
                      {kpis.rejections?.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                    <Legend verticalAlign="bottom" height={36} iconType="circle" />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </Col>
        </Row>
      </div>
    );
  };

  const renderTableTab = () => (
    <div style={{ padding: '0 8px' }}>
      {renderAdvancedFilter()}
      <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>Reportes Operativos de {type === 'sales' ? 'Ventas' : 'Administrativo'}</Title>
        <Space>
          <Select
            value={reqStatus}
            onChange={(val) => setReqStatus(val)}
            style={{ width: 220 }}
          >
            <Select.Option value="CLOSED">Contrataciones Cerradas</Select.Option>
            <Select.Option value="OPEN">Vacantes Abiertas</Select.Option>
          </Select>
          <Button icon={<DownloadOutlined />} type="default" onClick={() => exportToExcel(tableData, 'Reporte_Operativo_TPE.xlsx')}>Exportar a Excel</Button>
        </Space>
      </Row>
      <Card bordered={false} style={{ borderRadius: 12, padding: 0, overflow: 'hidden' }} bodyStyle={{ padding: 0 }}>
        <Table
          dataSource={tableData}
          rowKey={(record) => record.candidateId + record.position + Math.random()}
          scroll={{ x: 'max-content' }}
          columns={[
            { title: 'Pais', dataIndex: 'country', key: 'country' },
            { title: 'Mes', dataIndex: 'hiredAt', key: 'hiredAt', render: (val) => val ? new Date(val).toLocaleString('es', { month: 'long' }) : '' },
            { title: 'Tipo', dataIndex: 'adminReqType', key: 'adminReqType' },
            { title: 'Empresa', dataIndex: 'company', key: 'company' },
            { title: 'Indicador', key: 'indicador', render: () => 'Sum. de nro de dias hasta el cierre' },
            { title: 'Total Suma', key: 'totalSuma', render: (_, record: any) => { if (record.createdAt && record.hiredAt) { const diff = Math.abs(new Date(record.hiredAt).getTime() - new Date(record.createdAt).getTime()); return Math.ceil(diff / (1000 * 60 * 60 * 24)); } return ''; } },
            { title: 'N1', key: 'n1', render: () => '' },
            { title: 'N2', key: 'n2', render: () => '' },
            { title: 'N3', key: 'n3', render: () => '' },
            { title: 'N4', key: 'n4', render: () => '' },
            { title: 'Nivel', key: 'nivelExtra', render: () => '' },
            { title: 'Departamento', dataIndex: 'department', key: 'department' },
            { title: 'Cargo', dataIndex: 'position', key: 'position' },
            { title: 'Nivel y paso', dataIndex: 'levelAndStep', key: 'levelAndStep' },
            { title: 'Supervisor Inmediato', dataIndex: 'supervisor', key: 'supervisor' },
            { title: 'Nombre', dataIndex: 'candidateName', key: 'candidateName' },
            { title: 'Identificación', dataIndex: 'candidateId', key: 'candidateId' },
            { title: 'Nivel académico', dataIndex: 'educationLevel', key: 'educationLevel' },
            { title: 'Profesión', dataIndex: 'profession', key: 'profession' },
            { title: 'Resultados pruebas psicotécnicas', dataIndex: 'testScore', key: 'testScore' },
            { title: 'Resultados Pruebas (Cualitativa)', key: 'testQualitative', render: () => '' },
            { title: 'Nivel de ingles', dataIndex: 'englishLevel', key: 'englishLevel' },
            { title: 'Fecha de requisición', dataIndex: 'createdAt', key: 'createdAt', render: (val) => val ? new Date(val).toLocaleDateString('es') : '' },
            { title: 'Fecha de ingreso', dataIndex: 'hiredAt', key: 'hiredAt_2', render: (val) => val ? new Date(val).toLocaleDateString('es') : '' },
            { title: 'Fecha de nacimiento', dataIndex: 'birthDate', key: 'birthDate', render: (val: string) => val ? new Date(val).toLocaleDateString('es') : '' },
            { title: 'N° de personas contactadas', dataIndex: 'totalContacted', key: 'totalContacted' },
            { title: 'N° de personas con pruebas enviadas', dataIndex: 'testsSent', key: 'testsSent' },
            { title: 'Descartados por aspiración', key: 'discardedByAspiration', render: () => '' },
            { title: 'Rango promedio de aspiración x descarte', key: 'averageAspirationRange', render: () => '' },
            { title: 'Rechazo de oferta salarial', key: 'salaryOfferRejected', render: () => '' },
          ]}
          pagination={{ pageSize: 10 }}
          loading={loading}
        />
      </Card>
    </div>
  );

  return (
    <div style={{ padding: 24, minHeight: '100vh', background: '#f8fafc' }}>
      <Row justify="space-between" align="middle" style={{ marginBottom: 24 }}>
        <Title level={2} style={{ margin: 0 }}>
          {type === 'sales' ? 'Reportes y Métricas Ventas' : 'Reportes y Métricas Administrativo'}
        </Title>
      </Row>

      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        size="large"
        items={[
          {
            key: 'metrics',
            label: <span style={{ fontSize: 16 }}><BarChartOutlined /> Métricas (Dashboard)</span>,
            children: renderMetricsTab()
          },
          {
            key: 'table',
            label: <span style={{ fontSize: 16 }}><TableOutlined /> Reportes Operativos</span>,
            children: renderTableTab()
          }
        ]}
      />
    </div>
  );
};

export default ReportsPage;
