import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';

export const exportToExcel = async (data: any[], fileName: string = 'Reporte_Operativo_TPE.xlsx') => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Tu Proximo Empleo';
  workbook.lastModifiedBy = 'Tu Proximo Empleo';
  workbook.created = new Date();
  workbook.modified = new Date();

  const worksheet = workbook.addWorksheet('Reporte Operativo');

  // Define Columns
  worksheet.columns = [
    { header: 'País', key: 'country', width: 15 },
    { header: 'Mes', key: 'hiredAtMonth', width: 15 },
    { header: 'Tipo', key: 'adminReqType', width: 15 },
    { header: 'Empresa', key: 'company', width: 25 },
    { header: 'Indicador', key: 'indicador', width: 35 },
    { header: 'Total Suma (Días)', key: 'totalSuma', width: 20 },
    { header: 'N1', key: 'n1', width: 10 },
    { header: 'N2', key: 'n2', width: 10 },
    { header: 'N3', key: 'n3', width: 10 },
    { header: 'N4', key: 'n4', width: 10 },
    { header: 'Nivel', key: 'nivelExtra', width: 15 },
    { header: 'Departamento', key: 'department', width: 25 },
    { header: 'Cargo', key: 'position', width: 30 },
    { header: 'Nivel y paso', key: 'levelAndStep', width: 20 },
    { header: 'Supervisor Inmediato', key: 'supervisor', width: 30 },
    { header: 'Nombre', key: 'candidateName', width: 35 },
    { header: 'Identificación', key: 'candidateId', width: 20 },
    { header: 'Nivel académico', key: 'educationLevel', width: 30 },
    { header: 'Profesión', key: 'profession', width: 30 },
    { header: 'Resultados pruebas psicotécnicas', key: 'testScore', width: 35 },
    { header: 'Resultados Pruebas (Cualitativa)', key: 'testQualitative', width: 30 },
    { header: 'Nivel de ingles', key: 'englishLevel', width: 20 },
    { header: 'Fecha de requisición', key: 'createdAt', width: 25 },
    { header: 'Fecha de ingreso', key: 'hiredAt', width: 25 },
    { header: 'Fecha de nacimiento', key: 'birthDate', width: 25 },
    { header: 'N° de personas contactadas', key: 'totalContacted', width: 30 },
    { header: 'N° de personas con pruebas enviadas', key: 'testsSent', width: 35 },
    { header: 'Descartados por aspiración', key: 'discardedByAspiration', width: 25 },
    { header: 'Rango promedio de aspiración x descarte', key: 'averageAspirationRange', width: 40 },
    { header: 'Rechazo de oferta salarial', key: 'salaryOfferRejected', width: 30 },
  ];

  // Freeze the first row
  worksheet.views = [
    { state: 'frozen', xSplit: 0, ySplit: 1 }
  ];

  // Style Header Row (Row 1)
  const headerRow = worksheet.getRow(1);
  headerRow.height = 30; // Taller header
  headerRow.eachCell((cell) => {
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1890FF' } // Ant Design Blue - Corporate tone
    };
    cell.font = {
      color: { argb: 'FFFFFFFF' },
      bold: true,
      size: 12,
      name: 'Arial'
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFBFBFBF' } },
      left: { style: 'thin', color: { argb: 'FFBFBFBF' } },
      bottom: { style: 'thin', color: { argb: 'FFBFBFBF' } },
      right: { style: 'thin', color: { argb: 'FFBFBFBF' } }
    };
  });

  // Map Data
  data.forEach((item, index) => {
    // Calculate totalSuma
    let totalSuma = '';
    if (item.createdAt && item.hiredAt) {
      const diff = Math.abs(new Date(item.hiredAt).getTime() - new Date(item.createdAt).getTime());
      totalSuma = Math.ceil(diff / (1000 * 60 * 60 * 24)).toString();
    }

    const row = worksheet.addRow({
      country: item.country || '',
      hiredAtMonth: item.hiredAt ? new Date(item.hiredAt).toLocaleString('es', { month: 'long' }) : '',
      company: item.company || '',
      indicador: 'Sum. de nro de dias hasta el cierre',
      totalSuma: totalSuma,
      department: item.department || '',
      position: item.position || '',
      levelAndStep: item.levelAndStep || '',
      supervisor: item.supervisor || '',
      candidateName: item.candidateName || '',
      candidateId: item.candidateId || '',
      educationLevel: item.educationLevel || '',
      profession: item.profession || '',
      testScore: item.testScore || '',
      testQualitative: '',
      englishLevel: item.englishLevel || '',
      createdAt: item.createdAt ? new Date(item.createdAt).toLocaleDateString('es') : '',
      hiredAt: item.hiredAt ? new Date(item.hiredAt).toLocaleDateString('es') : '',
      birthDate: item.birthDate ? new Date(item.birthDate).toLocaleDateString('es') : '',
      totalContacted: item.totalContacted || 0,
      testsSent: item.testsSent || 0,
      discardedByAspiration: '',
      averageAspirationRange: '',
      salaryOfferRejected: '',
    });

    // Zebra striping and standard border
    const isEven = index % 2 === 0;
    row.eachCell((cell) => {
      if (isEven) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF9F9F9' } // Very light gray for even rows
        };
      }
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFEEEEEE' } },
        left: { style: 'thin', color: { argb: 'FFEEEEEE' } },
        bottom: { style: 'thin', color: { argb: 'FFEEEEEE' } },
        right: { style: 'thin', color: { argb: 'FFEEEEEE' } }
      };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
      cell.font = { name: 'Arial', size: 11, color: { argb: 'FF333333' } };
    });
  });

  // Generate and save file
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  saveAs(blob, fileName);
};
